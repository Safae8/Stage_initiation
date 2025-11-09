const mongoose = require('mongoose');

const articleSchema = new mongoose.Schema({
  nom: { type: String, required: true },
  quantite: { type: Number, required: true, min: 1 },
  couleur: { type: String },
  commentaire: { type: String }
}, { _id: false });

const workflowStepSchema = new mongoose.Schema({
  status: { 
    type: String, 
    enum: ['pending', 'inProgress', 'completed'], // Changé 'done' en 'completed'
    default: 'pending' 
  },
  startedAt: { type: Date },
  completedAt: { type: Date },
  handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  nomCommande: { type: String, required: true },
  description: { type: String }, // Ajouté pour correspondre au frontend
  articles: [articleSchema],
  deadline: {
    type: Date,
    required: [true, 'La deadline est obligatoire'],
    validate: {
      validator: function(value) {
        return value > Date.now();
      },
      message: 'La deadline doit être une date future'
    }
  },
  priorite: { 
    type: String, 
    enum: ['basse', 'normale', 'urgente'], 
    default: 'normale' 
  },
  workflow: {
    stock: workflowStepSchema,
    designer: workflowStepSchema,
    production: workflowStepSchema,
    delivery: workflowStepSchema, // Changé 'livraison' en 'delivery'
    payment: workflowStepSchema   // Changé 'paiement' en 'payment'
  },
  currentStep: { 
    type: String, 
    enum: ['stock', 'designer', 'production', 'delivery', 'payment', 'completed','overdue'], // Synchronisé
    default: 'stock' 
  },
  createdBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  createdByRole: {
    type: String,
    enum: ['director', 'stock', 'designer', 'production', 'delivery', 'payment'], // Synchronisé
    required: true
  }
}, { timestamps: true });

// Calcul de progression cohérent avec le frontend
orderSchema.virtual('progress').get(function() {
  const steps = ['stock', 'designer', 'production', 'delivery', 'payment'];
  const currentIndex = steps.indexOf(this.currentStep);
  if (currentIndex === -1) return 0;
  
  const stepStatus = this.workflow[this.currentStep]?.status;
  const baseProgress = (currentIndex / steps.length) * 100;
  const stepProgress = stepStatus === 'inProgress' ? 5 : 
                      stepStatus === 'completed' ? 20 : 0;
  
  return Math.min(baseProgress + stepProgress, 100);
});

// Ajoutez un middleware pre-save pour vérifier les deadlines
orderSchema.pre('save', function(next) {
  if (this.isModified('deadline') || this.isNew) {
    const now = new Date();
    if (new Date(this.deadline) < now && this.currentStep !== 'completed') {
      this.currentStep = 'overdue';
      // Désactive toutes les étapes en cours
      Object.keys(this.workflow).forEach(step => {
        if (this.workflow[step].status === 'inProgress') {
          this.workflow[step].status = 'pending';
        }
      });
    } else if (new Date(this.deadline) >= now && this.currentStep === 'overdue') {
      // Si la deadline est corrigée, reprendre le workflow
      this.currentStep = getCurrentActiveStep(this.workflow);
    }
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);