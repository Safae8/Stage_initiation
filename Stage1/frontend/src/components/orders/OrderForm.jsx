import React, { useState } from 'react';
import axios from 'axios';
import './OrderForm.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faPlus, 
  faTrash, 
  faCheck, 
  faTimes,
  faExclamationTriangle,
  faArrowDown,
  faCalendarAlt
} from '@fortawesome/free-solid-svg-icons';




function OrderForm({ onCreate, onClose, userRole }) {
  const [formData, setFormData] = useState({
    nomCommande: '',
    articles: [{ nom: '', quantite: 1, couleur: '', commentaire: '' }],
    deadline: '',
    priorite: 'normale'
  });


  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleArticleChange = (index, e) => {
    const { name, value } = e.target;
    const updated = [...formData.articles];
    updated[index][name] = value;
    setFormData({ ...formData, articles: updated });
  };

  const addArticle = () => {
    setFormData(prev => ({
      ...prev,
      articles: [...prev.articles, { nom: '', quantite: 1, couleur: '', commentaire: '' }]
    }));
  };

  const removeArticle = (index) => {
    if (formData.articles.length > 1) {
      const updated = formData.articles.filter((_, i) => i !== index);
      setFormData({ ...formData, articles: updated });
    }
  };

  const handleSubmit = async (e) => {
  e.preventDefault();
  setIsSubmitting(true);
  setError(null);

  try {
    const token = localStorage.getItem('token');
    await axios.post('http://localhost:5000/api/orders', formData, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    await onCreate();
    onClose();
  } catch (err) {
    // Gestion améliorée des erreurs
    let errorMsg = 'Erreur lors de la création';
    
    if (err.response?.data?.errors) {
      // Cas des erreurs de validation express-validator
      const validationErrors = err.response.data.errors;
      
      // Chercher spécifiquement l'erreur de deadline
      const deadlineError = validationErrors.find(error => 
        error.path === 'deadline' || error.msg.includes('deadline') || error.msg.includes('futur')
      );
      
      if (deadlineError) {
        errorMsg = 'La date limite doit être dans le futur';
      } else {
        // Prendre le premier message d'erreur
        errorMsg = validationErrors[0]?.msg || errorMsg;
      }
    } else if (err.response?.data?.error) {
      // Autres erreurs du serveur
      const serverError = err.response.data.error;
      
      if (serverError.includes('deadline') || serverError.includes('futur')) {
        errorMsg = 'La date limite doit être dans le futur';
      } else {
        errorMsg = serverError;
      }
    } else {
      errorMsg = err.message || 'Erreur de connexion';
    }
    
    setError(errorMsg);
  } finally {
    setIsSubmitting(false);
  }
};

  return (
    <form className="order-form" onSubmit={handleSubmit}>
      <h3>Créer une nouvelle commande</h3>
      {error && <div className="error-message">{error}</div>}

      <div className="form-group">
        <label>Référence de la commande *</label>
        <input
          type="text"
          name="nomCommande"
          value={formData.nomCommande}
          onChange={handleChange}
          required
          maxLength="100"
        />
      </div>

      <div className="form-group">
        <label>Articles</label>
        <div className="article-container">
          {formData.articles.map((article, index) => (
            <div key={index} className="article-group">
              {/* Première ligne - Nom et Quantité */}
              <div className="article-group-row">
                <div className="article-field">
                  <label>Nom article *</label>
                  <input
                    type="text"
                    name="nom"
                    value={article.nom}
                    onChange={(e) => handleArticleChange(index, e)}
                    required
                    maxLength="50"
                  />
                </div>
                <div className="article-field">
                  <label>Quantité *</label>
                  <input
                    type="number"
                    name="quantite"
                    value={article.quantite}
                    onChange={(e) => handleArticleChange(index, e)}
                    min="1"
                    required
                  />
                </div>
              </div>
              
              {/* Deuxième ligne - Couleur et Commentaire */}
              <div className="article-group-row">
                <div className="article-field">
                  <label>Couleur</label>
                  <input
                    type="text"
                    name="couleur"
                    value={article.couleur}
                    onChange={(e) => handleArticleChange(index, e)}
                    maxLength="30"
                  />
                </div>
                <div className="article-field">
                  <label>Commentaire</label>
                  <input
                    type="text"
                    name="commentaire"
                    value={article.commentaire}
                    onChange={(e) => handleArticleChange(index, e)}
                    maxLength="200"
                  />
                </div>
              </div>

              {formData.articles.length > 1 && (
                <div className="article-actions">
                  <button
                    type="button"
                    className="button button-danger"
                    onClick={() => removeArticle(index)}
                    disabled={isSubmitting}
                  >
                    <FontAwesomeIcon icon={faTrash} />
                    Supprimer
                  </button>
                </div>
              )}
            </div>
          ))}
          
          <div className="add-article-container">
            <button
              type="button"
              className="button button-success"
              onClick={addArticle}
              disabled={isSubmitting}
            >
              <FontAwesomeIcon icon={faPlus} />
              Ajouter un article
            </button>
          </div>
        </div>
      </div>

      <div className="form-group">
        <label>Deadline *</label>
        <input
          type="date"
          name="deadline"
          value={formData.deadline}
          onChange={(e) => {
            const date = new Date(e.target.value);
            const formattedDate = date.toISOString().split('T')[0];
            setFormData({...formData, deadline: formattedDate});
          }}
          min={new Date().toISOString().split('T')[0]}
          required
        />
      </div>

      <div className="form-group priority-select-container">
          <label>Priorité *</label>
          <select
            name="priorite"
            value={formData.priorite}
            onChange={handleChange}
            required
          >
            <option value="basse">Basse (non urgente)</option>
            <option value="normale">Normale</option>
            <option value="urgente">Urgente</option>
          </select>
          <div className={`priority-indicator ${formData.priorite}`} />
      </div>
      <div className="form-actions">
        <button 
          type="button" 
          className="button button-secondary"
          onClick={onClose} 
          disabled={isSubmitting}
        >
          <FontAwesomeIcon icon={faTimes} />
          Annuler
        </button>
        <button 
          type="submit" 
          className="button button-primary"
          disabled={isSubmitting}
        >
          <FontAwesomeIcon icon={isSubmitting ? faArrowDown : faCheck} spin={isSubmitting} />
          {isSubmitting ? 'En cours...' : 'Valider la commande'}
        </button>
      </div>
    </form>
  );
}

export default OrderForm;