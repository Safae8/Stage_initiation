import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEnvelope, faLock, faExclamationCircle, faEye, faEyeSlash  } from '@fortawesome/free-solid-svg-icons';
import './Login.css';
import logo from './assets/logo.png'

function Login() {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });

   const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState({
    general: ''
  });

  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrors({ general: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await axios.post('http://localhost:5000/api/auth/login', formData);
      
      // Stockage des infos utilisateur
    localStorage.setItem('user', JSON.stringify(response.data.user));
    localStorage.setItem('token', response.data.token); // ← AJOUT OBLIGATOIRE
      
      // Redirection basée sur le rôle et le statut d'approbation
      if (response.data.user.position === 'director') {
        navigate('/director/dashboard'); // Nouveau chemin pour le dashboard directeur
      } else if (response.data.user.isApproved) {
        navigate(`/employee/${response.data.user.position}/dashboard`); // Chemin pour les employés par rôle
      } else {
        // Cas où un employé non validé essaie de se connecter
        setErrors({ general: 'Compte en attente de validation par le directeur' });
      }

    } catch (error) {
      let errorMessage = 'Erreur de connexion';
      
      if (error.response) {
        switch (error.response.status) {
          case 401:
            errorMessage = 'Email ou mot de passe incorrect';
            break;
          case 403:
            errorMessage = 'Compte en attente de validation par le directeur';
            break;
          default:
            errorMessage = error.response.data?.error || errorMessage;
        }
      }
      
      setErrors({ general: errorMessage });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="split-screen">
      {/* Partie gauche identique à l'inscription */}
      <div className="left-panel">
        <div className="brand-content">
          <div className="logo-animation">
            <div className="logo-circle"></div>
            <img 
              src={logo}
              alt="Logo INTERPUB" 
              className="logo-image"
            />
          </div>
          <p className="subtitle-animation">Connectez-vous pour accéder à votre espace de travail</p>
          <div className="decoration-element pulse-animation"></div>
          <div className="floating-dots">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="dot" style={{
                left: `${Math.random() * 90}%`,
                top: `${Math.random() * 90}%`,
                animationDelay: `${i * 0.2}s`
              }}></div>
            ))}
          </div>
        </div>
      </div>

      {/* Partie droite formulaire */}
      <div className="right-panel">
        <div className="auth-container">
          <h2 className="auth-title">
            <span className="creative-title">
              {['C','O','N','N','E','X','I','O','N'].map((letter, i) => (
                <span key={i} className="letter" style={{ '--i': i }}>{letter}</span>
              ))}
            </span>
          </h2>

          {errors.general && (
            <div className="auth-message error">
              <FontAwesomeIcon icon={faExclamationCircle} className="message-icon" />
              <div>{errors.general}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form" autoComplete="on">
            <div className="form-fields">
              <div className="input-group">
                <FontAwesomeIcon icon={faEnvelope} className="input-icon" />
                <input
                  type="email"
                  name="email"
                  placeholder="E-mail"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email" 
                  required
                />
              </div>
              
              <div className="input-group">
  <FontAwesomeIcon icon={faLock} className="input-icon" />
  <input
    type={showPassword ? "text" : "password"}  // Basculer entre texte et mot de passe
    name="password"
    placeholder="Mot de passe"
    value={formData.password}
    onChange={handleChange}
    autoComplete="current-password"
    required
    minLength="8"
  />
  {/* Ajoutez l'icône œil */}
  <FontAwesomeIcon 
    icon={showPassword ? faEyeSlash : faEye}
    className="password-toggle-icon"
    onClick={() => setShowPassword(!showPassword)}
  />
</div>
            </div>

            <div className="form-actions">
              <button 
                type="submit" 
                className="auth-button primary-button"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <span className="button-spinner"></span>
                    <span>Connexion...</span>
                  </>
                ) : (
                  "Se connecter"
                )}
              </button>
              
              <div className="auth-footer" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                <p style={{ margin: 10, padding: 10}}>Pas encore de compte?</p>
                <Link to="/signup" className="secondary-button">
                  S'inscrire
                </Link>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Login;