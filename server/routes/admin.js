const express = require('express');
const db = require('../database/db');
const auth = require('../middleware/auth');
const router = express.Router();

// Middleware pour vérifier que c'est l'admin
const checkAdmin = (req, res, next) => {
  if (req.user.email !== 'admin@admin.com') {
    return res.status(403).json({ message: 'Accès admin requis' });
  }
  next();
};

// Obtenir toutes les statistiques
router.get('/stats', auth, checkAdmin, (req, res) => {
  db.all('SELECT COUNT(*) as total FROM users', [], (err, users) => {
    if (err) return res.status(500).json({ message: 'Erreur serveur' });
    
    db.all('SELECT COUNT(*) as total FROM documents', [], (err, docs) => {
      if (err) return res.status(500).json({ message: 'Erreur serveur' });
      
      db.all('SELECT COUNT(*) as total FROM users WHERE is_premium = 1', [], (err, premium) => {
        if (err) return res.status(500).json({ message: 'Erreur serveur' });
        
        db.all('SELECT SUM(amount) as total FROM payments WHERE status = "completed"', [], (err, revenue) => {
          if (err) return res.status(500).json({ message: 'Erreur serveur' });
          
          res.json({
            totalUsers: users[0].total,
            totalDocuments: docs[0].total,
            premiumUsers: premium[0].total,
            revenue: revenue[0].total || 0
          });
        });
      });
    });
  });
});

// Obtenir tous les utilisateurs
router.get('/users', auth, checkAdmin, (req, res) => {
  db.all('SELECT id, email, is_premium, created_at FROM users ORDER BY created_at DESC', [], (err, users) => {
    if (err) {
      return res.status(500).json({ message: 'Erreur serveur' });
    }
    res.json(users);
  });
});

// Donner l'accès premium à un utilisateur (pour tester)
router.post('/grant-premium/:userId', auth, checkAdmin, (req, res) => {
  const { userId } = req.params;
  
  db.run('UPDATE users SET is_premium = 1 WHERE id = ?', [userId], function(err) {
    if (err) {
      return res.status(500).json({ message: 'Erreur serveur' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }
    res.json({ message: 'Accès premium accordé' });
  });
});

// Retirer l'accès premium
router.post('/revoke-premium/:userId', auth, checkAdmin, (req, res) => {
  const { userId } = req.params;
  
  db.run('UPDATE users SET is_premium = 0 WHERE id = ?', [userId], function(err) {
    if (err) {
      return res.status(500).json({ message: 'Erreur serveur' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }
    res.json({ message: 'Accès premium retiré' });
  });
});

module.exports = router;

