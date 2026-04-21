# Application de Gestion de Workflow - Stage d'Initiation

Ce projet a été réalisé dans le cadre d'un stage d'initiation. Il s'agit d'une application web complète (stack MERN) permettant de gérer les flux de commandes et de tâches à travers différents départements d'une entreprise. L'application intègre une gestion avancée des rôles et des fonctionnalités en temps réel.

 **Lien du dépôt GitHub :** [https://github.com/Safae8/Stage_initiation.git]

##  Technologies Utilisées

- **Frontend :** React.js, React Router DOM, Axios, Socket.io-client, Chart.js, Recharts, Tailwind CSS / Vanilla CSS.
- **Backend :** Node.js, Express.js, MongoDB (Mongoose), Socket.io (pour le temps réel), JWT (Authentification), Node-cron.

##  Fonctionnalités Principales

- **Tableaux de bord spécifiques selon le rôle :**
  - **Directeur (Director) :** Vue globale sur les statistiques, gestion des employés, suivi de l'avancement des commandes.
  - **Départements (Stock, Designer, Production, Delivery, Payment) :** Chaque employé accède uniquement aux commandes et tâches liées à son département.
- **Communication en temps réel :** Notifications instantanées et messagerie intégrée grâce à Socket.io.
- **Suivi des commandes :** Pipeline de progression complet, du stock jusqu'au paiement final.
- **Tâches automatisées :** Nettoyage programmé des historiques via des tâches Cron.
- **Authentification sécurisée :** Système de connexion et de protection des routes basé sur les rôles.

##  Structure du Projet

Voici un aperçu de l'arborescence globale du projet :

```text
Stage1/
│
├── backend/                  # Serveur Node.js & Express
│   ├── controllers/          # Logique métier et traitement des requêtes
│   ├── middleware/           # Middlewares (authentification, gestion des rôles, etc.)
│   ├── models/               # Schémas de base de données (MongoDB / Mongoose)
│   ├── routes/               # Définition des endpoints de l'API REST
│   ├── utils/                # Fonctions utilitaires
│   ├── server.js             # Point d'entrée principal du serveur backend
│   └── socket.js             # Configuration et gestion des WebSockets (Socket.io)
│
├── frontend/                 # Interface utilisateur React.js
│   ├── public/               # Fichiers statiques et index.html
│   └── src/                  # Code source de l'application React
│       ├── components/       # Composants UI réutilisables
│       ├── contexts/         # Gestion d'état global avec React Context
│       ├── pages/            # Les différentes vues/pages de l'application
│       ├── services/         # Appels API via Axios vers le backend
│       ├── App.js            # Composant racine et routage principal
│       └── index.js          # Point de montage de l'application React
│
└── README.md                 # Ce fichier de documentation
```

##  Comment lancer le projet localement

### Prérequis
- [Node.js](https://nodejs.org/) installé sur votre machine.
- Une instance [MongoDB](https://www.mongodb.com/) (locale ou MongoDB Atlas).

### 1. Cloner le dépôt
```bash
git clone https://github.com/Safae8/Stage_initiation.git
cd Stage_initiation/Stage1
```

### 2. Configuration du Backend
```bash
# Se déplacer dans le dossier backend
cd backend

# Installer les dépendances
npm install

# Configurer les variables d'environnement
# Créez un fichier .env dans le dossier backend avec au minimum :
# PORT=5000
# MONGODB_URI=votre_lien_de_connexion_mongodb
# JWT_SECRET=votre_cle_secrete_jwt

# Lancer le serveur
node server.js
```
Le backend devrait démarrer sur `http://localhost:5000`.

### 3. Configuration du Frontend
Ouvrez un nouveau terminal pour lancer la partie React :
```bash
# Depuis la racine du projet (Stage1), se déplacer dans le frontend
cd frontend

# Installer les dépendances
npm install

# Lancer l'application React
npm start
```
L'interface utilisateur s'ouvrira automatiquement dans votre navigateur sur `http://localhost:3000`.

---

*Projet développé par Safae dans le cadre de son stage d'initiation.*
