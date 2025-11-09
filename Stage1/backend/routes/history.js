const express = require('express');
const router = express.Router();
const HistoryLog = require('../models/HistoryLog');
const auth = require('../middleware/auth');
const { cleanOldHistory } = require('../controllers/historyController');

// Nouvelle route pour tester manuellement le nettoyage
router.get('/cleanup', auth, async (req, res) => {
  try {
    await cleanOldHistory();
    const remaining = await HistoryLog.countDocuments();
    res.json({ 
      success: true,
      message: `Nettoyage effectué. ${remaining} historiques restants.`
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Route existante (optimisée)
router.get('/', auth, async (req, res) => {
  try {
    // Nettoie automatiquement avant de répondre
    await cleanOldHistory(); 
    const logs = await HistoryLog.find({ action: 'delete' })
      .sort({ deletedAt: -1 })
        .limit(1400); // Limite pour les performances
    res.json(logs);
  } catch (err) {
    res.status(500).json({ 
      error: 'Erreur lors du chargement',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
});

// // routes/history.js
// router.get('/filtered', auth, async (req, res) => {
//   try {
//     const { priority, status, deletedBy, dateRange, search } = req.query;
//     let query = { action: 'delete' };

//     // Filtre par priorité
//     if (priority) {
//       query.priorite = priority;
//     }

//     // Filtre par statut de workflow
//     if (status) {
//       query['workflow.$'] = { $elemMatch: { status } };
//     }

//     // Filtre par rôle
//     if (deletedBy) {
//       query.deletedByRole = deletedBy;
//     }

//     // Filtre par période
//     if (dateRange) {
//       const date = new Date();
//       if (dateRange === '7days') date.setDate(date.getDate() - 7);
//       if (dateRange === '30days') date.setDate(date.getDate() - 30);
//       if (dateRange === '90days') date.setDate(date.getDate() - 90);
      
//       query.deletedAt = { $gte: date };
//     }

//     // Filtre par recherche textuelle
//     if (search) {
//       query.$or = [
//         { orderName: { $regex: search, $options: 'i' } },
//         { 'articles.nom': { $regex: search, $options: 'i' } }
//       ];
//     }

//     const logs = await HistoryLog.find(query)
//       .sort({ deletedAt: -1 })
//       .limit(1000);

//     res.json(logs);
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// });

module.exports = router;