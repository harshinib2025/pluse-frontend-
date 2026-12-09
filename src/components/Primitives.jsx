import { LoaderCircle } from 'lucide-react';

export function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {action && <div className="heading-action">{action}</div>}
    </div>
  );
}

export function Loading({ label = 'Loading workspace' }) {
  return <div className="loading-state"><LoaderCircle className="spin" size={25} /><span>{label}</span></div>;
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="empty-state">
      {Icon && <div className="empty-icon"><Icon size={24} /></div>}
      <h3>{title}</h3><p>{description}</p>{action}
    </div>
  );
}

export function ErrorBanner({ message }) {
  return message ? <div className="error-banner" role="alert">{message}</div> : null;
}
