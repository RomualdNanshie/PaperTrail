import Photo from '../components/Photo.jsx';
import { Reveal, Sign } from '../components/Motion.jsx';
import { values } from '../data.js';

export default function About() {
  return (
    <section id="about" className="about" aria-labelledby="about-title">
      <div className="wrap about__grid">
        <Reveal>
          <Photo className="about__photo" file="clerk.jpg" alt="A civil registry clerk signing a document" caption="Photo: civil registry clerk signing" />
        </Reveal>
        <div className="about__copy">
          <Reveal>
            <h2 id="about-title" className="h2">About PaperTrail</h2>
          </Reveal>
          <Reveal delay={60}>
            <p className="lead lead--ink">PaperTrail started in Yaoundé as a software engineering project. Our question was simple: why should a citizen walk between four offices to prove the same thing four times?</p>
          </Reveal>
          <Reveal delay={100}>
            <p className="body">We work with councils and civil status centres so every document keeps its authority. A registrar reviews it, signs it and stamps it, and anyone can verify the result.</p>
          </Reveal>
          <Reveal as="dl" className="values" delay={140}>
            {values.map((v) => (
              <div className="values__row" key={v.key}>
                <dt>{v.key}</dt>
                <dd>{v.text}</dd>
              </div>
            ))}
          </Reveal>
          <div className="signoff">
            <Sign delay={200}>The PaperTrail team</Sign>
            <span className="signoff__place">Yaoundé, Cameroon</span>
          </div>
        </div>
      </div>
    </section>
  );
}
