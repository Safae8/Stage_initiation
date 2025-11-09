import React, { useEffect, useState } from 'react';
import axios from 'axios';
import './NotificationDetailsModal.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useNavigate } from 'react-router-dom';
import {
  faTimes,
  faClock,
  faUser,
  faBoxOpen,
  faTag,
  faCalendarAlt,
  faExclamationTriangle,
  faCommentDots,
  faLink,
  faStickyNote
} from '@fortawesome/free-solid-svg-icons';

const NotificationDetailsModal = ({ notificationId, onClose, onAccessOrder }) => {
  const [notification, setNotification] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  const currentUserId = localStorage.getItem('userId');
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchNotification = async () => {
      try {
        const res = await axios.get(
          `http://localhost:5000/api/notifications/${notificationId}/details`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        const data = res.data;
        const isRead = data.seenBy?.includes(currentUserId);

        setNotification({ ...data, isRead });
      } catch (error) {
        console.error('Erreur lors du chargement :', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (notificationId) fetchNotification();
  }, [notificationId, currentUserId, token]);

  const markAsRead = async () => {
    if (!notification.isRead) {
      try {
        await axios.post(
          `http://localhost:5000/api/notifications/mark-as-read/${notificationId}`,
          {},
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
      } catch (error) {
        console.error('Erreur lors du marquage comme lu :', error);
      }
    }
    onClose();
  };

  const handleViewOrder = () => {
    if (!notification?.order?._id) return;
    
    // Marquer comme lu d'abord
    markAsRead();
    
    // Récupérer le rôle de l'utilisateur
    const user = JSON.parse(localStorage.getItem('user'));
    const userRole = user?.position;
    
    // Déterminer la route du dashboard selon le rôle
    const dashboardRoute = userRole === 'director' 
      ? '/director/dashboard' 
      : `/employee/${userRole}/dashboard`;
    
    // Naviguer vers le dashboard avec l'ID de la commande à mettre en évidence
    navigate(dashboardRoute, { 
      state: { 
        highlightOrder: notification.order._id,
        fromNotification: true // Flag pour indiquer que c'est une redirection depuis notification
      }
    });
    
    onClose();
  };

  if (!notificationId) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3><FontAwesomeIcon icon={faStickyNote} /> Notification - Détails</h3>
          <button className="close-button" onClick={onClose}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        {isLoading ? (
          <div className="loading-spinner">Chargement...</div>
        ) : notification ? (
          <div className="modal-body">
            <div className="notification-block">
              <p><FontAwesomeIcon icon={faStickyNote} /> <strong>Message :</strong> {notification.message}</p>
              <p><FontAwesomeIcon icon={faClock} /> <strong>Reçue le :</strong> {new Date(notification.date).toLocaleString()}</p>
              <p><FontAwesomeIcon icon={faUser} /> <strong>Envoyée par :</strong> 
                {notification.sender ? `${notification.sender.firstName} ${notification.sender.lastName}` : 'Système'}
              </p>
            </div>

            {notification.order && (
              <div className="order-context">
                <h4>🗂 Contexte de la commande</h4>
                <p><FontAwesomeIcon icon={faBoxOpen} /> <strong>RefCommande :</strong> {notification.order.nomCommande}</p>
                <p><FontAwesomeIcon icon={faUser} /> <strong>Auteur :</strong> 
                  {notification.order?.createdBy ? `${notification.order.createdBy.firstName} ${notification.order.createdBy.lastName}` : 'Inconnu'}
                </p>
                <p><FontAwesomeIcon icon={faTag} /> <strong>Crée par :</strong> {notification.order.createdByRole}</p>
                <p><FontAwesomeIcon icon={faCalendarAlt} /> <strong>Deadline :</strong> {new Date(notification.order.deadline).toLocaleDateString()}</p>
                <p><FontAwesomeIcon icon={faExclamationTriangle} /> <strong>Priorité :</strong> {notification.order.priorite}</p>
                
                <div className="comments-container" style={{
                  marginTop: '16px',
                  padding: '16px',
                  backgroundColor: 'rgba(17, 24, 39, 0.03)',
                  borderRadius: '10px',
                  border: '1px solid rgba(0, 0, 0, 0.05)'
                }}>
                  <FontAwesomeIcon icon={faCommentDots} color="#7c3aed" /> 
                  <strong style={{ 
                    color: '#111827',
                    marginLeft: '8px'
                  }}>Commentaires des articles :</strong>
                  {notification.order.articles && notification.order.articles.length > 0 ? (
                    <ul style={{
                      marginTop: '12px',
                      paddingLeft: '0',
                      listStyleType: 'none'
                    }}>
                      {notification.order.articles.map((art, idx) => (
                        <li key={idx} style={{
                          marginBottom: '12px',
                          padding: '12px',
                          backgroundColor: 'white',
                          borderRadius: '8px',
                          boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)'
                        }}>
                          <em style={{
                            color: '#7c3aed',
                            fontStyle: 'normal',
                            fontWeight: '500'
                          }}>{art.nom}</em>
                          <div style={{
                            marginTop: '6px',
                            color: '#4b5563',
                            lineHeight: '1.5'
                          }}>
                            {art.commentaire && art.commentaire.trim() !== '' ? 
                              art.commentaire : 
                              <span style={{ color: '#9ca3af', fontStyle: 'italic' }}>Aucun commentaire</span>
                            }
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p style={{ 
                      marginTop: '8px',
                      color: '#9ca3af',
                      fontStyle: 'italic',
                      padding: '12px',
                      backgroundColor: 'white',
                      borderRadius: '6px'
                    }}>Aucun article</p>
                  )}
                </div>
              </div>
            )}

            <div className="modal-footer">
              {notification.order && (
                <button
                  className="view-order-link"
                  onClick={handleViewOrder}
                >
                  <FontAwesomeIcon icon={faLink} /> Voir la commande
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="error-message">Impossible de charger la notification</div>
        )}
      </div>
    </div>
  );
};

export default NotificationDetailsModal;