const {connect} = require('./base');
const config = require('../config.json');

const BaseRating = config.BaseRating;
const BaseWeight = config.BaseWeight;

async function selectAll() {
    const conn = await connect();
    const [rows] = await conn.query('SELECT * FROM ratings;');
    return rows;
}

async function selectByID(id) {
    const conn = await connect();
    const sql = 'SELECT * FROM ratings WHERE id=?;';
    const [rows] = await conn.query(sql, id);
    return rows;
}

async function insertRating(rating) {
    const conn = await connect();
    const sql = 'INSERT INTO ratings(userID, scheduleID, rating, type, timestamp) VALUES (?,?,?,?,?);';
    const values = [rating.userID, rating.scheduleID, rating.rating, rating.type, new Date()];
    const result = await conn.query(sql, values);
    await updateAvgRating(rating.userID);
    return result;
}

async function updateRating(id, rating) {
    const conn = await connect();
    const sql = 'UPDATE ratings SET userID=?, scheduleID=?, rating=?, type=? WHERE id=?;';
    const values = [rating.userID, rating.scheduleID, rating.rating, rating.type, id];
    const result = await conn.query(sql, values);  
    await updateAvgRating(rating.userID); 
    return result;
}

async function deleteRating(id) {
    const conn = await connect();
    const [rows] = await conn.query('SELECT userID FROM ratings WHERE id=?;', [id]);
    const result = await conn.query('DELETE FROM ratings WHERE id=?;', [id]);
    if (rows.length > 0) {
        await updateAvgRating(rows[0].userID); 
    }
    return result;
}

async function updateAvgRating(userID) {
    const conn = await connect();

    const sql = `UPDATE users SET avgRating = 
        (${BaseRating} * ${BaseWeight} + (
            SELECT COALESCE(SUM(rating * COALESCE(weight, 1)), 0) FROM ratings WHERE userID = ?
        )) / 
        (${BaseWeight} + (
            SELECT COALESCE(SUM(COALESCE(weight, 1)), 0) FROM ratings WHERE userID = ?
        ))
        WHERE id=?;`;
    return await conn.query(sql, [userID, userID, userID]);
}

module.exports = { selectAll, selectByID, insertRating, updateRating, deleteRating, updateAvgRating };