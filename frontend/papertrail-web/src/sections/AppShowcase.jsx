import Icon from '../components/Icon.jsx';
import { Reveal } from '../components/Motion.jsx';
import { features, phoneServices } from '../data.js';

const TABS = [
  { label: 'Home', icon: 'home', active: true },
  { label: 'Services', icon: 'grid' },
  { label: 'Wallet', icon: 'wallet' },
  { label: 'Account', icon: 'user' },
];

function Phone() {
  return (
    <div className="phone" role="img" aria-label="PaperTrail mobile app home screen">
      <div className="phone__screen" aria-hidden="true">
        <div className="phone__status">
          <span>9:41</span>
          <span className="phone__ind"><i style={{ height: 5 }} /><i style={{ height: 8 }} /><i style={{ height: 11 }} /><b><u /></b></span>
        </div>
        <div className="phone__header">
          <div>
            <small>Good afternoon</small>
            <strong>Elise</strong>
          </div>
          <div className="phone__actions">
            <span className="circle circle--tan"><Icon name="bell" size={18} stroke={1.8} color="#1e2430" /></span>
            <span className="circle circle--blue">EM</span>
          </div>
        </div>
        <div className="phone__search">
          <Icon name="search" size={18} stroke={1.8} color="#8a8e99" />
          <span>Search a document or service</span>
        </div>
        <div className="phone__heading">
          <b>Request a document</b>
          <span>See all</span>
        </div>
        <div className="phone__grid">
          {phoneServices.map((row, r) => (
            <div className="phone__row" key={r}>
              {row.map((s) => (
                <div className="tile" key={s.name}>
                  <Icon name={s.icon} size={22} color="#27407a" />
                  <div>
                    <b>{s.name}</b>
                    <span className={s.tag === 'Online' ? 'is-green' : 'is-red'}>{s.tag}</span>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="phone__quick">
          <div><Icon name="scan" size={20} color="#1e2430" /><span>Verify</span></div>
          <div><Icon name="card" size={20} color="#1e2430" /><span>Pay fees</span></div>
          <div><Icon name="calendar" size={20} color="#1e2430" /><span>Book a visit</span></div>
        </div>
      </div>
      <div className="phone__tabbar" aria-hidden="true">
        <div className="phone__tabs">
          {TABS.map((t) => (
            <div key={t.label} className={`phone__tab ${t.active ? 'is-active' : ''}`}>
              <i />
              <Icon name={t.icon} size={24} stroke={t.active ? 2 : 1.7} color={t.active ? '#1e2430' : '#8a8e99'} />
              <span>{t.label}</span>
            </div>
          ))}
        </div>
        <span className="phone__home" />
      </div>
    </div>
  );
}

export default function AppShowcase() {
  return (
    <section className="app" aria-labelledby="app-title">
      <div className="wrap app__grid">
        <Reveal><Phone /></Reveal>
        <div className="app__copy">
          <Reveal as="div">
            <h2 id="app-title" className="h2">The app, in plain words</h2>
            <p className="lead" style={{ marginTop: 16 }}>PaperTrail is a web and mobile service that lets citizens request official documents from their council, and lets council offices answer those requests without paper shuffling.</p>
          </Reveal>
          <dl className="features">
            {features.map((f, i) => (
              <Reveal key={f.key} delay={i * 60} className="features__row">
                <dt>{f.key}</dt>
                <dd>{f.text}</dd>
              </Reveal>
            ))}
          </dl>
          <Reveal as="p" className="app__note">Available in English and French, on any phone, with a counter option for people who are offline.</Reveal>
        </div>
      </div>
    </section>
  );
}
