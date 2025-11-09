const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth'); 
const jwt = require('jsonwebtoken');

// Vérifie s'il y a déjà un directeur et si le rôle peut être sélectionné
router.get('/check-director', async (req, res) => {
  try {
    const director = await User.findOne({ position: 'director' });
    res.json({ 
      directorExists: !!director,
      canRegisterDirector: !director 
    });
  } catch (err) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Route pour inscription
// router.post('/signup', async (req, res) => {
//   try {
//     const { firstName, lastName, email, password, position } = req.body;

//     // Validation
//     if (!position) return res.status(400).json({ error: 'Le poste est obligatoire' });

//     // Vérification spéciale pour directeur
//     if (position === 'director') {
//       const directorExists = await User.exists({ position: 'director' });
//       if (directorExists) {
//         return res.status(400).json({ error: 'Un directeur existe déjà' });
//       }
//     }

//     // Création utilisateur
//     const user = new User({
//       firstName,
//       lastName,
//       email,
//       password: await bcrypt.hash(password, 12),
//       position,
//       isApproved: position === 'director' // Auto-approbation pour directeur
//     });

//     await user.save();

//     res.status(201).json({
//       message: position === 'director' 
//         ? 'Directeur inscrit avec succès' 
//         : 'Votre demande a été envoyée pour validation',
//       user: {
//         id: user._id,
//         isApproved: user.isApproved,
//         position: user.position
//       }
//     });

//   } catch (error) {
//     if (error.code === 11000) {
//       res.status(400).json({ error: 'Cet email est déjà utilisé' });
//     } else {
//       res.status(500).json({ error: 'Erreur serveur' });
//     }
//   }
// });

router.post('/signup', async (req, res) => {
  try {
    const { firstName, lastName, email, password, position } = req.body;

    // Validation basique
    if (!position) {
      return res.status(400).json({ 
        error: 'Sélectionnez un rôle' 
      });
    }

    // Vérification du directeur
    if (position === 'director') {
      const directorExists = await User.exists({ position: 'director' });
      if (directorExists) {
        return res.status(400).json({ 
          error: 'Un directeur existe déjà' 
        });
      }
    }

    // Création de l'utilisateur
    const user = new User({
      firstName,
      lastName,
      email,
      password: await bcrypt.hash(password, 12),
      position,
      isApproved: position === 'director'
    });

    await user.save();

    res.status(201).json({
      message: position === 'director' 
        ? 'Directeur inscrit avec succès' 
        : 'Demande envoyée pour validation'
    });

  } catch (error) {
    // Gestion améliorée des erreurs
    if (error.code === 11000) {
      res.status(409).json({  // ← Utilisez 409 au lieu de 400
        error: 'Un compte existe déjà avec cette adresse email' // ← Message attendu par le frontend
      });
    } else {
      console.error('Erreur inscription:', error);
      res.status(500).json({ 
        error: 'Erreur lors de l\'inscription' 
      });
    }
  }
});

// Route de connexion
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Validation des données
    if (!email || !password) {
      return res.status(400).json({ 
        success: false,
        error: 'Email et mot de passe requis' 
      });
    }

    // 2. Vérification utilisateur
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ 
        success: false,
        error: 'Identifiants incorrects' 
      });
    }

    // 3. Vérification mot de passe
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ 
        success: false,
        error: 'Identifiants incorrects' 
      });
    }

    // 4. Génération du token JWT
    const token = jwt.sign(
      { 
        id: user._id,
        position: user.position,
        firstName: user.firstName,  // Ajouté
        lastName: user.lastName     // Ajouté
 
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    // 5. Gestion spéciale directeur
    if (user.position === 'director' && !user.isApproved) {
      user.isApproved = true;
      await user.save();
    }

    // 6. Vérification approbation employé
    if (user.position !== 'director' && !user.isApproved) {
      return res.status(403).json({
        success: false,
        error: 'Compte en attente de validation par le directeur'
      });
    }

    // 7. Réponse succès
    res.json({
      success: true,
      message: 'Connexion réussie',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        position: user.position,
        isApproved: user.isApproved
      },
      token
    });

  } catch (error) {
    console.error('Erreur connexion:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur serveur',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.put('/change-password', authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id; // Récupéré depuis le middleware

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ 
        success: false,
        error: "Tous les champs sont requis" 
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ 
        success: false,
        error: "Utilisateur non trouvé" 
      });
    }
    
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ 
        success: false,
        error: "Mot de passe actuel incorrect" 
      });
    }
    
    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();
    
    res.json({ 
      success: true,
      message: "Mot de passe changé avec succès",
      user: {
        id: user._id,
        email: user.email
      }
    });
    
  } catch (error) {
    console.error('Erreur:', error);
    res.status(500).json({ 
      success: false,
      error: "Erreur serveur" 
    });
  }
});


module.exports = router;