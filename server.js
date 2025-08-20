// --- Importação dos Pacotes ---
const express = require('express'); // Para criar o servidor
const cors = require('cors');       // Para permitir a comunicação com o frontend
const db = require('./database.js'); // Nosso arquivo de configuração do banco de dados

// --- Configuração do Servidor ---
const app = express();
const PORT = 3000; // O servidor irá rodar na porta 3000

// --- Middlewares ---
// Habilita o CORS para que nosso frontend (que roda em outra porta) possa acessar esta API
app.use(cors());
// Habilita o servidor a entender dados enviados no formato JSON
app.use(express.json());

// --- Rotas da API (Endpoints) ---

// Rota para obter a lista de todos os compradores e seus números
app.get('/api/compradores', (req, res) => {
    const sql = `
        SELECT u.nome, nc.numero 
        FROM usuarios u
        JOIN numeros_comprados nc ON u.id = nc.usuario_id
        ORDER BY nc.numero`;
    
    db.all(sql, [], (err, rows) => {
        if (err) {
            res.status(500).json({ "error": err.message });
            return;
        }
        res.json({
            "message": "success",
            "data": rows
        });
    });
});

// Rota para cadastrar um novo comprador e seu número
app.post('/api/cadastrar', (req, res) => {
    // Extrai os dados enviados pelo frontend
    const { nome, email, telefone, numero } = req.body;

    // Validação simples dos dados recebidos
    if (!nome || !email || !numero) {
        return res.status(400).json({ "error": "Nome, email e número são obrigatórios." });
    }
    
    // 1. Primeiro, verifica se o número já foi comprado
    const sqlVerificaNumero = "SELECT id FROM numeros_comprados WHERE numero = ?";
    db.get(sqlVerificaNumero, [numero], (err, row) => {
        if (err) {
            return res.status(500).json({ "error": err.message });
        }
        if (row) {
            return res.status(400).json({ "error": "Este número já foi comprado. Tente outro." });
        }

        // 2. Se o número está livre, verifica se o usuário já existe (pelo email)
        const sqlVerificaUsuario = "SELECT id FROM usuarios WHERE email = ?";
        db.get(sqlVerificaUsuario, [email], (err, userRow) => {
            if (err) {
                return res.status(500).json({ "error": err.message });
            }

            if (userRow) {
                // Usuário já existe, então usa o ID dele para registrar o número
                const usuarioId = userRow.id;
                inserirNumero(usuarioId, numero, res);
            } else {
                // Usuário não existe, então cria um novo
                const sqlInsereUsuario = `INSERT INTO usuarios (nome, email, telefone) VALUES (?,?,?)`;
                db.run(sqlInsereUsuario, [nome, email, telefone], function(err) {
                    if (err) {
                        return res.status(500).json({ "error": err.message });
                    }
                    // 'this.lastID' nos dá o ID do usuário que acabamos de criar
                    const novoUsuarioId = this.lastID;
                    inserirNumero(novoUsuarioId, numero, res);
                });
            }
        });
    });
});

// Função auxiliar para inserir o número comprado, evitando repetição de código
function inserirNumero(usuarioId, numero, res) {
    const sqlInsereNumero = `INSERT INTO numeros_comprados (numero, usuario_id) VALUES (?,?)`;
    db.run(sqlInsereNumero, [numero, usuarioId], function(err) {
        if (err) {
            return res.status(500).json({ "error": err.message });
        }
        res.status(201).json({
            "message": "Cadastro realizado com sucesso!",
            "id": this.lastID
        });
    });
}

// Rota para realizar o sorteio
app.post('/api/sortear', (req, res) => {
    // Pega a quantidade de vencedores do corpo da requisição
    const { quantidadeVencedores } = req.body;

    // Busca todos os compradores (nome e número) no banco de dados
    const sql = `
        SELECT u.nome, nc.numero 
        FROM usuarios u 
        JOIN numeros_comprados nc ON u.id = nc.usuario_id`;

    db.all(sql, [], (err, rows) => {
        if (err) {
            res.status(500).json({ "error": err.message });
            return;
        }

        if (rows.length < quantidadeVencedores) {
            return res.status(400).json({ "error": "Não há compradores suficientes para este sorteio." });
        }

        // Lógica do sorteio
        const vencedores = [];
        const copiaCompradores = [...rows]; // Cria uma cópia para não modificar a original

        for (let i = 0; i < quantidadeVencedores; i++) {
            const indiceAleatorio = Math.floor(Math.random() * copiaCompradores.length);
            // Adiciona o vencedor sorteado à lista e o remove da cópia para não ser sorteado de novo
            vencedores.push(copiaCompradores.splice(indiceAleatorio, 1)[0]);
        }

        res.json({
            "message": "success",
            "data": vencedores
        });
    });
});

// --- Iniciar o Servidor ---
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}. Acesse em http://localhost:${PORT}`);
});