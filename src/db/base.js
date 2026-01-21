async function connect() {
    if(global.connection && global.connection.state !== 'disconnected') return global.connection;
    
    const mysql = require('mysql2/promise');
    const connection = await mysql.createConnection({
        host: process.env.DB_host,
        user: process.env.DB_user,
        password: process.env.DB_password,
        database: process.env.DB_database,
        port: process.env.DB_port
    });
    console.log("Connected!");
    global.connection = connection;
    return connection;
}

module.exports = { connect };