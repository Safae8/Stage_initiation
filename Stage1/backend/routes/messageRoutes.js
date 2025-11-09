const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const Message = require('../models/Message');
const User = require('../models/User');
const { getIO, getConnectedUsers } = require('../socket');
const mongoose = require('mongoose');

// Envoyer un message
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { recipient, content } = req.body;
    console.log('📨 Nouveau message de', req.user.id, 'vers', recipient);

    // Vérifier si le destinataire existe
    const recipientUser = await User.findById(recipient);
    if (!recipientUser) {
      return res.status(404).json({ error: 'Destinataire non trouvé' });
    }

    // Créer et sauvegarder le message
    const message = new Message({
      sender: req.user.id,
      recipient,
      content
    });

    await message.save();

    // Récupérer le message complet
    const fullMessage = await Message.findById(message._id)
      .populate('sender', 'firstName lastName avatar')
      .populate('recipient', 'firstName lastName avatar');

    // Envoi du message en temps réel
    const io = getIO();
    const connectedUsers = getConnectedUsers();
    
    // S'assurer que les IDs sont formatés en string
    const senderIdString = req.user.id.toString().trim();
    const recipientIdString = recipient.toString().trim();

    const recipientSocketId = connectedUsers.get(recipientIdString);

    console.log("📌 Vérification envoi:");
    console.log(" senderId:", senderIdString);
    console.log(" recipientId:", recipientIdString);
    console.log(" Map connectedUsers:", Array.from(connectedUsers.entries()));

    if (recipientSocketId) {
      console.log(`📤 Envoi en temps réel à ${recipientSocketId}`);
      
      // ÉMISSION POUR LA NOTIFICATION TOAST
      io.to(recipientSocketId).emit('newMessageNotification', {
        senderId: senderIdString,
        senderName: `${req.user.firstName} ${req.user.lastName}`,
        content: content,
        messageId: message._id.toString(),
        timestamp: new Date()
      });
      
      // Émission pour l'interface de messagerie
      io.to(recipientSocketId).emit('newMessage', {
        ...fullMessage.toObject(),
        _id: fullMessage._id.toString(),
        sender: {
          ...fullMessage.sender.toObject(),
          _id: fullMessage.sender._id.toString()
        },
        recipient: {
          ...fullMessage.recipient.toObject(),
          _id: fullMessage.recipient._id.toString()
        }
      });
      
      // Émission pour mettre à jour le compteur de messages non lus
      io.to(recipientSocketId).emit('unreadCountUpdate', {
        unreadCount: await Message.countDocuments({
          recipient: recipientIdString,
          read: false,
          deletedFor: { $ne: recipientIdString }
        })
      });
    } else {
      console.log('❌ Destinataire non connecté:', recipientIdString);
    }

    res.status(201).json(fullMessage);
  } catch (error) {
    console.error('Erreur envoi message:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});
// Récupérer les conversations (version améliorée)
router.get('/conversations', authMiddleware, async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    
    const conversations = await Message.aggregate([
      {
        $match: {
          $or: [
            { sender: userId },
            { recipient: userId }
          ],
          deletedFor: { $ne: userId }
        }
      },
      {
        $sort: { createdAt: -1 }
      },
      {
        $group: {
          _id: {
            $cond: [
              { $eq: ['$sender', userId] },
              '$recipient',
              '$sender'
            ]
          },
          lastMessage: { $first: '$$ROOT' }, // Prendre le premier message (le plus récent) après tri
          unreadCount: {
            $sum: {
              $cond: [
                { $and: [
                  { $eq: ['$recipient', userId] },
                  { $eq: ['$read', false] }
                ]},
                1,
                0
              ]
            }
          }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      { $sort: { 'lastMessage.createdAt': -1 } }
    ]);
    
    res.json(conversations);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Récupérer les messages d'une conversation
router.get('/:userId', authMiddleware, async (req, res) => {
  try {
    const messages = await Message.find({
      $or: [
        { sender: req.user.id, recipient: req.params.userId },
        { sender: req.params.userId, recipient: req.user.id }
      ]
    })
    .sort({ createdAt: 1 })
    .populate('sender', 'firstName lastName avatar')
    .populate('recipient', 'firstName lastName avatar');

    res.json(messages);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Marquer un message comme lu
router.put('/:messageId/read', authMiddleware, async (req, res) => {
  try {
    const message = await Message.findByIdAndUpdate(
      req.params.messageId,
      { read: true, readAt: new Date() },
      { new: true }
    ).populate('sender', 'firstName lastName avatar');

    // Notifier l'expéditeur que son message a été lu
    const io = getIO();
    const connectedUsers = getConnectedUsers();
    const senderSocketId = connectedUsers.get(message.sender._id.toString());
    
    if (senderSocketId) {
      io.to(senderSocketId).emit('messageRead', {
        messageId: message._id.toString(),
        read: true
      });
    }

    // Mettre à jour le compteur de messages non lus pour le destinataire
    const recipientSocketId = connectedUsers.get(req.user.id.toString());
    if (recipientSocketId) {
      io.to(recipientSocketId).emit('unreadCountUpdate', {
        unreadCount: await Message.countDocuments({
          recipient: req.user.id,
          read: false,
          deletedFor: { $ne: req.user.id }
        })
      });
    }

    res.json(message);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Marquer toute une conversation comme lue
router.put('/conversation/:userId/read', authMiddleware, async (req, res) => {
  try {
    // Récupérer les messages avant la mise à jour pour connaître les expéditeurs
    const messagesToUpdate = await Message.find({
      $or: [
        { sender: req.params.userId, recipient: req.user.id },
        { sender: req.user.id, recipient: req.params.userId }
      ],
      read: false
    });

    // Marquer les messages comme lus
    await Message.updateMany(
      {
        $or: [
          { sender: req.params.userId, recipient: req.user.id },
          { sender: req.user.id, recipient: req.params.userId }
        ],
        read: false
      },
      { $set: { read: true, readAt: new Date() } }
    );

    // Notifier tous les clients concernés
    const io = getIO();
    const connectedUsers = getConnectedUsers();
    
    // Notifier l'utilisateur courant
    const currentUserSocketId = connectedUsers.get(req.user.id);
    if (currentUserSocketId) {
      io.to(currentUserSocketId).emit('conversationRead', {
        userId: req.params.userId,
        read: true
      });
      
      // Mettre à jour le compteur de messages non lus
      io.to(currentUserSocketId).emit('unreadCountUpdate', {
        unreadCount: await Message.countDocuments({
          recipient: req.user.id,
          read: false,
          deletedFor: { $ne: req.user.id }
        })
      });
    }

    // Notifier l'autre utilisateur de la conversation
    const otherUserSocketId = connectedUsers.get(req.params.userId);
    if (otherUserSocketId) {
      io.to(otherUserSocketId).emit('conversationRead', {
        userId: req.user.id,
        read: true
      });
    }
    
    res.status(200).json({ message: 'Conversation marquée comme lue' });
  } catch (error) {
    console.error('Erreur marquage conversation comme lue:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});
// Supprimer un message
// Supprimer un message
router.delete('/message/:messageId', authMiddleware, async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);
    
    if (!message) {
      return res.status(404).json({ error: 'Message non trouvé' });
    }

    // Vérifier que l'utilisateur est bien l'expéditeur ou le destinataire
    if (message.sender.toString() !== req.user.id && message.recipient.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Non autorisé' });
    }

    // Marquer le message comme supprimé
    await Message.findByIdAndUpdate(req.params.messageId, {
      $addToSet: { deletedFor: req.user.id }
    });

    // CORRECTION: Trouver le nouveau dernier message pour la conversation
    const otherUserId = message.sender.toString() === req.user.id 
      ? message.recipient.toString() 
      : message.sender.toString();

    const remainingMessages = await Message.find({
      $or: [
        { sender: req.user.id, recipient: otherUserId },
        { sender: otherUserId, recipient: req.user.id }
      ],
      deletedFor: { $ne: req.user.id }
    })
    .sort({ createdAt: -1 })
    .limit(1)
    .populate('sender', 'firstName lastName avatar')
    .populate('recipient', 'firstName lastName avatar');

    const newLastMessage = remainingMessages.length > 0 ? remainingMessages[0] : null;

    // Notifier les utilisateurs concernés
    const io = getIO();
    const connectedUsers = getConnectedUsers();
    
    const senderSocketId = connectedUsers.get(message.sender.toString());
    const recipientSocketId = connectedUsers.get(message.recipient.toString());

    // CORRECTION: Envoyer les informations pour mettre à jour la conversation
    if (senderSocketId) {
      io.to(senderSocketId).emit('messageDeleted', {
        messageId: message._id.toString(),
        deletedBy: req.user.id,
        conversationUserId: otherUserId, // ID de l'autre utilisateur
        newLastMessage: newLastMessage
      });
    }

    if (recipientSocketId) {
      io.to(recipientSocketId).emit('messageDeleted', {
        messageId: message._id.toString(),
        deletedBy: req.user.id,
        conversationUserId: otherUserId, // CORRECTION: Utiliser otherUserId ici aussi
        newLastMessage: newLastMessage
      });
      
      // Mettre à jour le compteur de messages non lus
      io.to(recipientSocketId).emit('unreadCountUpdate', {
        unreadCount: await Message.countDocuments({
          recipient: message.recipient.toString(),
          read: false,
          deletedFor: { $ne: message.recipient.toString() }
        })
      });
    }

    res.json({ 
      message: 'Message supprimé',
      newLastMessage: newLastMessage
    });
  } catch (error) {
    console.error('Erreur suppression message:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});
// Supprimer une conversation complète
router.delete('/conversation/:userId', authMiddleware, async (req, res) => {
  try {
    const otherUserId = req.params.userId;
    
    // Marquer tous les messages de la conversation comme supprimés pour cet utilisateur
    await Message.updateMany(
      {
        $or: [
          { sender: req.user.id, recipient: otherUserId },
          { sender: otherUserId, recipient: req.user.id }
        ]
      },
      {
        $addToSet: { deletedFor: req.user.id }
      }
    );

    // Notifier les utilisateurs concernés
    const io = getIO();
    const connectedUsers = getConnectedUsers();
    
    const otherUserSocketId = connectedUsers.get(otherUserId);
    if (otherUserSocketId) {
      io.to(otherUserSocketId).emit('conversationDeleted', {
        deletedBy: req.user.id,
        userId: req.user.id
      });
    }

    // Mettre à jour le compteur de messages non lus
    const currentUserSocketId = connectedUsers.get(req.user.id);
    if (currentUserSocketId) {
      io.to(currentUserSocketId).emit('unreadCountUpdate', {
        unreadCount: await Message.countDocuments({
          recipient: req.user.id,
          read: false,
          deletedFor: { $ne: req.user.id }
        })
      });
    }

    res.json({ message: 'Conversation supprimée' });
  } catch (error) {
    console.error('Erreur suppression conversation:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Compter les messages non lus
router.get('/unread/count', authMiddleware, async (req, res) => {
  try {
    const unreadCount = await Message.countDocuments({
      recipient: req.user.id,
      read: false,
      deletedFor: { $ne: req.user.id }
    });
    
    // Émettre immédiatement la mise à jour au client
    const io = getIO();
    const connectedUsers = getConnectedUsers();
    const userSocketId = connectedUsers.get(req.user.id.toString());
    
    if (userSocketId) {
      io.to(userSocketId).emit('unreadCountUpdate', { unreadCount });
    }
    
    res.json({ unreadCount });
  } catch (error) {
    console.error('Erreur comptage messages non lus:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// routes/messages.js

// ⬇️⬇️⬇️ REMPLACER CETTE ROUTE ⬇️⬇️⬇️
router.put('/conversations/mark-all-read', authMiddleware, async (req, res) => {
  try {
    console.log('📨 Marquer TOUS les messages comme lus pour:', req.user.id);
    
    // Marquer tous les messages non lus de l'utilisateur comme lus
    const result = await Message.updateMany(
      {
        recipient: req.user.id,
        read: false,
        deletedFor: { $ne: req.user.id }
      },
      { 
        $set: { 
          read: true, 
          readAt: new Date() 
        } 
      }
    );

    console.log('✅ Messages marqués comme lus:', result.modifiedCount);

    // Notifier l'utilisateur courant
    const io = getIO();
    const connectedUsers = getConnectedUsers();
    
    const currentUserSocketId = connectedUsers.get(req.user.id.toString());
    if (currentUserSocketId) {
      io.to(currentUserSocketId).emit('unreadCountUpdate', {
        unreadCount: 0
      });
    }

    res.status(200).json({ 
      message: 'Tous les messages marqués comme lus',
      updatedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('❌ Erreur marquage tous les messages comme lus:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});
// ⬆️⬆️⬆️ NOUVELLE ROUTE AVEC UN NOM DIFFÉRENT ⬆️⬆️⬆️

module.exports = router;