const Order = require('../models/Order');
const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const sendNotification = require('../utils/sendNotification');
const HistoryLog = require('../models/HistoryLog');

exports.createOrder = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    if (!req.body.deadline) {
      return res.status(400).json({
        success: false,
        error: "Le champ 'deadline' est obligatoire"
      });
    }

    const deadlineDate = new Date(req.body.deadline);
    if (isNaN(deadlineDate.getTime())) {
      return res.status(400).json({
        success: false,
        error: "Format de date invalide (utilisez YYYY-MM-DD)"
      });
    }

    if (!req.body.articles || !Array.isArray(req.body.articles)) {
      return res.status(400).json({
        success: false,
        error: "La liste d'articles est invalide"
      });
    }

    const newOrder = new Order({
      nomCommande: req.body.nomCommande?.trim(),
      description: req.body.description?.trim(),
      articles: req.body.articles.map(article => ({
        nom: article.nom?.trim(),
        quantite: parseInt(article.quantite) || 1,
        couleur: article.couleur?.trim(),
        commentaire: article.commentaire?.trim()
      })),
      deadline: deadlineDate,
      priorite: req.body.priorite || 'normale',
      workflow: {
        stock: { status: 'pending' },
        designer: { status: 'pending' },
        production: { status: 'pending' },
        delivery: { status: 'pending' },
        payment: { status: 'pending' }
      },
      currentStep: 'stock',
      createdBy: req.user.id,
      createdByRole: req.user.position
    });

    await newOrder.validate();
    const savedOrder = await newOrder.save();

    // Notification de création avec référence à la commande
   await sendNotification(
  `Nouvelle commande "${savedOrder.nomCommande}" créée par ${req.user.firstName} (${req.user.position})`,
  req.user.id, // L'expéditeur (sera exclu des destinataires)
  savedOrder._id
);

    res.status(201).json({
      success: true,
      order: savedOrder
    });

  } catch (error) {
    console.error("Erreur détaillée:", {
      name: error.name,
      message: error.message,
      stack: error.stack,
      errors: error.errors
    });

    let errorMessage = "Erreur lors de la création";
    let statusCode = 500;

    if (error.name === 'ValidationError') {
      statusCode = 400;
      errorMessage = Object.values(error.errors)
        .map(err => err.message)
        .join(', ');
    }

    res.status(statusCode).json({
      success: false,
      error: errorMessage,
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

exports.getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('createdBy', 'firstName lastName email')
      .populate('workflow.stock.handledBy', 'firstName lastName')
      .populate('workflow.designer.handledBy', 'firstName lastName')
      .populate('workflow.production.handledBy', 'firstName lastName')
      .populate('workflow.delivery.handledBy', 'firstName lastName')
      .populate('workflow.payment.handledBy', 'firstName lastName');

    res.json(orders);
  } catch (error) {
    console.error('Erreur lors de la récupération des commandes:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};
exports.startTask = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Commande non trouvée' });
    }

     if (new Date(order.deadline) < new Date()) {
      return res.status(400).json({ 
        message: 'La deadline est dépassée. Modifiez la deadline pour commencer.' 
      });
    }

    const step = req.body.step;
    const validSteps = ['stock', 'designer', 'production', 'delivery', 'payment'];

    if (!step || !validSteps.includes(step)) {
      return res.status(400).json({ message: 'Étape invalide ou manquante' });
    }

    if (order.currentStep !== step) {
      return res.status(400).json({ message: `L'étape actuelle est "${order.currentStep}", pas "${step}"` });
    }

    // Vérifie que le sous-objet existe
    if (!order.workflow[step]) {
      return res.status(400).json({ message: `Étape "${step}" non définie dans le workflow` });
    }

    order.workflow[step].status = 'inProgress';
    order.workflow[step].startedAt = new Date();
    order.workflow[step].handledBy = req.user.id;

    await order.save();

    // Notification
    await sendNotification(
      `${req.user.firstName} a commencé l'étape "${step}" de la commande "${order.nomCommande}".`,
      req.user.id,
      order._id
    );

    res.status(200).json(order);
  } catch (error) {
    console.error('Erreur lors du démarrage de la tâche:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};
exports.completeTask = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Commande non trouvée' });
    }

     if (new Date(order.deadline) < new Date()) {
      return res.status(400).json({ 
        message: 'La deadline est dépassée. Modifiez la deadline pour terminer.' 
      });
    }

    const step = req.body.step;
    const validSteps = ['stock', 'designer', 'production', 'delivery', 'payment'];

    if (!step || !validSteps.includes(step)) {
      return res.status(400).json({ message: 'Étape invalide ou manquante' });
    }

    if (order.currentStep !== step) {
      return res.status(400).json({ message: `L'étape actuelle est "${order.currentStep}", pas "${step}"` });
    }

    if (!order.workflow[step]) {
      return res.status(400).json({ message: `Étape "${step}" non définie dans le workflow` });
    }

    order.workflow[step].status = 'completed';
    order.workflow[step].completedAt = new Date();

    const currentIndex = validSteps.indexOf(step);

    if (currentIndex < validSteps.length - 1) {
      order.currentStep = validSteps[currentIndex + 1];
    } else {
      order.currentStep = 'completed';
    }

    await order.save();

    await sendNotification(
      `${req.user.firstName} a terminé l'étape "${step}" de la commande "${order.nomCommande}".`,
      req.user.id,
      order._id
    );

    res.status(200).json(order);
  } catch (error) {
    console.error('Erreur lors de la complétion de la tâche:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};
exports.deleteOrder = async (req, res) => {
  try {
    const orderId = req.params.id;

    // On récupère la commande à supprimer
    const order = await Order.findById(orderId).populate('createdBy');
    if (!order) {
      return res.status(404).json({ message: "Commande non trouvée" });
    }

    // Enregistrer les informations de la commande supprimée dans l'historique
    await HistoryLog.create({
      action: 'delete',
      orderId: order._id,
      orderName: order.nomCommande,
      orderDescription: order.description,
      articles: order.articles,
      priorite: order.priorite,
      deadline: order.deadline,
      workflow: order.workflow,
      createdAt: order.createdAt,
      deletedBy: req.user._id,
      deletedByName: `${req.user.firstName} ${req.user.lastName}`,
      deletedByRole: req.user.position
    });

    // Supprimer la commande
    await Order.findByIdAndDelete(orderId);

    // Envoyer une notification aux autres utilisateurs
    await sendNotification(
      `La commande "${order.nomCommande}" a été supprimée par ${req.user.firstName}.`,
      req.user.id,
      order._id
    );

    res.status(200).json({ success: true, message: 'Commande supprimée avec succès' });
  } catch (error) {
    console.error('Erreur lors de la suppression de la commande :', error);
    res.status(500).json({ success: false, message: 'Erreur serveur lors de la suppression' });
  }
};


// controllers/orderController.js

exports.updateOrder = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const orderId = req.params.id;
    const userId = req.user.id;
    const userRole = req.user.position;

    // Vérifier si la commande existe
    const existingOrder = await Order.findById(orderId);
    if (!existingOrder) {
      return res.status(404).json({ message: 'Commande non trouvée' });
    }

    // Seul le créateur ou un directeur peut modifier la commande
    // if (existingOrder.createdBy.toString() !== userId && userRole !== 'director') {
    //   return res.status(403).json({ 
    //     message: 'Seul le créateur de la commande ou un directeur peut la modifier' 
    //   });
    // }

    // Préparer les données de mise à jour
    const updateData = {
      nomCommande: req.body.nomCommande?.trim(),
      description: req.body.description?.trim(),
      articles: req.body.articles.map(article => ({
        nom: article.nom?.trim(),
        quantite: parseInt(article.quantite) || 1,
        couleur: article.couleur?.trim(),
        commentaire: article.commentaire?.trim()
      })),
      deadline: new Date(req.body.deadline),
      priorite: req.body.priorite || 'normale',
    };

    // Si la deadline est modifiée et est dans le futur, réinitialiser le workflow si nécessaire
    if (new Date(req.body.deadline).getTime() !== existingOrder.deadline.getTime() && 
        new Date(req.body.deadline) > new Date()) {
      
      // Réinitialiser le workflow si la commande était marquée comme en retard
      if (existingOrder.currentStep === 'overdue') {
        updateData.currentStep = getCurrentActiveStep(existingOrder.workflow);
        updateData.workflow = resetOverdueWorkflow(existingOrder.workflow);
      }
    }

    // Mettre à jour la commande
    const updatedOrder = await Order.findByIdAndUpdate(
      orderId,
      updateData,
      { new: true, runValidators: true }
    ).populate('createdBy', 'firstName lastName');

    // Envoyer une notification
    await sendNotification(
      `La commande "${updatedOrder.nomCommande}" a été modifiée par ${req.user.firstName}.`,
      req.user.id,
      updatedOrder._id
    );

    // Enregistrer dans l'historique
    // await HistoryLog.create({
    //   action: 'update',
    //   orderId: updatedOrder._id,
    //   orderName: updatedOrder.nomCommande,
    //   modifiedBy: req.user._id,
    //   modifiedByName: `${req.user.firstName} ${req.user.lastName}`,
    //   modifiedByRole: req.user.position,
    //   changes: getChanges(existingOrder, updatedOrder)
    // });

    try {
  console.log('Mise à jour de la commande', {
    orderId: updatedOrder._id,
    modifiedBy: req.user.id,
    changes: getChanges(existingOrder, updatedOrder)
  });
  // Ne pas enregistrer dans HistoryLog pour le moment
} catch (e) {
  console.error("Could not save update log", e);
}

    res.status(200).json({
      success: true,
      order: updatedOrder
    });

  } catch (error) {
    console.error('Erreur lors de la mise à jour de la commande:', error);
    res.status(500).json({ 
      success: false,
      error: 'Erreur serveur lors de la mise à jour',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Fonctions utilitaires
function getCurrentActiveStep(workflow) {
  const steps = ['stock', 'designer', 'production', 'delivery', 'payment'];
  for (const step of steps) {
    if (workflow[step]?.status !== 'completed') {
      return step;
    }
  }
  return 'completed';
}

function resetOverdueWorkflow(workflow) {
  const steps = ['stock', 'designer', 'production', 'delivery', 'payment'];
  const newWorkflow = {};
  
  steps.forEach(step => {
    if (workflow[step]?.status === 'completed') {
      newWorkflow[step] = {
        ...workflow[step],
        status: 'completed' // Garder les étapes complétées
      };
    } else {
      newWorkflow[step] = {
        status: 'pending',
        startedAt: null,
        completedAt: null,
        handledBy: null
      };
    }
  });
  
  return newWorkflow;
}

function getChanges(oldOrder, newOrder) {
  const changes = {};
  
  if (oldOrder.nomCommande !== newOrder.nomCommande) {
    changes.nomCommande = { old: oldOrder.nomCommande, new: newOrder.nomCommande };
  }
  
  if (oldOrder.deadline.getTime() !== newOrder.deadline.getTime()) {
    changes.deadline = { 
      old: oldOrder.deadline.toISOString(), 
      new: newOrder.deadline.toISOString() 
    };
  }
  
  if (oldOrder.priorite !== newOrder.priorite) {
    changes.priorite = { old: oldOrder.priorite, new: newOrder.priorite };
  }
  
  // Comparaison des articles (simplifiée)
  if (JSON.stringify(oldOrder.articles) !== JSON.stringify(newOrder.articles)) {
    changes.articles = { modified: true };
  }
  
  return changes;
}


module.exports = exports;
