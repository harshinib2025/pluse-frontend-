import { useEffect, useState } from 'react';
import { ArrowLeft, CalendarDays, FileText, Paperclip, Sparkles, Upload } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useRealtime } from '../contexts/RealtimeContext';
import { PriorityBadge, StatusBadge } from '../components/TaskCard';
import { ErrorBanner, Loading, PageHeading } from '../components/Primitives';

export default function TaskDetailPage() {
  const { taskId } = useParams();
  const { user } = useAuth();
  const { socket } = useRealtime();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [form, setForm] = useState({});
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function load() {
    try {
      const { data } = await api.get(`/tasks/${taskId}`);
      setTask(data.task);
      setForm({
        title: data.task.title,
        description: data.task.description || '',
        priority: data.task.priority,
        status: data.task.status,
        dueDate: data.task.dueDate ? new Date(data.task.dueDate).toISOString().slice(0, 10) : '',
        assignedTo: data.task.assignedTo?._id || ''
      });
      setError('');
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [taskId]);
  useEffect(() => {
    if (user?.role === 'admin') api.get('/users').then(({ data }) => setUsers(data.users)).catch(() => {});
  }, [user]);
  useEffect(() => {
    if (!socket) return undefined;
    socket.on('task:updated', load);
    socket.on('task:deleted', ({ taskId: deletedId }) => {
      if (deletedId === taskId) navigate('/tasks');
    });
    return () => {
      socket.off('task:updated', load);
      socket.off('task:deleted');
    };
  }, [socket, taskId]);

  if (loading) return <Loading label="Loading task" />;
  if (!task) return <><Link className="back-link" to="/tasks"><ArrowLeft size={16} /> Back to tasks</Link><ErrorBanner message={error || 'Task not found'} /></>;
  const isAdmin = user?.role === 'admin';
  const isAssignee = task.assignedTo?._id === user?._id;

  async function save(event) {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      const payload = isAdmin
        ? { ...form, dueDate: form.dueDate || null, assignedTo: form.assignedTo || null }
        : { status: form.status };
      const { data } = await api.patch(`/tasks/${taskId}`, payload);
      setTask(data.task); setNotice('Task updated successfully.');
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setBusy(false); }
  }

  async function upload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError('Choose a file smaller than 5 MB.'); return; }
    setBusy(true); setError(''); setNotice('');
    try {
      const body = new FormData(); body.append('attachment', file);
      const { data } = await api.post(`/tasks/${taskId}/attachment`, body, { headers: { 'Content-Type': 'multipart/form-data' } });
      setTask(data.task); setNotice('Attachment uploaded.');
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setBusy(false); event.target.value = ''; }
  }

  async function summarize() {
    setBusy(true); setError(''); setNotice('');
    try {
      const { data } = await api.post(`/tasks/${taskId}/summary`);
      setTask((current) => ({ ...current, summary: data.summary }));
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setBusy(false); }
  }

  async function remove() {
    if (!window.confirm(`Delete "${task.title}"? This cannot be undone.`)) return;
    setBusy(true); setError('');
    try { await api.delete(`/tasks/${taskId}`); navigate('/tasks'); }
    catch (err) { setError(getErrorMessage(err)); setBusy(false); }
  }

  function change(event) {
    setForm((value) => ({ ...value, [event.target.name]: event.target.value }));
  }

  return <>
    <Link className="back-link" to="/tasks"><ArrowLeft size={16} /> All tasks</Link>
    <PageHeading eyebrow="TASK DETAILS" title={task.title} description={task.description || 'No description has been added yet.'} action={<div className="detail-badges"><PriorityBadge priority={task.priority} /><StatusBadge status={task.status} /></div>} />
    <ErrorBanner message={error} />
    {notice && <div className="success-banner">{notice}</div>}
    <div className="detail-grid">
      <section className="content-card detail-main">
        <div className="section-heading"><div><div className="eyebrow">WORK ITEM</div><h2>{isAdmin ? 'Task details' : isAssignee ? 'Update your progress' : 'Task overview'}</h2></div></div>
        <form className="stack-form" onSubmit={save}>
          {isAdmin ? <>
            <label className="field-label">Title<input name="title" value={form.title} onChange={change} maxLength={140} required /></label>
            <label className="field-label">Description<textarea name="description" rows={5} value={form.description} onChange={change} maxLength={10000} /></label>
            <div className="form-grid">
              <label className="field-label">Priority<select name="priority" value={form.priority} onChange={change}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
              <label className="field-label">Status<select name="status" value={form.status} onChange={change}><option value="pending">Pending</option><option value="in-progress">In progress</option><option value="completed">Completed</option></select></label>
            </div>
            <div className="form-grid">
              <label className="field-label">Due date<input name="dueDate" type="date" value={form.dueDate} onChange={change} /></label>
              <label className="field-label">Assigned to<select name="assignedTo" value={form.assignedTo} onChange={change}><option value="">Unassigned</option>{users.filter((item) => item.active).map((item) => <option value={item._id} key={item._id}>{item.name}</option>)}</select></label>
            </div>
          </> : isAssignee ? <label className="field-label">Update status<select name="status" value={form.status} onChange={change}><option value="pending">Pending</option><option value="in-progress">In progress</option><option value="completed">Completed</option></select></label> : null}
          {(isAdmin || isAssignee) && <div className="form-actions"><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>{isAdmin && <button type="button" className="btn btn-danger-quiet" onClick={remove} disabled={busy}>Delete task</button>}</div>}
        </form>
        {task.summary && <div className="summary-box"><div className="summary-title"><Sparkles size={17} /> AI task summary</div><p>{task.summary}</p></div>}
      </section>
      <aside className="detail-side">
        <section className="content-card metadata-card">
          <div className="eyebrow">TASK INFO</div>
          <div className="metadata-row"><span><CalendarDays size={16} /> Due date</span><strong>{task.dueDate ? new Date(task.dueDate).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : 'Not set'}</strong></div>
          <div className="metadata-row"><span>Assigned to</span><strong>{task.assignedTo?.name || 'Unassigned'}</strong></div>
          <div className="metadata-row"><span>Created by</span><strong>{task.createdBy?.name || '—'}</strong></div>
          <div className="metadata-row"><span>Last updated</span><strong>{new Date(task.updatedAt).toLocaleDateString()}</strong></div>
          {task.description && <button className="btn btn-secondary btn-full summary-action" onClick={summarize} disabled={busy}><Sparkles size={16} /> Summarize with AI</button>}
        </section>
        <section className="content-card attachment-card">
          <div className="section-heading"><div><div className="eyebrow">FILES</div><h2>Attachment</h2></div><Paperclip size={17} /></div>
          {task.attachment ? <a className="attachment-link" href={`${api.defaults.baseURL}/tasks/${taskId}/attachment`} target="_blank" rel="noreferrer"><FileText size={17} /><span><strong>{task.attachment.originalName}</strong><small>{(task.attachment.size / 1024 / 1024).toFixed(2)} MB · Secure file</small></span></a> : <p className="muted-copy">No file attached.</p>}
          {(isAdmin || isAssignee || task.createdBy?._id === user?._id) && <label className="btn btn-quiet upload-button"><Upload size={15} />{busy ? 'Uploading…' : 'Upload file'}<input type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,.txt,.docx" onChange={upload} disabled={busy} /></label>}
          <small className="upload-hint">PDF, image, text or DOCX · up to 5 MB</small>
        </section>
      </aside>
    </div>
  </>;
}
