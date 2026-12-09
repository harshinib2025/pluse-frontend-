import { useEffect, useState } from 'react';
import { Check, Search, ShieldCheck, UserRound, UserX } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../api';
import { EmptyState, ErrorBanner, Loading, PageHeading } from '../components/Primitives';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    try { const { data } = await api.get('/users'); setUsers(data.users); }
    catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function update(user, values) {
    try {
      const { data } = await api.patch(`/users/${user._id}`, values);
      setUsers((current) => current.map((item) => item._id === user._id ? data.user : item));
      setError('');
    } catch (err) { setError(getErrorMessage(err)); }
  }

  const visible = users.filter((user) => `${user.name} ${user.email}`.toLowerCase().includes(search.toLowerCase()));
  return <>
    <PageHeading eyebrow="WORKSPACE DIRECTORY" title="People" description="Manage team access, roles, and workload." />
    <ErrorBanner message={error} />
    <section className="content-card user-directory">
      <div className="directory-toolbar"><div><h2>Team members <span className="subtle-count">{users.length}</span></h2><p>Only workspace admins can manage access.</p></div><label className="search-field directory-search"><Search size={16} /><input placeholder="Find a teammate…" value={search} onChange={(e) => setSearch(e.target.value)} /></label></div>
      {loading ? <Loading label="Loading people" /> : visible.length ? <div className="user-table-wrap"><table className="user-table"><thead><tr><th>Member</th><th>Role</th><th>Status</th><th>Joined</th><th>Manage</th></tr></thead><tbody>
        {visible.map((member) => <tr key={member._id}>
          <td><Link to={`/users/${member._id}`} className="member-cell"><span className="avatar">{member.name.slice(0, 1)}</span><span><strong>{member.name}</strong><small>{member.email}</small></span></Link></td>
          <td><span className={`role-pill role-${member.role}`}>{member.role === 'admin' && <ShieldCheck size={12} />}{member.role}</span></td>
          <td><span className={`member-status ${member.active ? 'is-active' : 'is-inactive'}`}><i />{member.active ? 'Active' : 'Inactive'}</span></td>
          <td className="date-cell">{new Date(member.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</td>
          <td><div className="row-actions">
            <select aria-label={`Role for ${member.name}`} value={member.role} onChange={(e) => update(member, { role: e.target.value })}><option value="member">Member</option><option value="admin">Admin</option></select>
            <button className={`icon-btn ${member.active ? 'deactivate-btn' : 'activate-btn'}`} title={member.active ? 'Deactivate account' : 'Activate account'} aria-label={member.active ? `Deactivate ${member.name}` : `Activate ${member.name}`} onClick={() => update(member, { active: !member.active })}>{member.active ? <UserX size={16} /> : <Check size={16} />}</button>
          </div></td>
        </tr>)}
      </tbody></table></div> : <EmptyState icon={UserRound} title="No people found" description="Try searching by name or email." />}
    </section>
  </>;
}

export function UserDetailPage() {
  const { userId } = useParams();
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get(`/users/${userId}`)
      .then(({ data }) => setDetail(data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [userId]);

  if (loading) return <Loading label="Loading member" />;
  if (!detail) return <><Link className="back-link" to="/users">← People</Link><ErrorBanner message={error || 'Member not found'} /></>;
  return <>
    <Link className="back-link" to="/users">← People</Link>
    <PageHeading eyebrow="TEAM MEMBER" title={detail.user.name} description={detail.user.email} />
    <ErrorBanner message={error} />
    <section className="content-card member-detail-card">
      <div className="profile-hero"><span className="avatar avatar-large">{detail.user.name.slice(0, 1)}</span><div><h2>{detail.user.name}</h2><p>{detail.user.email}</p></div><span className={`role-pill role-${detail.user.role}`}>{detail.user.role}</span><span className={`member-status ${detail.user.active ? 'is-active' : 'is-inactive'}`}><i />{detail.user.active ? 'Active' : 'Inactive'}</span></div>
      <div className="section-heading member-task-heading"><div><div className="eyebrow">ASSIGNMENTS</div><h2>Tasks assigned to {detail.user.name.split(' ')[0]}</h2></div><span className="subtle-count">{detail.tasks.length}</span></div>
      {detail.tasks.length ? <div className="member-task-list">{detail.tasks.map((task) => <Link to={`/tasks/${task._id}`} className="member-task-row" key={task._id}><span>{task.title}</span><span className={`status-badge status-${task.status}`}>{task.status}</span><span>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'}</span></Link>)}</div> : <EmptyState icon={UserRound} title="No assigned tasks" description="There are no tasks assigned to this team member." />}
    </section>
  </>;
}
