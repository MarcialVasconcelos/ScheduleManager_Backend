
const { connect } = require('./db/base');
const scheduleDb = require('./db/schedule');
const ratingDb = require('./db/rating');
const statusDb = require('./db/status');
const config = require('./config.json');
const mqtt = require('mqtt');

// Variáveis de configuração
const minTime_highScore = config.minTime_highScore * 60 * 60 * 1000; // horas para usuários com nota >= highScore
const minTime_midScore = config.minTime_midScore * 60 * 60 * 1000;   // horas para usuários com nota >= midScore
const minTime_lowScore = config.minTime_lowScore * 60 * 60 * 1000;   // horas para usuários com nota < midScore
const highScore = config.highScore;
const midScore = config.midScore;

const userCheckInOutLock = new Map();
const LOCK_DURATION = 60 * 1000; // 1 minuto

const locStatusTimestamp = new Map();
const STATUS_TIMEOUT = 10 * 60 * 1000; // 10 minutos

async function confirmSchedules() {
    // console.log('Iniciando confirmação de agendamentos...');

    const conn = await connect();
    const [schedules] = await conn.query(`
        SELECT s.*, u.avgRating
        FROM schedules s
        JOIN users u ON s.userID = u.id
        WHERE s.confirmed IS NULL
    `);

    console.log(`Encontrados ${schedules.length} agendamentos pendentes.`);
    for (const sched of schedules) {
        let minTime;
        if (sched.avgRating >= highScore) minTime = minTime_highScore;
        else if (sched.avgRating >= midScore) minTime = minTime_midScore;
        else minTime = minTime_lowScore;

        const creationTime = new Date(sched.created_on);
        const currentTime = new Date();
        const diffTime = (currentTime - creationTime);

        const [conflicts] = await conn.query(`
            SELECT s.*, u.avgRating FROM schedules s
            JOIN users u ON s.userID = u.id
            WHERE s.locID = ? AND s.asset = ? AND s.id != ?
            AND ((s.startDaT <= ? AND s.endDaT >= ?) OR (s.startDaT >= ? AND s.startDaT <= ?))
        `, [sched.locID, sched.asset, sched.id, sched.startDaT, sched.startDaT, sched.startDaT, sched.endDaT]);
        
        let confirmedConflict = false; // Assume que não existe conflito confirmado inicialmente
        let isTopScore = true;         // Assume que é a melhor nota até encontrar outra maior
        let isOldest = true;           // Assume que é a mais antiga até encontrar outra mais antiga   
        
        for (const conf of conflicts) {
            if (conf.confirmed === 1) {
                confirmedConflict = true;
                break;
            }
            if (conf.avgRating > sched.avgRating) {
                isTopScore = false;
            } 
            else if (conf.avgRating === sched.avgRating) {
                if (new Date(conf.created_on) < creationTime) {
                    isOldest = false;
                }
            }
        }

        if (confirmedConflict) {
            await conn.query('UPDATE schedules SET confirmed = 0 WHERE id = ?', [sched.id]);
            console.log(`Agendamento ${sched.id} não confirmado (já existe confirmação: conflito detectado).`);
        }
        else if (!isTopScore) {
            await conn.query('UPDATE schedules SET confirmed = 0 WHERE id = ?', [sched.id]);
            console.log(`Agendamento ${sched.id} não confirmado (existe nota maior).`);
        } 
        else if (diffTime >= minTime) {
            if (isOldest) {
                await conn.query('UPDATE schedules SET confirmed = 1 WHERE id = ?', [sched.id]);
                console.log(`Agendamento ${sched.id} confirmado.`);
            }
            else {
                await conn.query('UPDATE schedules SET confirmed = 0 WHERE id = ?', [sched.id]);
                console.log(`Agendamento ${sched.id} não confirmado (não é o mais antigo).`);
            }
        } 
        else {
            console.log(`Agendamento ${sched.id} não alterado (aguardando tempo mínimo).`);
        }
            
            
    }
}

async function handleCheckInOut(userID) {
    const currentTime = new Date();

    const lastCheckInOut = userCheckInOutLock.get(userID);
    if (lastCheckInOut && (currentTime.getTime() - lastCheckInOut) < LOCK_DURATION) {
        console.log(`Usuário ${userID} bloqueado por ${Math.round((LOCK_DURATION - (currentTime.getTime() - lastCheckInOut)) / 1000)}s`);
        return { action: 'blocked', message: 'Requisição duplicada. Aguarde 1 minuto antes de fazer nova requisição.' };
    }

    const ongoing = await scheduleDb.selectOngoingByUser(userID);

    if (ongoing.length > 0) {
        
        const sched = ongoing[0];
        const scheduledEnd = new Date(sched.endDaT);
        const diffMs = currentTime - scheduledEnd;
        
        let rating;
        if (diffMs < 0) {
            rating = 5; 
        } else if (diffMs <= 5 * 60 * 1000) {
            rating = 4.5; 
        } else if (diffMs > 60 * 60 * 1000) {
            rating = 1; 
        } else {
            rating = 2.5; 
        }

        await scheduleDb.updateScheduleStatus(sched.id, {
            fulfilled: 1,
            fulfilled_on: currentTime
        });

        await ratingDb.insertRating({
            userID,
            scheduleID: sched.id,
            rating,
            type: 'auto'
        });

        userCheckInOutLock.set(userID, currentTime.getTime());

        console.log(`Agendamento ${sched.id} finalizado com nota ${rating}.`);
        return { action: 'end', scheduleId: sched.id, rating };
    } else {
        const closest = await scheduleDb.selectNextScheduleByUser(userID);

        if (closest.length > 0) {
            const sched = closest[0];
            const startTime = new Date(sched.startDaT);
            const endTime = new Date(sched.endDaT);
            const tenMinBefore = new Date(startTime.getTime() - 10 * 60 * 1000);

            if (currentTime >= tenMinBefore && currentTime <= endTime) {
                await scheduleDb.updateScheduleStatus(sched.id, {
                    started: 1,
                    started_on: currentTime
                });

                userCheckInOutLock.set(userID, currentTime.getTime());

                console.log(`Agendamento ${sched.id} iniciado.`);
                return { action: 'start', scheduleId: sched.id };
            } else {
                console.log(`Nenhum agendamento disponível para iniciar no momento.`);
                return { action: 'none' };
            }
        } else {
            console.log(`Nenhum agendamento encontrado para o usuário ${userID}.`);
            return { action: 'none' };
        }
    }
}

async function mqttStatusListener() {
    const client = mqtt.connect('mqtt://broker.emqx.io:1883', {
        clientId: `tcc_schedule_manager_${Date.now()}`,
        reconnectPeriod: 1000,
        will: {
            topic: 'TCC_ScheduleManagerStatus',
            payload: JSON.stringify({ status: 'disconnected' }),
            qos: 0,
            retain: false
        }
    });

    client.on('connect', () => {
        console.log('Conectado ao broker MQTT');
        client.subscribe('TCC_ScheduleManagerStatus', { qos: 1 }, (err) => {
            if (err) {
                console.error('Erro ao subscrever tópico:', err);
            } else {
                console.log('Inscrito no tópico TCC_ScheduleManagerStatus');
            }
        });
    });

    client.on('message', async (topic, message) => {
        try {
            const data = JSON.parse(message.toString());
            const { locID, Status } = data;

            if (locID && Array.isArray(Status)) {
                console.log(`Status recebido para locID ${locID}: ${JSON.stringify(Status)}`);
                
                locStatusTimestamp.set(locID, Date.now());

                const existingStatus = await statusDb.selectByLocID(locID);
                
                // Atualizar cada status com o valor correspondente do array
                if (existingStatus && existingStatus.length > 0) {
                    for (let i = 0; i < existingStatus.length; i++) {
                        const statusValue = Status[i] !== undefined ? Status[i] : null;
                        await statusDb.updateStatus(existingStatus[i].id, {
                            asset: existingStatus[i].asset,
                            status: statusValue
                        });
                    }
                    console.log(`Status atualizado para locID ${locID}`);
                }
            }
        } catch (error) {
            console.error('Erro ao processar mensagem MQTT:', error.message);
        }
    });

    client.on('error', (error) => {
        console.error('Erro MQTT:', error);
    });

    client.on('disconnect', () => {
        console.log('Desconectado do broker MQTT');
    });

    setInterval(async () => {
        const now = Date.now();
        const allLocs = await statusDb.selectAll();

        if (allLocs && allLocs.length > 0) {
            const uniqueLocIDs = [...new Set(allLocs.map(s => s.locID))];

            for (const locID of uniqueLocIDs) {
                const lastTimestamp = locStatusTimestamp.get(locID);
                
                // Se não há timestamp ou passou 10 minutos sem receber status
                if (!lastTimestamp || (now - lastTimestamp) >= STATUS_TIMEOUT) {
                    // console.log(`Timeout de status para locID ${locID}. Setando todos os status para NULL.`);
                    
                    const statusList = await statusDb.selectByLocID(locID);
                    
                    if (statusList && statusList.length > 0) {
                        for (const s of statusList) {
                            await statusDb.updateStatus(s.id, {
                                asset: s.asset,
                                status: null
                            });
                        }
                    }
                    
                    locStatusTimestamp.delete(locID);
                }
            }
        }
    }, 3000); // Verificar a cada 3 segundos
}

module.exports = { confirmSchedules, handleCheckInOut, mqttStatusListener };