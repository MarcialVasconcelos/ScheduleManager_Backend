const { connect } = require('./db/base');
const ratingsDb = require('./db/rating');
const { updateAvgRating } = require('./db/rating');

async function endExpiredSchedules() {
    const conn = await connect();

    const [schedules] = await conn.query(
        `SELECT * FROM schedules WHERE endDaT < DATE_SUB(NOW(), INTERVAL 1 DAY) AND (fulfilled = 0 OR fulfilled IS NULL) AND confirmed = 1;`
    );

    if (!schedules || schedules.length === 0) {
        console.log('Nenhum schedule expirado para encerrar.');
        return 0;
    }

    for (const sched of schedules) {
        try {
            const ratingValue = Number(sched.started) === 1 ? 1.0 : 2.0;

            await ratingsDb.insertRating({
                userID: sched.userID,
                scheduleID: sched.id,
                rating: ratingValue,
                type: 'auto'
            });
            await updateAvgRating(sched.userID);

            await conn.query('UPDATE schedules SET fulfilled = 1, fulfilled_on = ? WHERE id = ?;', [new Date(), sched.id]);

            console.log(`Schedule ${sched.id} encerrado automaticamente. Nota ${ratingValue} atribuída.`);
        } catch (err) {
            console.error(`Erro ao encerrar schedule ${sched.id}:`, err.message);
        }
    }

    return schedules.length;
}

module.exports = { endExpiredSchedules };
