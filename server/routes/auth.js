const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../database/db');
const router = express.Router();

// Inscription
router.post('/register', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email et mot de passe requis' });
    }

    // Vérifier si l'utilisateur existe déjà
    db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
      if (err) {
        return res.status(500).json({ message: 'Erreur serveur' });
      }

      if (user) {
        return res.status(400).json({ message: 'Cet email est déjà utilisé' });
      }

      // Hasher le mot de passe
      const hashedPassword = await bcrypt.hash(password, 10);

      // Créer l'utilisateur (gratuit pour tous)
      db.run(
        'INSERT INTO users (email, password, is_premium) VALUES (?, ?, 1)',
        [email, hashedPassword],
        function(err) {
          if (err) {
            return res.status(500).json({ message: 'Erreur lors de la création' });
          }

          const token = jwt.sign(
            { userId: this.lastID },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '30d' }
          );

          res.json({
            token,
            user: {
              id: this.lastID,
              email,
              is_premium: 1
            }
          });
        }
      );
    });
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Connexion
router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email et mot de passe requis' });
    }

    db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
      if (err) {
        return res.status(500).json({ message: 'Erreur serveur' });
      }

      if (!user) {
        return res.status(401).json({ message: 'Email ou mot de passe incorrect' });
      }

      const isValid = await bcrypt.compare(password, user.password);

      if (!isValid) {
        return res.status(401).json({ message: 'Email ou mot de passe incorrect' });
      }

      const token = jwt.sign(
        { userId: user.id },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: '30d' }
      );

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          is_premium: user.is_premium
        }
      });
    });
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Vérifier le token
router.get('/me', require('../middleware/auth'), (req, res) => {
  res.json({
    user: {
      id: req.user.id,
      email: req.user.email,
      is_premium: req.user.is_premium
    }
  });
});

module.exports = router;

