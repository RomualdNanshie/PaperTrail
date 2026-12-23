import { useState } from 'react';
import { Link } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import { navLinks } from '../data.js';

export default function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="nav">
      <a className="skip" href="#main">Skip to content</a>
      <div className="wrap nav__bar">
        <Logo />
        <nav id="nav-links" className="nav__links" data-open={open} aria-label="Primary">
          {navLinks.map((l) => (
            <Link key={l.id} to={`/#${l.id}`} onClick={() => setOpen(false)}>{l.label}</Link>
          ))}
        </nav>
        <div className="nav__actions">
          <span className="nav__lang">EN · FR</span>
          <Link className="nav__signin" to="/signin">Sign in</Link>
          <Link className="btn btn--ink btn--sm" to="/signup">Start an application</Link>
        </div>
        <button type="button" className="nav__toggle" aria-expanded={open} aria-controls="nav-links" onClick={() => setOpen((o) => !o)}>
          {open ? 'Close' : 'Menu'}
        </button>
      </div>
      <div className="hairline" />
    </header>
  );
}
