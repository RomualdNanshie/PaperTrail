import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from './AuthLayout.jsx';

export default function SignUp() {
  const [step, setStep] = useState(1);
  const [show, setShow] = useState(false);
  const [terms, setTerms] = useState(true);
  const [err, setErr] = useState({});
  const [name, setName] = useState('');

  const next = (e) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const er = {};
    if (!String(d.get('name')).trim()) er.name = 'Enter your full name as on your documents.';
    if (!/^\d{9}$/.test(String(d.get('phone')).replace(/[\s.-]/g, ''))) er.phone = 'Enter your 9-digit number, for example 6 00 00 00 00.';
    if (String(d.get('email')) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(d.get('email')))) er.email = 'Enter an email like name@example.com, or leave it empty.';
    if (String(d.get('pw')).length < 8) er.pw = 'Use at least 8 characters.';
    if (!terms) er.terms = 'Please accept the terms to continue.';
    setErr(er);
    if (!Object.keys(er).length) {
      setName(String(d.get('name')).split(' ')[0]);
      setStep(2);
    }
  };

  const confirm = (e) => {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get('code'));
    if (!/^\d{6}$/.test(code)) return setErr({ code: 'Enter the 6 digits we sent you.' });
    setErr({});
    setStep(3);
  };

  return (
    <AuthLayout photo="desk.jpg" photoAlt="A registrar stamping a certificate" photoCaption="Photo: stamping a certificate" cardTitle="Your first certified copy starts here." cardText="Create an account once and use it with every council on PaperTrail.">
      <div className="steps">
        <span>{step === 1 ? 'Step 1 of 2 · Your details' : step === 2 ? 'Step 2 of 2 · Confirm your phone' : 'Done'}</span>
        <div><i className="on" /><i className={step > 1 ? 'on' : ''} /></div>
      </div>

      {step === 1 && (
        <form onSubmit={next} noValidate>
          <div className="auth__heading">
            <h1>Create your account</h1>
            <p>One account for every council request. We confirm your phone number so we know it is you.</p>
          </div>
          <label className="afld"><span>Full name, as on your documents</span>
            <input name="name" placeholder="For example, Elise Mbarga" autoComplete="name" aria-invalid={err.name ? 'true' : undefined} />
            {err.name && <em role="alert">{err.name}</em>}
          </label>
          <label className="afld"><span>Phone number</span>
            <span className="afld__box afld__box--prefix"><b>+237</b><input name="phone" inputMode="tel" placeholder="6 00 00 00 00" autoComplete="tel-national" aria-invalid={err.phone ? 'true' : undefined} /></span>
            {err.phone && <em role="alert">{err.phone}</em>}
          </label>
          <label className="afld"><span>Email (optional)</span>
            <input name="email" type="email" placeholder="name@example.com" autoComplete="email" aria-invalid={err.email ? 'true' : undefined} />
            {err.email && <em role="alert">{err.email}</em>}
          </label>
          <label className="afld"><span>Password</span>
            <span className="afld__box">
              <input name="pw" type={show ? 'text' : 'password'} placeholder="Choose a password" autoComplete="new-password" aria-invalid={err.pw ? 'true' : undefined} />
              <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
            </span>
            {err.pw ? <em role="alert">{err.pw}</em> : <small>At least 8 characters.</small>}
          </label>
          <label className="check check--solid"><input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} /><i /> I have read the terms of use and the privacy notice.</label>
          {err.terms && <p className="afld__err" role="alert">{err.terms}</p>}
          <button className="btn btn--ink btn--wide" type="submit">Create account</button>
          <p className="auth__switch">Already have an account? <Link to="/signin">Sign in</Link></p>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={confirm} noValidate>
          <div className="auth__heading">
            <h1>Confirm your phone</h1>
            <p>We sent a 6-digit code by SMS. Demo only: no message is sent, enter any 6 digits.</p>
          </div>
          <label className="afld"><span>6-digit code</span>
            <input name="code" inputMode="numeric" maxLength={6} placeholder="000000" autoComplete="one-time-code" aria-invalid={err.code ? 'true' : undefined} />
            {err.code && <em role="alert">{err.code}</em>}
          </label>
          <button className="btn btn--ink btn--wide" type="submit">Confirm</button>
          <button className="btn btn--line btn--wide" type="button" onClick={() => setStep(1)}>Change my details</button>
        </form>
      )}

      {step === 3 && (
        <div>
          <div className="auth__heading">
            <h1>Welcome, {name}</h1>
            <p>Your account is ready. This front-end demo does not store accounts.</p>
          </div>
          <Link className="btn btn--ink btn--wide" to="/">Back to website</Link>
        </div>
      )}
    </AuthLayout>
  );
}
