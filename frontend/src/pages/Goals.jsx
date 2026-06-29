import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api from '../utils/api';
import './Goals.css';

const GOAL_TYPES = [
  { value: 'WeeklyWorkouts', label: '🏃 Workouts per Week', unit: 'workouts', placeholder: '4', desc: 'How many times you want to work out this week' },
  { value: 'WeeklyCalories', label: '🔥 Calories per Week', unit: 'kcal', placeholder: '2000', desc: 'Total calories you want to burn this week' },
  { value: 'WeeklyDuration', label: '⏱ Minutes per Week', unit: 'minutes', placeholder: '150', desc: 'Total workout minutes for the week (WHO recommends 150)' },
];

export default function Goals() {
  const [goal, setGoal] = useState(null);
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ type: 'WeeklyWorkouts', target: '' });
  const [saving, setSaving] = useState(false);

  const fetchGoal = async () => {
    setLoading(true);
    try {
      const res = await api.get('/goals');
      setGoal(res.data.goal);
      setProgress(res.data.progress);
      if (res.data.goal) {
        setForm({ type: res.data.goal.type, target: res.data.goal.target });
      }
    } catch { toast.error('Failed to load goal'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchGoal(); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/goals', { type: form.type, target: Number(form.target) });
      toast.success('Goal saved! 🎯');
      fetchGoal();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try {
      await api.delete('/goals');
      toast.success('Goal removed');
      setGoal(null);
      setProgress(0);
      setForm({ type: 'WeeklyWorkouts', target: '' });
    } catch { toast.error('Failed to remove'); }
  };

  const goalMeta = GOAL_TYPES.find(g => g.value === (goal?.type || form.type));
  const percent = goal ? Math.min(100, Math.round((progress / goal.target) * 100)) : 0;

  return (
    <div className="goals-page">
      <div className="page-header">
        <h1 className="page-title">🎯 Weekly Goal</h1>
      </div>

      {/* Current Goal Progress */}
      {!loading && goal && (
        <div className="card goal-progress-card">
          <div className="gp-header">
            <div>
              <h2>This Week's Goal</h2>
              <p className="gp-sub">{GOAL_TYPES.find(g => g.value === goal.type)?.label}</p>
            </div>
            {percent >= 100 && (
              <div className="achievement-badge">🏆 Goal Achieved!</div>
            )}
          </div>

          <div className="gp-numbers">
            <span className="gp-current">{progress}</span>
            <span className="gp-sep">/</span>
            <span className="gp-target">{goal.target}</span>
            <span className="gp-unit">{goalMeta?.unit}</span>
            <span className={`gp-percent ${percent >= 100 ? 'done' : ''}`}>{percent}%</span>
          </div>

          <div className="progress-bar-lg">
            <div
              className="progress-fill-lg"
              style={{
                width: `${percent}%`,
                background: percent >= 100
                  ? 'linear-gradient(90deg, #10b981, #34d399)'
                  : 'linear-gradient(90deg, #6366f1, #818cf8)',
              }}
            />
          </div>

          <p className="gp-remaining">
            {percent >= 100
              ? `🎉 You exceeded your goal by ${progress - goal.target} ${goalMeta?.unit}!`
              : `${goal.target - progress} more ${goalMeta?.unit} to reach your goal`}
          </p>
        </div>
      )}

      {/* Set Goal Form */}
      <div className="card">
        <h3 style={{ marginBottom: '1.25rem', fontSize: '1rem', fontWeight: 600 }}>
          {goal ? 'Update Goal' : 'Set a Weekly Goal'}
        </h3>

        <form onSubmit={handleSave}>
          <div className="goal-type-grid">
            {GOAL_TYPES.map(g => (
              <label key={g.value} className={`goal-type-card ${form.type === g.value ? 'selected' : ''}`}>
                <input type="radio" name="type" value={g.value}
                  checked={form.type === g.value}
                  onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                  style={{ display: 'none' }}
                />
                <div className="gt-label">{g.label}</div>
                <div className="gt-desc">{g.desc}</div>
              </label>
            ))}
          </div>

          <div className="form-group" style={{ marginTop: '1.25rem', maxWidth: 260 }}>
            <label>Target {goalMeta?.unit}</label>
            <input type="number" required min="1"
              placeholder={goalMeta?.placeholder}
              value={form.target}
              onChange={e => setForm(f => ({ ...f, target: e.target.value }))}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem' }}>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : goal ? 'Update Goal' : 'Set Goal'}
            </button>
            {goal && (
              <button type="button" className="btn-danger" onClick={handleDelete}>
                Remove Goal
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Tips */}
      <div className="card tips-card">
        <h3 style={{ marginBottom: '1rem', fontSize: '0.95rem', fontWeight: 600 }}>💡 Goal Tips</h3>
        <div className="tips-grid">
          <div className="tip"><span>🏃</span><span><strong>4 workouts/week</strong> — solid consistency for most people</span></div>
          <div className="tip"><span>🔥</span><span><strong>2000 kcal/week</strong> — supports fat loss when paired with diet</span></div>
          <div className="tip"><span>⏱</span><span><strong>150 min/week</strong> — WHO's recommended minimum for adults</span></div>
          <div className="tip"><span>📈</span><span>Start small and increase by 10% each week to avoid burnout</span></div>
        </div>
      </div>
    </div>
  );
}
