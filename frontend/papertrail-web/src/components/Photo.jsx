import { useState } from 'react';
import { img } from '../data.js';

/**
 * Fills its container (object-fit: cover). Put the exported design image in public/images
 * and it appears; until then a linen placeholder with a caption is shown.
 */
export default function Photo({ file, alt, caption, className = '', position = 'center' }) {
  const [failed, setFailed] = useState(!file);
  return (
    <div className={`photo ${className}`}>
      {!failed && <img src={img(file)} alt={alt} loading="lazy" decoding="async" style={{ objectPosition: position }} onError={() => setFailed(true)} />}
      {failed && (
        <div className="photo__fallback" role="img" aria-label={alt}>
          <span>{caption || alt}</span>
        </div>
      )}
    </div>
  );
}
