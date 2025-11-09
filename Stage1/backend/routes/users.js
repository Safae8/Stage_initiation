const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const User = require('../models/User');
const { getIO } = require('../socket'); // 🔑 import pour Socket.IO

// Récupérer uniquement les utilisateurs approuvés (sauf l'utilisateur connecté)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const users = await User.find(
      { 
        _id: { $ne: req.user.id },   // exclure l'utilisateur connecté
        isApproved: true             // seulement les approuvés par le directeur
      },
      'firstName lastName avatar isOnline position'
    );
    res.json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;
