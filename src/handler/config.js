const { getConfig, updateConfig } = require('./../configManager');
const db = require('./../db/main');

class Config {
    static async onGet(req, res) {
        try {
            const config = await getConfig();
            res.status(200).send(config);
        } catch (error) {
            res.status(500).send({ message: 'Erro ao recuperar configuração: ' + error.message });
        }
    }

    static async onPost(req, res) {
        try {
            const userEmail = req.user?.id;
            
            if (!userEmail) {
                return res.status(401).send({ 
                    message: 'Token inválido ou expirado.' 
                });
            }

            const user = await db.Users.getByEmail(userEmail);
            
            if (!user || !user.admin) {
                return res.status(403).send({ 
                    message: 'Permissão negada. Apenas administradores podem modificar configurações.' 
                });
            }

            if (!req.body || Object.keys(req.body).length === 0) {
                return res.status(400).send({ 
                    message: 'Corpo da requisição não pode estar vazio.' 
                });
            }

            const updatedConfig = await updateConfig(req.body);
            
            res.status(200).send({ 
                message: 'Configuração atualizada com sucesso',
                config: updatedConfig
            });
        } catch (error) {
            res.status(500).send({ message: 'Erro ao atualizar configuração: ' + error.message });
        }
    }
}

module.exports = Config;
