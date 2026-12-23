import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from './AuthLayout.jsx';

export default function SignIn() {
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState('');
  const submit = (e) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    if (!String(d.get('id')).trim() || String(d.get('pw')).length < 8) return setMsg('Enter your email or phone and a password of at least 8 characters.');
    setMsg('Details look fine. This front-end demo has no account backend yet, so nothing was sent.');
  };
  return (
    <AuthLayout photo="hall.jpg" photoAlt="A council hall" photoCaption="Photo: council hall" cardTitle="Pick up where you left off." cardText="Track a request, open your wallet or verify a document.">
      <form onSubmit={submit} noValidate className="roomy">
        <div className="auth__heading">
          <h1>Sign in</h1>
          <p>Welcome back. Follow your requests, open your documents or verify a copy.</p>
        </div>
        <label className="afld"><span>Email or phone number</span>
          <input name="id" placeholder="name@example.com or 6 00 00 00 00" autoComplete="username" />
        </label>
        <label className="afld"><span>Password</span>
          <span className="afld__box">
            <input name="pw" type={show ? 'text' : 'password'} placeholder="Your password" autoComplete="current-password" />
            <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
          </span>
        </label>
        <div className="auth__options">
          <label className="check"><input type="checkbox" /><i /> Keep me signed in</label>
          <a href="#forgot">Forgot password?</a>
        </div>
        <button className="btn btn--ink btn--wide" type="submit">Sign in</button>
        <div className="auth__or"><i />or<i /></div>
        <button className="btn btn--line btn--wide" type="button">Send me a code by SMS</button>
        {msg && <p className="auth__msg" role="status">{msg}</p>}
        <p className="auth__switch">New to PaperTrail? <Link to="/signup">Create an account</Link></p>
      </form>
    </AuthLayout>
  );
}
