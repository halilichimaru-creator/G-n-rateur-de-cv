const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

// Initialisation de la base de données
db.serialize(() => {
  // Table des utilisateurs
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    is_premium INTEGER DEFAULT 0,
    stripe_customer_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Table des documents (devis et factures)
  db.run(`CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    client_id INTEGER,
    type TEXT NOT NULL,
    document_number TEXT NOT NULL,
    template TEXT DEFAULT 'classic',
    client_name TEXT,
    client_email TEXT,
    client_address TEXT,
    items TEXT,
    total_amount REAL,
    tax_rate REAL DEFAULT 0,
    siret TEXT,
    vat_number TEXT,
    payment_terms TEXT,
    payment_deadline INTEGER,
    validity_date TEXT,
    notes TEXT,
    status TEXT DEFAULT 'draft',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (client_id) REFERENCES clients(id)
  )`);

  // Table des paiements
  db.run(`CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    stripe_payment_intent_id TEXT,
    amount REAL,
    status TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`);

  // Table des clients
  db.run(`CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    address TEXT,
    siret TEXT,
    preferences TEXT,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`);

  // Créer un utilisateur admin par défaut
  const bcrypt = require('bcryptjs');
  const adminPassword = bcrypt.hashSync('admin123', 10);
  db.run(`INSERT OR IGNORE INTO users (email, password, is_premium) 
    VALUES ('admin@admin.com', ?, 1)`, [adminPassword]);
  
  // Mettre tous les utilisateurs existants en premium (gratuit pour tous)
  db.run(`UPDATE users SET is_premium = 1 WHERE is_premium = 0`);

  console.log('✅ Base de données initialisée');
});

// Migration : Ajouter les nouvelles colonnes si elles n'existent pas
setTimeout(() => {
  db.all("PRAGMA table_info(documents)", [], (err, columns) => {
    if (err) {
      console.error('Erreur lors de la vérification des colonnes:', err);
      return;
    }
    
    const columnNames = columns.map(col => col.name);
    
    // Ajouter les colonnes manquantes
    if (!columnNames.includes('client_id')) {
      db.run(`ALTER TABLE documents ADD COLUMN client_id INTEGER`, (err) => {
        if (err && !err.message.includes('duplicate column')) {
          console.error('Erreur ajout client_id:', err);
        }
      });
    }
    if (!columnNames.includes('template')) {
      db.run(`ALTER TABLE documents ADD COLUMN template TEXT DEFAULT 'classic'`, (err) => {
        if (err && !err.message.includes('duplicate column')) {
          console.error('Erreur ajout template:', err);
        }
      });
    }
    if (!columnNames.includes('siret')) {
      db.run(`ALTER TABLE documents ADD COLUMN siret TEXT`, (err) => {
        if (err && !err.message.includes('duplicate column')) {
          console.error('Erreur ajout siret:', err);
        }
      });
    }
    if (!columnNames.includes('vat_number')) {
      db.run(`ALTER TABLE documents ADD COLUMN vat_number TEXT`, (err) => {
        if (err && !err.message.includes('duplicate column')) {
          console.error('Erreur ajout vat_number:', err);
        }
      });
    }
    if (!columnNames.includes('payment_terms')) {
      db.run(`ALTER TABLE documents ADD COLUMN payment_terms TEXT`, (err) => {
        if (err && !err.message.includes('duplicate column')) {
          console.error('Erreur ajout payment_terms:', err);
        }
      });
    }
    if (!columnNames.includes('payment_deadline')) {
      db.run(`ALTER TABLE documents ADD COLUMN payment_deadline INTEGER`, (err) => {
        if (err && !err.message.includes('duplicate column')) {
          console.error('Erreur ajout payment_deadline:', err);
        }
      });
    }
    if (!columnNames.includes('validity_date')) {
      db.run(`ALTER TABLE documents ADD COLUMN validity_date TEXT`, (err) => {
        if (err && !err.message.includes('duplicate column')) {
          console.error('Erreur ajout validity_date:', err);
        }
      });
    }
  });
}, 500);

module.exports = db;

