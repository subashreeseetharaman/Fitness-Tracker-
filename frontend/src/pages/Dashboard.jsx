import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  BarChart, Bar, Legend
} from 'recharts';
import api from '../utils/api';
import './Dashboard.css';

const CATEGORY_COLORS = {
  Cardio: '#60a5fa',
  Strength: '#f87171',
  Flexibility: '#34d399',
  Sports: '#fbbf24',
  Other: '#c084fc',
};

function StatCard({ icon, label, value, sub, color }) {
  return (
    <div className="stat-card" style={{ borderTopColor: color }}>
      <div className="stat-icon" style={{ background: color + '22', color }}>{icon}</div>
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
        {sub && <div className="stat-sub">{sub}</div>}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [goal, setGoal] = useState(null);
  const [goalProgress, setGoalProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [chartRange, setChartRange] = useState(7);

  useEffect(() => {
    Promise.all([
      api.get('/workouts/stats/overview'),
      api.get('/goals'),
    ]).then(([statsRes, goalRes]) => {
      setStats(statsRes.data);
      setGoal(goalRes.data.goal);
      setGoalProgress(goalRes.data.progress);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="spinner" />;

  const goalPercent = goal ? Math.min(100, Math.round((goalProgress / goal.target) * 100)) : 0;
  const goalLabel = goal?.type === 'WeeklyWorkouts' ? 'workouts'
    : goal?.type === 'WeeklyCalories' ? 'cal'
    : 'min';

  const chartData = stats?.last30Days?.slice(-(chartRange)) || [];

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Your fitness overview at a glance
          </p>
        </div>
        <Link to="/workouts" className="btn-primary" style={{ padding: '0.65rem 1.2rem', borderRadius: 8, fontSize: '0.9rem', display: 'inline-block' }}>
          + Log Workout
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="stats-grid">
        <StatCard icon="💪" label="Total Workouts" value={stats?.totalWorkouts || 0} color="#6366f1" />
        <StatCard icon="🔥" label="Total Calories" value={`${(stats?.totalCalories || 0).toLocaleString()} kcal`} color="#f59e0b" />
        <StatCard icon="⚡" label="Current Streak" value={`${stats?.streak || 0} days`} sub={`Best: ${stats?.longestStreak || 0} days`} color="#10b981" />
        <StatCard icon="📅" label="This Week" value={stats?.thisWeekCount || 0} sub={`${stats?.thisWeekCalories || 0} kcal burned`} color="#60a5fa" />
      </div>

      {/* Goal Progress */}
      {goal ? (
        <div className="card goal-card">
          <div className="goal-header">
            <div>
              <h3>🎯 Weekly Goal</h3>
              <p className="text-muted">
                {goalProgress} / {goal.target} {goalLabel} — {goalPercent}% complete
              </p>
            </div>
            {goalPercent >= 100 && <span className="badge-success">✅ Achieved!</span>}
          </div>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{
                width: `${goalPercent}%`,
                background: goalPercent >= 100 ? 'var(--success)' : 'var(--primary)',
              }}
            />
          </div>
        </div>
      ) : (
        <div className="card goal-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3>🎯 No Goal Set</h3>
              <p className="text-muted">Set a weekly goal to track your progress</p>
            </div>
            <Link to="/goals" className="btn-primary" style={{ padding: '0.6rem 1.2rem', borderRadius: 8, fontSize: '0.85rem' }}>
              Set Goal
            </Link>
          </div>
        </div>
      )}

      {/* Charts Row */}
      <div className="charts-grid">
        {/* Category Pie */}
        <div className="card">
          <h3 className="chart-title">Workouts by Category</h3>
          {stats?.categoryData?.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={stats.categoryData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3} dataKey="value">
                  {stats.categoryData.map((entry) => (
                    <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] || '#6366f1'} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                <Legend formatter={v => <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          ) : <div className="empty-state"><p>No workouts logged yet</p></div>}
        </div>

        {/* Day of Week Bar */}
        <div className="card">
          <h3 className="chart-title">Workouts by Day</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stats?.perDayOfWeek || []} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="day" tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} allowDecimals={false} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
              <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} name="Workouts" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Calories Line Chart */}
      <div className="card">
        <div className="chart-header">
          <h3 className="chart-title">Calories Burned</h3>
          <div className="range-btns">
            {[7, 14, 30].map(r => (
              <button
                key={r}
                className={`range-btn ${chartRange === r ? 'active' : ''}`}
                onClick={() => setChartRange(r)}
              >{r}d</button>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }}
              tickFormatter={d => d ? d.slice(5) : ''} interval={chartRange > 7 ? 3 : 0} />
            <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
            <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
              labelFormatter={d => `Date: ${d}`} />
            <Line type="monotone" dataKey="calories" stroke="#f59e0b" strokeWidth={2} dot={false} name="Calories" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
