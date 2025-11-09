import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faPaperPlane, 
  faUser, 
  faCircle, 
  faCheckDouble, 
  faEyeSlash,
  faChevronDown,
  faChevronUp,
  faEye,
  faTrash,
  faEllipsisV,
  faTimes
} from '@fortawesome/free-solid-svg-icons';
import './Messages.css';
import { useLocation, useNavigate } from 'react-router-dom';

const Messages = ({ user }) => {
  // États
  const [conversations, setConversations] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [socket, setSocket] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [hiddenUsers, setHiddenUsers] = useState([]);
  const [showHiddenUsers, setShowHiddenUsers] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  
  // États pour la suppression
  const [selectedMessages, setSelectedMessages] = useState([]);
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [showMessageOptions, setShowMessageOptions] = useState(null);
  const [targetConversation, setTargetConversation] = useState(null);
  
  // Références
  const messagesEndRef = useRef(null);
  const observerRef = useRef(null);
  const token = localStorage.getItem('token');

  // Fonction pour générer les initiales
  const getInitials = (firstName, lastName) => {
    const firstInitial = firstName ? firstName.charAt(0).toUpperCase() : '';
    const lastInitial = lastName ? lastName.charAt(0).toUpperCase() : '';
    return `${firstInitial}${lastInitial}`;
  };

  // Composant Avatar réutilisable
  const UserAvatar = ({ user, size = 'medium', showOnline = false, unreadCount = 0 }) => {
    return (
      <div className={`conversation-avatar avatar-${size}`}>
        <div className="avatar-initials">
          {getInitials(user.firstName, user.lastName)}
        </div>
        {showOnline && user.isOnline && (
          <span className="online-indicator">
            <FontAwesomeIcon icon={faCircle} />
          </span>
        )}
        {unreadCount > 0 && (
          <span className="unread-badge">{unreadCount}</span>
        )}
      </div>
    );
  };

  // Initialisation Socket.IO
  useEffect(() => {
    const newSocket = io('http://localhost:5000', {
      auth: { token, userId: user.id }
    });
    setSocket(newSocket);
    return () => newSocket.disconnect();
  }, [user.id, token]);

  // Gestion de la redirection avec targetConversation
  useEffect(() => {
    if (location.state?.targetConversation) {
      setTargetConversation(location.state.targetConversation);
      // Nettoyer l'état de navigation après utilisation
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, navigate]);

  // Gestion des événements Socket
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (message) => {
      const isFromActiveChat = message.sender._id === activeChat || message.recipient._id === activeChat;
      
      if (isFromActiveChat) {
        setMessages(prev => [...prev, message]);
      }
      
      updateConversations(message);
    };

    const handleMessageRead = ({ messageId, read }) => {
      setMessages(prev => prev.map(msg =>
        msg._id === messageId ? { ...msg, read } : msg
      ));
    };

    const handleMessageDeleted = (data) => {
      console.log('Message deleted event:', data);
      
      setMessages(prev => prev.filter(msg => msg._id !== data.messageId));
      
      // CORRECTION: Mettre à jour la conversation avec le nouveau dernier message
      setConversations(prev => prev.map(conv => {
        // Vérifier si cette conversation est concernée
        const isTargetConversation = conv._id === data.conversationUserId;
        
        console.log(`Checking conversation ${conv._id} vs ${data.conversationUserId}: ${isTargetConversation}`);
        
        if (isTargetConversation) {
          if (data.newLastMessage) {
            // Mettre à jour avec le nouveau dernier message
            return {
              ...conv,
              lastMessage: data.newLastMessage
            };
          } else {
            // Si plus de messages, supprimer la conversation
            return null;
          }
        }
        return conv;
      }).filter(conv => conv !== null));
    };

    const handleConversationDeleted = (data) => {
      if (data.userId === activeChat) {
        setActiveChat(null);
        setMessages([]);
      }
      // CORRECTION: Supprimer complètement la conversation
      setConversations(prev => prev.filter(conv => conv._id !== data.userId));
    };

    // CORRECTION: Modifier le gestionnaire pour ne pas recharger les conversations
    const handleUnreadCountUpdate = (data) => {
      console.log('Unread count updated, but not fetching conversations to avoid override');
      // NE PAS appeler fetchConversations() ici car ça écrase les modifications
    };

    socket.on('newMessage', handleNewMessage);
    socket.on('messageRead', handleMessageRead);
    socket.on('messageDeleted', handleMessageDeleted);
    socket.on('conversationDeleted', handleConversationDeleted);
    socket.on('unreadCountUpdate', handleUnreadCountUpdate);

    return () => {
      socket.off('newMessage', handleNewMessage);
      socket.off('messageRead', handleMessageRead);
      socket.off('messageDeleted', handleMessageDeleted);
      socket.off('conversationDeleted', handleConversationDeleted);
      socket.off('unreadCountUpdate', handleUnreadCountUpdate);
    };
  }, [socket, activeChat, user.id, messages]);

  // Initialisation des données
  useEffect(() => {
    fetchConversations();
    fetchUsers();
  }, []);

  useEffect(() => {
    if (activeChat) {
      fetchMessages(activeChat);
    }
  }, [activeChat]);

  useEffect(() => {
    scrollToBottom();
    setupMessageObserver();
  }, [messages]);

  // Fonctions API
  const fetchUsers = async () => {
    try {
      const res = await axios.get('/api/users', { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      setAllUsers(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchConversations = useCallback(async () => {
    try {
      const res = await axios.get('/api/messages/conversations', { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      setConversations(res.data);
    } catch (err) {
      console.error(err);
    }
  }, [token]);

  const fetchMessages = async (userId) => {
    setIsLoadingMessages(true);
    try {
      const res = await axios.get(`/api/messages/${userId}`, { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      
      // Filtrer les messages supprimés pour cet utilisateur
      const filteredMessages = res.data.filter(msg => 
        !msg.deletedFor?.includes(user.id)
      );
      
      setMessages(filteredMessages);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingMessages(false);
    }
  };

  const markAsRead = async (messageId) => {
    try {
      await axios.put(`/api/messages/${messageId}/read`, {}, { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      
      setMessages(prev => prev.map(msg =>
        msg._id === messageId ? { ...msg, read: true } : msg
      ));
      
      // Mettre à jour les conversations localement
      setConversations(prev => prev.map(conv => {
        if (conv.lastMessage && conv.lastMessage._id === messageId) {
          return {
            ...conv,
            lastMessage: { ...conv.lastMessage, read: true },
            unreadCount: Math.max(0, conv.unreadCount - 1)
          };
        }
        return conv;
      }));
      
    } catch (err) {
      console.error('Erreur marquage comme lu:', err);
    }
  };

  // Fonctions de suppression
  const deleteMessage = async (messageId) => {
    try {
      const messageToDelete = messages.find(msg => msg._id === messageId);
      
      await axios.delete(`/api/messages/message/${messageId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setMessages(prev => prev.filter(msg => msg._id !== messageId));
      setSelectedMessages(prev => prev.filter(id => id !== messageId));
      setShowMessageOptions(null);
      
    } catch (err) {
      console.error('Erreur suppression message:', err);
    }
  };

  const deleteSelectedMessages = async () => {
    try {
      for (const messageId of selectedMessages) {
        await axios.delete(`/api/messages/message/${messageId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      
      setMessages(prev => prev.filter(msg => !selectedMessages.includes(msg._id)));
      setSelectedMessages([]);
      setIsSelectMode(false);
      
    } catch (err) {
      console.error('Erreur suppression messages:', err);
    }
  };

  const deleteConversation = async (userId) => {
    try {
      await axios.delete(`/api/messages/conversation/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // CORRECTION: Mettre à jour correctement
      setConversations(prev => prev.filter(conv => conv._id !== userId));
      if (activeChat === userId) {
        setActiveChat(null);
        setMessages([]);
      }
      
    } catch (err) {
      console.error('Erreur suppression conversation:', err);
    }
  };

  // Fonctions de sélection
  const toggleMessageSelection = (messageId) => {
    setSelectedMessages(prev =>
      prev.includes(messageId)
        ? prev.filter(id => id !== messageId)
        : [...prev, messageId]
    );
  };

  const toggleSelectMode = () => {
    setIsSelectMode(!isSelectMode);
    setSelectedMessages([]);
    setShowMessageOptions(null);
  };

  const setupMessageObserver = () => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    observerRef.current = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && entry.intersectionRatio > 0.8) {
          const messageId = entry.target.getAttribute('data-message-id');
          const isRead = entry.target.getAttribute('data-read') === 'true';
          const isReceived = entry.target.classList.contains('received');

          if (isReceived && !isRead) {
            setTimeout(() => markAsRead(messageId), 500);
          }
        }
      });
    }, { threshold: 0.8 });

    const unreadMessages = document.querySelectorAll('.message.received[data-read="false"]');
    unreadMessages.forEach(el => {
      observerRef.current.observe(el);
    });
  };

  const updateConversations = (message) => {
    setConversations(prev => {
      const otherUserId = message.sender._id === user.id ? message.recipient._id : message.sender._id;
      const existingConv = prev.find(conv => conv._id === otherUserId);

      if (existingConv) {
        return prev.map(conv =>
          conv._id === otherUserId
            ? { 
                ...conv, 
                lastMessage: message, 
                unreadCount: message.sender._id === user.id 
                  ? conv.unreadCount
                  : (conv._id === activeChat ? 0 : conv.unreadCount + 1)
              }
            : conv
        );
      } else {
        const userData = allUsers.find(u => u._id === otherUserId);
        return [
          {
            _id: otherUserId,
            user: userData || (message.sender._id === user.id ? message.recipient : message.sender),
            lastMessage: message,
            unreadCount: message.sender._id === user.id ? 0 : 1
          },
          ...prev
        ];
      }
    });
  };

  // Gestion des utilisateurs masqués
  const handleDeleteUser = (userId) => {
    setHiddenUsers(prev => [...prev, userId]);
    if (activeChat === userId) {
      setActiveChat(null);
      setMessages([]);
    }
  };

  const handleRestoreUser = (userId) => {
    setHiddenUsers(prev => prev.filter(id => id !== userId));
  };

  // Envoi de message
  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;
    try {
      const res = await axios.post('/api/messages', { 
        recipient: activeChat, 
        content: newMessage 
      }, { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      const sentMessage = res.data;
      setMessages(prev => [...prev, sentMessage]);
      updateConversations(sentMessage);
      setNewMessage('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleConversationClick = (userId) => {
    setActiveChat(userId);
    fetchMessages(userId);
  };

  // Utilitaires
  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ 
        behavior: 'smooth',
        block: 'nearest'
      });
    }, 100);
  };

  // Recharger les conversations quand on revient à la page
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchConversations();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Recharger aussi quand la page reprend le focus
  useEffect(() => {
    const handleFocus = () => {
      fetchConversations();
    };

    window.addEventListener('focus', handleFocus);
    
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  const formatLastMessageTime = (dateString) => {
    const now = new Date();
    const messageDate = new Date(dateString);
    const diffDays = Math.floor((now - messageDate) / (1000 * 60 * 60 * 24));

    if ((now - messageDate) < 60000) return <span>À l'instant</span>;
    if ((now - messageDate) < 3600000) return <span>Il y a {Math.floor((now - messageDate) / 60000)} min</span>;
    if (now.toDateString() === messageDate.toDateString()) return <span>Aujourd'hui à {messageDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>;
    if (diffDays === 1) return <span>Hier à {messageDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>;
    if (diffDays < 7) return <span>{['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'][messageDate.getDay()]} à {messageDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>;
    return <span>{messageDate.toLocaleDateString('fr-FR')} à {messageDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>;
  };

  // Filtrage des utilisateurs
  const filteredUsers = allUsers
    .filter(u => !hiddenUsers.includes(u._id))
    .filter(u => `${u.firstName} ${u.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()));

  const usersWithConversation = filteredUsers.map(u => {
    const conv = conversations.find(c => c._id === u._id);
    return { ...u, lastMessage: conv?.lastMessage || null, unreadCount: conv?.unreadCount || 0 };
  });

  return (
    <div className="messages-container">
      <div className="conversations-list">
        <h3>Discussions</h3>
        <div className="conversations-search">
          <input
            type="text"
            placeholder="Rechercher..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="conversations-items">
          {usersWithConversation.map(u => (
            <div key={u._id} className={`conversation-item ${activeChat === u._id ? 'active' : ''}`}>
              <div className="conversation-main" onClick={() => handleConversationClick(u._id)}>
                <UserAvatar 
                  user={u} 
                  showOnline={true} 
                  unreadCount={u.unreadCount}
                />
                <div className="conversation-info">
                  <div className="conversation-header">
                    <span className="conversation-name">{u.firstName} {u.lastName}</span>
                    {u.unreadCount > 0 && (
                      <span className="unread-indicator-dot"></span>
                    )}
                    <span className="conversation-role">({u.position || 'Utilisateur'})</span>
                    {u.lastMessage && <span className="conversation-time">{formatLastMessageTime(u.lastMessage.createdAt)}</span>}
                  </div>
                  <div className="conversation-preview">
                    {u.lastMessage && !u.lastMessage.deletedFor?.includes(user.id) ? (
                      <>
                        {u.unreadCount > 0 && <strong>{u.lastMessage.content.substring(0, 30)}...</strong>}
                        {u.unreadCount === 0 && u.lastMessage.content.substring(0, 30) + '...'}
                      </>
                    ) : (
                      "Aucun message"
                    )}
                  </div>
                </div>
              </div>
              <div className="conversation-actions">
                <button 
                  className="delete-user-btn" 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteUser(u._id);
                  }}
                >
                  <FontAwesomeIcon icon={faEyeSlash} />
                </button>
              </div>
            </div>
          ))}
        </div>

        {hiddenUsers.length > 0 && (
          <div className="hidden-users-control">
            <button 
              className="toggle-hidden-users"
              onClick={() => setShowHiddenUsers(!showHiddenUsers)}
            >
              <FontAwesomeIcon icon={faEyeSlash} />
              <span>Conversations masquées ({hiddenUsers.length})</span>
              <FontAwesomeIcon 
                icon={showHiddenUsers ? faChevronUp : faChevronDown} 
                className="toggle-arrow"
              />
            </button>
            
            {showHiddenUsers && (
              <div className="hidden-users-dropdown">
                {hiddenUsers.map(userId => {
                  const u = allUsers.find(user => user._id === userId);
                  if (!u) return null;
                  return (
                    <div key={u._id} className="hidden-user-item">
                      <UserAvatar user={u} size="small" />
                      <div className="hidden-user-info">
                        <span>{u.firstName} {u.lastName}</span>
                        <button 
                          className="restore-user-btn"
                          onClick={() => handleRestoreUser(u._id)}
                        >
                          <FontAwesomeIcon icon={faEye} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="chat-container">
        {activeChat ? (
          <>
            <div className="chat-header">
              <div className="chat-header-info">
                {allUsers.find(u => u._id === activeChat)?.firstName || 'Chat'}
              </div>
              <div className="chat-header-actions">
                <button
                  className={`select-mode-btn ${isSelectMode ? 'active' : ''}`}
                  onClick={toggleSelectMode}
                  title="Mode sélection"
                >
                  <FontAwesomeIcon icon={faEllipsisV} />
                </button>
                
                {isSelectMode && (
                  <button
                    className="cancel-select-btn"
                    onClick={toggleSelectMode}
                    title="Annuler la sélection"
                  >
                    <FontAwesomeIcon icon={faTimes} />
                  </button>
                )}
                
                {isSelectMode && selectedMessages.length > 0 && (
                  <button
                    className="delete-selected-btn"
                    onClick={deleteSelectedMessages}
                    title="Supprimer les messages sélectionnés"
                  >
                    <FontAwesomeIcon icon={faTrash} />
                    Supprimer ({selectedMessages.length})
                  </button>
                )}
                
                <button
                  className="delete-conversation-btn"
                  onClick={() => deleteConversation(activeChat)}
                  title="Supprimer la conversation"
                >
                  <FontAwesomeIcon icon={faTrash} />
                </button>
              </div>
            </div>

            <div className="messages-list">
              {isLoadingMessages ? (
                <div className="loading-messages">
                  Chargement des messages...
                </div>
              ) : (
                <>
                  {messages.map(msg => (
                    <div 
                      key={msg._id} 
                      className={`message ${msg.sender._id === user.id ? 'sent' : 'received'} ${
                        selectedMessages.includes(msg._id) ? 'selected' : ''
                      }`}
                      onClick={() => isSelectMode && toggleMessageSelection(msg._id)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setShowMessageOptions(msg._id);
                      }}
                      data-message-id={msg._id} 
                      data-read={msg.read.toString()}
                    >
                      {isSelectMode && (
                        <div className="message-selector">
                          <input
                            type="checkbox"
                            checked={selectedMessages.includes(msg._id)}
                            onChange={() => toggleMessageSelection(msg._id)}
                          />
                        </div>
                      )}
                      
                      <div className="message-content">{msg.content}</div>
                      
                      <div className="message-time">
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {msg.sender._id === user.id && (
                          <>
                            {msg.read ? (
                              <FontAwesomeIcon 
                                icon={faCheckDouble} 
                                className ='read-indicator double-check' 
                              />
                            ) : (
                              <FontAwesomeIcon 
                                icon={faCheckDouble} 
                                className ='read-indicator single-check' 
                              />
                            )}
                          </>
                        )}
                        {msg.sender._id !== user.id && !msg.read && (
                          <span className="unread-indicator"></span>
                        )}
                      </div>

                      {!isSelectMode && (
                        <div className="message-actions">
                          <button
                            className="message-delete-btn"
                            onClick={() => deleteMessage(msg._id)}
                            title="Supprimer le message"
                          >
                            <FontAwesomeIcon icon={faTrash} />
                          </button>
                        </div>
                      )}

                      {showMessageOptions === msg._id && (
                        <div className="message-context-menu">
                          <button onClick={() => deleteMessage(msg._id)}>
                            <FontAwesomeIcon icon={faTrash} />
                            Supprimer
                          </button>
                          <button onClick={() => setShowMessageOptions(null)}>
                            Annuler
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>
            <div className="message-input">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="Écrire un message..."
              />
              <button onClick={handleSendMessage}>
                <FontAwesomeIcon icon={faPaperPlane} />
              </button>
            </div>
          </>
        ) : (
          <div className="no-chat-selected">
            <p>Sélectionnez une conversation pour commencer à discuter</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Messages;