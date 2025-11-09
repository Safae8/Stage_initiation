// src/components/orders/OrdersTable.js
import React, { useState } from 'react';
import './OrdersTable.css';
import DeleteConfirmationModal from './DeleteConfirmationModal';

function OrdersTable({ orders, onDelete, onRowClick }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const handleDeleteClick = (order, e) => {
    e.stopPropagation(); // Empêche la propagation du clic à la ligne
    setSelectedOrder(order);
    setModalOpen(true);
  };

  const handleConfirmDelete = () => {
    onDelete(selectedOrder._id);
    setModalOpen(false);
  };

  const handleCancelDelete = () => {
    setModalOpen(false);
  };

  const handleRowClick = (order) => {
    if (onRowClick) {
      onRowClick(order._id);
    }
  };

  return (
    <div className="orders-table-container">
      <h2>Liste des Commandes</h2>
      <table className="orders-table">
        <thead>
          <tr>
            <th>Nom</th>
            <th>Deadline</th>
            <th>Priorité</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {orders.length > 0 ? (
            orders.map(order => (
              <tr 
                key={order._id} 
                onClick={() => handleRowClick(order)}
                className="clickable-row"
              >
                <td>{order.nomCommande}</td>
                <td>{new Date(order.deadline).toLocaleDateString()}</td>
                <td data-priority={order.priorite.toLowerCase()}>{order.priorite}</td>
                <td>
                  <button
                    className="delete-btn"
                    onClick={(e) => handleDeleteClick(order, e)}
                  >
                    Supprimer
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="4" className="no-results">
                Aucune commande trouvée
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <DeleteConfirmationModal
        isOpen={modalOpen}
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
        orderName={selectedOrder?.nomCommande || ''}
      />
    </div>
  );
}

export default OrdersTable;