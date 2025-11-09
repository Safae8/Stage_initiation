import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext(null);

export const useSocketContext = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocketContext must be used within a SocketProvider');
  }
  return context;
};

// ✅ Hook pour écouter un event
export const useSocketEvent = (eventName, handler) => {
  const { socket } = useSocketContext();

  useEffect(() => {
    if (!socket) {
      console.log(`⚠ Socket non disponible pour l'événement: ${eventName}`);
      return;
    }

    console.log(`📩 Ajout de listener pour: ${eventName}`);
    socket.on(eventName, handler);

    return () => {
      console.log(`🧹 Retrait de listener pour: ${eventName}`);
      socket.off(eventName, handler);
    };
  }, [socket, eventName, handler]);
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user'));
    const token = localStorage.getItem('token');
    
    if (!user || !token) {
      console.log('❌ Utilisateur ou token non trouvé, socket non initialisée');
      return;
    }

    console.log('🔌 Initialisation de la socket globale pour userId:', user.id);

    const newSocket = io('http://localhost:5000', {
      auth: {
        userId: String(user.id).trim(),  // ✅ ID toujours en string
        token: token
      },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });

    newSocket.on('connect', () => {
      console.log('✅ Socket connecté:', newSocket.id);
      setIsConnected(true);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('❌ Socket déconnecté:', reason);
      setIsConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      console.error('❌ Erreur de connexion socket:', error);
    });

    newSocket.on('error', (error) => {
      console.error('❌ Erreur socket:', error);
    });

    setSocket(newSocket);

    return () => {
      console.log('🧹 Nettoyage du contexte socket');
      newSocket.disconnect(); // ✅ déconnexion propre
    };
  }, []);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};
