import { useState } from 'react';
import { ArrowRight, BriefcaseBusiness, Eye, EyeOff, Sparkles } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getErrorMessage } from '../api';

function AuthShell({ children, title, subtitle, mode }) {
  const { user } = useAuth();
  if (user) return <Navigate to="/" replace />;
  return (
    <div className="auth-page">
      <section className="auth-story">
        <div className="auth-brand"><span className="brand-mark"><BriefcaseBusiness size={18} /></span><strong>pulseworks</strong></div>
        <div className="story-copy">
          <div className="story-tag"><Sparkles size={14} />THE TEAM WORKSPACE</div>
          <h1>Good work<br />happens <em>together.</em></h1>
          <p>One calm place to organize tasks, share progress, and keep your team in sync.</p>
        </div>
        <div className="story-foot"><span>⌘</span> Less busywork. More meaningful work.</div>
      </section>
      <section className="auth-panel">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand"><span className="brand-mark"><BriefcaseBusiness size={18} /></span><strong>pulseworks</strong></div>
          <div className="eyebrow">{mode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</div>
          <h2>{title}</h2><p className="auth-subtitle">{subtitle}</p>
          {children}
          <div className="auth-switch">{mode === 'login' ? <>New to Pulseworks? <Link to="/register">Create an account <ArrowRight size={14} /></Link></> : <>Already have an account? <Link to="/login">Sign in <ArrowRight size={14} /></Link></>}</div>
          <div className="auth-privacy">By continuing, you agree to our <span>Terms of service</span> and <span>Privacy policy</span>.</div>
        </div>
      </section>
    </div>
  );
}

function PasswordField({ value, onChange, label = 'Password', minLength = 8 }) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="field-label">{label}
      <span className="password-wrap">
        <input required minLength={minLength} type={visible ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={label === 'Password' ? 'current-password' : 'new-password'} />
        <button type="button" className="password-toggle" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button>
      </span>
    </label>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError('');
    try { await login({ email, password }); navigate('/', { replace: true }); }
    catch (err) { setError(getErrorMessage(err)); }
    finally { setBusy(false); }
  }

  return <AuthShell mode="login" title="Welcome back" subtitle="Enter your details to sign in to your workspace.">
    <form className="auth-form" onSubmit={submit}>
      {error && <div className="error-banner">{error}</div>}
      <label className="field-label">Work email<input type="email" autoComplete="email" placeholder="you@company.com" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <PasswordField value={password} onChange={(e) => setPassword(e.target.value)} />
      <button className="btn btn-primary btn-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} {!busy && <ArrowRight size={17} />}</button>
    </form>
  </AuthShell>;
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError('');
    try { await register({ name, email, password }); navigate('/', { replace: true }); }
    catch (err) { setError(getErrorMessage(err)); }
    finally { setBusy(false); }
  }

  return <AuthShell mode="register" title="Create your account" subtitle="Start collaborating with your team in minutes.">
    <form className="auth-form" onSubmit={submit}>
      {error && <div className="error-banner">{error}</div>}
      <label className="field-label">Full name<input autoComplete="name" placeholder="Your name" minLength={2} maxLength={80} required value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="field-label">Work email<input type="email" autoComplete="email" placeholder="you@company.com" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <PasswordField value={password} onChange={(e) => setPassword(e.target.value)} label="Create password" />
      <span className="field-hint">Use at least 8 characters.</span>
      <button className="btn btn-primary btn-full" disabled={busy}>{busy ? 'Creating account…' : 'Create account'} {!busy && <ArrowRight size={17} />}</button>
    </form>
  </AuthShell>;
}
