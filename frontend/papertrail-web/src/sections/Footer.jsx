import { Link } from 'react-router-dom';
import Stamp from '../components/Stamp.jsx';
import { Land } from '../components/Motion.jsx';
import { footerCols } from '../data.js';

const target = { 'About us': '/#about', 'Contact us': '/#contact', 'Verify a document': '/#verify', 'Birth certificate': '/#documents', 'Marriage certificate': '/#documents', 'Residence certificate': '/#documents', 'Business registration': '/#documents' };

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer__cols">
          <div className="footer__brand">
            <Land rot={0} op={1}><Stamp size={130} color="#e2d8c3" /></Land>
            <p>Official paperwork, handled with care.</p>
          </div>
          {footerCols.map((c) => (
            <div key={c.title} className="footer__col">
              <h2>{c.title}</h2>
              {c.links.map((l) => (target[l] ? <Link key={l} to={target[l]}>{l}</Link> : <span key={l}>{l}</span>))}
            </div>
          ))}
        </div>
        <div className="footer__line" />
        <div className="footer__bottom">
          <span>© 2026 PaperTrail. Made in Yaoundé, Cameroon.</span>
          <span>EN · FR</span>
        </div>
      </div>
    </footer>
  );
}
