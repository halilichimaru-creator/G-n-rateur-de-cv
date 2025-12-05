const express = require('express');
const db = require('../database/db');
const auth = require('../middleware/auth');
const router = express.Router();

// Obtenir tous les clients de l'utilisateur
router.get('/', auth, (req, res) => {
  db.all(
    'SELECT * FROM clients WHERE user_id = ? ORDER BY name ASC',
    [req.user.id],
    (err, clients) => {
      if (err) {
        return res.status(500).json({ message: 'Erreur serveur' });
      }
      res.json(clients.map(client => ({
        ...client,
        preferences: JSON.parse(client.preferences || '{}')
      })));
    }
  );
});

// Obtenir un client spécifique
router.get('/:id', auth, (req, res) => {
  const { id } = req.params;
  
  db.get(
    'SELECT * FROM clients WHERE id = ? AND user_id = ?',
    [id, req.user.id],
    (err, client) => {
      if (err) {
        return res.status(500).json({ message: 'Erreur serveur' });
      }
      if (!client) {
        return res.status(404).json({ message: 'Client non trouvé' });
      }
      res.json({
        ...client,
        preferences: JSON.parse(client.preferences || '{}')
      });
    }
  );
});

// Créer un nouveau client
router.post('/', auth, (req, res) => {
  const {
    name,
    email,
    phone,
    address,
    siret,
    preferences,
    notes
  } = req.body;

  const preferencesJson = JSON.stringify(preferences || {});

  db.run(
    `INSERT INTO clients (user_id, name, email, phone, address, siret, preferences, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [req.user.id, name, email, phone, address, siret, preferencesJson, notes],
    function(err) {
      if (err) {
        return res.status(500).json({ message: 'Erreur lors de la création' });
      }
      res.json({
        id: this.lastID,
        message: 'Client créé avec succès'
      });
    }
  );
});

// Mettre à jour un client
router.put('/:id', auth, (req, res) => {
  const { id } = req.params;
  const {
    name,
    email,
    phone,
    address,
    siret,
    preferences,
    notes
  } = req.body;

  const preferencesJson = JSON.stringify(preferences || {});

  db.run(
    `UPDATE clients SET
    name = ?, email = ?, phone = ?, address = ?, siret = ?,
    preferences = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ? AND user_id = ?`,
    [name, email, phone, address, siret, preferencesJson, notes, id, req.user.id],
    function(err) {
      if (err) {
        return res.status(500).json({ message: 'Erreur lors de la mise à jour' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ message: 'Client non trouvé' });
      }
      res.json({ message: 'Client mis à jour avec succès' });
    }
  );
});

// Supprimer un client
router.delete('/:id', auth, (req, res) => {
  const { id } = req.params;

  db.run(
    'DELETE FROM clients WHERE id = ? AND user_id = ?',
    [id, req.user.id],
    function(err) {
      if (err) {
        return res.status(500).json({ message: 'Erreur serveur' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ message: 'Client non trouvé' });
      }
      res.json({ message: 'Client supprimé avec succès' });
    }
  );
});

// Obtenir l'historique des documents d'un client
router.get('/:id/documents', auth, (req, res) => {
  const { id } = req.params;

  db.all(
    `SELECT * FROM documents WHERE client_id = ? AND user_id = ? ORDER BY created_at DESC`,
    [id, req.user.id],
    (err, documents) => {
      if (err) {
        return res.status(500).json({ message: 'Erreur serveur' });
      }
      res.json(documents.map(doc => ({
        ...doc,
        items: JSON.parse(doc.items || '[]')
      })));
    }
  );
});

module.exports = router;

