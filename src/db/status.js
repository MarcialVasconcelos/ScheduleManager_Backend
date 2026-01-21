const {connect} = require('./base');

async function selectAll() {
    const conn = await connect();
    const [rows] = await conn.query('SELECT * FROM status;');
    return rows;
}

async function selectByID(id) {
    const conn = await connect();
    const sql = 'SELECT * FROM status WHERE id=?;';
    const [rows] = await conn.query(sql, id);
    return rows;
}

async function selectByLocID(locId) {
    const conn = await connect();
    const sql = 'SELECT * FROM status WHERE locID=?;';
    const [rows] = await conn.query(sql, [locId]);
    return rows;
}

async function insertStatus(status) {
    const conn = await connect();
    const sql = 'INSERT INTO status(locID, asset) VALUES (?,?);';
    const values = [status.locId, status.asset];
    return await conn.query(sql, values);
}

async function updateStatus(id, status) {
    const conn = await connect();
    const sql = 'UPDATE status SET asset=?, status=? WHERE id=?;';
    const values = [status.asset, status.status, id];
    return await conn.query(sql, values);
}

async function deleteStatus(id) {
    const conn = await connect();
    const sql = 'DELETE FROM status WHERE id=?;';
    return await conn.query(sql, [id]);
}

async function deleteByLocID(locId) {
    const conn = await connect();
    const sql = 'DELETE FROM status WHERE locID=?;';
    return await conn.query(sql, [locId]);
}

module.exports = { selectAll, selectByID, selectByLocID, insertStatus, updateStatus, deleteStatus, deleteByLocID };
