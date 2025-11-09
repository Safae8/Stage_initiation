// src/hooks/useSocket.js
import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:5000';

export default function useSocket(userId, eventHandlers = {}) {
  const socketRef = useRef(null);
  const handlersRef = useRef(eventHandlers);

  // Mettre à jour les handlers sans causer de re-rendu
  useEffect(() => {
    handlersRef.current = eventHandlers;
  }, [eventHandlers]);

  useEffect(() => {
    if (!userId) {
      console.warn('⚠ useSocket: userId manquant');
      return;
    }

    console.log('🔌 Tentative de connexion socket pour userId:', userId);

    // Si une socket existe déjà pour le même userId
    if (socketRef.current && socketRef.current.userId === userId) {
      console.log('♻️ Socket déjà créée pour ce userId, on réutilise');
      return;
    }

    // Déconnecter l'ancienne socket si elle existe
    if (socketRef.current) {
      console.log('🔄 Changement d\'utilisateur, on nettoie l\'ancienne socket');
      Object.keys(handlersRef.current).forEach(event => {
        socketRef.current.off(event);
      });
      socketRef.current.disconnect();
      socketRef.current = null;
    }

    // Nouvelle socket
    const token = localStorage.getItem('token');
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      withCredentials: true,
      auth: { 
        userId: userId.toString(), // S'assurer que c'est un string
        token: token 
      },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000
    });

    socket.userId = userId.toString();
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('✅ Socket connecté, id socket:', socket.id, 'userId:', userId);
    });

    socket.on('disconnect', (reason) => {
      console.log('⚠ Socket déconnecté. Raison:', reason, 'userId:', userId);
    });

    socket.on('connect_error', (error) => {
      console.error('❌ Erreur de connexion socket:', error, 'userId:', userId);
    });

    socket.on('error', (error) => {
      console.error('❌ Erreur socket:', error, 'userId:', userId);
    });

    // Événement de confirmation de connexion
    socket.on('connectionConfirmed', (data) => {
      console.log('🔗 Connexion confirmée pour userId:', data.userId);
    });

    // Attacher les handlers actuels
    Object.entries(handlersRef.current).forEach(([event, handler]) => {
      socket.on(event, handler);
    });

    // Cleanup
    return () => {
      console.log('⏹ Nettoyage du hook useSocket pour userId:', userId);
      
      if (socketRef.current && socketRef.current.userId === userId.toString()) {
        Object.keys(handlersRef.current).forEach(event => {
          socketRef.current.off(event);
        });
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [userId]);

  return socketRef.current;
}