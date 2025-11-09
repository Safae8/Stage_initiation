// src/components/orders/DeleteConfirmationModal.js
import React from 'react';
import './DeleteConfirmationModal.css';

function DeleteConfirmationModal({ isOpen, onCancel, onConfirm, orderName }) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-container">
        <h3>Confirmation de suppression</h3>
        <p>Voulez-vous vraiment supprimer la commande "{orderName}" ?</p>
        <div className="modal-actions">
          <button className="cancel-btn" onClick={onCancel}>
            Annuler
          </button>
          <button className="confirm-btn" onClick={onConfirm}>
            Confirmer
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeleteConfirmationModal;