import { useId } from 'react';

/**
 * Round "VERIFIED COPY" stamp from the design (150 unit drawing, scaled by `size`).
 * Top ring text: PAPERTRAIL · CERTIFIED COPY ·   Bottom ring text: YAOUNDÉ · CAMEROON
 */
export default function Stamp({ size = 150, color = '#27407a' }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 150 150" role="img" aria-label="Stamp: verified copy" style={{ color, display: 'block' }}>
      <defs>
        <path id={`t${id}`} d="M14.7,84.5 A57,57 0 1 1 135.3,65.5 A57,57 0 1 1 14.7,84.5" transform="translate(0 0)" />
        <path id={`b${id}`} d="M14,75 A61,61 0 0 0 136,75" />
      </defs>
      <circle cx="75" cy="75" r="72" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="75" cy="75" r="69" fill="none" stroke="currentColor" strokeWidth="1" />
      <circle cx="75" cy="75" r="44" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <g fontFamily="IBM Plex Sans, sans-serif" fontWeight="600" fontSize="11" letterSpacing="0.6" fill="currentColor">
        <text>
          <textPath href={`#t${id}`} startOffset="0">PAPERTRAIL · CERTIFIED COPY · </textPath>
        </text>
        <text textAnchor="middle">
          <textPath href={`#b${id}`} startOffset="50%">YAOUNDÉ · CAMEROON</textPath>
        </text>
      </g>
      <path d="M75 45l2.2 4.9 5.3.5-4 3.6 1.2 5.2-4.7-2.8-4.7 2.8 1.2-5.2-4-3.6 5.3-.5z" fill="currentColor" />
      <g fontFamily="Courier Prime, monospace" fontWeight="700" fontSize="13" textAnchor="middle" fill="currentColor">
        <text x="75" y="77">VERIFIED</text>
        <text x="75" y="95">COPY</text>
      </g>
    </svg>
  );
}
