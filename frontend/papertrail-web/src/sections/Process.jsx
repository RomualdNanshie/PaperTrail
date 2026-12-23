import { Land, Reveal } from '../components/Motion.jsx';
import { stages } from '../data.js';

export default function Process() {
  return (
    <section id="process" className="process" aria-labelledby="process-title">
      <div className="wrap">
        <Reveal className="process__head">
          <h2 id="process-title" className="h2">From request to stamped copy</h2>
          <p className="lead">Four stages, each one visible to you. Nothing is issued until a registrar has signed it.</p>
        </Reveal>
        <ol className="stages">
          {stages.map((s, i) => (
            <li className="stage" key={s.word}>
              <Land className={`stamp-box stamp-box--${s.color}`} delay={i * 120}>
                <span><b>{s.word}</b></span>
              </Land>
              <Reveal as="p" delay={i * 120 + 100}>{s.text}</Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
