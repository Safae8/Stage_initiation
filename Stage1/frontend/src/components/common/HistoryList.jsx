import React, { useEffect, useState } from 'react';
import axios from 'axios';
import './HistoryList.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUser, faBox, faList, faCalendarAlt, faFlag, faFilter } from '@fortawesome/free-solid-svg-icons';

const HistoryList = ({ searchTerm = '' }) => {
  const [history, setHistory] = useState([]);
  const [filteredHistory, setFilteredHistory] = useState([]);
  const [expandedItems, setExpandedItems] = useState({});
  const [activeFilter, setActiveFilter] = useState(null);
  const [filterValue, setFilterValue] = useState(null);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get('/api/history', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setHistory(res.data);
        setFilteredHistory(res.data);
      } catch (err) {
        console.error("Erreur de récupération de l'historique :", err);
      }
    };
    fetchHistory();
  }, []);

  useEffect(() => {
    let result = [...history];

    if (activeFilter) {
      switch (activeFilter) {
        case 'priority':
          result = result.filter(item => item.priorite === filterValue);
          break;
        case 'date':
          const targetDate = new Date(filterValue);
          result = result.filter(item => {
            const itemDate = new Date(item.deletedAt);
            return itemDate.toDateString() === targetDate.toDateString();
          });
          break;
        case 'completed':
          result = result.filter(item =>
            Object.values(item.workflow).every(step => step.status === 'completed')
          );
          break;
        default:
          break;
      }
    }

    if (searchTerm) {
      result = result.filter(item =>
        item.orderName.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredHistory(result);
  }, [activeFilter, filterValue, history, searchTerm]);

  const toggleExpand = (id) => {
    setExpandedItems(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const uniqueDates = [...new Set(
    history.map(item => new Date(item.deletedAt).toDateString())
  )];

  const uniquePriorities = [...new Set(history.map(item => item.priorite))];

  const groupedByDate = filteredHistory.reduce((acc, entry) => {
    const date = new Date(entry.deletedAt).toLocaleDateString();
    if (!acc[date]) acc[date] = [];
    acc[date].push(entry);
    return acc;
  }, {});

  return (
    <div className="hl-container">
      <div className="hl-header">
        <h2 className="hl-title">📜 Historique des Commandes Supprimées</h2>

        <div className="hl-filter-menu">
          <button
            className={`hl-filter-btn ${activeFilter === 'priority' ? 'active' : ''}`}
            onClick={() => setActiveFilter('priority')}
          >
            <FontAwesomeIcon icon={faFilter} /> Par Priorité
          </button>

          <button
            className={`hl-filter-btn ${activeFilter === 'date' ? 'active' : ''}`}
            onClick={() => setActiveFilter('date')}
          >
            <FontAwesomeIcon icon={faCalendarAlt} /> Par Date
          </button>

          <button
            className={`hl-filter-btn ${activeFilter === 'completed' ? 'active' : ''}`}
            onClick={() => {
              setActiveFilter('completed');
              setFilterValue(true);
            }}
          >
            <FontAwesomeIcon icon={faFlag} /> Complètement Terminées
          </button>

          <button
            className="hl-filter-btn"
            onClick={() => setActiveFilter(null)}
          >
            Tout Afficher
          </button>
        </div>

        {activeFilter === 'priority' && (
          <div className="hl-sub-filter">
            {uniquePriorities.map(priority => (
              <button
                key={priority}
                className={`hl-sub-filter-btn ${filterValue === priority ? 'active' : ''}`}
                onClick={() => setFilterValue(priority)}
              >
                {priority}
              </button>
            ))}
          </div>
        )}

        {activeFilter === 'date' && (
          <div className="hl-sub-filter">
            {uniqueDates.slice(0, 10).map(date => (
              <button
                key={date}
                className={`hl-sub-filter-btn ${filterValue === date ? 'active' : ''}`}
                onClick={() => setFilterValue(date)}
              >
                {new Date(date).toLocaleDateString()}
              </button>
            ))}
          </div>
        )}
      </div>

      {Object.entries(groupedByDate).map(([date, entries]) => (
        <div key={date} className="hl-date-group">
          <h4 className="hl-date-label">{date}</h4>
          {entries.map((item, index) => (
            <div className={`hl-item ${expandedItems[item._id] ? 'hl-expanded' : ''}`} key={index}>
              <div
                className={`hl-summary ${
                    searchTerm && item.orderName.toLowerCase().includes(searchTerm.toLowerCase())
                    ? 'hl-highlighted'
                    : ''
                }`}
                onClick={() => toggleExpand(item._id)}
              >
                <div className="hl-summary-text">
                  <p>
                    <FontAwesomeIcon icon={faBox} />{' '}
                    <strong>{item.orderName}</strong> -
                    Priorité: <span className={`hl-priority-${item.priorite}`}>
                      {item.priorite}
                    </span>
                  </p>
                  <small className="hl-summary-meta">
                    <FontAwesomeIcon icon={faUser} /> Supprimé par: {item.deletedByName} ({item.deletedByRole})
                  </small>
                </div>
                <div className="hl-expand-icon">
                  {expandedItems[item._id] ? '▲' : '▼'}
                </div>
              </div>

              <div className="hl-details">
                <div className="hl-detail-section">
                  <h5 className="hl-detail-title">
                    <FontAwesomeIcon icon={faList} /> Articles
                  </h5>
                  <div className="hl-articles-table-container">
                    <table className="hl-articles-table">
                      <thead>
                        <tr>
                          <th>Nom</th>
                          <th>Quantité</th>
                          <th>Couleur</th>
                          <th>Commentaire</th>
                        </tr>
                      </thead>
                      <tbody>
                        {item.articles.map((article, idx) => (
                          <tr key={idx} className="hl-article-row">
                            <td>{article.nom}</td>
                            <td>{article.quantite}</td>
                            <td>{article.couleur || '-'}</td>
                            <td>{article.commentaire || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="hl-detail-section">
                  <h5 className="hl-detail-title">
                    <FontAwesomeIcon icon={faCalendarAlt} /> Dates
                  </h5>
                  <p className="hl-date-info">Créée le: {new Date(item.createdAt).toLocaleString()}</p>
                  <p className="hl-date-info">Deadline: {new Date(item.deadline).toLocaleDateString()}</p>
                  <p className="hl-date-info">Supprimée le: {new Date(item.deletedAt).toLocaleString()}</p>
                </div>

                <div className="hl-detail-section">
                  <h5 className="hl-detail-title">
                    <FontAwesomeIcon icon={faFlag} /> Workflow
                  </h5>
                  <div className="hl-workflow-statuses">
                    {Object.entries(item.workflow).map(([step, data]) => (
                      <div key={step} className="hl-workflow-step">
                        <span className="hl-step-name">{step}:</span>
                        <span className={`hl-status-${data.status}`}>
                          {data.status === 'pending' ? 'En attente' :
                          data.status === 'inProgress' ? 'En cours' : 'Terminé'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};

export default HistoryList;