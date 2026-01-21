const db = require('./../db/main');
const jwt = require('jsonwebtoken');


class User {
    static async onGet(req, res) {
        const id = req.body?.id ?? req.query?.id ?? req.params?.id;
        if (id === undefined || id === null || id === "") {
            try {
                const users = await db.Users.selectAll();
                res.status(200).send(users);
            } catch (error) {
                res.status(500).send({ message: 'Error retrieving users' + error.message });
            }
        } else {
            try {
                const user = await db.Users.selectByID(id);
                res.status(200).send(user);
            } catch (error) {
                res.status(500).send({ message: 'Error retrieving users' + error.message });
            }
        }
    }

    static async onGetByID(req, res) {
        let id;
        try {
            id = req.body?.id ?? req.query?.id ?? req.params?.id;
        } catch (e) {
            return res.status(400).send({ message: 'ID is required' });
        }
        if (id === undefined || id === null || id === "") {
            return res.status(400).send({ message: 'ID is required' });
        }
        try {
            const user = await db.Users.selectByID(id);
            if (!user) {
                return res.status(404).send({ message: 'User not found' });
            }
            res.status(200).send(user);
        } catch (error) {
            res.status(500).send({ message: 'Error retrieving user: ' + error.message });
        }
    }

    static async onPost(req, res) {
        try {
            const existingUser = await db.Users.getByEmail(req.body.email);
            if (existingUser) { 
                return res.status(400).send({ message: 'User with this email already exists' });
            }

            const user = await db.Users.insertUser(req.body);
            res.status(201).json({ message: "User Created", user });
        } catch (error) {
            res.status(500).send({ message: 'Error inserting user: ' + error.message });
        }
    }

    static async onPatch(req, res) {
        try {
            const id = req.body?.id ?? req.query?.id ?? req.params?.id;
            if (id === undefined || id === null || id === "") {
                return res.status(400).send({ message: 'ID is required' });
            }

            const payload = {
                name: req.body.name,
                lastName: req.body.lastName,
                password: req.body.password,
                email: req.body.email,
                active: req.body.active === undefined ? undefined : (req.body.active ? 1 : 0),
                admin: req.body.admin === undefined ? undefined : (req.body.admin ? 1 : 0),
                avgRating: req.body.avgRating === undefined ? undefined : Number(req.body.avgRating)
            };

            await db.Users.updateUser(id, payload);
            res.status(200).send(`User ${id} updated`);
        } catch (error) {
            res.status(500).send({ message: 'Error updating user: ' + error.message });
        }
    }

    static async onDelete(req, res) {
        try {
            await db.Users.deleteUser(req.body.id);
            res.status(200).send(`User ${req.body.id} deleted`);
        } catch (error) {
            res.status(500).send({ message: 'Error deleting user' + error.message });
        }
    }

    static async login(req, res) {
        const { email, password } = req.body;
        const userData = await db.Users.getByEmail(email);
        console.log('User ID:', userData.id);
        if (!email || !password) {
            return res.status(400).send({ message: 'Email and password are required' });
        }

        try {
            
            if (!email || !(await db.Users.authenticateUser(email, password))) {
                return res.status(401).send({ message: 'Invalid email or password' });
            }

            const token = jwt.sign({ id: email }, process.env.authSecret, { expiresIn: '2h' });
            res.status(200).send({ token: token, user: userData.id, email: email , admin: userData.admin || 0, name: userData.name, lastName: userData.lastName });
        } catch (error) {
            console.error('Error logging in:', error);
            res.status(500).send({ message: 'Error logging in: ' + error.message });
        }
    }

    static async verifyToken(req, res, next) {
        const authHeader = req.headers['authorization'];
        
        if (!authHeader) {
            console.log(`[AUTH] No authorization header for ${req.method} ${req.path}`);
            return res.status(401).send({ message: 'Authorization header is required' });
        }

        const parts = authHeader.split(' ');
        if (parts.length !== 2 || parts[0] !== 'Bearer') {
            console.log(`[AUTH] Invalid header format for ${req.method} ${req.path}: "${authHeader}"`);
            return res.status(401).send({ message: 'Invalid authorization header format' });
        }

        const token = parts[1];
        if (!token || token === 'null') {
            console.log(`[AUTH] No token in header for ${req.method} ${req.path}`);
            return res.status(401).send({ message: 'Access token is required' });
        }

        try {
            const decoded = jwt.verify(token, process.env.authSecret);
            req.user = decoded;
            next();
        } catch (error) {
            console.error(`[AUTH] Token verification failed for ${req.method} ${req.path}:`, error.message);
            res.status(403).send({ message: 'Invalid or expired token' });
        }
    }
}

module.exports = User;