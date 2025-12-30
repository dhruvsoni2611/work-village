import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  Users,
  CheckSquare,
  AlertCircle,
  TrendingUp,
  Calendar,
  Activity
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const Dashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [workload, setWorkload] = useState([]);
  const [overdueTasksData, setOverdueTasksData] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('authToken');
      
      if (!token) {
        setError('Authentication required. Please login to the main app first.');
        setLoading(false);
        return;
      }
      
      const headers = { Authorization: `Bearer ${token}` };

      const [overviewRes, workloadRes, overdueRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/employee-management/dashboard/overview`, { headers }),
        axios.get(`${API_BASE_URL}/api/employee-management/dashboard/employee-workload`, { headers }),
        axios.get(`${API_BASE_URL}/api/employee-management/dashboard/overdue-tasks`, { headers })
      ]);

      setOverview(overviewRes.data);
      setWorkload(workloadRes.data.workload);
      setOverdueTasksData(overdueRes.data.overdue_tasks);
      setError(null);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError(err.response?.data?.detail || 'Failed to fetch dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md">
          <h3 className="text-red-800 font-semibold mb-2">Error</h3>
          <p className="text-red-600">{error}</p>
          <button
            onClick={fetchDashboardData}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Task Manager Dashboard</h1>
        <p className="text-gray-600">Manage employees, assign tasks, and track progress</p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <button
          onClick={() => navigate('/task-manager/employees')}
          className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow border-l-4 border-blue-500"
        >
          <Users className="text-blue-500 mb-2" size={32} />
          <h3 className="font-semibold text-gray-900">Employees</h3>
          <p className="text-2xl font-bold text-blue-600">{overview?.active_employees || 0}</p>
          <p className="text-sm text-gray-600">Active</p>
        </button>

        <button
          onClick={() => navigate('/task-manager/tasks')}
          className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow border-l-4 border-green-500"
        >
          <CheckSquare className="text-green-500 mb-2" size={32} />
          <h3 className="font-semibold text-gray-900">Total Tasks</h3>
          <p className="text-2xl font-bold text-green-600">{overview?.total_tasks || 0}</p>
          <p className="text-sm text-gray-600">
            {overview?.completed_tasks || 0} completed
          </p>
        </button>

        <button
          onClick={() => navigate('/task-manager/tasks?status=in_progress')}
          className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow border-l-4 border-yellow-500"
        >
          <Activity className="text-yellow-500 mb-2" size={32} />
          <h3 className="font-semibold text-gray-900">In Progress</h3>
          <p className="text-2xl font-bold text-yellow-600">{overview?.in_progress_tasks || 0}</p>
          <p className="text-sm text-gray-600">Active tasks</p>
        </button>

        <button
          onClick={() => navigate('/task-manager/tasks?overdue=true')}
          className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow border-l-4 border-red-500"
        >
          <AlertCircle className="text-red-500 mb-2" size={32} />
          <h3 className="font-semibold text-gray-900">Overdue</h3>
          <p className="text-2xl font-bold text-red-600">{overview?.overdue_tasks || 0}</p>
          <p className="text-sm text-gray-600">Needs attention</p>
        </button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Completion Rate</h3>
            <TrendingUp className="text-green-500" size={24} />
          </div>
          <p className="text-3xl font-bold text-gray-900">{overview?.completion_rate || 0}%</p>
          <p className="text-sm text-gray-600 mt-2">
            {overview?.completed_tasks || 0} of {overview?.total_tasks || 0} tasks completed
          </p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Avg Tasks per Employee</h3>
            <Users className="text-blue-500" size={24} />
          </div>
          <p className="text-3xl font-bold text-gray-900">
            {overview?.average_tasks_per_employee || 0}
          </p>
          <p className="text-sm text-gray-600 mt-2">Workload distribution</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">High Priority Tasks</h3>
            <AlertCircle className="text-orange-500" size={24} />
          </div>
          <p className="text-3xl font-bold text-gray-900">
            {(overview?.urgent_tasks || 0) + (overview?.high_priority_tasks || 0)}
          </p>
          <p className="text-sm text-gray-600 mt-2">
            {overview?.urgent_tasks || 0} urgent, {overview?.high_priority_tasks || 0} high
          </p>
        </div>
      </div>

      {/* Employee Workload */}
      <div className="bg-white rounded-lg shadow mb-8">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Employee Workload</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Employee
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Department
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Tasks
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  In Progress
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Completed
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Overdue
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {workload.length > 0 ? (
                workload.slice(0, 10).map((employee) => (
                  <tr key={employee.employee_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {employee.employee_code}
                        </div>
                        <div className="text-sm text-gray-500">{employee.position}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {employee.department || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium text-gray-900">
                      {employee.total_tasks}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-yellow-600">
                      {employee.in_progress_tasks}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-green-600">
                      {employee.completed_tasks}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-red-600">
                      {employee.overdue_tasks}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center text-gray-500">
                    No employees found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {workload.length > 10 && (
          <div className="p-4 border-t border-gray-200 text-center">
            <button
              onClick={() => navigate('/task-manager/employees')}
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              View all employees →
            </button>
          </div>
        )}
      </div>

      {/* Overdue Tasks */}
      {overdueTasksData.length > 0 && (
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Overdue Tasks</h2>
            <span className="bg-red-100 text-red-800 text-sm font-medium px-3 py-1 rounded-full">
              {overdueTasksData.length} tasks
            </span>
          </div>
          <div className="divide-y divide-gray-200">
            {overdueTasksData.slice(0, 5).map((task) => (
              <div key={task.task_id} className="p-6 hover:bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-sm font-medium text-gray-900">{task.title}</h3>
                    <div className="mt-2 flex items-center space-x-4 text-sm text-gray-500">
                      <span className="flex items-center">
                        <Calendar size={16} className="mr-1" />
                        Overdue by {task.days_overdue} day{task.days_overdue !== 1 ? 's' : ''}
                      </span>
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          task.priority === 'urgent'
                            ? 'bg-red-100 text-red-800'
                            : task.priority === 'high'
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {task.priority}
                      </span>
                    </div>
                    {task.assigned_employees.length > 0 && (
                      <div className="mt-2 text-sm text-gray-600">
                        Assigned to: {task.assigned_employees.join(', ')}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => navigate(`/task-manager/tasks?id=${task.task_id}`)}
                    className="ml-4 text-blue-600 hover:text-blue-700 text-sm font-medium"
                  >
                    View →
                  </button>
                </div>
              </div>
            ))}
          </div>
          {overdueTasksData.length > 5 && (
            <div className="p-4 border-t border-gray-200 text-center">
              <button
                onClick={() => navigate('/task-manager/tasks?overdue=true')}
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                View all overdue tasks →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Dashboard;

