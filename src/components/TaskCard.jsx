import { CalendarDays, ChevronRight, Circle } from 'lucide-react';
import { Link } from 'react-router-dom';

const statusNames = { pending: 'Pending', 'in-progress': 'In progress', completed: 'Completed' };

export function StatusBadge({ status }) {
  return <span className={`status-badge status-${status}`}><Circle size={7} fill="currentColor" />{statusNames[status] || status}</span>;
}

export function PriorityBadge({ priority }) {
  return <span className={`priority-badge priority-${priority}`}>{priority}</span>;
}

export default function TaskCard({ task, compact = false }) {
  return (
    <Link to={`/tasks/${task._id}`} className={`task-card ${compact ? 'compact' : ''}`}>
      <div className="task-card-main">
        <div>
          <div className="task-card-badges"><PriorityBadge priority={task.priority} /><StatusBadge status={task.status} /></div>
          <h3>{task.title}</h3>
          {task.description && !compact && <p>{task.description}</p>}
        </div>
        <ChevronRight size={17} className="task-arrow" />
      </div>
      <div className="task-card-footer">
        <span className="task-owner"><span className="avatar avatar-small">{task.assignedTo?.name?.slice(0, 1) || '—'}</span>{task.assignedTo?.name || 'Unassigned'}</span>
        <span className="task-date"><CalendarDays size={14} />{task.dueDate ? new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'No due date'}</span>
      </div>
    </Link>
  );
}
