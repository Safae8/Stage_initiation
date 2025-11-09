const Order = require('../models/Order');
const HistoryLog = require('../models/HistoryLog');
const mongoose = require('mongoose');

exports.getStats = async (req, res) => {
  try {
    const now = new Date();

    // Toutes les commandes
    const allOrders = await Order.find();

    // Nombre total de commandes
    const totalOrders = allOrders.length;

    // Retards livraison
    // Retards livraison
const lateDeliveries = allOrders.filter(order => {
  const deadline = new Date(order.deadline);
  const now = new Date();
  
  // Cas 1: Livraison complétée après la deadline
  if (order.workflow.delivery?.completedAt) {
    return new Date(order.workflow.delivery.completedAt) > deadline;
  }
  
  // Cas 2: Livraison non complétée mais deadline dépassée
  if (order.workflow.delivery?.status === 'pending') {
    return now > deadline;
  }
  
  return false;
});

    // En cours vs terminées
    const inProgressOrders = allOrders.filter(o =>
      Object.values(o.workflow).some(step => step.status === 'pending')
    );
    const completedOrders = allOrders.filter(o =>
      Object.values(o.workflow).every(step => step.status === 'completed')
    );

    // Service le plus lent (version améliorée)
const stepDurations = {};
const steps = ['stock', 'designer', 'production', 'delivery', 'payment'];
const statsData = {}; // Pour stocker les données détaillées

for (const step of steps) {
  // Filtrer seulement les étapes COMPLÈTEMENT terminées
  const completedSteps = allOrders
    .map(order => order.workflow[step])
    .filter(s => s?.status === 'completed' && s.startedAt && s.completedAt);

  // Calculer les durées en heures
  const durationsHours = completedSteps.map(s => 
    (new Date(s.completedAt) - new Date(s.startedAt)) / (1000 * 60 * 60)
  );

  // Statistiques détaillées
  statsData[step] = {
    count: completedSteps.length,
    totalHours: durationsHours.reduce((a, b) => a + b, 0),
    avgHours: durationsHours.length 
      ? durationsHours.reduce((a, b) => a + b, 0) / durationsHours.length
      : 0,
    minHours: durationsHours.length ? Math.min(...durationsHours) : 0,
    maxHours: durationsHours.length ? Math.max(...durationsHours) : 0
  };

  stepDurations[step] = statsData[step].avgHours;
}

// Déterminer l'étape la plus lente (avec vérification du nombre d'échantillons)
const slowestStep = Object.entries(stepDurations)
  .filter(([_, avg]) => avg > 0) // Ignorer les étapes sans données
  .sort((a, b) => b[1] - a[1])[0]?.[0] || null;

// Log de vérification
console.log('Détails des durées:', JSON.stringify(statsData, null, 2));

    // Commandes supprimées + rôle le plus supprimant
    const history = await HistoryLog.find();
    const totalDeleted = history.length;

    const deleteByRole = {};
    history.forEach(log => {
      const role = log.deletedByRole || 'unknown';
      deleteByRole[role] = (deleteByRole[role] || 0) + 1;
    });

    const topDeleter = Object.entries(deleteByRole)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || null;


// 📅 Évolution des commandes par jour
const ordersByDay = {}; // Exemple : { '2025-07-28': 3, '2025-07-29': 5 }

allOrders.forEach(order => {
  const createdAt = new Date(order.createdAt);
  
  // 📌 Formater la date au format YYYY-MM-DD
  const dayKey = createdAt.toISOString().split('T')[0]; // '2025-07-29'
  
  // 🧮 Compter les commandes par jour
  ordersByDay[dayKey] = (ordersByDay[dayKey] || 0) + 1;
});


    res.json({
      totalOrders,
      lateDeliveries: lateDeliveries.length,
      inProgressOrders: inProgressOrders.length,
      completedOrders: completedOrders.length,
      totalDeleted,
      topDeleter,
      slowestStep,
      stepDurations,
      ordersByDay// facultatif : utile pour afficher les durées en tooltip
    });
  } catch (err) {
    console.error('Erreur stats :', err);
    res.status(500).json({ error: 'Erreur interne du serveur' });
  }
};
