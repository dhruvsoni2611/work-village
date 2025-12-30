import React from 'react';
import { Calendar, AlertCircle, Users, Clock } from 'lucide-react';

const TaskCard = ({ task, onClick, onStatusChange }) => {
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

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'blue';
      case 'in_progress':
        return 'yellow';
      case 'on_hold':
        return 'orange';
      case 'completed':
        return 'green';
      case 'cancelled':
        return 'gray';
      default:
        return 'gray';
    }
  };

  const isOverdue = (deadline, status) => {
    if (!deadline || status === 'completed' || status === 'cancelled') return false;
    return new Date(deadline) < new Date();
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'No deadline';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const statusColor = getStatusColor(task.status);

  return (
    <div
      className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow p-4 cursor-pointer border-l-4"
      style={{ borderLeftColor: `var(--color-${statusColor}-500)` }}
      onClick={onClick}
    >
      {/* Priority Badge */}
      <div className="flex items-center justify-between mb-2">
        <span className={`px-2 py-1 rounded text-xs font-medium border ${getPriorityColor(task.priority)}`}>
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
        <div className="flex items-center text-xs text-gray-500 mb-3">
          <Users size={14} className="mr-1" />
          {task.assignments.length} assigned
        </div>
      )}

      {/* Status Change Buttons */}
      {onStatusChange && task.status !== 'completed' && task.status !== 'cancelled' && (
        <div className="pt-3 border-t border-gray-200 flex space-x-2">
          {task.status === 'pending' && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onStatusChange(task.id, 'in_progress');
              }}
              className="flex-1 px-2 py-1 text-xs bg-yellow-50 text-yellow-700 rounded hover:bg-yellow-100 transition-colors"
            >
              <Clock size={12} className="inline mr-1" />
              Start
            </button>
          )}
          {task.status === 'in_progress' && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onStatusChange(task.id, 'completed');
                }}
                className="flex-1 px-2 py-1 text-xs bg-green-50 text-green-700 rounded hover:bg-green-100 transition-colors"
              >
                Complete
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onStatusChange(task.id, 'on_hold');
                }}
                className="flex-1 px-2 py-1 text-xs bg-orange-50 text-orange-700 rounded hover:bg-orange-100 transition-colors"
              >
                Hold
              </button>
            </>
          )}
          {task.status === 'on_hold' && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onStatusChange(task.id, 'in_progress');
              }}
              className="flex-1 px-2 py-1 text-xs bg-yellow-50 text-yellow-700 rounded hover:bg-yellow-100 transition-colors"
            >
              Resume
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default TaskCard;


