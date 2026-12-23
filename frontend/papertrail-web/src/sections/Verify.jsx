import { useState } from 'react';
import Qr from '../components/Qr.jsx';
import { Land, Reveal } from '../components/Motion.jsx';
import { records } from '../data.js';

const DEFAULT = 'PT-2026-004871';

export default function Verify() {
  const [value, setValue] = useState('');
  const [shown, setShown] = useState({ ref: DEFAULT, rec: records[DEFAULT] });

  const check = (e) => {
    e.preventDefault();
    const ref = value.trim().toUpperCase();
    if (!ref) return;
    setShown({ ref, rec: records[ref] || null });
  };

  const { ref, rec } = shown;
  const status = rec ? rec.status : 'missing';

  return (
    <section id="verify" className="verify" aria-labelledby="verify-title">
      <div className="wrap verify__grid">
        <Reveal className="verify__copy">
          <h2 id="verify-title" className="h2">Check any document in seconds</h2>
          <p className="lead">A bank, a school or an employer scans the QR code or types the reference. They see who issued the document and whether it is still valid. No account is needed.</p>
          <form className="verify__form" onSubmit={check}>
            <label className="visually-hidden" htmlFor="ref">Document reference</label>
            <input id="ref" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Reference, for example PT-2026-004871" autoComplete="off" spellCheck="false" />
            <button className="btn btn--ink" type="submit">Check</button>
          </form>
        </Reveal>

        <Reveal className="result" delay={100} aria-live="polite">
          {status === 'missing' ? (
            <div className="result__missing">
              <Land className="stamp-box stamp-box--red"><span><b>NOT FOUND</b></span></Land>
              <h3>No record found</h3>
              <p>We could not find {ref}. Check the reference or contact the issuing office.</p>
            </div>
          ) : (
            <>
              <div className="result__qr"><Qr seed={ref} size={100} label={`QR code for ${ref}`} /></div>
              <div className="result__details" key={ref}>
                <Land className={`stamp-box stamp-box--${status === 'valid' ? 'green' : 'red'}`}>
                  <span><b>{status === 'valid' ? 'VALID' : 'REVOKED'}</b></span>
                </Land>
                <h3>{rec.doc}</h3>
                <div className="kv"><span>Issued by</span><span>{rec.by}</span></div>
                <div className="kv"><span>Signed by</span><span>{rec.signed}</span></div>
                <div className="kv"><span>{status === 'valid' ? 'Not revoked' : 'Revoked'}</span><span>{status === 'valid' ? 'Checked just now' : 'Withdrawn by the issuing office'}</span></div>
              </div>
            </>
          )}
        </Reveal>
      </div>
    </section>
  );
}
