import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api',
});

export const login = (email, password) => API.post('/auth/login', { email, password });
export const changePassword = (userId, currentPassword, newPassword) => 
  API.put('/auth/change-password', { userId, currentPassword, newPassword });