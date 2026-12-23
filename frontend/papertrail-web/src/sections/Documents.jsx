import { Link } from 'react-router-dom';
import Photo from '../components/Photo.jsx';
import { Reveal } from '../components/Motion.jsx';
import { documents } from '../data.js';

export default function Documents() {
  return (
    <section id="documents" className="documents" aria-labelledby="documents-title">
      <div className="wrap documents__grid">
        <Reveal className="documents__intro">
          <h2 id="documents-title" className="h2">Documents we handle</h2>
          <p className="lead">Choose the document you need. We show what is required, what the council already holds, and what is left for you to do.</p>
          <Photo className="documents__photo" file="hall.jpg" alt="A council hall in Cameroon" caption="Photo: council hall, Cameroon" />
        </Reveal>
        <ol className="index">
          {documents.map((d, i) => (
            <Reveal as="li" key={d.name} delay={i * 50}>
              <Link to="/signup" className="entry">
                <span className="entry__title">
                  <b>{d.name}</b>
                  <em>{d.fr}</em>
                </span>
                <span className="entry__leader" aria-hidden="true" />
                <span className={`entry__tag ${d.tag === 'Online' ? 'is-green' : 'is-red'}`}>{d.tag}</span>
              </Link>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
