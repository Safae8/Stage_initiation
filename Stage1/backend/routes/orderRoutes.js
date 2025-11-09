const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const authMiddleware = require('../middleware/auth');
const { check } = require('express-validator');
const Order = require('../models/Order'); 


// Middleware pour vérifier que l'utilisateur est authentifié (employé ou directeur)
const validateUser = (req, res, next) => {
  const allowedRoles = ['director', 'stock', 'designer', 'production', 'delivery', 'payment'];

  const userRole = req.user.position; // ✅


  console.log("🔐 Rôle utilisateur :", userRole); // pour vérifier dans le terminal

  if (!allowedRoles.includes(userRole)) {
    return res.status(403).json({
      success: false,
      error: 'Seuls les employés et directeurs peuvent créer des commandes'
    });
  }

  next();
};

// Règles de validation
const createOrderValidation = [
  check('nomCommande', 'Le nom de la commande est requis')
    .not().isEmpty()
    .trim()
    .escape()
    .isLength({ max: 100 }),
  
  check('articles', 'Au moins un article est requis')
    .isArray({ min: 1, max: 20 }),
  
  check('articles.*.nom', 'Le nom de l\'article est requis')
    .not().isEmpty()
    .trim()
    .escape()
    .isLength({ max: 50 }),
  
  check('articles.*.quantite', 'La quantité doit être un nombre positif entre 1 et 1000')
    .isInt({ min: 1, max: 10000 }),
  
  check('articles.*.couleur', 'La couleur ne doit pas dépasser 30 caractères')
    .optional()
    .trim()
    .escape()
    .isLength({ max: 30 }),
  
  check('articles.*.commentaire', 'Le commentaire ne doit pas dépasser 200 caractères')
    .optional()
    .trim()
    .escape()
    .isLength({ max: 2000 }),
  
  check('deadline', 'Une date de deadline valide est requise (format YYYY-MM-DD)')
    .isISO8601()
    .custom(value => {
      if (new Date(value) <= new Date()) {
        throw new Error('La deadline doit être dans le futur');
      }
      return true;
    }),
  
  check('priorite', 'Priorité invalide')
    .optional()
    .isIn(['basse', 'normale', 'urgente'])
];

// Route de création de commande
router.post(
  '/',
  authMiddleware,        // Vérifie que l'utilisateur est connecté
  validateUser,          // Vérifie que c'est un employé ou directeur
  createOrderValidation, // Valide les données d'entrée
  orderController.createOrder // Contrôleur principal
);

router.get(
  '/',
  authMiddleware,
  orderController.getAllOrders // à créer dans le contrôleur si pas encore fait
);


router.delete('/:id', authMiddleware, orderController.deleteOrder);



// Passe à l'étape suivante
router.patch('/:id/complete', authMiddleware, async (req, res) => {
  const order = await Order.findById(req.params.id);
  order.workflow[req.user.position].status = 'completed';
  order.currentStep = getNextStep(req.user.position); // Fonction à créer
  await order.save();
  res.json(order);
});

router.put('/:id/start', authMiddleware, orderController.startTask);
router.put('/:id/complete', authMiddleware, orderController.completeTask);

router.put(
  '/:id',
  authMiddleware,
  createOrderValidation, // Réutilisez les mêmes validations que pour la création
  orderController.updateOrder
);







module.exports = router;