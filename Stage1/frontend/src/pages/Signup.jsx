// // import React, { useState, useEffect } from 'react';
// // import axios from 'axios';
// // import { useNavigate } from 'react-router-dom';

// // function Signup() {
// //   const [formData, setFormData] = useState({
// //     firstName: '',
// //     lastName: '',
// //     email: '',
// //     password: '',
// //     position: 'stock'
// //   });

// //   const [isInitialSetup, setIsInitialSetup] = useState(false);
// //   const [loading, setLoading] = useState(true);
// //   const [error, setError] = useState('');
// //   const navigate = useNavigate();

// //   const positions = [
// //     { value: 'stock', label: 'Responsable Stock' },
// //     { value: 'designer', label: 'Designer' },
// //     { value: 'production', label: 'Responsable Production' },
// //     { value: 'delivery', label: 'Responsable Livraison' },
// //     { value: 'payment', label: 'Responsable Paiement' }
// //   ];

// //   useEffect(() => {
// //     const checkSystemStatus = async () => {
// //       try {
// //         const res = await axios.get('http://localhost:5000/api/auth/system-status');
// //         setIsInitialSetup(res.data.needsInitialSetup);
// //       } catch (err) {
// //         setError('Erreur de connexion au serveur');
// //         console.error(err);
// //       } finally {
// //         setLoading(false);
// //       }
// //     };
// //     checkSystemStatus();
// //   }, []);

// //   const handleChange = (e) => {
// //     const { name, value } = e.target;
// //     setFormData(prev => ({ ...prev, [name]: value }));
// //   };

// //   const handleSubmit = async (e) => {
// //     e.preventDefault();
// //     setError('');

// //     try {
// //       // Toujours poster vers /signup
// //       const endpoint = 'http://localhost:5000/api/auth/signup';

// //       // Préparer le payload attendu par le backend
// //       const payload = {
// //         firstName: formData.firstName,
// //         lastName: formData.lastName,
// //         email: formData.email,
// //         password: formData.password,
// //         position: isInitialSetup ? null : formData.position
// //       };

// //       const response = await axios.post(endpoint, payload);

// //       alert(response.data.message);
// //       navigate('/login');
// //     } catch (err) {
// //       setError(err.response?.data?.error || "Erreur lors de l'inscription");
// //       console.error(err);
// //     }
// //   };

// //   if (loading) {
// //     return <div className="loading">Vérification du système...</div>;
// //   }

// //   return (
// //     <div className="signup-container">
// //       <h2>{isInitialSetup ? 'Configuration Initiale - Création du Directeur' : 'Inscription Employé'}</h2>

// //       {error && <div className="error-message">{error}</div>}

// //       <form onSubmit={handleSubmit}>
// //         <div className="form-row">
// //           <div className="form-group">
// //             <label>Prénom</label>
// //             <input
// //               type="text"
// //               name="firstName"
// //               value={formData.firstName}
// //               onChange={handleChange}
// //               placeholder="Jean"
// //               required
// //             />
// //           </div>

// //           <div className="form-group">
// //             <label>Nom</label>
// //             <input
// //               type="text"
// //               name="lastName"
// //               value={formData.lastName}
// //               onChange={handleChange}
// //               placeholder="Dupont"
// //               required
// //             />
// //           </div>
// //         </div>

// //         <div className="form-group">
// //           <label>Email</label>
// //           <input
// //             type="email"
// //             name="email"
// //             value={formData.email}
// //             onChange={handleChange}
// //             placeholder="email@exemple.com"
// //             required
// //           />
// //         </div>

// //         <div className="form-group">
// //           <label>Mot de passe</label>
// //           <input
// //             type="password"
// //             name="password"
// //             value={formData.password}
// //             onChange={handleChange}
// //             placeholder="••••••••"
// //             minLength="8"
// //             required
// //           />
// //         </div>

// //         {!isInitialSetup && (
// //           <div className="form-group">
// //             <label>Poste</label>
// //             <select
// //               name="position"
// //               value={formData.position}
// //               onChange={handleChange}
// //               required
// //             >
// //               {positions.map((pos) => (
// //                 <option key={pos.value} value={pos.value}>
// //                   {pos.label}
// //                 </option>
// //               ))}
// //             </select>
// //           </div>
// //         )}

// //         <button type="submit" className="submit-btn">
// //           {isInitialSetup ? 'Créer le compte directeur' : "S'inscrire"}
// //         </button>
// //       </form>
// //     </div>
// //   );
// // }

// // export default Signup;
// import React, { useState, useEffect } from 'react';
// import axios from 'axios';
// import { useNavigate } from 'react-router-dom';

// function Signup() {
//   const [formData, setFormData] = useState({
//     firstName: '',
//     lastName: '',
//     email: '',
//     password: '',
//     position: 'stock'
//   });

//   const [directorExists, setDirectorExists] = useState(false);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState('');
//   const navigate = useNavigate();

//   const allPositions = [
//     { value: 'director', label: 'Directeur' },
//     { value: 'stock', label: 'Responsable Stock' },
//     { value: 'designer', label: 'Designer' },
//     { value: 'production', label: 'Responsable Production' },
//     { value: 'delivery', label: 'Responsable Livraison' },
//     { value: 'payment', label: 'Responsable Paiement' }
//   ];

//   const availablePositions = directorExists
//     ? allPositions.filter(pos => pos.value !== 'director')
//     : allPositions;

//   useEffect(() => {
//     const fetchDirectorStatus = async () => {
//       try {
//         const res = await axios.get('http://localhost:5000/api/auth/check-director');
//         setDirectorExists(res.data.directorExists);
//       } catch (err) {
//         setError("Erreur de connexion au serveur");
//         console.error(err);
//       } finally {
//         setLoading(false);
//       }
//     };

//     fetchDirectorStatus();
//   }, []);

//   const handleChange = (e) => {
//     const { name, value } = e.target;
//     setFormData(prev => ({ ...prev, [name]: value }));
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setError('');

//     try {
//       const response = await axios.post('http://localhost:5000/api/auth/signup', formData);
//       alert(response.data.message);
//       navigate('/login');
//     } catch (err) {
//       setError(err.response?.data?.error || 'Erreur lors de l\'inscription');
//     }
//   };

//   if (loading) {
//     return <div>Chargement...</div>;
//   }

//   return (
//     <div className="signup-container">
//       <h2>Inscription</h2>

//       {error && <div className="error-message">{error}</div>}

//       <form onSubmit={handleSubmit}>
//         <div className="form-group">
//           <label>Prénom</label>
//           <input
//             type="text"
//             name="firstName"
//             value={formData.firstName}
//             onChange={handleChange}
//             required
//           />
//         </div>

//         <div className="form-group">
//           <label>Nom</label>
//           <input
//             type="text"
//             name="lastName"
//             value={formData.lastName}
//             onChange={handleChange}
//             required
//           />
//         </div>

//         <div className="form-group">
//           <label>Email</label>
//           <input
//             type="email"
//             name="email"
//             value={formData.email}
//             onChange={handleChange}
//             required
//           />
//         </div>

//         <div className="form-group">
//           <label>Mot de passe</label>
//           <input
//             type="password"
//             name="password"
//             value={formData.password}
//             onChange={handleChange}
//             minLength={8}
//             required
//           />
//         </div>

//         <div className="form-group">
//           <label>Poste</label>
//           <select
//             name="position"
//             value={formData.position}
//             onChange={handleChange}
//             required
//           >
//             {availablePositions.map(pos => (
//               <option key={pos.value} value={pos.value}>
//                 {pos.label}
//               </option>
//             ))}
//           </select>

//           {formData.position === 'director' && (
//             <p className="form-note warning">
//               ⚠️ Ce rôle donne un accès complet à l’administration.
//             </p>
//           )}
//         </div>

//         <button type="submit" className="submit-btn">S'inscrire</button>
//       </form>
//     </div>
//   );
// }

// export default Signup;

