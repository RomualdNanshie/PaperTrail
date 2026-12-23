import Photo from '../components/Photo.jsx';
import { Reveal } from '../components/Motion.jsx';
import { team } from '../data.js';

export default function Team() {
  return (
    <section id="team" className="team" aria-labelledby="team-title">
      <div className="wrap">
        <Reveal className="team__head">
          <h2 id="team-title" className="h2">Meet the co-founders</h2>
          <p className="lead">Five software engineering students at ICT University, Yaoundé, who designed and built PaperTrail together.</p>
        </Reveal>
        <ul className="team__row">
          {team.map((m, i) => (
            <Reveal as="li" key={i} delay={i * 60} className={`member ${m.monogram ? 'is-first' : 'is-empty'}`}>
              {m.photo ? (
                <Photo className="member__slot" file={m.photo} alt={`Portrait of ${m.name}`} />
              ) : (
                <div className="member__slot">
                  <span className="member__mono">{m.monogram || '+'}</span>
                  <span className="member__hint">Photo to add</span>
                </div>
              )}
              <div className="member__text">
                <h3>{m.name}</h3>
                <span className="role">Co-founder</span>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
