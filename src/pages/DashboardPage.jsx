import { useEffect, useState } from 'react';
import { Activity, ArrowRight, ArrowUpRight, CheckCircle2, Clock3, Plus, Target, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useRealtime } from '../contexts/RealtimeContext';
import TaskCard from '../components/TaskCard';
import { EmptyState, ErrorBanner, Loading, PageHeading } from '../components/Primitives';

const statCards = [
  { key: 'total', label: 'Total tasks', icon: Target, color: 'violet', foot: 'Across your workspace' },
  { key: 'pending', label: 'To do', icon: Clock3, color: 'amber', foot: 'Ready to get moving' },
  { key: 'inProgress', label: 'In progress', icon: TrendingUp, color: 'blue', foot: 'Work in motion' },
  { key: 'completed', label: 'Completed', icon: CheckCircle2, color: 'green', foot: 'Nice work, team!' }
];

export default function DashboardPage() {
  const { user } = useAuth();
  const { socket } = useRealtime();
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    try { const { data } = await api.get('/tasks/dashboard'); setDashboard(data); setError(''); }
    catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!socket) return undefined;
    socket.on('task:created', load);
    socket.on('task:updated', load);
    socket.on('task:deleted', load);
    socket.on('activity:new', load);
    return () => {
      socket.off('task:created', load);
      socket.off('task:updated', load);
      socket.off('task:deleted', load);
      socket.off('activity:new', load);
    };
  }, [socket]);

  if (loading) return <Loading />;
  const counts = dashboard?.counts || {};
  const completion = counts.total ? Math.round((counts.completed / counts.total) * 100) : 0;
  return (
    <>
      <PageHeading eyebrow="YOUR WORKSPACE" title={`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, ${user?.name?.split(' ')[0]}.`} description="Here’s what’s happening across your team today." action={user?.role === 'admin' && <Link className="btn btn-primary" to="/tasks?new=1"><Plus size={17} /> New task</Link>} />
      <ErrorBanner message={error} />
      <div className="stats-grid">
        {statCards.map(({ key, label, icon: Icon, color, foot }) => (
          <div className="stat-card" key={key}>
            <div className={`stat-icon ${color}`}><Icon size={20} /></div>
            <div className="stat-label">{label}<span className="stat-trend"><ArrowUpRight size={13} /></span></div>
            <strong className="stat-value">{counts[key] ?? 0}</strong>
            <span className="stat-foot">{foot}</span>
          </div>
        ))}
      </div>
      <section className="momentum-banner">
        <div className="momentum-icon"><TrendingUp size={21} /></div>
        <div className="momentum-copy"><strong>Your team’s momentum</strong><span>{completion}% of current tasks are complete. Keep it going!</span></div>
        <div className="progress-wrap"><div className="progress-track"><span style={{ width: `${completion}%` }} /></div><small>{counts.completed ?? 0} / {counts.total ?? 0}</small></div>
        <span className="momentum-sparkle">✦</span>
      </section>
      <div className="dashboard-columns">
        <section className="content-card recent-card">
          <div className="section-heading"><div><div className="eyebrow">KEEP IT MOVING</div><h2>Recent tasks</h2></div><Link to="/tasks" className="text-link">View all <ArrowRight size={15} /></Link></div>
          {dashboard?.recentTasks?.length ? <div className="recent-task-grid">{dashboard.recentTasks.slice(0, 4).map((task) => <TaskCard task={task} compact key={task._id} />)}</div> : <EmptyState icon={Target} title="A clear desk" description="There aren’t any tasks here yet." />}
        </section>
        <section className="content-card activity-card">
          <div className="section-heading"><div><div className="eyebrow">THE LATEST</div><h2>Team activity</h2></div><Link to="/activity" className="icon-link" aria-label="View all activity"><ArrowRight size={17} /></Link></div>
          {dashboard?.activity?.length ? <div className="activity-list">
            {dashboard.activity.slice(0, 6).map((item) => <div className="activity-item" key={item._id}>
              <span className="activity-avatar">{item.actor?.name?.slice(0, 1) || <Activity size={13} />}</span>
              <div><p>{item.message}</p><time>{new Date(item.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</time></div>
            </div>)}
          </div> : <EmptyState title="No activity yet" description="Team updates will show up here." />}
        </section>
      </div>
    </>
  );
}
