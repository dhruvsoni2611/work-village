import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const TaskManagerProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [taskManagerAuth, setTaskManagerAuth] = useState(null);
  const [validating, setValidating] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const validateTaskManagerAuth = async () => {
      // Check if user is authenticated first
      if (!isAuthenticated) {
        setValidating(false);
        return;
      }

      // Check for task manager credentials
      const storedAuth = localStorage.getItem('taskManagerAuth');
      
      if (!storedAuth) {
        setValidating(false);
        return;
      }

      try {
        const auth = JSON.parse(storedAuth);
        const token = localStorage.getItem('authToken');

        // Validate session with backend
        const response = await axios.post(
          `${API_BASE_URL}/api/task-manager-auth/validate`,
          null,
          {
            params: { admin_id: auth.adminId },
            headers: { Authorization: `Bearer ${token}` }
          }
        );

        if (response.data.valid) {
          setTaskManagerAuth(auth);
        } else {
          localStorage.removeItem('taskManagerAuth');
          setTaskManagerAuth(null);
        }
      } catch (error) {
        console.error('Task Manager auth validation failed:', error);
        localStorage.removeItem('taskManagerAuth');
        setTaskManagerAuth(null);
      } finally {
        setValidating(false);
      }
    };

    if (!authLoading) {
      validateTaskManagerAuth();
    }
  }, [isAuthenticated, authLoading]);

  // Show loading while checking authentication
  if (authLoading || validating) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Validating access...</p>
        </div>
      </div>
    );
  }

  // Redirect to main login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Redirect to task manager login if no task manager credentials
  if (!taskManagerAuth) {
    return <Navigate to="/task-manager-login" replace />;
  }

  // Render the protected component
  return children;
};

export default TaskManagerProtectedRoute;

