import React from 'react';
import './ApprovedUsers.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrash } from '@fortawesome/free-solid-svg-icons';

function ApprovedUsers({ users, onRemove }) {
  return (
    <div className="approved-users-container">
      <h3>Employés validés</h3>
      {users.length === 0 ? (
        <p>Aucun employé validé.</p>
      ) : (
        <table className="approved-users-table">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Email</th>
              <th>Poste</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr key={user._id}>
                <td>{user.firstName} {user.lastName}</td>
                <td>{user.email}</td>
                <td>{user.position}</td>
                <td>
                  <button onClick={() => onRemove(user._id)} className="delete-button">
                    <FontAwesomeIcon icon={faTrash} /> Supprimer
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default ApprovedUsers;
