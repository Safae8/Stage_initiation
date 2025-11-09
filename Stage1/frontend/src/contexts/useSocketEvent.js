import { useEffect } from 'react';
import { useSocketContext } from './SocketContext';

export const useSocketEvent = (eventName, handler) => {
  const { socket } = useSocketContext();

  useEffect(() => {
  const user = JSON.parse(localStorage.getItem('user'));
  const token = localStorage.getItem('token');

  console.log("🔍 User from localStorage:", user);
  console.log("🔍 Token from localStorage:", token);

  if (!user || !token) {
    console.log('❌ Utilisateur ou token non trouvé, socket non initialisée');
    return;
  }

  const newSocket = io('http://localhost:5000', {
    auth: {
      userId: user.id, // 🔑 doit correspondre exactement au _id MongoDB
      token: token
    },
    transports: ['websocket', 'polling'],
    reconnection: true,
  });

  newSocket.on('connect', () => {
    console.log('✅ Socket connecté:', newSocket.id);
  });

  newSocket.on('connect_error', (err) => {
    console.error('❌ Erreur connexion socket:', err);
  });

  setSocket(newSocket);
}, []);

};