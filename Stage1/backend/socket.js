// socket.js
const { Server } = require('socket.io');
const Message = require('./models/Message'); // ⬅️ IMPORTANT: Ajouter cette ligne

// Map pour stocker les utilisateurs connectés
// Format : { userIdString => socketId }
const connectedUsers = new Map();
let io = null;

/**
 * Initialise Socket.IO
 * @param {Server} server - Serveur HTTP
 */
function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: 'http://localhost:3000',
      credentials: true,
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    // Récupération de l'userId depuis l'auth envoyée par le client
    console.log("🔌 Nouvelle connexion:", socket.id, "auth:", socket.handshake.auth);
    let userId = socket.handshake.auth.userId;

    if (!userId) {
      console.warn('⚠ Connexion socket sans userId, socket ignorée.');
      return;
    }

    // Normalisation de l'ID en string propre
    const formattedUserId = userId.toString().trim();
    socket.userId = formattedUserId; // ⬅️ IMPORTANT: Stocker l'userId sur la socket

    console.log(`✅ CONNEXION - UserId: ${formattedUserId}, SocketId: ${socket.id}`);

    // Si l'utilisateur est déjà connecté, remplacer l'ancien socketId
    const existingSocketId = connectedUsers.get(formattedUserId);
    if (existingSocketId) {
      console.log(`🔄 Utilisateur ${formattedUserId} déjà connecté, remplacement de ${existingSocketId}`);
    }

    // Stocker l'utilisateur dans la Map
    connectedUsers.set(formattedUserId, socket.id);
    console.log('👥 Utilisateurs connectés:', Array.from(connectedUsers.entries()));

    // ⬇️⬇️⬇️ AJOUTER ICI L'ÉVÉNEMENT updateUnreadCount ⬇️⬇️⬇️
    socket.on('updateUnreadCount', async () => {
      try {
        console.log('🔄 Demande de mise à jour du compteur pour:', socket.userId);
        
        if (!socket.userId) {
          console.warn('❌ Impossible de mettre à jour le compteur: userId manquant');
          return;
        }

        const unreadCount = await Message.countDocuments({
          recipient: socket.userId,
          read: false,
          deletedFor: { $ne: socket.userId }
        });

        console.log(`📊 Nouveau compteur pour ${socket.userId}: ${unreadCount} messages non lus`);
        
        // Émettre la mise à jour uniquement à cet utilisateur
        socket.emit('unreadCountUpdate', { unreadCount });
      } catch (error) {
        console.error('❌ Erreur mise à jour compteur:', error);
      }
    });
    // ⬆️⬆️⬆️ FIN DE L'AJOUT ⬆️⬆️⬆️

    /**
     * Gestion de la déconnexion
     */
    socket.on('disconnect', (reason) => {
      console.log(`❌ DÉCONNEXION - Socket: ${socket.id}, Raison: ${reason}`);

      // Ne supprimer que si ce n'est pas une déconnexion temporaire
      if (reason !== 'client namespace disconnect') {
        for (let [id, sockId] of connectedUsers.entries()) {
          if (sockId === socket.id) {
            connectedUsers.delete(id);
            console.log(`🗑️ Utilisateur ${id} supprimé de la Map`);
            break;
          }
        }
      } else {
        console.log('🔁 Déconnexion temporaire (namespace), utilisateur conservé');
      }

      console.log('👥 Utilisateurs restants:', Array.from(connectedUsers.entries()));
    });

    /**
     * Gestion des erreurs
     */
    socket.on('error', (error) => {
      console.error('❌ Erreur Socket:', error);
    });
  });
}

/**
 * Retourne l'instance de Socket.IO
 */
function getIO() {
  if (!io) {
    throw new Error("❌ Socket.io non initialisé. Appelle d'abord initSocket(server)");
  }
  return io;
}

/**
 * Retourne la Map des utilisateurs connectés
 */
function getConnectedUsers() {
  return connectedUsers;
}

module.exports = {
  initSocket,
  getIO,
  getConnectedUsers,
};