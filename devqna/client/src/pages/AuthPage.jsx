import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

// These accounts exist only after `npm run seed`. Hide them with VITE_HIDE_DEMO=true.
const DEMO = [
  ['user@devqna.test', 'Student'],
  ['mod@devqna.test', 'Moderator'],
  ['admin@devqna.test', 'Admin'],
];

function Field({ name, label, hint, error, ...input }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {hint && <p className="hint">{hint}</p>}
      <input id={name} name={name} aria-invalid={Boolean(error)} required {...input} />
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

export default function AuthPage({ mode }) {
  const registering = mode === 'register';
  const { user, login, register } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const [values, setValues] = useState({ name: '', username: '', email: '', password: '' });
  const [problem, setProblem] = useState({ message: '', fields: {} });
  const [busy, setBusy] = useState(false);

  // Once signed in, return to the page the visitor came from.
  if (user) return <Navigate to={location.state?.from || '/'} replace />;

  const bind = (name) => ({
    name,
    value: values[name],
    error: problem.fields[name],
    onChange: (e) => setValues((v) => ({ ...v, [name]: e.target.value })),
  });

  async function submit(details) {
    setBusy(true);
    setProblem({ message: '', fields: {} });
    try {
      await (registering ? register(details) : login(details));
      toast(registering ? 'Account created. Welcome to DevQnA.' : 'Logged in');
    } catch (error) {
      setProblem({ message: error.message, fields: error.fields || {} });
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <title>{`${registering ? 'Sign up' : 'Log in'} | DevQnA`}</title>
      <div className="auth__side">
        <h1>{registering ? 'Join DevQnA' : 'Welcome back'}</h1>
        <p>{registering ? 'Ask your first question, then help someone else with theirs.' : 'Log in to ask, answer and vote.'}</p>
        <dl className="points">
          <div><dt>+5</dt><dd>for every upvote on your answer</dd></div>
          <div><dt>+10</dt><dd>when your answer is accepted</dd></div>
        </dl>
      </div>
      <form
        className="form auth__form"
        onSubmit={(e) => {
          e.preventDefault();
          submit(values);
        }}
        noValidate
      >
        {registering && (
          <>
            <Field label="Name" autoComplete="name" maxLength={50} {...bind('name')} />
            <Field label="Username" hint="3 to 20 letters, numbers or underscores." autoComplete="username" maxLength={20} {...bind('username')} />
          </>
        )}
        <Field label="Email" type="email" autoComplete="email" {...bind('email')} />
        <Field label="Password" type="password" hint={registering ? 'At least 8 characters.' : undefined} autoComplete={registering ? 'new-password' : 'current-password'} {...bind('password')} />
        {problem.message && <p className="field-error" role="alert">{problem.message}</p>}
        <button className="btn btn--primary" disabled={busy}>{registering ? 'Create account' : 'Log in'}</button>
        <p className="muted">
          {registering ? 'Already have an account? ' : 'New here? '}
          <Link to={registering ? '/login' : '/register'} state={location.state}>{registering ? 'Log in' : 'Create an account'}</Link>
        </p>
        {!registering && import.meta.env.VITE_HIDE_DEMO !== 'true' && (
          <fieldset className="demo">
            <legend>Try a sample account</legend>
            <div className="actions">
              {DEMO.map(([email, label]) => (
                <button type="button" key={email} className="btn btn--small" disabled={busy} onClick={() => submit({ email, password: 'Password123!' })}>
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
        )}
      </form>
    </div>
  );
}
