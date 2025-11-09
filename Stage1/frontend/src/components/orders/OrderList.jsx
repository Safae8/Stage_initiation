import React, { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrash } from '@fortawesome/free-solid-svg-icons';
import './OrderList.css';
import { faEdit } from '@fortawesome/free-solid-svg-icons';

function OrderCard({ 
  order, 
  userRole, 
  onStartTask, 
  onCompleteTask, 
  onViewDetails, 
  isHighlighted, 
  onDelete, 
  onUpdate,
  onEditClick // Nouvelle prop reçue du parent
}) {
  const [expanded, setExpanded] = useState(false);
  const [localWorkflow, setLocalWorkflow] = useState(order.workflow || {});
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const steps = ['stock', 'designer', 'production', 'delivery', 'payment'];

  useEffect(() => {
    setLocalWorkflow(order.workflow || {});
  }, [order.workflow]);

  const getPreviousStep = (step) => {
    const index = steps.indexOf(step);
    return index > 0 ? steps[index - 1] : null;
  };

  const isDeadlinePassed = new Date(order.deadline) < new Date() && order.currentStep !== 'completed';

  // Rôle directeur interdit de commencer ou terminer
  const isDirector = userRole === 'director' || userRole === 'directeur';

  // Étape courante de la commande (indiquée par order.currentStep)
  const currentStep = order.currentStep;
  const currentStatus = localWorkflow[currentStep]?.status || 'pending';

  // Vérifie que l'utilisateur est bien sur l'étape courante
  const isCurrentUserStep = userRole === currentStep;

  // Vérifie que l'étape précédente est terminée (sauf pour la première étape)
  const prevStep = getPreviousStep(currentStep);
  const prevCompleted = prevStep ? localWorkflow[prevStep]?.status === 'completed' : true;

  // Règles pour activer les boutons
  const canStart = !isDirector && isCurrentUserStep && currentStatus === 'pending' && prevCompleted && !isDeadlinePassed;
const canComplete = !isDirector && isCurrentUserStep && currentStatus === 'inProgress' && !isDeadlinePassed;

  const handleStart = async () => {
    if (!canStart) return;
    try {
      await onStartTask(order._id, currentStep);
      setLocalWorkflow(prev => ({
        ...prev,
        [currentStep]: {
          ...prev[currentStep],
          status: 'inProgress',
          startedAt: new Date().toISOString(),
        }
      }));
    } catch (error) {
      console.error("Erreur lors du démarrage de la tâche :", error);
    }
  };

  const handleComplete = async () => {
    if (!canComplete) return;
    try {
      await onCompleteTask(order._id, currentStep);
      setLocalWorkflow(prev => ({
        ...prev,
        [currentStep]: {
          ...prev[currentStep],
          status: 'completed',
          completedAt: new Date().toISOString(),
          completedBy: userRole,
        }
      }));
    } catch (error) {
      console.error("Erreur lors de la complétion de la tâche :", error);
    }
  };

  const handleDeleteClick = (e) => {
    e.stopPropagation();
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = () => {
    onDelete(order._id);
    setShowDeleteModal(false);
  };

  const handleCancelDelete = () => {
    setShowDeleteModal(false);
  };

  const handleEditClick = (e) => {
    e.stopPropagation();
    onEditClick(order); // Appel de la fonction parente
  };

  // Calcul progression globale en %
  const completedStepsCount = steps.filter(step => localWorkflow[step]?.status === 'completed').length;
  const inProgressStepsCount = steps.filter(step => localWorkflow[step]?.status === 'inProgress').length;
  const progressPercent = ((completedStepsCount + (inProgressStepsCount > 0 ? 0.5 : 0)) / steps.length) * 100;

  const getPriorityColor = () => {
    switch (order.priorite) {
      case 'urgente': return 'urgent';
      case 'normale': return 'normal';
      case 'basse': return 'low';
      default: return '';
    }
  };

  const getStatusLabel = (status) => {
    switch(status) {
      case 'pending': return 'Pas encore commencé';
      case 'inProgress': return 'En cours';
      case 'completed': return 'Terminé';
      default: return status;
    }
  };

  const translateRole = (role) => {
    const roles = {
      'director': 'Directeur',
      'stock': 'Stock',
      'designer': 'Designer',
      'production': 'Production',
      'delivery': 'Livraison',
      'payment': 'Paiement'
    };
    return roles[role] || role;
  };

  return (
    <div 
      className={`order-card ${getPriorityColor()} ${expanded ? 'expanded' : ''} ${isHighlighted ? 'highlighted' : ''}`}
      id={`order-${order._id}`} 
    >
      {/* Bouton de suppression */}
      <button 
        className="delete-icon-btn" 
        onClick={handleDeleteClick}
        title="Supprimer cette commande"
      >
        <FontAwesomeIcon icon={faTrash} />
      </button>

      <button 
        className="edit-icon-btn" 
        onClick={handleEditClick}
        title="Modifier cette commande"
      >
        <FontAwesomeIcon icon={faEdit} />
      </button>

      <div className="order-header">
        <h3>{order.nomCommande}</h3>
        <span className="priority">{order.priorite.toUpperCase()}</span>
        {isHighlighted && <span className="exact-match-badge">Correspondance exacte</span>}
      </div>

      <p className="description">{order.description}</p>

      <div className="progress-bar-container">
        <div className="progress-bar">
          <div className="progress" style={{ width: `${progressPercent}%` }} />
        </div>
        <span className="progress-percent">{Math.round(progressPercent)}%</span>
      </div>

      <p className="deadline"><strong>Deadline:</strong> {new Date(order.deadline).toLocaleDateString()}</p>
      <p className="created-by">
        <strong>Créé par:</strong> {order.createdBy ? `${order.createdBy.firstName} ${order.createdBy.lastName}` : 'Utilisateur inconnu'} ({translateRole(order.createdByRole)})
      </p>

      {expanded && (
        <div className="order-details">
          <div className="details-section">
            <h4>Articles</h4>
            <div className="articles-table-container">
              <table className="articles-table">
                <thead>
                  <tr>
                    <th>Nom</th>
                    <th>Quantité</th>
                    <th>Couleur</th>
                    <th>Commentaire</th>
                  </tr>
                </thead>
                <tbody>
                  {order.articles.map((article, index) => (
                    <tr key={index}>
                      <td className="article-name">{article.nom}</td>
                      <td className="article-quantity">{article.quantite}</td>
                      <td className="article-color">
                        {article.couleur && (
                          <span className="color-badge" style={{ backgroundColor: article.couleur }} />
                        )}
                        {article.couleur}
                      </td>
                      <td className="article-comment" title={article.commentaire || undefined}>
                        {article.commentaire || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="details-section">
            <h4>Progression des tâches</h4>
            <div className="workflow-status">
              {steps.map(step => (
                <div key={step} className="workflow-step">
                  <span className="step-name">{translateRole(step)}:</span>
                  <span className={`step-status ${localWorkflow[step]?.status || 'pending'}`}>
                    {getStatusLabel(localWorkflow[step]?.status || 'pending')}
                  </span>
                  {localWorkflow[step]?.completedBy && (
                    <span className="completed-by">par {translateRole(localWorkflow[step].completedBy)}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="actions">
        <button
          className="details-btn"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? 'Réduire' : 'Détails'}
        </button>

        <button
  className="start-btn"
  onClick={handleStart}
  disabled={!canStart}
  title={
    isDeadlinePassed
      ? "Deadline dépassée - Modifiez la deadline pour commencer"
      : isDirector
        ? "Directeur : pas d'accès à cette action"
        : !canStart
          ? (currentStatus !== 'pending' 
              ? 'Tâche déjà commencée ou terminée' 
              : 'Étape précédente non terminée ou pas votre rôle')
          : 'Commencer cette tâche'
  }
>
  Commencer
</button>

<button
  className="complete-btn"
  onClick={handleComplete}
  disabled={!canComplete}
  title={
    isDeadlinePassed
      ? "Deadline dépassée - Modifiez la deadline pour terminer"
      : isDirector
        ? "Directeur : pas d'accès à cette action"
        : !canComplete
          ? (currentStatus !== 'inProgress' ? 'Tâche non commencée' : 'Pas votre rôle')
          : 'Terminer cette tâche'
  }
>
  Terminer
</button>
      </div>

      {/* Modal de confirmation de suppression */}
      {showDeleteModal && (
        <div className="modal-overlay">
          <div className="modal-container">
            <h3>Confirmation de suppression</h3>
            <p>Voulez-vous vraiment supprimer la commande "{order.nomCommande}" ?</p>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={handleCancelDelete}>
                Annuler
              </button>
              <button className="confirm-btn" onClick={handleConfirmDelete}>
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default OrderCard;