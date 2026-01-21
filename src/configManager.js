const fs = require('fs');
const path = require('path');

const CONFIG_PATH = path.join(__dirname, 'config.json');

async function getConfig() {
    try {
        const data = fs.readFileSync(CONFIG_PATH, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Erro ao ler config.json:', error);
        throw new Error('Erro ao ler configuração');
    }
}

async function updateConfig(newConfig) {
    try {
        if (!newConfig || typeof newConfig !== 'object') {
            throw new Error('Configuração deve ser um objeto válido');
        }

        const currentConfig = await getConfig();
        const mergedConfig = { ...currentConfig, ...newConfig };

        fs.writeFileSync(CONFIG_PATH, JSON.stringify(mergedConfig, null, 2), 'utf8');
        
        console.log('Config.json atualizado com sucesso');
        return mergedConfig;
    } catch (error) {
        console.error('Erro ao atualizar config.json:', error);
        throw new Error('Erro ao atualizar configuração: ' + error.message);
    }
}

module.exports = { getConfig, updateConfig };
