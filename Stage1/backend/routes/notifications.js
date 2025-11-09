const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Notification = require('../models/Notification');

// Récupérer  notifications avec `isRead` pour l'utilisateur connecté
router.get('/', auth, async (req, res) => {
  try {
    // Récupérer seulement les notifications destinées à l'utilisateur connecté
    const notifications = await Notification.find({ recipient: req.user.id })
      .sort({ date: -1 })
      // .limit(20)
      .populate('sender', 'firstName lastName position')
      .populate('order');

    const formatted = notifications.map(n => ({
      id: n._id,
      message: n.message,
      date: n.date,
      sender: n.sender ? {
        name: `${n.sender.firstName} ${n.sender.lastName}`,
        role: n.sender.position
      } : null,
      order: n.order,
      isRead: n.isRead
    }));

    res.json(formatted);
  } catch (err) {
    console.error('Erreur lors du chargement des notifications :', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});


// Route pour supprimer toutes les notifications de l'utilisateur connecté
// Route pour supprimer toutes les notifications de l'utilisateur connecté
router.delete('/clear-all', auth, async (req, res) => {
  try {
    // Supprime seulement les notifications de l'utilisateur connecté
    const result = await Notification.deleteMany({ recipient: req.user.id });
    
    res.status(200).json({ 
      message: 'Toutes vos notifications ont été supprimées.',
      deletedCount: result.deletedCount
    });
  } catch (err) {
    console.error('Erreur lors de la suppression des notifications:', err);
    res.status(500).json({ error: 'Erreur lors de la suppression des notifications.' });
  }
}); 

router.post('/mark-as-read/:id', auth, async (req, res) => {
  try {
    await Notification.updateOne(
      {
        _id: req.params.id,
        recipient: req.user.id // Vérifier que c'est bien le destinataire
      },
      { $set: { isRead: true } }
    );
    res.json({ success: true });
  } catch (err) {
    console.error('Erreur dans mark-as-read:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.get('/all', auth, async (req, res) => {
  try {
    const notifications = await Notification.find({ 
      recipient: req.user.id // Seulement les notifications pour l'utilisateur connecté
    })
    .sort({ date: -1 })
    .populate('sender', 'firstName lastName position') // Peuplez le sender
    .populate('order', 'nomCommande'); // Peuplez l'order si nécessaire

    res.json(notifications.map(n => ({
      id: n._id,
      message: n.message,
      date: n.date,
      isRead: n.isRead,
      sender: n.sender ? {
        name: `${n.sender.firstName} ${n.sender.lastName}`,
        role: n.sender.position
      } : null,
      order: n.order ? {
        id: n.order._id,
        name: n.order.nomCommande
      } : null
    })));
  } catch (err) {
    console.error('Erreur récupération notifications:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

router.get('/:id/details', auth, async (req, res) => {
  try {
    const notif = await Notification.findOne({
      _id: req.params.id,
      recipient: req.user.id
    })
    .populate('sender', 'firstName lastName position')
    .populate({
      path: 'order',
      populate: {
        path: 'createdBy',
        select: 'firstName lastName' // Peuplez aussi createdBy de l'order
      }
    });

    if (!notif) {
      return res.status(404).json({ message: 'Notification non trouvée' });
    }

    res.json({
      id: notif._id,
      message: notif.message,
      date: notif.date,
      isRead: notif.isRead,
      sender: notif.sender,
      order: notif.order
    });
  } catch (err) {
    console.error('Erreur détaillée:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// ⚠️ Supprime toutes les notifications


// router.delete('/clear-all', async (req, res) => {
//   try {
//     await Notification.deleteMany({}); // Vide la collection
//     res.status(200).json({ message: 'Toutes les notifications ont été supprimées.' });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ error: 'Erreur lors de la suppression des notifications.' });
//   }
// });

// Supprimer une notification spécifique
router.delete('/:id', auth, async (req, res) => {
  try {
    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      recipient: req.user.id // Sécurité: vérifier que l'utilisateur est bien le destinataire
    });

    if (!notification) {
      return res.status(404).json({ message: 'Notification non trouvée' });
    }

    res.json({ success: true });
  } catch (err) {
    console.error('Erreur lors de la suppression:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});


// router.delete('/clear-all', async (req, res) => {
//   try {
//     await Notification.deleteMany({}); // Vide la collection
//     res.status(200).json({ message: 'Toutes les notifications ont été supprimées.' });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ error: 'Erreur lors de la suppression des notifications.' });
//   }
// });





module.exports = router;
