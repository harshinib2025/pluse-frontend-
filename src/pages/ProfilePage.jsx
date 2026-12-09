import { useAuth } from '../contexts/AuthContext';
import { PageHeading } from '../components/Primitives';

export default function ProfilePage() {
  const { user } = useAuth();
  return <>
    <PageHeading eyebrow="ACCOUNT SETTINGS" title="My profile" description="Your identity and access in the Pulseworks workspace." />
    <section className="content-card profile-card">
      <div className="profile-hero"><span className="avatar avatar-large">{user?.name?.slice(0, 1).toUpperCase()}</span><div><h2>{user?.name}</h2><p>{user?.email}</p></div><span className={`role-pill role-${user?.role}`}>{user?.role}</span></div>
      <div className="profile-details">
        <div><span>Full name</span><strong>{user?.name}</strong></div>
        <div><span>Email address</span><strong>{user?.email}</strong></div>
        <div><span>Workspace role</span><strong className="capitalize">{user?.role}</strong></div>
        <div><span>Member since</span><strong>{user?.createdAt ? new Date(user.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : '—'}</strong></div>
      </div>
      <div className="profile-security"><span>🔒</span><div><strong>Your account is protected</strong><p>Signed-in sessions use secure, HttpOnly authentication cookies.</p></div></div>
    </section>
  </>;
}
