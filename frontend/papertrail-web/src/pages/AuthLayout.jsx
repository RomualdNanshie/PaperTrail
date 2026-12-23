import { Link } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import Photo from '../components/Photo.jsx';
import Stamp from '../components/Stamp.jsx';
import { Land } from '../components/Motion.jsx';

export default function AuthLayout({ children, photo, photoAlt, photoCaption, cardTitle, cardText }) {
  return (
    <div className="auth">
      <main id="main" className="auth__panel">
        <div className="auth__top">
          <Logo />
          <Link to="/">Back to website</Link>
        </div>
        <div className="auth__form">{children}</div>
        <div className="auth__bottom">
          <span>EN · FR</span>
          <span>Need help? <Link to="/#contact">Contact us</Link></span>
        </div>
      </main>
      <aside className="auth__photo" aria-hidden="true">
        <Photo file={photo} alt={photoAlt} caption={photoCaption} />
        <div className="auth__tint" />
        <div className="auth__card">
          <h2>{cardTitle}</h2>
          <p>{cardText}</p>
        </div>
        <Land className="auth__stamp" rot={-8} op={0.92} delay={300}><Stamp size={132} color="#ffffff" /></Land>
      </aside>
    </div>
  );
}
