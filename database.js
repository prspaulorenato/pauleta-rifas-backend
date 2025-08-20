// Importa o sqlite3 para manipulação do banco de dados
const sqlite3 = require('sqlite3').verbose();

// Cria e conecta ao nosso arquivo de banco de dados 'sorteio.db'
// Se o arquivo não existir, ele será criado.
const db = new sqlite3.Database('./sorteio.db', (err) => {
    if (err) {
        console.error('Erro ao conectar ao banco de dados:', err.message);
    } else {
        console.log('Conectado ao banco de dados SQLite.');
    }
});

// db.serialize garante que os comandos dentro dele sejam executados em ordem.
db.serialize(() => {
    // Cria a tabela de 'usuarios' se ela ainda não existir
    // A tabela terá colunas para id, nome, email e telefone
    db.run(`CREATE TABLE IF NOT EXISTS usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        telefone TEXT
    )`, (err) => {
        if (err) {
            console.error("Erro ao criar tabela 'usuarios':", err.message);
        } else {
            console.log("Tabela 'usuarios' pronta.");
        }
    });

    // Cria a tabela de 'numeros_comprados' se ela ainda não existir
    // A tabela armazena o número, o id do usuário que o comprou, e o status
    db.run(`CREATE TABLE IF NOT EXISTS numeros_comprados (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        numero INTEGER NOT NULL UNIQUE,
        usuario_id INTEGER,
        FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
    )`, (err) => {
        if (err) {
            console.error("Erro ao criar tabela 'numeros_comprados':", err.message);
        } else {
            console.log("Tabela 'numeros_comprados' pronta.");
        }
    });
});

// Exportamos o objeto 'db' para que possamos usá-lo em outros arquivos
module.exports = db;