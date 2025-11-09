import { Routes, Route, Navigate } from 'react-router-dom';
import Signup from './components/Signup';
import Login from './components/Login';
import DirectorDashboard from './components/director/DirectorDashboard';
import ProtectedRoute from './components/ProtectedRoute';
import EmployeeDashboard from './components/employee/EmployeeDashboard';
import { SocketProvider } from './contexts/SocketContext';

function App() {
  return (
     <SocketProvider>
    <div className="App">
      <Routes>
        {/* Routes publiques */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />

        {/* Route protégée pour le directeur */}
        <Route 
          path="/director/dashboard/*" 
          element={
            <ProtectedRoute requiredRole="director">
              <DirectorDashboard />
            </ProtectedRoute>
          } 
        />

            <Route 
              path="/employee/stock/dashboard" 
              element={
                <ProtectedRoute requiredRole="stock">
                  <EmployeeDashboard role="stock" />
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/employee/designer/dashboard" 
              element={
                <ProtectedRoute requiredRole="designer">
                  <EmployeeDashboard role="designer" />
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/employee/production/dashboard" 
              element={
                <ProtectedRoute requiredRole="production">
                  <EmployeeDashboard role="production" />
                </ProtectedRoute>
              } 
            />

            <Route 
              path="/employee/delivery/dashboard" 
              element={
                <ProtectedRoute requiredRole="delivery">
                  <EmployeeDashboard role="delivery" />
                </ProtectedRoute>
              } 
            />


            <Route 
              path="/employee/payment/dashboard" 
              element={
                <ProtectedRoute requiredRole="payment">
                  <EmployeeDashboard role="payment" />
                </ProtectedRoute>
              } 
            />
            

        {/* Routes employés (commentées pour l'instant) */}
        {/* <Route path="/employee/*" element={<Navigate to="/login" replace />} /> */}
      </Routes>
    </div>
    </SocketProvider>
  );
}

export default App;