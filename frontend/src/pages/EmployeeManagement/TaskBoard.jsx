import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Plus,
  Calendar,
  AlertCircle,
  CheckCircle,
  Clock,
  Pause,
  XCircle,
  Users,
  Filter
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const TaskBoard = () => {
  const [tasks, setTasks] = useState([]);
  const [filteredTasks, setFilteredTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [priorityFilter, setPriorityFilter] = useState('');
  const [assignedToFilter, setAssignedToFilter] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [error, setError] = useState(null);

  // Form state for add task
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    priority: 'medium',
    start_date: '',
    deadline: '',
    is_urgent: false,
    is_recurring: false,
    requires_approval: false,
    estimated_hours: '',
    notes: '',
    tags: []
  });
  const [tagInput, setTagInput] = useState('');
  const [saving, setSaving] = useState(false);

  const statusColumns = [
    { id: 'pending', title: 'Pending', icon: Clock, color: 'blue' },
    { id: 'in_progress', title: 'In Progress', icon: AlertCircle, color: 'yellow' },
    { id: 'on_hold', title: 'On Hold', icon: Pause, color: 'orange' },
    { id: 'completed', title: 'Completed', icon: CheckCircle, color: 'green' },
    { id: 'cancelled', title: 'Cancelled', icon: XCircle, color: 'gray' }
  ];

  useEffect(() => {
    fetchTasks();
  }, []);

  useEffect(() => {
    filterTasks();
  }, [tasks, priorityFilter, assignedToFilter]);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('authToken');
      if (!token) return;
      const response = await axios.get(`${API_BASE_URL}/api/employee-management/tasks`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setTasks(response.data.tasks);
      setError(null);
    } catch (err) {
      console.error('Error fetching tasks:', err);
      setError(err.response?.data?.detail || 'Failed to fetch tasks');
    } finally {
      setLoading(false);
    }
  };

  const filterTasks = () => {
    let filtered = [...tasks];

    if (priorityFilter) {
      filtered = filtered.filter((task) => task.priority === priorityFilter);
    }

    if (assignedToFilter) {
      filtered = filtered.filter((task) =>
        task.assignments.some((a) => a.employee_id === assignedToFilter)
      );
    }

    setFilteredTasks(filtered);
  };

  const updateTaskStatus = async (taskId, newStatus) => {
    try {
      const token = localStorage.getItem('authToken');
      if (!token) return;
      await axios.put(
        `${API_BASE_URL}/api/employee-management/tasks/${taskId}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchTasks();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update task status');
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'high':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'low':
        return 'bg-green-100 text-green-800 border-green-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getStatusColor = (statusId) => {
    const column = statusColumns.find((col) => col.id === statusId);
    return column ? column.color : 'gray';
  };

  const isOverdue = (deadline, status) => {
    if (!deadline || status === 'completed' || status === 'cancelled') return false;
    return new Date(deadline) < new Date();
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'No deadline';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const handleAddTask = async (e) => {
    e.preventDefault();

    // Validation
    if (!taskForm.title.trim()) {
      alert('Task title is required');
      return;
    }

    try {
      setSaving(true);
      const token = localStorage.getItem('authToken');
      if (!token) return;

      // Prepare the data
      const taskData = {
        ...taskForm,
        tags: taskForm.tags.filter(tag => tag.trim() !== ''),
        estimated_hours: taskForm.estimated_hours ? parseFloat(taskForm.estimated_hours) : null
      };

      await axios.post(`${API_BASE_URL}/api/employee-management/tasks`, taskData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Reset form and close modal
      setTaskForm({
        title: '',
        description: '',
        priority: 'medium',
        start_date: '',
        deadline: '',
        is_urgent: false,
        is_recurring: false,
        requires_approval: false,
        estimated_hours: '',
        notes: '',
        tags: []
      });
      setShowAddModal(false);
      fetchTasks(); // Refresh the task board
    } catch (err) {
      console.error('Error adding task:', err);
      alert(err.response?.data?.detail || 'Failed to add task');
    } finally {
      setSaving(false);
    }
  };

  const handleTagAdd = () => {
    if (tagInput.trim()) {
      // Split by comma and process each tag
      const tagArray = tagInput.split(',').map(tag => tag.trim()).filter(tag => tag !== '');

      // Filter out tags that are already added and empty strings
      const newTags = tagArray.filter(tag =>
        tag !== '' && !taskForm.tags.includes(tag)
      );

      if (newTags.length > 0) {
        setTaskForm(prev => ({
          ...prev,
          tags: [...prev.tags, ...newTags]
        }));
        setTagInput('');
      }
    }
  };

  const handleTagRemove = (tagToRemove) => {
    setTaskForm(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleTagKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleTagAdd();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Task Board</h1>
          <p className="text-gray-600">Manage and track all tasks</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus size={20} className="mr-2" />
          Create Task
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex items-center mb-4">
          <Filter size={20} className="text-gray-500 mr-2" />
          <h2 className="font-semibold text-gray-900">Filters</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Assigned To</label>
            <input
              type="text"
              value={assignedToFilter}
              onChange={(e) => setAssignedToFilter(e.target.value)}
              placeholder="Filter by employee ID"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* Kanban Board */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {statusColumns.map((column) => {
          const Icon = column.icon;
          const columnTasks = filteredTasks.filter((task) => task.status === column.id);

          return (
            <div key={column.id} className="bg-gray-100 rounded-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center">
                  <Icon size={20} className={`text-${column.color}-600 mr-2`} />
                  <h3 className="font-semibold text-gray-900">{column.title}</h3>
                </div>
                <span className="bg-gray-200 text-gray-700 text-xs font-medium px-2 py-1 rounded-full">
                  {columnTasks.length}
                </span>
              </div>

              <div className="space-y-3">
                {columnTasks.map((task) => (
                  <div
                    key={task.id}
                    className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow p-4 cursor-pointer border-l-4"
                    style={{ borderLeftColor: `var(--color-${column.color}-500)` }}
                    onClick={() => setSelectedTask(task)}
                  >
                    {/* Priority Badge */}
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium border ${getPriorityColor(
                          task.priority
                        )}`}
                      >
                        {task.priority}
                      </span>
                      {isOverdue(task.deadline, task.status) && (
                        <span className="text-red-500" title="Overdue">
                          <AlertCircle size={16} />
                        </span>
                      )}
                    </div>

                    {/* Task Title */}
                    <h4 className="font-medium text-gray-900 mb-2 line-clamp-2">{task.title}</h4>

                    {/* Task Description */}
                    {task.description && (
                      <p className="text-sm text-gray-600 mb-3 line-clamp-2">{task.description}</p>
                    )}

                    {/* Deadline */}
                    <div className="flex items-center text-xs text-gray-500 mb-2">
                      <Calendar size={14} className="mr-1" />
                      {formatDate(task.deadline)}
                    </div>

                    {/* Assignments */}
                    {task.assignments && task.assignments.length > 0 && (
                      <div className="flex items-center text-xs text-gray-500">
                        <Users size={14} className="mr-1" />
                        {task.assignments.length} assigned
                      </div>
                    )}

                    {/* Status Change Buttons */}
                    {column.id !== 'completed' && column.id !== 'cancelled' && (
                      <div className="mt-3 pt-3 border-t border-gray-200 flex space-x-2">
                        {column.id === 'pending' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              updateTaskStatus(task.id, 'in_progress');
                            }}
                            className="flex-1 px-2 py-1 text-xs bg-yellow-50 text-yellow-700 rounded hover:bg-yellow-100"
                          >
                            Start
                          </button>
                        )}
                        {column.id === 'in_progress' && (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                updateTaskStatus(task.id, 'completed');
                              }}
                              className="flex-1 px-2 py-1 text-xs bg-green-50 text-green-700 rounded hover:bg-green-100"
                            >
                              Complete
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                updateTaskStatus(task.id, 'on_hold');
                              }}
                              className="flex-1 px-2 py-1 text-xs bg-orange-50 text-orange-700 rounded hover:bg-orange-100"
                            >
                              Hold
                            </button>
                          </>
                        )}
                        {column.id === 'on_hold' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              updateTaskStatus(task.id, 'in_progress');
                            }}
                            className="flex-1 px-2 py-1 text-xs bg-yellow-50 text-yellow-700 rounded hover:bg-yellow-100"
                          >
                            Resume
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}

                {columnTasks.length === 0 && (
                  <div className="text-center py-8 text-gray-400 text-sm">No tasks</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Task Detail Modal */}
      {selectedTask && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">{selectedTask.title}</h2>
                <div className="flex items-center space-x-2">
                  <span
                    className={`px-2 py-1 rounded text-xs font-medium ${getPriorityColor(
                      selectedTask.priority
                    )}`}
                  >
                    {selectedTask.priority}
                  </span>
                  <span className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-800">
                    {selectedTask.status.replace('_', ' ')}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedTask(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircle size={24} />
              </button>
            </div>

            {selectedTask.description && (
              <div className="mb-4">
                <h3 className="font-semibold text-gray-900 mb-2">Description</h3>
                <p className="text-gray-700">{selectedTask.description}</p>
              </div>
            )}

            <div className="mb-4">
              <h3 className="font-semibold text-gray-900 mb-2">Details</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center">
                  <Calendar size={16} className="text-gray-500 mr-2" />
                  <span className="text-gray-600">Deadline:</span>
                  <span className="ml-2 font-medium">{formatDate(selectedTask.deadline)}</span>
                  {isOverdue(selectedTask.deadline, selectedTask.status) && (
                    <span className="ml-2 text-red-600 font-medium">(Overdue)</span>
                  )}
                </div>
              </div>
            </div>

            {selectedTask.assignments && selectedTask.assignments.length > 0 && (
              <div className="mb-4">
                <h3 className="font-semibold text-gray-900 mb-2">Assigned To</h3>
                <div className="space-y-2">
                  {selectedTask.assignments.map((assignment) => (
                    <div
                      key={assignment.employee_id}
                      className="flex items-center justify-between p-2 bg-gray-50 rounded"
                    >
                      <div>
                        <p className="font-medium text-gray-900">{assignment.employee_code}</p>
                        {assignment.notes && (
                          <p className="text-sm text-gray-600">{assignment.notes}</p>
                        )}
                      </div>
                      <span className="text-xs text-gray-500">
                        {formatDate(assignment.assigned_at)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex space-x-2 pt-4 border-t border-gray-200">
              <button
                onClick={() => setSelectedTask(null)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Close
              </button>
              <button className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                Edit Task
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Task Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Create New Task</h2>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <form onSubmit={handleAddTask} className="space-y-6">
                {/* Basic Information */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Task Title *
                  </label>
                  <input
                    type="text"
                    value={taskForm.title}
                    onChange={(e) => setTaskForm(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., Implement user authentication system"
                    required
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={taskForm.description}
                    onChange={(e) => setTaskForm(prev => ({ ...prev, description: e.target.value }))}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Detailed description of the task..."
                  />
                </div>

                {/* Priority and Dates */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Priority
                    </label>
                    <select
                      value={taskForm.priority}
                      onChange={(e) => setTaskForm(prev => ({ ...prev, priority: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={taskForm.start_date}
                      onChange={(e) => setTaskForm(prev => ({ ...prev, start_date: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Deadline
                    </label>
                    <input
                      type="datetime-local"
                      value={taskForm.deadline}
                      onChange={(e) => setTaskForm(prev => ({ ...prev, deadline: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                {/* Estimated Hours */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Estimated Hours
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={taskForm.estimated_hours}
                    onChange={(e) => setTaskForm(prev => ({ ...prev, estimated_hours: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., 8.5"
                  />
                </div>

                {/* Task Options */}
                <div className="space-y-3">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Task Options
                  </label>
                  <div className="flex flex-wrap gap-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={taskForm.is_urgent}
                        onChange={(e) => setTaskForm(prev => ({ ...prev, is_urgent: e.target.checked }))}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <span className="ml-2 text-sm text-gray-700">Urgent</span>
                    </label>

                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={taskForm.is_recurring}
                        onChange={(e) => setTaskForm(prev => ({ ...prev, is_recurring: e.target.checked }))}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <span className="ml-2 text-sm text-gray-700">Recurring</span>
                    </label>

                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={taskForm.requires_approval}
                        onChange={(e) => setTaskForm(prev => ({ ...prev, requires_approval: e.target.checked }))}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <span className="ml-2 text-sm text-gray-700">Requires Approval</span>
                    </label>
                  </div>
                </div>

                {/* Tags Section */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tags
                  </label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyPress={handleTagKeyPress}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="e.g., frontend, backend, urgent (comma separated)"
                    />
                    <button
                      type="button"
                      onClick={handleTagAdd}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      Add Tags
                    </button>
                  </div>
                  {taskForm.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {taskForm.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                        >
                          {tag}
                          <button
                            type="button"
                            onClick={() => handleTagRemove(tag)}
                            className="ml-1 text-blue-600 hover:text-blue-800"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-gray-500 mt-1">Enter tags separated by commas, then press Enter or click Add Tags</p>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Additional Notes
                  </label>
                  <textarea
                    value={taskForm.notes}
                    onChange={(e) => setTaskForm(prev => ({ ...prev, notes: e.target.value }))}
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Any additional notes or requirements..."
                  />
                </div>

                {/* Form Actions */}
                <div className="flex space-x-3 pt-4 border-t">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={saving}
                  >
                    {saving ? (
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Creating...
                      </div>
                    ) : (
                      'Create Task'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskBoard;


