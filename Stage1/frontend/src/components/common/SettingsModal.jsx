import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes, faCheck, faExclamationCircle } from '@fortawesome/free-solid-svg-icons';
import axios from 'axios';
import './SettingsModal.css';

function SettingsModal({ onClose, user }) {
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  
  const [errors, setErrors] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    general: ''
  });
  
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: '', general: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({ general: '', currentPassword: '', newPassword: '', confirmPassword: '' });
    setSuccess('');

    // Validation frontend
    if (formData.newPassword !== formData.confirmPassword) {
      setErrors(prev => ({ ...prev, confirmPassword: 'Les mots de passe ne correspondent pas' }));
      setIsLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await axios.put('http://localhost:5000/api/auth/change-password', 
        {
          currentPassword: formData.currentPassword,
          newPassword: formData.newPassword
        },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data.success) {
        setSuccess(response.data.message);
        setTimeout(() => {
          localStorage.removeItem('user');
          localStorage.removeItem('token');
          window.location.href = '/login';
        }, 2000);
      } else {
        setErrors({ general: response.data.error || 'Erreur inconnue' });
      }
    } catch (error) {
      console.error('Erreur complète:', error.response?.data);
      setErrors({
        general: error.response?.data?.error || 'Erreur de connexion au serveur',
        currentPassword: error.response?.status === 401 ? 'Mot de passe incorrect' : ''
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="sm-modal-overlay">
      <div className="sm-modal">
        <button className="sm-close-button" onClick={onClose}>
          <FontAwesomeIcon icon={faTimes} />
        </button>
        
        <h2 className="sm-modal-title">Changement de mot de passe</h2>
        
        {errors.general && (
          <div className="sm-message sm-message-error">
            <FontAwesomeIcon icon={faExclamationCircle} className="sm-message-icon" />
            <div>{errors.general}</div>
          </div>
        )}
        
        {success && (
          <div className="sm-message sm-message-success">
            <FontAwesomeIcon icon={faCheck} className="sm-message-icon" />
            <div>{success}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="sm-form">
          <div className="sm-form-fields">
            <div className="sm-input-group">
              <label>Mot de passe actuel</label>
              <input
                type="password"
                name="currentPassword"
                value={formData.currentPassword}
                onChange={handleChange}
                className={errors.currentPassword ? 'sm-input sm-input-error' : 'sm-input'}
              />
              {errors.currentPassword && <span className="sm-error-text">{errors.currentPassword}</span>}
            </div>
            
            <div className="sm-input-group">
              <label>Nouveau mot de passe (min. 8 caractères)</label>
              <input
                type="password"
                name="newPassword"
                value={formData.newPassword}
                onChange={handleChange}
                className={errors.newPassword ? 'sm-input sm-input-error' : 'sm-input'}
              />
              {errors.newPassword && <span className="sm-error-text">{errors.newPassword}</span>}
            </div>
            
            <div className="sm-input-group">
              <label>Confirmer le nouveau mot de passe</label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                className={errors.confirmPassword ? 'sm-input sm-input-error' : 'sm-input'}
              />
              {errors.confirmPassword && <span className="sm-error-text">{errors.confirmPassword}</span>}
            </div>
          </div>

          <div className="sm-form-actions">
            <button 
              type="submit" 
              className="sm-button sm-primary-button"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span className="sm-spinner"></span>
                  <span>En cours...</span>
                </>
              ) : (
                "Enregistrer les modifications"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default SettingsModal;