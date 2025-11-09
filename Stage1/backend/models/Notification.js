const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  message: { type: String, required: true },
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Qui reçoit
//   seenBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // utilisateurs qui ont vu
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },    // Qui a envoyé
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
  date: { 
        type: Date, 
        default: Date.now,
        index: { expires: '8w' } // Supprime après 8 semaines
    },
  isRead: { type: Boolean, default: false } 
});

module.exports = mongoose.model('Notification', notificationSchema);

 