import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faUser, 
  faEnvelope, 
  faLock, 
  faBriefcase,
  faExclamationCircle,
  faCheckCircle
} from '@fortawesome/free-solid-svg-icons';
import { 
  faEye, 
  faEyeSlash 
} from '@fortawesome/free-solid-svg-icons';
import './Signup.css';
import logo from './assets/logo.png';


function Signup() {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    position: ''
  });

  const [fieldErrors, setFieldErrors] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    position: '',
    general: ''
  });

  const [showPassword, setShowPassword] = useState(false);

  const [directorStatus, setDirectorStatus] = useState({
    exists: false,
    canRegister: true
  });
  const [success, setSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const checkDirector = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/auth/check-director');
        setDirectorStatus({
          exists: res.data.directorExists,
          canRegister: res.data.canRegisterDirector
        });
      } catch (err) {
        setFieldErrors(prev => ({
          ...prev,
          general: 'Erreur de connexion au serveur'
        }));
      }
    };
    checkDirector();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setFieldErrors(prev => ({ ...prev, [name]: '', general: '' }));
  };

  const validateForm = () => {
    const newErrors = {
      firstName: formData.firstName.trim() ? '' : 'Le prénom est requis',
      lastName: formData.lastName.trim() ? '' : 'Le nom est requis',
      email: /^\S+@\S+\.\S+$/.test(formData.email) ? '' : 'Email invalide',
      password: formData.password.length >= 8 ? '' : '8 caractères minimum',
      position: formData.position ? '' : 'Sélectionnez un rôle'
    };

    setFieldErrors(newErrors);
    return !Object.values(newErrors).some(error => error);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFieldErrors({
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      position: '',
      general: ''
    });
    
    if (!validateForm()) {
      setIsSubmitting(false);
      return;
    }

    try {
      const res = await axios.post('http://localhost:5000/api/auth/signup', formData);
      
      setSuccess(res.data.message);
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        position: ''
      });

      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      let errorMessage = 'Erreur lors de l\'inscription';
      
      if (err.response) {
        if (err.response.status === 409 || err.response.data.error?.includes('E11000')) {
          errorMessage = 'Un compte existe déjà avec cette adresse email';
          setFieldErrors(prev => ({
            ...prev,
            email: 'Cet email est déjà utilisé',
            general: errorMessage
          }));
        } else {
          errorMessage = err.response.data.message || errorMessage;
          setFieldErrors(prev => ({
            ...prev,
            general: errorMessage
          }));
        }
      } else {
        setFieldErrors(prev => ({
          ...prev,
          general: 'Erreur de connexion au serveur'
        }));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const roles = [
    { value: 'director', label: 'Directeur' },
    { value: 'stock', label: 'Responsable Stock' },
    { value: 'designer', label: 'Designer' },
    { value: 'production', label: 'Responsable Production' },
    { value: 'delivery', label: 'Responsable Livraison' },
    { value: 'payment', label: 'Responsable Paiement' }
  ];

  return (
    <div className="split-screen">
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
          <p className="subtitle-animation">Créez votre compte pour accéder à notre plateforme de gestion</p>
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

      <div className="right-panel">
        <div className="auth-container">
          <h2 className="auth-title">
            <span className="creative-title">
              {['I','N','S','C','R','I','P','T','I','O','N'].map((letter, i) => (
                <span key={i} className="letter" style={{ '--i': i }}>{letter}</span>
              ))}
            </span>
          </h2>
          
          {fieldErrors.general && (
            <div className="auth-message error">
              <FontAwesomeIcon icon={faExclamationCircle} className="message-icon" />
              <div>
                <p>{fieldErrors.general}</p>
                {fieldErrors.general.includes('existe déjà') && (
                  <Link to="/login" className="login-link">Se connecter</Link>
                )}
              </div>
            </div>
          )}
          
          {success && (
            <div className="auth-message success">
              <FontAwesomeIcon icon={faCheckCircle} className="message-icon" />
              <div>{success}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-fields">
              <div className="input-group">
                <FontAwesomeIcon icon={faUser} className="input-icon" />
                <input
                  type="text"
                  name="firstName"
                  placeholder="Prénom"
                  value={formData.firstName}
                  onChange={handleChange}
                  className={fieldErrors.firstName ? 'error-field' : ''}
                />
                {fieldErrors.firstName && <span className="field-error">{fieldErrors.firstName}</span>}
              </div>
              
              <div className="input-group">
                <FontAwesomeIcon icon={faUser} className="input-icon" />
                <input
                  type="text"
                  name="lastName"
                  placeholder="Nom"
                  value={formData.lastName}
                  onChange={handleChange}
                  className={fieldErrors.lastName ? 'error-field' : ''}
                />
                {fieldErrors.lastName && <span className="field-error">{fieldErrors.lastName}</span>}
              </div>
              
              <div className="input-group">
                <FontAwesomeIcon icon={faEnvelope} className="input-icon" />
                <input
                  type="email"
                  name="email"
                  placeholder="E-mail"
                  value={formData.email}
                  onChange={handleChange}
                  className={fieldErrors.email ? 'error-field' : ''}
                />
                {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
              </div>
              
              <div className="input-group">
                <FontAwesomeIcon icon={faLock} className="input-icon" />
                <input
                  type={showPassword ? "text" : "password"}  // Basculer entre texte et mot de passe
                  name="password"
                  placeholder="Mot de passe (min. 8 caractères)"
                  value={formData.password}
                  onChange={handleChange}
                  className={fieldErrors.password ? 'error-field' : ''}
                />
                {/* Ajoutez l'icône œil */}
                <FontAwesomeIcon 
                  icon={showPassword ? faEyeSlash : faEye}
                  className="password-toggle-icon"
                  onClick={() => setShowPassword(!showPassword)}
                />
                {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
              </div>
              
              <div className="input-group">
                <FontAwesomeIcon icon={faBriefcase} className="input-icon" />
                <select
                  name="position"
                  value={formData.position}
                  onChange={handleChange}
                  className={fieldErrors.position ? 'error-field' : ''}
                >
                  <option value="">Sélectionnez un rôle</option>
                  {roles.map(role => (
                    <option 
                      key={role.value} 
                      value={role.value} 
                      disabled={role.value === 'director' && !directorStatus.canRegister}
                    >
                      {role.label}
                      {role.value === 'director' && directorStatus.exists && ' (Déjà existant)'}
                    </option>
                  ))}
                </select>
                {fieldErrors.position && <span className="field-error">{fieldErrors.position}</span>}
              </div>
            </div>

            <div className="form-actions">
              <button 
                type="submit" 
                className="auth-button primary-button"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="button-spinner"></span>
                    <span>En cours...</span>
                  </>
                ) : (
                  "S'inscrire"
                )}
              </button>
              
              <div className="auth-footer" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                <p style={{ margin: 10, padding: 10}}>Vous avez déjà un compte?</p>
                <Link to="/login" className="secondary-button">
                  Se connecter
                </Link>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Signup;