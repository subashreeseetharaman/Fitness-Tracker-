import { useEffect, useState, useCallback } from 'react';
import { toast } from 'react-toastify';
import api from '../utils/api';
import WorkoutModal from '../components/WorkoutModal';
import './Workouts.css';

const CATEGORIES = ['All', 'Cardio', 'Strength', 'Flexibility', 'Sports', 'Other'];

const BADGE_CLASS = {
  Cardio: 'badge-cardio', Strength: 'badge-strength',
  Flexibility: 'badge-flexibility', Sports: 'badge-sports', Other: 'badge-other',
};

const DATE_PRESETS = [
  { label: 'All Time', value: '' },
  { label: 'Today', value: 'today' },
  { label: 'This Week', value: 'week' },
  { label: 'This Month', value: 'month' },
];

function getDateRange(preset) {
  const now = new Date();
  if (preset === 'today') {
    const d = now.toISOString().split('T')[0];
    return { startDate: d, endDate: d };
  }
  if (preset === 'week') {
    const start = new Date(now);
    start.setDate(now.getDate() - now.getDay());
    return { startDate: start.toISOString().split('T')[0], endDate: now.toISOString().split('T')[0] };
  }
  if (preset === 'month') {
    return {
      startDate: new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0],
      endDate: now.toISOString().split('T')[0],
    };
  }
  return { startDate: '', endDate: '' };
}

export default function Workouts() {
  const [workouts, setWorkouts] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editWorkout, setEditWorkout] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const [filters, setFilters] = useState({
    search: '', category: 'All', datePreset: '', sortBy: 'date', order: 'desc',
  });

  const fetchWorkouts = useCallback(async () => {
    setLoading(true);
    const { startDate, endDate } = getDateRange(filters.datePreset);
    const params = {
      page, limit: 10,
      search: filters.search,
      category: filters.category,
      sortBy: filters.sortBy,
      order: filters.order,
      ...(startDate && { startDate }),
      ...(endDate && { endDate }),
    };
    try {
      const res = await api.get('/workouts', { params });
      setWorkouts(res.data.workouts);
      setTotal(res.data.total);
      setPages(res.data.pages);
    } catch { toast.error('Failed to load workouts'); }
    finally { setLoading(false); }
  }, [page, filters]);

  useEffect(() => { fetchWorkouts(); }, [fetchWorkouts]);

  const handleDelete = async (id) => {
    try {
      await api.delete(`/workouts/${id}`);
      toast.success('Workout deleted');
      setDeleteId(null);
      fetchWorkouts();
    } catch { toast.error('Failed to delete'); }
  };

  const handleExport = async () => {
    try {
      const res = await api.get('/workouts/export/csv', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url; a.download = 'workouts.csv'; a.click();
      window.URL.revokeObjectURL(url);
    } catch { toast.error('Export failed'); }
  };

  const setFilter = (key, val) => {
    setFilters(f => ({ ...f, [key]: val }));
    setPage(1);
  };

  return (
    <div className="workouts-page">
      <div className="page-header">
        <h1 className="page-title">💪 Workouts</h1>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn-ghost" onClick={handleExport}>⬇ Export CSV</button>
          <button className="btn-primary" onClick={() => { setEditWorkout(null); setShowModal(true); }}>
            + Log Workout
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card filters-bar">
        <input
          type="text" placeholder="🔍 Search exercise..."
          value={filters.search}
          onChange={e => setFilter('search', e.target.value)}
          style={{ maxWidth: 220 }}
        />

        <div className="filter-group">
          {CATEGORIES.map(c => (
            <button
              key={c}
              className={`filter-chip ${filters.category === c ? 'active' : ''}`}
              onClick={() => setFilter('category', c)}
            >{c}</button>
          ))}
        </div>

        <div className="filter-group">
          {DATE_PRESETS.map(p => (
            <button
              key={p.value}
              className={`filter-chip ${filters.datePreset === p.value ? 'active' : ''}`}
              onClick={() => setFilter('datePreset', p.value)}
            >{p.label}</button>
          ))}
        </div>

        <select
          value={`${filters.sortBy}_${filters.order}`}
          onChange={e => {
            const [sortBy, order] = e.target.value.split('_');
            setFilter('sortBy', sortBy);
            setFilters(f => ({ ...f, order }));
          }}
          style={{ maxWidth: 180 }}
        >
          <option value="date_desc">Newest First</option>
          <option value="date_asc">Oldest First</option>
          <option value="caloriesBurned_desc">Most Calories</option>
          <option value="duration_desc">Longest Duration</option>
        </select>
      </div>

      {/* Table */}
      <div className="card table-card">
        <div className="table-info">
          {total} workout{total !== 1 ? 's' : ''} found
        </div>

        {loading ? (
          <div className="spinner" />
        ) : workouts.length === 0 ? (
          <div className="empty-state">
            <div className="icon">🏃</div>
            <h3>No workouts found</h3>
            <p>Log your first workout to get started</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="workouts-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Exercise</th>
                  <th>Category</th>
                  <th>Duration</th>
                  <th>Calories</th>
                  <th>Details</th>
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {workouts.map(w => (
                  <tr key={w._id}>
                    <td className="td-date">{new Date(w.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                    <td><strong>{w.exerciseName}</strong></td>
                    <td><span className={`badge ${BADGE_CLASS[w.category] || 'badge-other'}`}>{w.category}</span></td>
                    <td>{w.duration} min</td>
                    <td>🔥 {w.caloriesBurned} kcal</td>
                    <td className="td-details">
                      {w.sets && <span>{w.sets}×{w.reps}</span>}
                      {w.weight && <span>{w.weight}kg</span>}
                      {!w.sets && !w.weight && <span className="dim">—</span>}
                    </td>
                    <td className="td-notes">{w.notes || <span className="dim">—</span>}</td>
                    <td>
                      <div className="row-actions">
                        <button className="icon-btn" onClick={() => { setEditWorkout(w); setShowModal(true); }} title="Edit">✏️</button>
                        <button className="icon-btn danger" onClick={() => setDeleteId(w._id)} title="Delete">🗑</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pages > 1 && (
          <div className="pagination">
            <button className="btn-ghost" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
            <span className="page-info">Page {page} of {pages}</span>
            <button className="btn-ghost" disabled={page === pages} onClick={() => setPage(p => p + 1)}>Next →</button>
          </div>
        )}
      </div>

      {/* Workout Modal */}
      {showModal && (
        <WorkoutModal
          workout={editWorkout}
          onClose={() => setShowModal(false)}
          onSave={() => { setShowModal(false); fetchWorkouts(); }}
        />
      )}

      {/* Delete Confirm Modal */}
      {deleteId && (
        <div className="modal-overlay" onClick={() => setDeleteId(null)}>
          <div className="modal" style={{ maxWidth: 380 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Delete Workout?</h2>
              <button className="close-btn" onClick={() => setDeleteId(null)}>✕</button>
            </div>
            <p style={{ padding: '0 1.5rem', color: 'var(--text-muted)' }}>
              This action cannot be undone. The workout will be permanently removed.
            </p>
            <div className="modal-footer" style={{ padding: '1rem 1.5rem 1.5rem' }}>
              <button className="btn-ghost" onClick={() => setDeleteId(null)}>Cancel</button>
              <button className="btn-danger" onClick={() => handleDelete(deleteId)}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
