// StatsPanel.js
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import './StatsPanel.css';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend,
  TimeScale
} from 'chart.js';
import { useNavigate } from 'react-router-dom';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend,
  TimeScale
);

function StatsPanel() {
  const [stats, setStats] = useState(null);
//   const navigate = useNavigate();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get('/api/stats', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setStats(res.data);
      } catch (err) {
        console.error('Erreur stats :', err);
      }
    };

    fetchStats();
  }, []);


  if (!stats) return <div className="loading-dark">Chargement des statistiques...</div>;

  // Configuration commune des graphiques
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: '#e2e8f0',
          font: {
            size: 12
          }
        }
      }
    },
    scales: {
      x: {
        grid: {
          color: 'rgba(74, 85, 104, 0.5)'
        },
        ticks: {
          color: '#a0aec0'
        }
      },
      y: {
        grid: {
          color: 'rgba(74, 85, 104, 0.5)'
        },
        ticks: {
          color: '#a0aec0'
        },
        beginAtZero: true
      }
    }
  };

  const totalOrdersData = {
    labels: ['En cours', 'Terminées', 'Supprimées'],
    datasets: [{
      label: 'Commandes',
      data: [stats.inProgressOrders, stats.completedOrders, stats.totalDeleted],
      backgroundColor: ['#f6ad55', '#68d391', '#fc8181'],
      borderColor: ['#f6ad55', '#68d391', '#fc8181'],
      borderWidth: 1
    }]
  };

  const donutData = {
    labels: ['En cours', 'Terminées'],
    datasets: [{
      data: [stats.inProgressOrders, stats.completedOrders],
      backgroundColor: ['#63b3ed', '#68d391'],
      borderColor: ['#1a365d', '#22543d'],
      borderWidth: 1
    }]
  };

  // Répartition quotidienne des commandes
  const dayLabels = Object.keys(stats.ordersByDay).sort();
  const dayData = dayLabels.map(day => stats.ordersByDay[day]);

  const ordersByDayData = {
    labels: dayLabels,
    datasets: [
      {
        label: 'Commandes par jour',
        data: dayData,
        fill: true,
        backgroundColor: 'rgba(99, 179, 237, 0.2)',
        borderColor: 'rgba(99, 179, 237, 1)',
        tension: 0.3,
        pointBackgroundColor: '#fff',
        pointBorderColor: 'rgba(99, 179, 237, 1)'
      }
    ]
  };

  return (
    <div className="stats-dashboard-dark">
      <h2 className="dashboard-title">📊 Tableau de bord des Statistiques</h2>

      <div className="stats-grid">
        <div className="stat-card-dark">
          <h3>Total Commandes</h3>
          <p>{stats.totalOrders}</p>
          <div className="stat-icon">📦</div>
        </div>
        
        <div className="stat-card-dark">
          <h3>Retards</h3>
          <p>{stats.lateDeliveries}</p>
          <div className="stat-icon">⏱️</div>
        </div>
        
        <div className="stat-card-dark">
          <h3>Commandes supprimées</h3>
          <p>{stats.totalDeleted}</p>
          <div className="stat-icon">🗑️</div>
        </div>
        
        <div className="stat-card-dark">
          <h3>Rôle le plus supprimant</h3>
          <p>{stats.topDeleter}</p>
          <div className="stat-icon">👑</div>
        </div>
        
        <div className="stat-card-dark">
          <h3>Étape la plus lente</h3>
          <p>{stats.slowestStep}</p>
          <div className="stat-icon">🐢</div>
        </div>
      </div>

      <div className="charts-container">
        <div className="chart-container-dark">
          <h3>Répartition des commandes</h3>
          <div className="chart-wrapper">
            <Bar 
              data={totalOrdersData} 
              options={{
                ...chartOptions,
                plugins: {
                  ...chartOptions.plugins,
                  title: {
                    display: true,
                    text: 'Répartition des commandes',
                    color: '#e2e8f0'
                  }
                }
              }} 
            />
          </div>
        </div>

        <div className="chart-container-dark">
          <h3>Statut des commandes</h3>
          <div className="chart-wrapper">
            <Doughnut 
              data={donutData} 
              options={{
                ...chartOptions,
                plugins: {
                  ...chartOptions.plugins,
                  title: {
                    display: true,
                    text: 'Statut des commandes',
                    color: '#e2e8f0'
                  }
                }
              }} 
            />
          </div>
        </div>

        <div className="chart-container-dark full-width">
          <h3>Commandes par jour</h3>
          <div className="chart-wrapper">
            <Line 
              data={ordersByDayData} 
              options={{
                ...chartOptions,
                plugins: {
                  ...chartOptions.plugins,
                  title: {
                    display: true,
                    text: 'Évolution quotidienne des commandes',
                    color: '#e2e8f0'
                  }
                }
              }} 
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default StatsPanel;