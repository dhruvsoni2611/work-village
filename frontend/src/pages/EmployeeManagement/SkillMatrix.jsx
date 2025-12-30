import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Award, Plus, TrendingUp, Users, Filter } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const SkillMatrix = () => {
  const [skills, setSkills] = useState([]);
  const [skillCoverage, setSkillCoverage] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('authToken');
      if (!token) return;
      const headers = { Authorization: `Bearer ${token}` };

      const [skillsRes, coverageRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/employee-management/skills`, { headers }),
        axios.get(`${API_BASE_URL}/api/employee-management/dashboard/skill-coverage`, { headers })
      ]);

      setSkills(skillsRes.data.skills);
      setSkillCoverage(coverageRes.data.skill_coverage);
      setError(null);
    } catch (err) {
      console.error('Error fetching skill data:', err);
      setError(err.response?.data?.detail || 'Failed to fetch skill data');
    } finally {
      setLoading(false);
    }
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case 'technical':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'management':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'creative':
        return 'bg-pink-100 text-pink-800 border-pink-300';
      case 'communication':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'analytical':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const filteredCoverage = categoryFilter
    ? skillCoverage.filter((item) => item.category === categoryFilter)
    : skillCoverage;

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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Skill Matrix</h1>
          <p className="text-gray-600">Track team skills and expertise levels</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus size={20} className="mr-2" />
          Add Skill
        </button>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* Category Filter */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex items-center mb-4">
          <Filter size={20} className="text-gray-500 mr-2" />
          <h2 className="font-semibold text-gray-900">Filter by Category</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCategoryFilter('')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              categoryFilter === ''
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            All Categories
          </button>
          {['technical', 'management', 'creative', 'communication', 'analytical'].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                categoryFilter === cat
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {cat.charAt(0).toUpperCase() + cat.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Skill Coverage Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Total Skills</h3>
            <Award className="text-blue-500" size={24} />
          </div>
          <p className="text-3xl font-bold text-gray-900">{skills.length}</p>
          <p className="text-sm text-gray-600 mt-2">Across all categories</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Avg Coverage</h3>
            <Users className="text-green-500" size={24} />
          </div>
          <p className="text-3xl font-bold text-gray-900">
            {skillCoverage.length > 0
              ? (
                  skillCoverage.reduce((sum, s) => sum + s.total_employees, 0) / skillCoverage.length
                ).toFixed(1)
              : 0}
          </p>
          <p className="text-sm text-gray-600 mt-2">Employees per skill</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Expert Skills</h3>
            <TrendingUp className="text-purple-500" size={24} />
          </div>
          <p className="text-3xl font-bold text-gray-900">
            {skillCoverage.reduce((sum, s) => sum + s.expert_count, 0)}
          </p>
          <p className="text-sm text-gray-600 mt-2">Expert-level proficiencies</p>
        </div>
      </div>

      {/* Skill Coverage Table */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Skill Coverage Matrix</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Skill
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Expert
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Advanced
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Intermediate
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Beginner
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Coverage
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredCoverage.length > 0 ? (
                filteredCoverage.map((item) => {
                  const totalEmployees = item.total_employees || 0;
                  const coveragePercentage =
                    totalEmployees > 0 ? Math.min((totalEmployees / 10) * 100, 100) : 0;

                  return (
                    <tr key={item.skill_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Award size={16} className="text-gray-400 mr-2" />
                          <span className="text-sm font-medium text-gray-900">{item.skill_name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium border ${getCategoryColor(
                            item.category
                          )}`}
                        >
                          {item.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium text-gray-900">
                        {totalEmployees}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-purple-600">
                        {item.expert_count}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-blue-600">
                        {item.advanced_count}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-green-600">
                        {item.intermediate_count}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-600">
                        {item.beginner_count}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${
                              coveragePercentage > 75
                                ? 'bg-green-500'
                                : coveragePercentage > 50
                                ? 'bg-yellow-500'
                                : coveragePercentage > 25
                                ? 'bg-orange-500'
                                : 'bg-red-500'
                            }`}
                            style={{ width: `${coveragePercentage}%` }}
                          ></div>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="8" className="px-6 py-4 text-center text-gray-500">
                    No skills found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Skill Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-xl font-bold mb-4">Add New Skill</h2>
            <p className="text-gray-600 mb-4">
              Skill creation form would go here with fields for name, category, and description.
            </p>
            <div className="flex space-x-2">
              <button
                onClick={() => setShowAddModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SkillMatrix;


