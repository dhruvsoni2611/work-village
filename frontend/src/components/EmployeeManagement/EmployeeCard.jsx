import React from 'react';
import { Award, Edit, Trash2, Calendar } from 'lucide-react';

const EmployeeCard = ({ employee, onEdit, onDeactivate }) => {
  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      case 'on_leave':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getProficiencyColor = (level) => {
    switch (level) {
      case 'expert':
        return 'bg-purple-100 text-purple-800';
      case 'advanced':
        return 'bg-blue-100 text-blue-800';
      case 'intermediate':
        return 'bg-green-100 text-green-800';
      case 'beginner':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow">
      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900">{employee.employee_code}</h3>
            <p className="text-sm text-gray-600">{employee.position || 'No position'}</p>
            <p className="text-sm text-gray-500">{employee.department || 'No department'}</p>
          </div>
          <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(employee.status)}`}>
            {employee.status}
          </span>
        </div>

        {/* Skills */}
        {employee.skills && employee.skills.length > 0 && (
          <div className="mb-4">
            <div className="flex items-center mb-2">
              <Award size={16} className="text-gray-500 mr-1" />
              <span className="text-sm font-medium text-gray-700">Skills</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {employee.skills.slice(0, 3).map((skill) => (
                <span
                  key={skill.skill_id}
                  className={`px-2 py-1 rounded text-xs font-medium ${getProficiencyColor(
                    skill.proficiency_level
                  )}`}
                  title={`${skill.skill_name} - ${skill.proficiency_level}`}
                >
                  {skill.skill_name}
                </span>
              ))}
              {employee.skills.length > 3 && (
                <span className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-600">
                  +{employee.skills.length - 3} more
                </span>
              )}
            </div>
          </div>
        )}

        {/* Created Date */}
        <div className="flex items-center text-xs text-gray-500 mb-4">
          <Calendar size={14} className="mr-1" />
          Joined {formatDate(employee.created_at)}
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-2 pt-4 border-t border-gray-200">
          <button
            onClick={() => onEdit(employee)}
            className="flex-1 px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors flex items-center justify-center"
          >
            <Edit size={16} className="mr-1" />
            Edit
          </button>
          <button
            onClick={() => onDeactivate(employee.id)}
            className="flex-1 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center justify-center"
            disabled={employee.status === 'inactive'}
          >
            <Trash2 size={16} className="mr-1" />
            Deactivate
          </button>
        </div>
      </div>
    </div>
  );
};

export default EmployeeCard;


