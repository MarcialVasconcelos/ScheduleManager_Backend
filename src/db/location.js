const {connect} = require('./base');
const statusDb = require('./status');

async function selectAll() {
    const conn = await connect();
    const [rows] = await conn.query('SELECT * FROM loc;');
    return rows;
}

async function getAllTypes() {
    const conn = await connect();
    const sql = 'SELECT DISTINCT type FROM loc;';
    const [rows] = await conn.query(sql);
    console.log(rows);
    return rows.map(row => row.type);
}

async function selectByID(id) {
    const conn = await connect();
    const sql = 'SELECT * FROM loc WHERE id=?;';
    const [rows] =  await conn.query(sql, id);
    return rows;
}

async function insertLoc(loc) {
    const conn = await connect();
    const sql = 'INSERT INTO loc(name, type, capacity) VALUES (?,?,?);';
    const values = [loc.name, loc.type, loc.capacity];
    const result = await conn.query(sql, values);
    
    const locId = result[0].insertId;
    for (let asset = 1; asset <= loc.capacity; asset++) {
        await statusDb.insertStatus({ locId, asset });
    }
    
    return result;
}

async function updateLoc(id, loc) {
    const conn = await connect();
    const sql = 'UPDATE loc SET name=?, type=?, capacity=? WHERE id=?;';
    const values = [loc.name, loc.type, loc.capacity, id];
    return await conn.query(sql, values);
}

async function deleteLoc(id) {
    await statusDb.deleteByLocID(id);
    
    const conn = await connect();
    const sql = 'DELETE FROM loc WHERE id=?;';
    return await conn.query(sql, [id]);
}

async function selectByType(type) {
    const conn = await connect();
    const sql = 'SELECT * FROM loc WHERE type=?;';
    const [rows] = await conn.query(sql, [type]);
    return rows;
}

module.exports = { selectAll, selectByID, insertLoc, updateLoc, deleteLoc, getAllTypes, selectByType }