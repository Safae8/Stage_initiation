import { Navigate } from 'react-router-dom';

function ProtectedRoute({ children, requiredRole, requiredApproval }) {
  const user = JSON.parse(localStorage.getItem('user'));
  
  if (!user) return <Navigate to="/login" />;
  
  if (requiredRole && user.position !== requiredRole) {
    return <Navigate to="/login" />;
  }
  
  if (requiredApproval && !user.isApproved) {
    return <Navigate to="/login" />;
  }

  return children;
}

export default ProtectedRoute;