const db = require('./../db/main');

class Location {
    static async onGet(req, res) {
        const id = req.body?.id ?? req.query?.id ?? req.params?.id;
        if (id === undefined || id === null || id === "") {
            try {
                const loc = await db.Location.selectAll();
                res.status(200).send(loc);
            } catch (error) {
                res.status(500).send({ message: 'Error retrieving locations: ' + error.message });
            }
        } else {
            try {
                const location = await db.Location.selectByID(id);
                res.status(200).send(location);
            } catch (error) {
                res.status(500).send({ message: 'Error retrieving locations: ' + error.message });
            }
        }
    }

    static async onGetByID(req, res) {
        const id = req.body?.id ?? req.query?.id ?? req.params?.id;
        if (id === undefined || id === null || id === "") {
            return res.status(400).send({ message: 'ID parameter is required.' });
        }
        try {
            const location = await db.Location.selectByID(id);
            if (!location) {
                return res.status(404).send({ message: 'Location not found.' });
            }
            res.status(200).send(location);
        } catch (error) {
            console.error('Error retrieving location by ID:', id, error);
            res.status(500).send({ message: 'Error retrieving location by ID: ' + error.message });
        }
    }

    static async onPost(req, res) {
        try {
            const loc = await db.Location.insertLoc(req.body);
            res.status(201).send( {success:  true, message: "Location Created", loc });
        } catch (error) {
            res.status(500).send({ message: 'Error inserting location: ' + error.message });
        }
    }

    static async onPatch(req, res) {
        try {
            await db.Location.updateLoc(req.body.id, req.body);
            res.status(201).json({ success: true,  message: "Location Updated", location: req.body });
        } catch (error) {
            res.status(500).send({ message: 'Error updating location: ' + error.message });
        }
    }

    static async onDelete(req, res) {
        try {
            await db.Location.deleteLoc(req.body.id);
            res.status(200).send(`Location ${req.body.id} deleted`);
        } catch (error) {
            res.status(500).send({ message: 'Error deleting location: ' + error.message });
        }
    }

    static async returnTypes(req, res) {
        try {
            const types = await db.Location.getAllTypes();
            res.status(200).send(types);
        } catch (error) {
            res.status(500).send({ message: 'Error retrieving location types: ' + error.message });
        }
    }

    static async onGetByType(req, res) {
        const type = req.body?.type ?? req.query?.type ?? req.params?.type;
        if (type === undefined || type === null || type === "") {
            return res.status(400).send({ message: 'Type parameter is required.' });
        }
        try {
            const locations = await db.Location.selectByType(type);
            res.status(200).send(locations);
        } catch (error) {
            console.error('Error retrieving locations by type:', req.body, error);
            res.status(500).send({ message: 'Error retrieving locations by type: ' + error.message });
        }
    }
}

module.exports = Location;
