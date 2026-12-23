import { Link } from 'react-router-dom';
import Photo from '../components/Photo.jsx';
import Stamp from '../components/Stamp.jsx';
import { Land, Reveal, Sign } from '../components/Motion.jsx';

const fields = [
  ['Name', 'AMINA MBARGA'],
  ['Born', '8 DECEMBER 2026, YAOUNDÉ'],
  ['Mother', 'ELISE MBARGA'],
  ['Father', 'DANIEL TABI'],
];

export default function Hero() {
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="wrap hero__grid">
          <Reveal className="hero__copy">
            <h1 id="hero-title">Official paperwork, handled with care.</h1>
            <p className="lead">
              Request certificates and registrations from your council online. Each copy is checked, signed and stamped by the civil status office, then delivered to your phone.
            </p>
            <div className="hero__buttons">
              <Link className="btn btn--ink" to="/signup">Start an application</Link>
              <Link className="btn btn--line" to="/#verify">Verify a document</Link>
            </div>
            <p className="hero__note"><span className="dot" aria-hidden="true" />Every copy carries a QR code anyone can check.</p>
          </Reveal>

          <Reveal className="hero__comp" delay={120}>
            <Photo className="hero__photo" file="desk.jpg" alt="A registrar stamping a certificate" caption="Photo: stamping a certificate" />
            <article className="specimen" aria-label="Sample certified copy">
              <header className="specimen__head">
                <b>PAPERTRAIL</b>
                <span>No. PT-2026-004871</span>
              </header>
              <div className="specimen__title">
                <h2>Certified copy of birth certificate</h2>
                <em>Copie certifiée de l’acte de naissance</em>
              </div>
              <div className="rule rule--ink" />
              {fields.map(([k, v]) => (
                <div className="specimen__field" key={k}>
                  <span className="specimen__key">{k}</span>
                  <span className="specimen__val">{v}</span>
                </div>
              ))}
              <div className="specimen__sign">
                <Land className="fee" rot={0} delay={500}>
                  <b>FEE PAID</b>
                  <span>3,000 FCFA</span>
                </Land>
                <div className="signature">
                  <Sign delay={700}>Marie Atangana</Sign>
                  <div className="signature__line" />
                  <span className="signature__label">Civil status registrar</span>
                </div>
              </div>
            </article>
            <Land className="hero__stamp" op={0.88} delay={900}>
              <Stamp size={150} />
            </Land>
          </Reveal>
        </div>
      </section>
      <div className="hairline" />
    </>
  );
}
