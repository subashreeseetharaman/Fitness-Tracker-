import { useState, useEffect } from 'react';
import api from '../utils/api';
import { toast } from 'react-toastify';
import './Modal.css';

const CATEGORIES = ['Cardio', 'Strength', 'Flexibility', 'Sports', 'Other'];

const defaultForm = {
  exerciseName: '', category: 'Cardio', duration: '', caloriesBurned: '',
  sets: '', reps: '', weight: '', date: new Date().toISOString().split('T')[0], notes: '',
};

export default function WorkoutModal({ workout, onClose, onSave }) {
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (workout) {
      setForm({
        exerciseName: workout.exerciseName || '',
        category: workout.category || 'Cardio',
        duration: workout.duration || '',
        caloriesBurned: workout.caloriesBurned || '',
        sets: workout.sets || '',
        reps: workout.reps || '',
        weight: workout.weight || '',
        date: workout.date ? workout.date.split('T')[0] : new Date().toISOString().split('T')[0],
        notes: workout.notes || '',
      });
    }
  }, [workout]);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const payload = {
      ...form,
      duration: Number(form.duration),
      caloriesBurned: Number(form.caloriesBurned),
      sets: form.sets ? Number(form.sets) : undefined,
      reps: form.reps ? Number(form.reps) : undefined,
      weight: form.weight ? Number(form.weight) : undefined,
    };
    try {
      if (workout?._id) {
        await api.put(`/workouts/${workout._id}`, payload);
        toast.success('Workout updated!');
      } else {
        await api.post('/workouts', payload);
        toast.success('Workout logged! 💪');
      }
      onSave();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save workout');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{workout?._id ? 'Edit Workout' : 'Log Workout'}</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Exercise Name *</label>
              <input placeholder="e.g. Running, Bench Press" required
                value={form.exerciseName} onChange={e => set('exerciseName', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Category *</label>
              <select value={form.category} onChange={e => set('category', e.target.value)}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Duration (minutes) *</label>
              <input type="number" placeholder="30" min="1" required
                value={form.duration} onChange={e => set('duration', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Calories Burned *</label>
              <input type="number" placeholder="200" min="0" required
                value={form.caloriesBurned} onChange={e => set('caloriesBurned', e.target.value)} />
            </div>
          </div>

          {(form.category === 'Strength') && (
            <div className="form-row">
              <div className="form-group">
                <label>Sets</label>
                <input type="number" placeholder="3" min="1"
                  value={form.sets} onChange={e => set('sets', e.target.value)} />
              </div>
              <div className="form-group">
                <label>Reps</label>
                <input type="number" placeholder="12" min="1"
                  value={form.reps} onChange={e => set('reps', e.target.value)} />
              </div>
            </div>
          )}

          {form.category === 'Strength' && (
            <div className="form-group">
              <label>Weight (kg)</label>
              <input type="number" placeholder="60" min="0" step="0.5"
                value={form.weight} onChange={e => set('weight', e.target.value)} />
            </div>
          )}

          <div className="form-group">
            <label>Date *</label>
            <input type="date" required
              value={form.date} onChange={e => set('date', e.target.value)} />
          </div>

          <div className="form-group">
            <label>Notes (optional)</label>
            <textarea rows={2} placeholder="How did it go? Any PRs?"
              value={form.notes} onChange={e => set('notes', e.target.value)}
              style={{ resize: 'vertical' }} />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Saving...' : workout?._id ? 'Update' : 'Log Workout'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
