import React, { useState } from 'react';
import axios from 'axios';
import './OrderForm.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faSave, 
  faTimes,
  faPlus,
  faTrash
} from '@fortawesome/free-solid-svg-icons';

function EditOrderForm({ order, onUpdate, onClose, userRole }) {
  // Initialisation correcte de la date
  const initialDeadline = order.deadline 
    ? new Date(order.deadline).toISOString().split('T')[0] 
    : new Date().toISOString().split('T')[0];

  const [formData, setFormData] = useState({
    nomCommande: order.nomCommande || '',
    description: order.description || '',
    articles: order.articles.map(article => ({
      ...article,
      quantite: article.quantite.toString()
    })),
    deadline: initialDeadline,
    priorite: order.priorite || 'normale'
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleArticleChange = (index, e) => {
    const { name, value } = e.target;
    const updatedArticles = [...formData.articles];
    updatedArticles[index][name] = value;
    setFormData(prev => ({ ...prev, articles: updatedArticles }));
  };

  const addArticle = () => {
    setFormData(prev => ({
      ...prev,
      articles: [...prev.articles, { nom: '', quantite: '1', couleur: '', commentaire: '' }]
    }));
  };

  const removeArticle = (index) => {
    if (formData.articles.length > 1) {
      const updatedArticles = formData.articles.filter((_, i) => i !== index);
      setFormData(prev => ({ ...prev, articles: updatedArticles }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Token d\'authentification manquant');
      }

      // Préparation des données à envoyer
      const payload = {
        ...formData,
        deadline: new Date(formData.deadline).toISOString(),
        articles: formData.articles.map(article => ({
          ...article,
          quantite: parseInt(article.quantite) || 1
        }))
      };

      const response = await axios.put(
        `http://localhost:5000/api/orders/${order._id}`,
        payload,
        {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.data && response.data.success) {
        onUpdate(response.data.order || response.data);
        onClose();
      } else {
        throw new Error(response.data?.message || 'Réponse inattendue du serveur');
      }
    } catch (err) {
      console.error('Erreur lors de la mise à jour:', err);
      setError(
        err.response?.data?.message || 
        err.response?.data?.error || 
        err.message || 
        'Une erreur est survenue lors de la mise à jour'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="edit-modal-overlay">
      <div className="modal-content">
        <form className="order-form" onSubmit={handleSubmit}>
          <h3>Modifier la commande</h3>
          
          {error && (
            <div className="error-message" style={{ color: 'red', marginBottom: '15px' }}>
              {error}
            </div>
          )}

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
              onChange={handleChange}
              required
              min={new Date().toISOString().split('T')[0]}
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
              <FontAwesomeIcon icon={faSave} />
              {isSubmitting ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditOrderForm;