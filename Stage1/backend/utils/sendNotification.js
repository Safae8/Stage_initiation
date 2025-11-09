// backend/utils/sendNotification.js
const Notification = require('../models/Notification');
const User = require('../models/User');
const { getIO, getConnectedUsers } = require('../socket');

const sendNotification = async (message, senderId = null, orderId = null) => {
  try {
    // 1. Récupérer les destinataires (tous sauf l'expéditeur)
    const recipients = await User.find({ _id: { $ne: senderId } }).select('_id');
    if (recipients.length === 0) {
      console.log('Aucun destinataire trouvé pour la notification');
      return;
    }

    // 2. Préparer les notifications à sauvegarder
    const notificationsToSave = recipients.map(recipient => ({
      message,
      recipient: recipient._id,
      sender: senderId,
      order: orderId,
      date: new Date(),
      isRead: false
    }));

    // 3. Sauvegarder en base de données
    const savedNotifications = await Notification.insertMany(notificationsToSave);
    console.log(`📝 ${savedNotifications.length} notifications sauvegardées en DB`);

    // 4. Envoyer en temps réel via Socket.IO
    const io = getIO();
    const connectedUsers = getConnectedUsers();

    // Récupérer les notifications peuplées pour l'envoi
    const populatedNotifications = await Notification.populate(savedNotifications, [
      { path: 'sender', select: 'firstName lastName position' },
      { path: 'order', select: 'nomCommande' }
    ]);

    // 5. Envoyer à chaque utilisateur connecté
    let sentCount = 0;
    for (const notification of populatedNotifications) {
      const recipientId = notification.recipient.toString();
      const socketId = connectedUsers.get(recipientId);

      if (socketId) {
        try {
          // Formater les données pour le frontend
          const notificationData = {
            id: notification._id,
            message: notification.message,
            date: notification.date,
            isRead: notification.isRead,
            sender: notification.sender ? {
              name: `${notification.sender.firstName} ${notification.sender.lastName}`,
              role: notification.sender.position
            } : null,
            order: notification.order ? {
              id: notification.order._id,
              name: notification.order.nomCommande
            } : null
          };

          io.to(socketId).emit('newNotification', notificationData);
          sentCount++;
          console.log(`📤 Notification envoyée à ${recipientId} (socket: ${socketId})`);
        } catch (error) {
          console.error(`Erreur lors de l'envoi à ${recipientId}:`, error);
        }
      }
    }

    console.log(`✅ ${sentCount}/${recipients.length} notifications envoyées en temps réel`);

    // 6. Émettre l'événement de mise à jour des commandes
    io.emit('orderUpdated');

  } catch (error) {
    console.error("❌ Erreur critique dans sendNotification:", {
      message: error.message,
      stack: error.stack
    });
    throw error;
  }
};

module.exports = sendNotification;