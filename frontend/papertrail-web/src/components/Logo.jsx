import { Link } from 'react-router-dom';

/** Brand: 38px ring with "PT" in Courier Prime Bold, then the wordmark in Newsreader Medium 28. */
export default function Logo() {
  return (
    <Link to="/" className="brand" aria-label="PaperTrail, home">
      <span className="brand__mark" aria-hidden="true">PT</span>
      <span className="brand__word">PaperTrail</span>
    </Link>
  );
}
