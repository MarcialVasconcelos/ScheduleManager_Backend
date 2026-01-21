const {connect} = require('./base');
const bcrypt = require('bcrypt');
const SALT_ROUNDS = 10;

async function selectAll() {
    const conn = await connect();
    const [rows] = await conn.query('SELECT * FROM users;');
    return rows;
}

async function selectByID(id) {
    const conn = await connect();
    const sql = 'SELECT * FROM users WHERE id=?;';
    const [rows] =  await conn.query(sql, id);
    return rows;
}

async function getByEmail(email) {   
    const conn = await connect();
    const sql = 'SELECT * FROM users WHERE email=?;';
    const [rows] = await conn.query(sql, [email]);
    if (rows.length === 0) {
        return false; 
        // throw new Error('User not found');
    }
    // console.log('User ID:', rows[0].id);
    return rows[0];
}

async function insertUser(user) {
    const conn = await connect();
    const hashedPassword = await bcrypt.hash(user.password, SALT_ROUNDS);
    const sql = 'INSERT INTO users(name, lastName, password, email, avgRating) VALUES (?,?,?,?,?);';
    const values = [user.name, user.lastName, hashedPassword, user.email, user.rating || 4.0];
    return await conn.query(sql, values);
}

async function updateUser(id, user) {
    const conn = await connect();
    
    const sqlSelect = 'SELECT * FROM users WHERE id=?;';
    const [rows] = await conn.query(sqlSelect, [id]);
    if (rows.length === 0) throw new Error('Usuário não encontrado');
    const current = rows[0];

    
    const name = user.name ?? current.name;
    const lastName = user.lastName ?? current.lastName;
    const email = user.email ?? current.email;
    const active = user.active ?? current.active;
    const admin = user.admin ?? current.admin;
    const avgRating = user.avgRating ?? current.avgRating;
    let password;
    if (user.password) {
        password = await bcrypt.hash(user.password, SALT_ROUNDS);
    } else {
        password = current.password;
    }

    const sql = 'UPDATE users SET name=?, lastName=?, password=?, email=?, active=?, admin=?, avgRating=? WHERE id=?;';
    const values = [name, lastName, password, email, active, admin, avgRating, id];
    return await conn.query(sql, values);
}

async function deleteUser(id) {
    const conn = await connect();
    const sql = 'DELETE FROM users WHERE id=?;';
    return await conn.query(sql, [id]);
}

async function authenticateUser(email, password) {
    const conn = await connect();
    const sql = 'SELECT password FROM users WHERE email=?;';
    const [rows] = await conn.query(sql, [email]);
    if (rows.length === 0) {
        return false;
        // throw new Error('User not found');
    }
    const isMatch = await bcrypt.compare(password, rows[0].password);
    return isMatch;
}

module.exports = { selectAll, selectByID, insertUser, updateUser, deleteUser, authenticateUser, getByEmail };