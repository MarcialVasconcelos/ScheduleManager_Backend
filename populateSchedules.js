// require('dotenv').config();
// const db = require('./src/db/main');

// async function getAllUsers() {
//     const users = await db.Users.selectAll();
//     return users.map(u => u.id);
// }

// async function getAllLocations() {
//     const locs = await db.Location.selectAll();
//     return locs.map(l => ({ id: l.id, capacity: l.capacity }));
// }

// function randomUser(users) {
//     return users[Math.floor(Math.random() * users.length)];
// }

// function addHours(date, h) {
//     const d = new Date(date);
//     d.setHours(d.getHours() + h);
//     return d;
// }

// async function main() {
//     const users = await getAllUsers();
//     const locs = await getAllLocations();
//     const assetsPerLoc = 3; // ou use loc.capacity se cada asset for um "asset físico"
//     const startBase = new Date('2024-06-01T08:00:00');
//     const duration = 2; // horas por schedule
//     let total = 0;

//     for (const loc of locs) {
//         for (let asset = 1; asset <= assetsPerLoc; asset++) {
//             let current = new Date(startBase);
//             for (let i = 0; i < 15; i++) { // 15 agendamentos por asset
//                 const schedule = {
//                     locID: loc.id,
//                     userID: randomUser(users),
//                     asset: asset,
//                     startDaT: current.toISOString().slice(0, 19).replace('T', ' '),
//                     endDaT: addHours(current, duration).toISOString().slice(0, 19).replace('T', ' ')
//                 };
//                 try {
//                     await db.Schedules.insertSchedule(schedule);
//                     total++;
//                     console.log(`Inserted schedule for loc ${loc.id} asset ${asset} (${total})`);
//                 } catch (err) {
//                     console.log(`Erro ao inserir schedule: ${err.message}`);
//                 }
//                 current = addHours(current, duration);
//                 if (total >= 200) break;
//             }
//             if (total >= 200) break;
//         }
//         if (total >= 200) break;
//     }
//     console.log(`Total schedules inseridos: ${total}`);
//     process.exit(0);
// }

// main();

require('dotenv').config();
const db = require('./src/db/main');

async function getAllUsers() {
    const users = await db.Users.selectAll();
    return users.map(u => u.id);
}

async function getAllLocations() {
    const locs = await db.Location.selectAll();
    return locs.map(l => ({ id: l.id, capacity: l.capacity }));
}

function randomUser(users) {
    return users[Math.floor(Math.random() * users.length)];
}

function randomAsset(capacity) {
    return Math.floor(Math.random() * capacity) + 1;
}

function addHours(date, h) {
    const d = new Date(date);
    d.setHours(d.getHours() + h);
    return d;
}

async function main() {
    const users = await getAllUsers();
    const locs = await getAllLocations();
    const startBase = new Date('2024-06-01T08:00:00');
    const duration = 2; // horas por schedule
    let total = 0;

    for (const loc of locs) {
        // Para cada asset de uma location, manter o controle dos horários já usados
        const assetSchedules = {};
        for (let i = 0; i < 50 && total < 200; i++) { // até 50 tentativas por location
            const asset = randomAsset(loc.capacity);
            if (!assetSchedules[asset]) assetSchedules[asset] = [];
            // Definir o horário inicial para o asset
            let current = startBase;
            // Encontrar o próximo horário disponível para esse asset
            while (assetSchedules[asset].some(s => 
                (current >= s.start && current < s.end) ||
                (addHours(current, duration) > s.start && addHours(current, duration) <= s.end)
            )) {
                current = addHours(current, duration);
            }
            const schedule = {
                locID: loc.id,
                userID: randomUser(users),
                asset: asset,
                startDaT: current.toISOString().slice(0, 19).replace('T', ' '),
                endDaT: addHours(current, duration).toISOString().slice(0, 19).replace('T', ' ')
            };
            try {
                await db.Schedules.insertSchedule(schedule);
                assetSchedules[asset].push({ start: new Date(current), end: addHours(current, duration) });
                total++;
                console.log(`Inserted schedule for loc ${loc.id} asset ${asset} (${total})`);
            } catch (err) {
                console.log(`Erro ao inserir schedule: ${err.message}`);
            }
            if (total >= 200) break;
        }
        if (total >= 200) break;
    }
    console.log(`Total schedules inseridos: ${total}`);
    process.exit(0);
}

main();