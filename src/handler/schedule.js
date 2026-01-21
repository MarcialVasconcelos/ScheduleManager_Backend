const db = require('./../db/main');
const { handleCheckInOut } = require('./../queueResolver');

class Schedule {
    static async onGet(req, res) {
        const id = req.body.id ?? req.query.id ?? req.params.id;
        if (id === undefined || id === null || id === "") {
            try {
                const schedules = await db.Schedules.selectAll();
                res.status(200).send(schedules);
            } catch (error) {
                res.status(500).send({ message: 'Error retrieving schedules: ' + error.message });
            }
        } else {
            try {
                const schedule = await db.Schedules.selectByID(id);
                res.status(200).send(schedule);
            } catch (error) {
                res.status(500).send({ message: 'Error retrieving schedules: ' + error.message });
            }
        }
    }

    static async onGetByUserID(req, res) {
        const userID = req.body?.userID ?? req.query?.userID ?? req.params?.userID;
        console.log('Fetching schedules for user ID:', userID);
        if (userID === undefined || userID === null || userID === "") { 
            return res.status(400).send({ message: 'Parâmetro userID é obrigatório.' });
        }
        try {
            const schedules = await db.Schedules.selectByUser(userID);
            res.status(200).send(schedules);
        } catch (error) {
            console.error('Error retrieving schedules by user ID: ' + error.message);
            res.status(500).send({ message: 'Error retrieving schedules by user ID: ' + error.message });
        }
    }

    static async onPost(req, res) {
        try {
            const schedule = await db.Schedules.insertSchedule(req.body);
            res.status(201).json({ success: true, message: "Schedule Created", schedule });
        } catch (error) {
            console.error('Error inserting schedule: ' + error.message);
            res.status(500).send(error.message);
        }
    }

    static async onPatch(req, res) {

        const id = req.body.id ?? req.query.id ?? req.params.id;

        if (!id ) {
            return res.status(400).send({ message: 'Parâmetro id é obrigatório.' });
        }
        try {
            await db.Schedules.updateSchedule(id, req.body);
            res.status(200).send(`Schedule ${id} updated`);
        } catch (error) {
            console.error('Error updating schedule: ' + error.message);
            res.status(500).send({ message: 'Error updating schedule: ' + error.message });
        }
    }

    static async onDelete(req, res) {
        try {
            await db.Schedules.deleteSchedule(req.body.id);
            res.status(200).send(`Schedule ${req.body.id} deleted`);
        } catch (error) {
            res.status(500).send({ message: 'Error deleting schedule: ' + error.message });
        }
    }

    static async returnAvaliabilityArray(req, res) {
        const locID = req.body?.locID ?? req.query?.locID ?? req.params?.locID;
        const startDaT = req.body?.startDaT ?? req.query?.startDaT ?? req.params?.startDaT;
        const endDaT = req.body?.endDaT ?? req.query?.endDaT ?? req.params?.endDaT;

        if (!locID || !startDaT || !endDaT) {
            return res.status(400).send({ message: 'Parâmetros locID, startDaT e endDaT são obrigatórios.' });
        }
        console.log('Checking availability for location ID:', locID, 'from', startDaT, 'to', endDaT);
        try {
            const result = await db.Schedules.getAvaliabilityArray(locID, startDaT, endDaT);
            res.status(200).send(result);
        } catch (error) {
            console.error('Error checking availability:: ' + error.message);
            res.status(500).send({ message: 'Error checking availability: ' + error.message });
        }
    }

    static async onCheckInOut(req, res) {
        const userID = req.body?.userID ?? req.query?.userID ?? req.params?.userID;
        if (!userID) {
            return res.status(400).send({ message: 'Parâmetro userID é obrigatório.' });
        }
        try {
            const result = await handleCheckInOut(userID);
            res.status(200).send(result);
        } catch (error) {
            console.error('Error processing check-in/out: ' + error.message);
            res.status(500).send({ message: 'Error processing check-in/out: ' + error.message });
        }
    }
}

module.exports = Schedule;