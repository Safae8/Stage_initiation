const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();
const cron = require('node-cron');
const { cleanOldHistory } = require('./controllers/historyController');

const { initSocket } = require('./socket'); // 👉 import de la logique socket
const app = express();
const server = http.createServer(app);

const io = initSocket(server); // 👉 init socket.io
const statsRoutes = require('./routes/stats');


const messageRoutes = require('./routes/messageRoutes');


// Middleware
app.use(express.json());
app.use(cors({
  origin: 'http://localhost:3000',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/history', require('./routes/history'));
app.use('/api/stats', require('./routes/stats'));
app.use('/api/messages', messageRoutes);
app.use('/api/users', require('./routes/users'));

// MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log("✅ Connecté à MongoDB"))
  .catch(err => console.error(err));

// Test route
app.get('/api', (req, res) => {
  res.json({ message: "Backend connecté avec succès !" });
});

cron.schedule('0 0 * * *', () => {
  console.log('Lancement du nettoyage des historiques...');
  cleanOldHistory();
});

// Lancer le serveur
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`🚀 Serveur sur le port ${PORT}`));

// Exporter io si besoin dans d'autres fichiers
module.exports = { io };