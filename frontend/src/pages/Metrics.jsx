import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import api from '../utils/api';
import './Metrics.css';

export default function Metrics() {
  const [metrics, setMetrics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ weight: '', bodyFatPercent: '', date: new Date().toISOString().split('T')[0], notes: '' });
  const [saving, setSaving] = useState(false);

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const res = await api.get('/metrics');
      setMetrics(res.data);
    } catch { toast.error('Failed to load metrics'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchMetrics(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/metrics', {
        weight: Number(form.weight),
        bodyFatPercent: form.bodyFatPercent ? Number(form.bodyFatPercent) : undefined,
        date: form.date,
        notes: form.notes,
      });
      toast.success('Measurement logged!');
      setForm(f => ({ ...f, weight: '', bodyFatPercent: '', notes: '' }));
      fetchMetrics();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/metrics/${id}`);
      toast.success('Entry deleted');
      fetchMetrics();
    } catch { toast.error('Failed to delete'); }
  };

  const chartData = [...metrics].reverse().map(m => ({
    date: m.date.split('T')[0],
    weight: m.weight,
    bf: m.bodyFatPercent || null,
  }));

  const latest = metrics[0];
  const previous = metrics[1];
  const weightChange = latest && previous ? (latest.weight - previous.weight).toFixed(1) : null;

  return (
    <div className="metrics-page">
      <div className="page-header">
        <h1 className="page-title">⚖️ Body Metrics</h1>
      </div>

      {/* Stats */}
      {latest && (
        <div className="metrics-stats">
          <div className="card m-stat">
            <div className="m-stat-label">Current Weight</div>
            <div className="m-stat-value">{latest.weight} <span>kg</span></div>
            {weightChange !== null && (
              <div className={`m-change ${Number(weightChange) < 0 ? 'down' : 'up'}`}>
                {Number(weightChange) >= 0 ? '↑' : '↓'} {Math.abs(weightChange)} kg from last
              </div>
            )}
          </div>
          {latest.bodyFatPercent && (
            <div className="card m-stat">
              <div className="m-stat-label">Body Fat</div>
              <div className="m-stat-value">{latest.bodyFatPercent}<span>%</span></div>
            </div>
          )}
          <div className="card m-stat">
            <div className="m-stat-label">Total Entries</div>
            <div className="m-stat-value">{metrics.length}</div>
          </div>
        </div>
      )}

      {/* Chart */}
      {chartData.length >= 2 && (
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '0.95rem', fontWeight: 600 }}>Weight Trend</h3>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={d => d.slice(5)} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} domain={['auto', 'auto']} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
              <Legend formatter={v => <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{v}</span>} />
              <Line type="monotone" dataKey="weight" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} name="Weight (kg)" />
              {chartData.some(d => d.bf) && (
                <Line type="monotone" dataKey="bf" stroke="#f59e0b" strokeWidth={2} dot={{ r: 4 }} name="Body Fat %" />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="metrics-grid">
        {/* Log Form */}
        <div className="card">
          <h3 style={{ marginBottom: '1.25rem', fontSize: '1rem', fontWeight: 600 }}>Log Measurement</h3>
          <form onSubmit={handleAdd}>
            <div className="form-group">
              <label>Weight (kg) *</label>
              <input type="number" required min="1" step="0.1" placeholder="70.5"
                value={form.weight} onChange={e => setForm(f => ({ ...f, weight: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Body Fat % (optional)</label>
              <input type="number" min="0" max="100" step="0.1" placeholder="15.0"
                value={form.bodyFatPercent} onChange={e => setForm(f => ({ ...f, bodyFatPercent: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Date</label>
              <input type="date" required
                value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Notes (optional)</label>
              <input type="text" placeholder="e.g. Morning, fasted"
                value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <button type="submit" className="btn-primary" disabled={saving} style={{ width: '100%' }}>
              {saving ? 'Saving...' : 'Log Measurement'}
            </button>
          </form>
        </div>

        {/* History */}
        <div className="card" style={{ padding: 0 }}>
          <div style={{ padding: '1.25rem', borderBottom: '1px solid var(--border)', fontWeight: 600 }}>History</div>
          {loading ? <div className="spinner" /> : metrics.length === 0 ? (
            <div className="empty-state">
              <div className="icon">⚖️</div>
              <p>No measurements logged yet</p>
            </div>
          ) : (
            <div className="metrics-list">
              {metrics.map(m => (
                <div key={m._id} className="metric-row">
                  <div>
                    <div className="metric-date">{new Date(m.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
                    <div className="metric-vals">
                      <strong>{m.weight} kg</strong>
                      {m.bodyFatPercent && <span>{m.bodyFatPercent}% BF</span>}
                      {m.notes && <span className="metric-note">{m.notes}</span>}
                    </div>
                  </div>
                  <button className="icon-btn danger" onClick={() => handleDelete(m._id)}>🗑</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
