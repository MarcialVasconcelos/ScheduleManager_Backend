const express = require("express");
const router = require("./src/router");
const app = express();
const cors = require('cors');
app.use(cors());
require('dotenv').config();
const db = require('./src/db/main');


const { confirmSchedules, mqttStatusListener } = require('./src/queueResolver');
const { endExpiredSchedules } = require('./src/scheduleEnd');
const config = require('./src/config.json');
const loopTime = config.loopTime;

if (process.env.dev == 'true') {
    require('./devTest');
}

app.use(express.json())
app.use(router)
const port = process.env.API_port || 3000;
const url = `http://localhost:${port}`;

app.listen(port, '0.0.0.0', () => console.log(`Server is running at: ${url}`));


confirmSchedules().catch(e => console.error('Erro ao confirmar agendamentos:', e))
    .then(() => endExpiredSchedules().catch(e => console.error('Erro ao encerrar agendamentos:', e)));


setInterval(() => {
    confirmSchedules().catch(e => console.error('Erro ao confirmar agendamentos:', e))
        .then(() => endExpiredSchedules().catch(e => console.error('Erro ao encerrar agendamentos:', e)));
}, loopTime);

mqttStatusListener().catch(e => console.error('Erro ao iniciar MQTT listener:', e));

console.log('Try to connect to DB...');
db.Base.connect();