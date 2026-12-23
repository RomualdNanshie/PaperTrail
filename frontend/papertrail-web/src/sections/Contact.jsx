import { useState } from 'react';
import Photo from '../components/Photo.jsx';
import { Reveal } from '../components/Motion.jsx';
import { contactInfo } from '../data.js';

export default function Contact() {
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState({});
  const submit = (e) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const next = {};
    if (!String(d.get('name')).trim()) next.name = 'Please tell us your name.';
    if (!String(d.get('reply')).trim()) next.reply = 'Tell us how to reply, by email or phone.';
    if (String(d.get('message')).trim().length < 10) next.message = 'Write at least a short sentence.';
    setErr(next);
    if (!Object.keys(next).length) setSent(true);
  };

  return (
    <section id="contact" className="contact" aria-labelledby="contact-title">
      <div className="wrap">
        <Reveal>
          <Photo className="contact__photo" file="reception.jpg" alt="A public office reception desk" caption="Photo: public office reception" />
        </Reveal>
        <div className="contact__row">
          <Reveal className="contact__info">
            <h2 id="contact-title" className="h2">Contact us</h2>
            <p className="lead">Questions about a request, a document or your council’s onboarding? Write to us and a person will reply.</p>
            <dl className="info">
              {contactInfo.map(([k, v]) => (
                <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          </Reveal>

          <Reveal delay={100} as="form" className="form-card" onSubmit={submit} noValidate>
            <h3>Send us a message</h3>
            {sent ? (
              <p className="form-card__sent" role="status">Thank you. This demo form does not send email yet, so connect it to your backend or form service.</p>
            ) : (
              <>
                <label className="fld"><span>Full name</span>
                  <input name="name" placeholder="Your name" autoComplete="name" aria-invalid={err.name ? 'true' : undefined} />
                  {err.name && <em role="alert">{err.name}</em>}
                </label>
                <label className="fld"><span>Email or phone</span>
                  <input name="reply" placeholder="How should we reply?" autoComplete="email" aria-invalid={err.reply ? 'true' : undefined} />
                  {err.reply && <em role="alert">{err.reply}</em>}
                </label>
                <label className="fld"><span>Subject</span>
                  <span className="select">
                    <select name="subject" defaultValue="">
                      <option value="" disabled>Choose a topic</option>
                      <option>Applying for a document</option>
                      <option>Checking a document</option>
                      <option>For councils</option>
                      <option>Something else</option>
                    </select>
                    <i aria-hidden="true">v</i>
                  </span>
                </label>
                <label className="fld"><span>Message</span>
                  <textarea name="message" placeholder="Tell us what you need" rows={4} aria-invalid={err.message ? 'true' : undefined} />
                  {err.message && <em role="alert">{err.message}</em>}
                </label>
                <button type="submit" className="btn btn--ink btn--send">Send message</button>
                <p className="form-card__note">We reply within one working day.</p>
              </>
            )}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
