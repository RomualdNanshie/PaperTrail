import { Reveal } from '../components/Motion.jsx';
import { assurances } from '../data.js';

export default function Assurances() {
  return (
    <>
      <section className="assurances" aria-label="What you can rely on">
        <div className="wrap assurances__grid">
          {assurances.map((a, i) => (
            <Reveal key={a.title} delay={i * 70} className="assurance">
              <h3>{a.title}</h3>
              <p>{a.text}</p>
            </Reveal>
          ))}
        </div>
      </section>
      <div className="hairline" />
    </>
  );
}
