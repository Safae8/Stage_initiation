// const mongoose = require('mongoose');

// const userSchema = new mongoose.Schema({
//   firstName: String,
//   lastName: String,
//   email: { type: String, unique: true },
//   password: String,
//   position: { type: String, enum: ['director', 'stock', 'designer', 'production', 'delivery', 'payment'] },
//   isApproved: { type: Boolean, default: false }
// });

// module.exports = mongoose.model('User', userSchema);

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  firstName: String,
  lastName: String,
  email: { type: String, required: true, unique: true },
  password: String,
  position: String,
  isApproved: { 
    type: Boolean, 
    default: function() {
      return this.position === 'director'; // Auto-approbation si directeur
    } 
  },
 
});

module.exports = mongoose.model('User', userSchema);
