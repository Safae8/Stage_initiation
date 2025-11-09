import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faChartLine, 
  faUserCheck, 
  faCog,
  faSignOutAlt,
  faBars,
  faTimes,
  faClipboardList,
  faUserMinus,
  faHistory,
  faChartBar,
  faComments // Nouvelle icône pour les messages
} from '@fortawesome/free-solid-svg-icons';
import './Sidebar.css';

const iconMap = {
  chart: faChartLine,
  users: faUserCheck,
  settings: faCog,
  logout: faSignOutAlt,
  userMinus: faUserMinus,
  orders: faClipboardList,
  history: faHistory,
  analytics: faChartBar,
  messages: faComments // Ajout de l'icône messages
};

function Sidebar({ tabs, activeTab, onChangeTab, onLogout, unreadMessagesCount = 0 }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <>
      <button 
        className="mobile-menu-toggle"
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
      >
        <FontAwesomeIcon icon={isMobileMenuOpen ? faTimes : faBars} />
        {unreadMessagesCount > 0 && (
          <span className="message-badge">{unreadMessagesCount}</span>
        )}
      </button>

      <nav className={`sidebar ${isMobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          <h3>Menu Principal</h3>
          {unreadMessagesCount > 0 && (
            <span className="message-badge">{unreadMessagesCount} nouveaux messages</span>
          )}
        </div>
        
        <ul className="sidebar-tabs">
          {tabs.map(tab => (
            <li
              key={tab.id}
              className={`tab-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => {
                onChangeTab(tab.id);
                setIsMobileMenuOpen(false);
              }}
            >
              <FontAwesomeIcon icon={iconMap[tab.icon]} className="tab-icon" />
              <span>{tab.label}</span>
              {tab.id === 'messages' && unreadMessagesCount > 0 && (
                <span className="message-indicator"></span>
              )}
            </li>
          ))}
          
          <li 
            className="tab-item logout-item" 
            onClick={() => {
              onLogout();
              setIsMobileMenuOpen(false);
            }}
          >
            <FontAwesomeIcon icon={faSignOutAlt} className="tab-icon" />
            <span>Déconnexion</span>
          </li>
        </ul>
        
        <div className="sidebar-footer">
          <p className="app-version">Version 1.1.0</p>
        </div>
      </nav>
    </>
  );
}

export default Sidebar;