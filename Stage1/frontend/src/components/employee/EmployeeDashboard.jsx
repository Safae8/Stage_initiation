import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import Navbar from '../common/Navbar';
import Sidebar from '../common/Sidebar';
import OrderCard from '../orders/OrderList';
import OrderForm from '../orders/OrderForm';
import SettingsModal from '../common/SettingsModal';
import OrdersTable from '../orders/OrdersTable';
import './EmployeeDashboard.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faClipboardList } from '@fortawesome/free-solid-svg-icons';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSocketContext, useSocketEvent } from '../../contexts/SocketContext';
import HistoryList from '../common/HistoryList';
import StatsPanel from '../common/StatsPanel';
import EditOrderForm from '../orders/EditOrderForm';
import Messages from '../common/Messages';
// import NotificationToast from '../common/NotificationToast';

function EmployeeDashboard({ role }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [user, setUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [highlightedOrderId, setHighlightedOrderId] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);
  const [showEditForm, setShowEditForm] = useState(false);
  const [newMessageNotification, setNewMessageNotification] = useState(null);

  const location = useLocation();
  const navigate = useNavigate();
  const { socket, isConnected } = useSocketContext();

  // Ajoutez cette fonction
  const handleEditClick = (order) => {
    setEditingOrder(order);
    setShowEditForm(true);
  };

  // Fetch orders - stable ref with useCallback
  const fetchOrders = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const res = await axios.get('/api/orders', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(res.data);
      setFilteredOrders(res.data);
    } catch (error) {
      console.error('Erreur lors du chargement des commandes:', error);
    }
  }, []);

  const handleUpdateOrder = async (updatedOrder) => {
    try {
      // Optionnel: mettre à jour localement sans recharger
      setOrders(orders.map(o => o._id === updatedOrder._id ? updatedOrder : o));
      
      // Ou recharger toutes les commandes
      // await fetchOrders();
    } catch (error) {
      console.error("Erreur lors de la mise à jour:", error);
    }
  };

  // Fetch notifications - stable ref with useCallback
  const fetchNotifications = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      const res = await axios.get('/api/notifications', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(res.data);
    } catch (error) {
      console.error('Erreur lors du chargement des notifications:', error);
    }
  }, []);

  // Fetch user data once on mount
  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user'));
    if (userData) {
      console.log('👤 User ID chargé:', userData.id, 'Type:', typeof userData.id);
      setUser(userData);
    }
  }, []);


  useEffect(() => {
  if (location.state?.openMessagesTab) {
    setActiveTab('messages');
    // Nettoyer l'état de navigation
    navigate(location.pathname, { replace: true, state: {} });
  }
}, [location.state, navigate]);

  // Utiliser les événements socket avec useSocketEvent
  // useSocketEvent('newMessageNotification', (data) => {
  //   console.log('📩 Notification de message reçue:', data);
  //   const currentUser = JSON.parse(localStorage.getItem('user'));
    
  //   if (data.senderId !== currentUser?.id?.toString()) {
  //     console.log('✅ Affichage de la notification');
  //     setNewMessageNotification({
  //       senderId: data.senderId,
  //       senderName: data.senderName,
  //       content: data.content,
  //       id: data.messageId || Date.now()
  //     });
  //   } else {
  //     console.log('❌ Notification ignorée (provenance propre)');
  //   }
  // });

  useSocketEvent('orderUpdated', () => {
    fetchOrders();
    fetchNotifications();
  });

  useSocketEvent('newNotification', (notif) => {
    setNotifications(prev => [notif, ...prev]);
    fetchOrders();
  });

  // Afficher le statut de connexion pour le débogage
  useEffect(() => {
    console.log('🔌 Statut de connexion socket:', isConnected);
  }, [isConnected]);

  // Highlight order on navigation with state
 // Dans DirectorDashboard.jsx et EmployeeDashboard.jsx
useEffect(() => {
  if (location.state?.highlightOrder) {
    setHighlightedOrderId(location.state.highlightOrder);
    
    // Si on vient d'une notification, on s'assure que le dashboard est actif
    if (location.state.fromNotification) {
      setActiveTab('dashboard');
    }

    // Petit délai pour laisser le temps au composant de se render
    setTimeout(() => {
      const element = document.getElementById(`order-${location.state.highlightOrder}`);
      if (element) {
        element.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'center' 
        });
        element.classList.add('highlight-pulse');
        setTimeout(() => element.classList.remove('highlight-pulse'), 2000);
      }
    }, 500);

    // Nettoyer l'état de navigation
    navigate(location.pathname, { 
      replace: true, 
      state: {} 
    });
  }
}, [location.state, navigate]);

  // Remove highlight after 5 seconds
  useEffect(() => {
    if (!highlightedOrderId) return;
    const timer = setTimeout(() => setHighlightedOrderId(null), 5000);
    return () => clearTimeout(timer);
  }, [highlightedOrderId]);

  // Search orders
  const handleSearch = (term) => {
    setSearchTerm(term);
    if (term) {
      const filtered = orders.filter(order =>
        order.nomCommande.toLowerCase().includes(term.toLowerCase()) ||
        new Date(order.deadline).toLocaleDateString().includes(term) ||
        order.priorite.toLowerCase().includes(term.toLowerCase())
      );
      setFilteredOrders(filtered);
    } else {
      setFilteredOrders(orders);
    }
  };

  // Delete order
  const handleDeleteOrder = async (orderId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`/api/orders/${orderId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchOrders();
      await fetchNotifications();
    } catch (error) {
      console.error('Erreur lors de la suppression :', error);
    }
  };

  // Create order callback
  const handleCreateOrder = async () => {
    await fetchOrders();
    setShowOrderForm(false);
    setFormKey(prev => prev + 1);
  };

  // Start task
  const handleStartTask = async (orderId, step) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`/api/orders/${orderId}/start`, { step }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchOrders();
      await fetchNotifications();
    } catch (error) {
      console.error('Erreur lors du démarrage de la tâche :', error);
    }
  };

  // Complete task
  const handleCompleteTask = async (orderId, step) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`/api/orders/${orderId}/complete`, { step }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchOrders();
      await fetchNotifications();
    } catch (error) {
      console.error('Erreur lors de la complétion de la tâche :', error);
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    window.location.href = '/login';
  };

  // Initial fetch of orders and notifications + periodic refresh notifications
  useEffect(() => {
    fetchOrders();
    fetchNotifications();
    const intervalId = setInterval(fetchNotifications, 30000);
    return () => clearInterval(intervalId);
  }, [fetchOrders, fetchNotifications]);

  return (
    <div className="dashboard dark-theme">
      <Navbar
        onNewOrder={() => {
          setShowOrderForm(true);
          setFormKey(prev => prev + 1);
        }}
        notifications={notifications}
        user={user}
        onSearch={handleSearch}
        onAccessOrder={(orderId) => {
          setHighlightedOrderId(orderId);
          // Highlight + scroll managed by useEffect above
        }}
        onLogoClick={() => setActiveTab('dashboard')}
      />

      {showOrderForm && (
        <div className="modal-overlay" key={`form-${formKey}`}>
          <div className="modal-content">
            <OrderForm
              onCreate={handleCreateOrder}
              onClose={() => setShowOrderForm(false)}
              userRole={user?.role}
            />
          </div>
        </div>
      )}

      {showEditForm && (
        <div className="modal-overlay">
          <EditOrderForm
            order={editingOrder}
            onUpdate={(updatedOrder) => {
              handleUpdateOrder(updatedOrder);
              setShowEditForm(false);
            }}
            onClose={() => setShowEditForm(false)}
            userRole={user?.role}
          />
        </div>
      )}

      <div className="dashboard-content">
        <main>
          {activeTab === 'dashboard' && (
            <div className="dashboard-main">
              <h2>Tableau de Bord</h2>

              {searchTerm && (
                <div className="search-results-info">
                  Résultats pour : <strong>{searchTerm}</strong> ({filteredOrders.length} commandes)
                </div>
              )}

              <div className="stats-container">
                <div
                  className="stat-card1"
                  onClick={() => setActiveTab('orders')}
                  style={{ cursor: 'pointer' }}
                >
                  <h3>
                    <FontAwesomeIcon icon={faClipboardList} style={{ marginRight: '8px', color: '#e67e22' }} />
                    Commandes reçues
                  </h3>
                  <p>{orders.length}</p>
                </div>
              </div>

              <div className="section-spacer"></div>

              <div className="orders-list">
                {filteredOrders.length > 0 ? (
                  filteredOrders.map(order => (
                    <OrderCard
                      key={order._id}
                      id={`order-${order._id}`}
                      order={order}
                      userRole={role}
                      onStartTask={handleStartTask}
                      onCompleteTask={handleCompleteTask}
                      onDelete={handleDeleteOrder}
                      isHighlighted={
                        highlightedOrderId === order._id ||
                        order.nomCommande.toLowerCase() === searchTerm.toLowerCase()
                      }
                      onUpdate={handleUpdateOrder}
                      onEditClick={handleEditClick}
                    />
                  ))
                ) : (
                  <p className="no-results">
                    {searchTerm ? 'Aucune commande trouvée' : 'Aucune commande disponible pour le moment'}
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <OrdersTable
              orders={searchTerm ? filteredOrders : orders}
              onDelete={handleDeleteOrder}
              onRowClick={(orderId) => {
                setActiveTab('dashboard');
                setHighlightedOrderId(orderId);
                
                setTimeout(() => {
                  const element = document.getElementById(`order-${orderId}`);
                  if (element) {
                    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }
                }, 100);
              }}
            />
          )}

          {activeTab === 'history' && (
            <div className="history-tab-container">
              <HistoryList searchTerm={searchTerm} />
            </div>
          )}

          {activeTab === 'stats' && (
            <div className="stats-tab-container">
              <StatsPanel />
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="settings-container">
              <h2>Paramètres du Compte</h2>
              <button
                className="change-password-button"
                onClick={() => setShowSettings(true)}
              >
                Changer le mot de passe
              </button>
            </div>
          )}

          {activeTab === 'messages' && (
            <Messages user={user} />
          )}
        </main>

        <Sidebar
          tabs={[
            { id: 'dashboard', label: 'Tableau de bord', icon: 'chart' },
            { id: 'stats', label: 'Statistiques', icon: 'analytics' },
            { id: 'orders', label: 'Commandes', icon: 'orders' },
            { id: 'messages', label: 'Messages', icon: 'messages' },
            { id: 'history', label: 'Historique', icon: 'history' },
            { id: 'settings', label: 'Paramètres', icon: 'settings' }
          ]}
          activeTab={activeTab}
          onChangeTab={(tab) => (tab === 'logout' ? handleLogout() : setActiveTab(tab))}
          onLogout={handleLogout}
        />
      </div>

      {showSettings && (
        <SettingsModal onClose={() => setShowSettings(false)} user={user} />
      )}

      {newMessageNotification && (
        <NotificationToast 
          notification={newMessageNotification}
          onClose={() => setNewMessageNotification(null)}
        />
      )}
    </div>
  );
}

export default EmployeeDashboard;