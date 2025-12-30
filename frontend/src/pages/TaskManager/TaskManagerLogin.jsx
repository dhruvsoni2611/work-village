import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Lock, User, AlertCircle, CheckSquare } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const TaskManagerLogin = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    fullName: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [canCreateMore, setCanCreateMore] = useState(true);

  // Validate username (exactly 8 characters)
  const validateUsername = (username) => {
    return username.length === 8 && /^[a-zA-Z0-9]+$/.test(username);
  };

  // Validate password (exactly 4 digits)
  const validatePassword = (password) => {
    return password.length === 4 && /^\d{4}$/.test(password);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    // Enforce character limits
    if (name === 'username' && value.length > 8) return;
    if (name === 'password' && value.length > 4) return;
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    
    if (!validateUsername(formData.username)) {
      setError('Username must be exactly 8 characters (letters/numbers only)');
      return;
    }
    
    if (!validatePassword(formData.password)) {
      setError('Password must be exactly 4 digits');
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem('authToken');
      
      if (!token) {
        setError('Main app authentication required. Please login first.');
        setLoading(false);
        return;
      }
      
      const response = await axios.post(
        `${API_BASE_URL}/api/task-manager-auth/login`,
        {
          username: formData.username,
          password: formData.password
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        // Store task manager credentials
        localStorage.setItem('taskManagerAuth', JSON.stringify({
          adminId: response.data.admin_id,
          username: response.data.username,
          fullName: response.data.full_name,
          loginTime: new Date().toISOString()
        }));
        
        // Navigate to task manager dashboard
        navigate('/task-manager/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    
    if (!formData.fullName) {
      setError('Full name is required');
      return;
    }
    
    if (!validateUsername(formData.username)) {
      setError('Username must be exactly 8 characters (letters/numbers only)');
      return;
    }
    
    if (!validatePassword(formData.password)) {
      setError('Password must be exactly 4 digits');
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem('authToken');
      
      if (!token) {
        setError('Main app authentication required. Please login first.');
        setLoading(false);
        return;
      }
      
      const response = await axios.post(
        `${API_BASE_URL}/api/task-manager-auth/register`,
        {
          username: formData.username,
          password: formData.password,
          full_name: formData.fullName
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        alert('Task Manager Admin created successfully! Please login.');
        setMode('login');
        setFormData({ username: '', password: '', fullName: '' });
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const checkAdminLimit = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await axios.get(
        `${API_BASE_URL}/api/task-manager-auth/can-create`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      setCanCreateMore(response.data.can_create);
    } catch (err) {
      console.error('Error checking admin limit:', err);
    }
  };

  React.useEffect(() => {
    if (mode === 'register') {
      checkAdminLimit();
    }
  }, [mode]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-8 text-white text-center">
          <CheckSquare size={48} className="mx-auto mb-4" />
          <h1 className="text-3xl font-bold mb-2">Task Manager</h1>
          <p className="text-blue-100">Secure Admin Access</p>
        </div>

        {/* Form */}
        <div className="p-8">
          {/* Mode Toggle */}
          <div className="flex mb-6 bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setMode('login')}
              className={`flex-1 py-2 px-4 rounded-md font-medium transition-all ${
                mode === 'login'
                  ? 'bg-white text-blue-600 shadow'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Login
            </button>
            <button
              onClick={() => setMode('register')}
              className={`flex-1 py-2 px-4 rounded-md font-medium transition-all ${
                mode === 'register'
                  ? 'bg-white text-blue-600 shadow'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Register
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center text-red-800">
              <AlertCircle size={20} className="mr-2 flex-shrink-0" />
              <span className="text-sm">{error}</span>
            </div>
          )}

          {/* Registration Limit Warning */}
          {mode === 'register' && !canCreateMore && (
            <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800">
              <p className="text-sm">
                Maximum limit reached! You can only create 2 task manager admins.
              </p>
            </div>
          )}

          <form onSubmit={mode === 'login' ? handleLogin : handleRegister}>
            {/* Full Name (Register only) */}
            {mode === 'register' && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name
                </label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter full name"
                  required
                  disabled={!canCreateMore}
                />
              </div>
            )}

            {/* Username */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Username
                <span className="text-gray-500 text-xs ml-2">(exactly 8 characters)</span>
              </label>
              <div className="relative">
                <User className="absolute left-3 top-3.5 text-gray-400" size={20} />
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleInputChange}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="8 chars"
                  maxLength={8}
                  required
                  disabled={mode === 'register' && !canCreateMore}
                />
                <span className="absolute right-3 top-3.5 text-xs text-gray-500">
                  {formData.username.length}/8
                </span>
              </div>
            </div>

            {/* Password */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
                <span className="text-gray-500 text-xs ml-2">(4 digits only)</span>
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3.5 text-gray-400" size={20} />
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="4 digits"
                  maxLength={4}
                  pattern="\d{4}"
                  required
                  disabled={mode === 'register' && !canCreateMore}
                />
                <span className="absolute right-3 top-3.5 text-xs text-gray-500">
                  {formData.password.length}/4
                </span>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || (mode === 'register' && !canCreateMore)}
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Processing...
                </span>
              ) : mode === 'login' ? (
                'Login to Task Manager'
              ) : (
                'Create Admin Account'
              )}
            </button>
          </form>

          {/* Info Text */}
          <div className="mt-6 text-center text-sm text-gray-600">
            {mode === 'login' ? (
              <p>
                Don't have credentials?{' '}
                <button
                  onClick={() => setMode('register')}
                  className="text-blue-600 hover:text-blue-700 font-medium"
                >
                  Register a Task Manager Admin
                </button>
              </p>
            ) : (
              <p>
                Already have credentials?{' '}
                <button
                  onClick={() => setMode('login')}
                  className="text-blue-600 hover:text-blue-700 font-medium"
                >
                  Login here
                </button>
              </p>
            )}
          </div>

          {/* Admin Limit Info */}
          {mode === 'register' && (
            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-xs text-blue-800 text-center">
                💡 Each user can create up to 2 Task Manager admins
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TaskManagerLogin;

