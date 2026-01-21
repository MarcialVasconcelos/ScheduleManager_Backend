const db = require('./../db/main');
const bcrypt = require('bcrypt');

class Status {
    static async onGet(req, res) {
        const id = req.body?.id ?? req.query?.id ?? req.params?.id;
        if (id === undefined || id === null || id === "") {
            try {
                const status = await db.Status.selectAll();
                res.status(200).send(status);
            } catch (error) {
                res.status(500).send({ message: 'Error retrieving statuses: ' + error.message });
            }
        } else {
            try {
                const status = await db.Status.selectByID(id);
                res.status(200).send(status);
            } catch (error) {
                res.status(500).send({ message: 'Error retrieving status: ' + error.message });
            }
        }
    }

    static async onGetByID(req, res) {
        const id = req.body?.id ?? req.query?.id ?? req.params?.id;
        if (id === undefined || id === null || id === "") {
            return res.status(400).send({ message: 'ID parameter is required.' });
        }
        try {
            const status = await db.Status.selectByID(id);
            if (!status) {
                return res.status(404).send({ message: 'Status not found.' });
            }
            res.status(200).send(status);
        } catch (error) {
            console.error('Error retrieving status by ID:', id, error);
            res.status(500).send({ message: 'Error retrieving status by ID: ' + error.message });
        }
    }

    static async onGetByLocID(req, res) {
        const locId = req.body?.locId ?? req.query?.locId ?? req.params?.locId;
        if (locId === undefined || locId === null || locId === "") {
            return res.status(400).send({ message: 'LocId parameter is required.' });
        }
        try {
            const statuses = await db.Status.selectByLocID(locId);
            res.status(200).send(statuses);
        } catch (error) {
            console.error('Error retrieving statuses by locId:', locId, error);
            res.status(500).send({ message: 'Error retrieving statuses by locId: ' + error.message });
        }
    }

    static async onPost(req, res) {
        try {
            const status = await db.Status.insertStatus(req.body);
            res.status(201).send({ success: true, message: "Status Created", status });
        } catch (error) {
            res.status(500).send({ message: 'Error inserting status: ' + error.message });
        }
    }

    static async onPatch(req, res) {
        // console.log('Updating status with data:', req.body);
        try {
            await db.Status.updateStatus(req.body.id, req.body);
            res.status(201).json({ success: true, message: "Status Updated", status: req.body });
        } catch (error) {
            res.status(500).send({ message: 'Error updating status: ' + error.message });
        }
    }

    static async onPatchWithBasicAuth(req, res) {
        try {
            // Extrair credenciais do header Authorization
            const authHeader = req.headers['authorization'];
            if (!authHeader || !authHeader.startsWith('Basic ')) {
                return res.status(400).send({ message: 'Basic Auth credentials required in Authorization header' });
            }

            const base64Credentials = authHeader.slice(6);
            const credentials = Buffer.from(base64Credentials, 'base64').toString('utf8');
            const [email, password] = credentials.split(':');

            if (!email || !password) {
                return res.status(400).send({ message: 'Invalid Basic Auth format. Use email:password' });
            }

            const user = await db.Users.getByEmail(email);
            if (!user) {
                return res.status(401).send({ message: 'Invalid email or password' });
            }

            const passwordMatch = await bcrypt.compare(password, user.password);
            if (!passwordMatch) {
                return res.status(401).send({ message: 'Invalid email or password' });
            }

            await db.Status.updateStatus(req.body.id, req.body);
            res.status(201).json({ success: true, message: "Status Updated", status: req.body });
        } catch (error) {
            res.status(500).send({ message: 'Error updating status: ' + error.message });
        }
    }

    static async onDelete(req, res) {
        try {
            await db.Status.deleteStatus(req.body.id);
            res.status(200).send(`Status ${req.body.id} deleted`);
        } catch (error) {
            res.status(500).send({ message: 'Error deleting status: ' + error.message });
        }
    }
}

module.exports = Status;
