import React from 'react';
import './PendingUsers.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faTimes, faTrash } from '@fortawesome/free-solid-svg-icons';

function PendingUsers({ users, onApprove, onReject }) {
  return (
    <div className="pending-users-container">
      <h2 className="pending-users-title">Demandes en attente</h2>
      
      {users.length === 0 ? (
        <p className="no-pending-message">Aucune demande en attente</p>
      ) : (
        <div className="users-grid">
          {users.map(user => (
            <div key={user._id} className="user-card">
              <div className="user-avatar">
                {user.firstName.charAt(0)}{user.lastName.charAt(0)}
              </div>
              
              <div className="user-details">
                <h3 className="user-name">{user.firstName} {user.lastName}</h3>
                <p className="user-email">{user.email}</p>
                <div className="user-role-badge">
                  {user.position}
                </div>
              </div>
              
              <div className="user-actions">
                <button 
                  onClick={() => onApprove(user._id)}
                  className="action-btn approve-btn"
                  aria-label="Approuver"
                >
                  <FontAwesomeIcon icon={faCheck} />
                  <span className="btn-text">Approuver</span>
                </button>

                <button 
                  onClick={() => onReject(user._id)}
                  className="action-btn reject-btn"
                  aria-label="Refuser"
                >
                  <FontAwesomeIcon icon={faTimes} />
                  <span className="btn-text">Refuser</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default PendingUsers;