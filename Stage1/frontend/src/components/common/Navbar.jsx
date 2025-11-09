// src/components/Navbar.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlus,
  faBell,
  faUserTie,
  faCircle,
  faSearch,
  faEnvelope,
  faTrash,
  faTrashAlt,
  faTimes
} from '@fortawesome/free-solid-svg-icons';
import axios from 'axios';
import './Navbar.css';
import NotificationDetailsModal from './NotificationDetailsModal';
import { useNavigate } from 'react-router-dom';
import { useSocketContext, useSocketEvent } from '../../contexts/SocketContext';
import logo from '../assets/logo.png';

function Navbar({ onNewOrder, user = {}, onSearch = () => {}, onLogoClick }) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [allNotifications, setAllNotifications] = useState([]);
  const [totalNotificationsCount, setTotalNotificationsCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedNotificationId, setSelectedNotificationId] = useState(null);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [isPulsing, setIsPulsing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const navigate = useNavigate();

  const { socket, isConnected } = useSocketContext();
  const localUser = JSON.parse(localStorage.getItem('user') || '{}');
  const userId = user?._id || user?.id || localUser._id || localUser.id || null;

  console.log('userId:', userId, 'Socket connected:', isConnected);

  if (!userId) {
    console.warn('⚠ Aucun userId trouvé');
  }

  // Charger le compteur de messages non lus
  const fetchUnreadMessagesCount = useCallback(async () => {
    try {
      console.log('🔄 Fetching unread messages count...');
      const token = localStorage.getItem('token');
      const response = await axios.get('/api/messages/unread/count', {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('✅ Unread count received:', response.data.unreadCount);
      setUnreadMessagesCount(response.data.unreadCount);
    } catch (error) {
      console.error('Erreur comptage messages non lus:', error);
    }
  }, []);

  // Fonction pour ouvrir la modal de confirmation
  const handleDeleteAllClick = () => {
    setShowDeleteConfirm(true);
  };

  // Fonction pour supprimer toutes les notifications
  const handleDeleteAllNotifications = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete('/api/notifications/clear-all', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Réinitialiser l'état local
      setNotifications([]);
      setAllNotifications([]);
      setTotalNotificationsCount(0);
      setShowDeleteConfirm(false);
      
      console.log('Toutes les notifications ont été supprimées');
    } catch (error) {
      console.error('Erreur lors de la suppression de toutes les notifications:', error);
      alert('Erreur lors de la suppression des notifications');
    }
  };

  // Handler nouvelle notification
  const handleNewNotification = useCallback((data) => {
    console.log('🔔 Nouvelle notification reçue:', data);
    setNotifications(prev => [{
      message: data.message,
      sender: data.senderId,
      order: data.orderId,
      date: new Date(data.date),
      isRead: false,
      _id: Date.now().toString()
    }, ...prev]);

    setTotalNotificationsCount(prev => prev + 1);
  }, []);

  // Handler nouveau message
  const handleNewMessage = useCallback((data) => {
    console.log('📩 Nouveau message reçu:', data);

    // Incrément immédiat du compteur de messages non lus
    setUnreadMessagesCount(prev => prev + 1);

    // Animation pulse
    setIsPulsing(true);
    setTimeout(() => setIsPulsing(false), 1500);
  }, []);

  // Handler update commande
  const handleOrderUpdate = useCallback(() => {
    fetchNotifications();
  }, []);

  // Handler pour mettre à jour le compteur de messages non lus
  const handleUnreadCountUpdate = useCallback((data) => {
    console.log('🔄 Mise à jour du compteur de messages non lus:', data.unreadCount);
    setUnreadMessagesCount(data.unreadCount);
  }, []);

  // Charger les notifications depuis API
  const fetchNotifications = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('/api/notifications/', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(response.data);
      setTotalNotificationsCount(response.data.length);
    } catch (error) {
      console.error('Erreur lors du chargement des notifications :', error);
    }
  }, []);

  // Utiliser useSocketEvent pour écouter les événements
  useSocketEvent('unreadCountUpdate', handleUnreadCountUpdate);
  useSocketEvent('newMessage', handleNewMessage);
  useSocketEvent('newNotification', handleNewNotification);
  useSocketEvent('orderUpdated', handleOrderUpdate);

  // Chargement initial
  useEffect(() => {
    fetchNotifications();
    fetchUnreadMessagesCount();
    
    // Demander une mise à jour initiale via socket
    if (socket && isConnected) {
      socket.emit('updateUnreadCount');
    }
  }, [fetchNotifications, fetchUnreadMessagesCount, socket, isConnected]);

  // Rafraîchir le compteur plus fréquemment
  useEffect(() => {
    // Rafraîchir immédiatement
    fetchUnreadMessagesCount();
    
    // Et ensuite toutes les 5 secondes au lieu de 30
    const interval = setInterval(() => {
      fetchUnreadMessagesCount();
      
      // Également émettre un événement pour demander une mise à jour
      if (socket && isConnected) {
        socket.emit('updateUnreadCount');
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [fetchUnreadMessagesCount, socket, isConnected]);

  // Charger toutes les notifications (voir plus)
  const fetchAllNotifications = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get('/api/notifications/all', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAllNotifications(res.data);
    } catch (error) {
      console.error('Erreur lors du chargement des notifications :', error);
    }
  };

  useEffect(() => {
    if (showAll && showNotifications) {
      fetchAllNotifications();
    }
  }, [showAll, showNotifications]);

  // Gestion recherche
  const handleSearchChange = (e) => {
    const term = e.target.value;
    setSearchTerm(term);
    onSearch(term);
  };

  // Navigation vers les messages
  const handleMessagesClick = async () => {
    try {
      // NE PAS marquer tous les messages comme lus ici
      // Le compteur reste inchangé
      
      const userRole = localUser.position || user?.position;
      if (userRole === 'director') {
        navigate('/director/dashboard', { 
          state: { openMessagesTab: true } 
        });
      } else {
        navigate(`/employee/${userRole}/dashboard`, { 
          state: { openMessagesTab: true } 
        });
      }
    } catch (error) {
      console.error('Erreur navigation messages:', error);
      // Navigation quand même
      const userRole = localUser.position || user?.position;
      if (userRole === 'director') {
        navigate('/director/dashboard', { 
          state: { openMessagesTab: true } 
        });
      } else {
        navigate(`/employee/${userRole}/dashboard`, { 
          state: { openMessagesTab: true } 
        });
      }
    }
  };

  // Marquer notification comme lue
  const handleNotificationClick = async (notif) => {
    const id = notif.id || notif._id;

    if (!notif.isRead) {
      try {
        const token = localStorage.getItem('token');
        await axios.post(`/api/notifications/mark-as-read/${id}`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        await fetchNotifications();
      } catch (error) {
        console.error('Erreur lors du marquage de la notification :', error);
      }
    }

    setSelectedNotificationId(id);
  };

  const handleDeleteNotification = async (notificationId, e) => {
    e.stopPropagation();
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`/api/notifications/${notificationId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      setAllNotifications(prev => prev.filter(n => n.id !== notificationId));
      setTotalNotificationsCount(prev => prev - 1);
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;
  const displayedNotifications = showAll ? allNotifications : notifications.slice(0, 4);

  return (
    <header className="navbar">
      <div className="navbar-left">
        <div 
          className="navbar-logo-container"
          onClick={() => onLogoClick && onLogoClick()}
          style={{ cursor: 'pointer' }}
        >
          <img 
            src={logo} 
            alt="Logo INTERPUB" 
            className="navbar-logo"
          />
        </div>
      </div>

      <div className="navbar-center">
        <div className="search-container">
          <FontAwesomeIcon icon={faSearch} className="search-icon" />
          <input
            type="text"
            placeholder="Rechercher une commande..."
            className="search-input"
            value={searchTerm}
            onChange={handleSearchChange}
          />
        </div>
      </div>

      <div className="navbar-right">
        {/* Indicateur de connexion */}
        <div className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`} 
             title={isConnected ? 'Connecté' : 'Déconnecté'}>
        </div>

        {/* Bouton Messages */}
        <div className="notification-wrapper">
          <button
            className={`icon-button ${isPulsing ? 'pulse' : ''}`}
            onClick={handleMessagesClick}
            title="Messages"
          >
            <FontAwesomeIcon icon={faEnvelope} />
            {unreadMessagesCount > 0 && (
              <span className={`notification-badge ${isPulsing ? 'pulse' : ''}`}>
                {unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
              </span>
            )}
          </button>
        </div>

        {/* Bouton Notifications */}
        <div className="notification-wrapper">
          <button
            className="icon-button"
            onClick={() => {
              setShowNotifications(!showNotifications);
              if (!showNotifications) setShowAll(false);
            }}
          >
            <FontAwesomeIcon icon={faBell} />
            {unreadCount > 0 && (
              <span className="notification-badge">{unreadCount}</span>
            )}
          </button>

          {showNotifications && (
            <div className="notification-dropdown">
              <div className="notification-header">
                <h4>Notifications ({totalNotificationsCount} total)</h4>
                {totalNotificationsCount > 0 && (
                  <button
                    className="delete-all-notifications-button"
                    onClick={handleDeleteAllClick}
                    title="Supprimer toutes les notifications"
                  >
                    <FontAwesomeIcon icon={faTrashAlt} />
                  </button>
                )}
              </div>
              
              {displayedNotifications.length > 0 ? (
                <div className="notification-list-scroll">
                  {displayedNotifications.map(notif => (
                    <div
                      key={notif.id || notif._id}
                      className={`notification-item ${notif.isRead ? 'read' : ''}`}
                      onClick={() => handleNotificationClick(notif)}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="notification-content">
                        <p>{notif.message}</p>
                        <small>{new Date(notif.date).toLocaleString()}</small>
                      </div>
                      <button 
                        className="delete-notification-button"
                        onClick={(e) => handleDeleteNotification(notif.id || notif._id, e)}
                        title="Supprimer"
                      >
                        <FontAwesomeIcon icon={faTrash} />
                      </button>
                    </div>
                  ))}

                  <div className="notification-actions">
                    {!showAll && notifications.length > 4 && (
                      <button 
                        className="notification-link"
                        onClick={() => setShowAll(true)}
                      >
                        Voir les notifications précédentes ({totalNotificationsCount} total)
                      </button>
                    )}
                    {showAll && (
                      <button 
                        className="notification-link"
                        onClick={() => setShowAll(false)}
                      >
                        Voir moins
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <p className="no-notifications">Aucune notification</p>
              )}
            </div>
          )}
        </div>

        <div className="user-badge">
          <FontAwesomeIcon icon={faUserTie} className="user-icon" />
          <span className="user-name">{user?.firstName || localUser.firstName || 'Utilisateur'}</span>
          <span className="user-role">{user?.position || localUser.position || 'Rôle'}</span>
          <FontAwesomeIcon icon={faCircle} className="online-status" />
        </div>

        <button
          className="new-order-button"
          onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onNewOrder();
          }}
        >
          <FontAwesomeIcon icon={faPlus} />
          <span>Nouvelle Commande</span>
        </button>
      </div>

      {/* Modal de confirmation pour la suppression */}
      {showDeleteConfirm && (
        <div className="modal-overlay" onClick={() => setShowDeleteConfirm(false)}>
          <div className="modal-content confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Confirmer la suppression</h3>
              <button 
                className="close-modal"
                onClick={() => setShowDeleteConfirm(false)}
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>
            <div className="modal-body">
              <p>Êtes-vous sûr de vouloir supprimer toutes les notifications ?</p>
              <p className="warning-text">Cette action est irréversible.</p>
            </div>
            <div className="modal-actions">
              <button 
                className="btn btn-secondary"
                onClick={() => setShowDeleteConfirm(false)}
              >
                Annuler
              </button>
              <button 
                className="btn btn-danger"
                onClick={handleDeleteAllNotifications}
              >
                <FontAwesomeIcon icon={faTrashAlt} style={{marginRight: '8px'}} />
                Supprimer tout
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedNotificationId && (
        <NotificationDetailsModal
          notificationId={selectedNotificationId}
          onClose={() => setSelectedNotificationId(null)}
          onAccessOrder={(orderId) => {
            const user = JSON.parse(localStorage.getItem('user'));
            const role = user?.position;
            navigate(role === 'director' 
              ? '/director/dashboard' 
              : `/employee/${role}/dashboard`, 
              { state: { highlightOrder: orderId } }
            );
          }}
        />
      )}
    </header>
  );
}

export default Navbar;