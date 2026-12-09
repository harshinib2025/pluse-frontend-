import { useEffect, useState } from 'react';
import { Activity, Bell, CheckCheck, CircleCheck, Inbox } from 'lucide-react';
import api, { getErrorMessage } from '../api';
import { useRealtime } from '../contexts/RealtimeContext';
import { EmptyState, ErrorBanner, Loading, PageHeading } from '../components/Primitives';

export default function ActivityPage() {
  const { setUnread } = useRealtime();
  const [notifications, setNotifications] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    try {
      const [notificationResult, dashboardResult] = await Promise.all([
        api.get('/collaboration/notifications'),
        api.get('/tasks/dashboard')
      ]);
      setNotifications(notificationResult.data.notifications);
      setActivity(dashboardResult.data.activity);
      setUnread(notificationResult.data.notifications.filter((item) => !item.readAt).length);
      setError('');
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function markRead(item) {
    try {
      const { data } = await api.patch(`/collaboration/notifications/${item._id}/read`);
      setNotifications((current) => current.map((entry) => entry._id === item._id ? data.notification : entry));
      setUnread((count) => Math.max(0, count - 1));
    } catch (err) { setError(getErrorMessage(err)); }
  }

  return <>
    <PageHeading eyebrow="STAY IN THE LOOP" title="Activity & notifications" description="Updates, assignments, and what your team has been up to." />
    <ErrorBanner message={error} />
    {loading ? <Loading /> : <div className="activity-page-grid">
      <section className="content-card notification-panel">
        <div className="section-heading"><div><div className="eyebrow">PERSONAL UPDATES</div><h2>Notifications</h2></div><Bell size={18} /></div>
        {notifications.length ? <div className="notification-list">{notifications.map((item) => <article className={`notification-item ${item.readAt ? '' : 'unread'}`} key={item._id}>
          <span className="notification-icon">{item.type === 'task-assigned' ? <CircleCheck size={17} /> : <Activity size={17} />}</span>
          <div className="notification-copy"><p>{item.text}</p><small>{item.actor?.name ? `${item.actor.name} · ` : ''}{new Date(item.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</small>
            {item.task && <span className="notification-task">{item.task.title}</span>}
          </div>
          {!item.readAt && <button className="icon-btn mark-read" aria-label="Mark as read" onClick={() => markRead(item)}><CheckCheck size={16} /></button>}
        </article>)}</div> : <EmptyState icon={Inbox} title="All caught up" description="Task assignments and updates will appear here." />}
      </section>
      <section className="content-card workspace-feed">
        <div className="section-heading"><div><div className="eyebrow">WORKSPACE FEED</div><h2>Team activity</h2></div><Activity size={18} /></div>
        {activity.length ? <div className="activity-list">{activity.map((item) => <div className="activity-item" key={item._id}>
          <span className="activity-avatar">{item.actor?.name?.slice(0, 1) || <Activity size={13} />}</span>
          <div><p>{item.message}</p><time>{new Date(item.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</time></div>
        </div>)}</div> : <EmptyState title="Nothing to report" description="Recent collaboration will show up here." />}
      </section>
    </div>}
  </>;
}
