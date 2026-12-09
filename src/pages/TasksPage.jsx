import { useEffect, useMemo, useState } from 'react';
import { Filter, ListTodo, Plus, Search, X } from 'lucide-react';
import { useSearchParams, Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api';
import { useAuth } from '../contexts/AuthContext';
import { useRealtime } from '../contexts/RealtimeContext';
import TaskCard from '../components/TaskCard';
import { EmptyState, ErrorBanner, Loading, PageHeading } from '../components/Primitives';

function CreateTaskDialog({ onClose, onCreated, user }) {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', priority: 'medium', dueDate: '', assignedTo: user.role === 'admin' ? '' : user._id });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (user.role === 'admin') api.get('/users').then(({ data }) => setUsers(data.users)).catch((err) => setError(getErrorMessage(err)));
  }, [user]);

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      const { data } = await api.post('/tasks', {
        ...form,
        dueDate: form.dueDate || null,
        assignedTo: form.assignedTo || null
      });
      onCreated(data.task);
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setBusy(false); }
  }

  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <section className="modal-card">
      <div className="modal-heading"><div><span className="eyebrow">ADD TO THE BOARD</span><h2>Create a task</h2></div><button className="icon-btn" onClick={onClose} aria-label="Close dialog"><X size={19} /></button></div>
      <form className="stack-form" onSubmit={submit}>
        <ErrorBanner message={error} />
        <label className="field-label">Task title<input name="title" required maxLength={140} placeholder="What needs to get done?" value={form.title} onChange={change} /></label>
        <label className="field-label">Description<textarea name="description" rows={3} maxLength={10000} placeholder="Add a little context…" value={form.description} onChange={change} /></label>
        <div className="form-grid">
          <label className="field-label">Priority<select name="priority" value={form.priority} onChange={change}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
          <label className="field-label">Due date<input name="dueDate" type="date" value={form.dueDate} onChange={change} /></label>
        </div>
        {user.role === 'admin'
          ? <label className="field-label">Assign to<select name="assignedTo" value={form.assignedTo} onChange={change}><option value="">Unassigned</option>{users.filter((member) => member.active && member.role === 'member').map((member) => <option value={member._id} key={member._id}>{member.name}</option>)}</select></label>
          : <div className="assigned-to-note"><span className="avatar avatar-small">{user.name.slice(0, 1)}</span> This task will be assigned to you.</div>}
        <div className="modal-actions"><button type="button" className="btn btn-quiet" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy ? 'Creating…' : 'Create task'}</button></div>
      </form>
    </section>
  </div>;
}

export default function TasksPage() {
  const { user } = useAuth();
  const { socket } = useRealtime();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('updatedAt');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(searchParams.get('new') === '1');

  async function loadTasks() {
    try {
      const { data } = await api.get('/tasks', { params: { search: search || undefined, status: status === 'all' ? undefined : status, sort } });
      setTasks(data.tasks); setError('');
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(loadTasks, 180);
    return () => clearTimeout(timer);
  }, [search, status, sort]);
  useEffect(() => {
    if (!socket) return undefined;
    socket.on('task:created', loadTasks);
    socket.on('task:updated', loadTasks);
    socket.on('task:deleted', loadTasks);
    return () => {
      socket.off('task:created', loadTasks);
      socket.off('task:updated', loadTasks);
      socket.off('task:deleted', loadTasks);
    };
  }, [socket, search, status, sort]);

  const groups = useMemo(() => ({
    pending: tasks.filter((task) => task.status === 'pending'),
    'in-progress': tasks.filter((task) => task.status === 'in-progress'),
    completed: tasks.filter((task) => task.status === 'completed')
  }), [tasks]);

  function created() {
    setShowCreate(false);
    setSearchParams({});
    loadTasks();
  }

  return <>
    <PageHeading eyebrow="TASK MANAGEMENT" title="Tasks" description="A shared view of work, ownership, and what’s next." action={<button className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus size={17} /> New task</button>} />
    <ErrorBanner message={error} />
    <div className="task-toolbar">
      <label className="search-field"><Search size={17} /><input placeholder="Search task titles…" value={search} onChange={(e) => setSearch(e.target.value)} /><kbd>⌘ K</kbd></label>
      <div className="toolbar-select"><Filter size={16} /><select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">All statuses</option><option value="pending">Pending</option><option value="in-progress">In progress</option><option value="completed">Completed</option></select></div>
      <select className="sort-select" aria-label="Sort tasks" value={sort} onChange={(e) => setSort(e.target.value)}><option value="updatedAt">Recently updated</option><option value="priority">Priority</option><option value="dueDate">Due date</option></select>
    </div>
    {loading ? <Loading label="Loading tasks" /> : tasks.length ? <div className="task-board">
      {Object.entries({ pending: 'To do', 'in-progress': 'In progress', completed: 'Completed' }).map(([key, title]) => (
        <section className="task-column" key={key}>
          <div className="column-heading"><span className={`column-dot dot-${key}`} /><h2>{title}</h2><span className="column-count">{groups[key].length}</span></div>
          <div className="column-tasks">{groups[key].length ? groups[key].map((task) => <TaskCard task={task} key={task._id} />) : <div className="column-empty">No tasks here</div>}</div>
        </section>
      ))}
    </div> : <div className="content-card"><EmptyState icon={ListTodo} title="No tasks found" description="Try changing your filters or add a new task." action={<button className="btn btn-secondary" onClick={() => setShowCreate(true)}><Plus size={16} /> Create a task</button>} /></div>}
    {showCreate && <CreateTaskDialog user={user} onClose={() => { setShowCreate(false); setSearchParams({}); }} onCreated={created} />}
  </>;
}
