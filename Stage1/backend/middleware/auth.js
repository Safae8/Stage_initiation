const jwt = require('jsonwebtoken');
module.exports = (req, res, next) => {
  const authHeader = req.headers['authorization'];

  // console.log('Authorization header:', authHeader);

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token manquant ou invalide' });
  }

  const token = authHeader.split(' ')[1];

  // console.log('Token:', token);

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      id: decoded.id,
      position: decoded.position,
      firstName: decoded.firstName, // <-- ajoute ces champs si présents dans token
      lastName: decoded.lastName
    };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token invalide' });
  }
};
