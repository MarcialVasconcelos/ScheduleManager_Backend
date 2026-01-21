const {connect} = require('./base');
const location = require('./location');
const users = require('./users');

async function selectAll() {
    const conn = await connect();
    const [rows] = await conn.query('SELECT * FROM schedules;');
    return rows;
}

async function selectByID(id) {
    const conn = await connect();
    const sql = 'SELECT * FROM schedules WHERE id=?;';
    const [rows] =  await conn.query(sql, id);
    return rows;
}

async function selectByUser(userId) {
    const conn = await connect();
    const sql = 'SELECT * FROM schedules WHERE userId=?;';
    const res = await conn.query(sql, userId);
    if (res.length === 0) {
        console.error('Error: No schedules found for user ' + userId);
        throw new Error(`No schedules found for user ${userId}`);
    }
    return res
}

async function selectByLocation(LocationId) {
    const conn = await connect();
    const sql = 'SELECT * FROM schedules WHERE userId=?;';
    return await conn.query(sql, LocationId);
}

async function insertSchedule(schedule) {
    const conn = await connect();
    const loc = await location.selectByID(schedule.locID);
    const user = await users.selectByID(schedule.userID);

    if (!loc || loc.length === 0) {
        console.error('Error: Location ' + schedule.locID + " "  + " does not exist");
        throw new Error(`Location ${schedule.locID} does not exist`);
    }
    else if (loc[0].capacity < schedule.asset) {
        console.error('Error: ' + " Asset: " + schedule.asset + " does not exist in " + loc[0].type + " " + loc[0].name); 
        throw new Error(`Asset ${schedule.asset} does not exist in location ${loc[0].type} ${loc[0].name}`);
    } 
    
    if (!user || user.length === 0) {
        console.error('Error: User ' + schedule.userID + " does not exist");
        throw new Error(`User ${schedule.userID} does not exist`);
    }
    
    if (await checkAvailability(schedule)) {
        const sql = 'INSERT INTO schedules(locID, userID, asset, startDaT, endDaT, created_on) VALUES (?,?,?,?,?,?);';
        const values = [schedule.locID, schedule.userID, schedule.asset, schedule.startDaT, schedule.endDaT, new Date()];
        return await conn.query(sql, values);
    }
    else {
        console.error('Error: Schedule not available');
    }
}  

async function updateSchedule(id, schedule) {
    const conn = await connect();
    const loc = await location.selectByID(schedule.locID);
    const user = await location.selectByID(schedule.userID);

    if (!loc || loc.length === 0) {
        console.error('Error: Location ' + schedule.locID + " "  + " does not exist");
        throw new Error(`Location ${schedule.locID} does not exist`);
    }
    else if (loc[0].capacity < schedule.asset) {
        console.error('Error: ' + " Asset: " + schedule.asset + " does not exist in " + loc[0].type + " " + loc[0].name); 
        throw new Error(`Asset ${schedule.asset} does not exist in location ${loc[0].type} ${loc[0].name}`);
    } 
    
    if (!user || user.length === 0) {
        console.error('Error: User ' + schedule.userID + " does not exist");
        throw new Error(`User ${schedule.userID} does not exist`);
    }

    const sql = 'UPDATE schedules SET locID=?, userID=?, asset=?, startDaT=?, endDaT=?, confirmed=? WHERE id=?;';
    const values = [schedule.locID, schedule.userID, schedule.asset, schedule.startDaT, schedule.endDaT, schedule.confirmed, id];
    return await conn.query(sql, values);
}

async function checkAvailability(schedule) {
    const conn = await connect();
    
    const sql = 'SELECT * FROM schedules WHERE locID=? AND asset=? AND confirmed=1 AND ( startDaT<=? AND endDaT>=? OR startDaT>=? AND startDaT<=?);';
    const values = [schedule.locID, schedule.asset, schedule.startDaT, schedule.startDaT, schedule.startDaT, schedule.endDaT];
    const [results] = await conn.query(sql, values);

    if (results.length > 0) {
        return false;
    } 
    else return true;
    
}

async function getAvaliabilityArray(locID, startDaT, endDaT) {
    const conn = await connect();
    // Busca a capacidade da localização
    const loc = await location.selectByID(locID);
    if (!loc || loc.length === 0) {
        throw new Error(`Location ${locID} does not exist`);
    }
    const capacity = loc[0].capacity;

    const sql = 'SELECT asset, confirmed FROM schedules WHERE locID=? AND (startDaT<=? AND endDaT>=? OR startDaT>=? AND startDaT<=?);';
    const values = [locID, startDaT, startDaT, startDaT, endDaT];
    const [results] = await conn.query(sql, values);
    // console.log(locID, startDaT, endDaT);
    // console.log('Schedules found for availability check:', results);


    const availabilityArray = Array(capacity).fill(1); // 1 = disponível

    // Marca como 0 os assets ocupados por agenda confirmada, 2 se houver agenda não confirmada
    for (let i = 0; i < capacity; i++) {
        const assetSchedules = results.filter(row => row.asset === i + 1);
        const hasConfirmed = assetSchedules.some(row => row.confirmed === 1);
        const hasPending = assetSchedules.some(row => row.confirmed !== 1);
        if (hasConfirmed) {
            availabilityArray[i] = 0;
        } else if (hasPending) {
            availabilityArray[i] = 2;
        }
    }

    return availabilityArray;
}

async function selectOngoingByUser(userId) {
    const conn = await connect();
    const sql = 'SELECT * FROM schedules WHERE userID = ? AND (started = 1) AND (fulfilled = 0 OR fulfilled IS NULL);';
    const [rows] = await conn.query(sql, [userId]);
    return rows;
}

async function selectNextScheduleByUser(userId) {
    const conn = await connect();
    const sql = `SELECT * FROM schedules 
                 WHERE userID = ? AND confirmed = 1 AND (started = 0 OR started IS NULL) AND (fulfilled = 0 OR fulfilled IS NULL)
                 ORDER BY ABS(TIMESTAMPDIFF(SECOND, startDaT, NOW())) 
                 LIMIT 1;`;
    const [rows] = await conn.query(sql, [userId]);
    return rows;
}

async function updateScheduleStatus(id, statusFields) {
    const conn = await connect();
    const fields = [];
    const values = [];
    
    Object.keys(statusFields).forEach(key => {
        fields.push(`${key} = ?`);
        values.push(statusFields[key]);
    });
    
    values.push(id);
    const sql = `UPDATE schedules SET ${fields.join(', ')} WHERE id = ?;`;
    return await conn.query(sql, values);
}

module.exports = { selectAll, selectByID, insertSchedule, selectByUser, selectByLocation, updateSchedule, getAvaliabilityArray, checkAvailability, selectOngoingByUser, selectNextScheduleByUser, updateScheduleStatus };