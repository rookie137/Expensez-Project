import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import Login from './components/Login';
import EmployeeDashboard from './components/EmployeeDashboard';
import ManagerDashboard from './components/ManagerDashboard';
import EnhancedExpenseForm from './components/EnhancedExpenseForm';
import PrivateRoute from './components/PrivateRoute';
import axios from 'axios';
import './App.css';

function App() {
  const { isAuthenticated, user, accessToken } = useAuthStore();

  useEffect(() => {
    // Set axios default authorization header if user is authenticated
    if (accessToken) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
    }
  }, [accessToken]);

  return (
    <Router>
      <div className="App">
        <Routes>
          {/* Public Routes */}
          <Route 
            path="/login" 
            element={
              isAuthenticated ? (
                user?.role === 'MANAGER' ? (
                  <Navigate to="/manager/dashboard" replace />
                ) : (
                  <Navigate to="/dashboard" replace />
                )
              ) : (
                <Login />
              )
            } 
          />

          {/* Employee Routes */}
          <Route 
            path="/dashboard" 
            element={
              <PrivateRoute requiredRole="EMPLOYEE">
                <EmployeeDashboard />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/submit-expense" 
            element={
              <PrivateRoute requiredRole="EMPLOYEE">
                <EnhancedExpenseForm />
              </PrivateRoute>
            } 
          />

          {/* Manager Routes */}
          <Route 
            path="/manager/dashboard" 
            element={
              <PrivateRoute requiredRole="MANAGER">
                <ManagerDashboard />
              </PrivateRoute>
            } 
          />

          {/* Default Route */}
          <Route 
            path="/" 
            element={
              isAuthenticated ? (
                user?.role === 'MANAGER' ? (
                  <Navigate to="/manager/dashboard" replace />
                ) : (
                  <Navigate to="/dashboard" replace />
                )
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />

          {/* Catch all route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
