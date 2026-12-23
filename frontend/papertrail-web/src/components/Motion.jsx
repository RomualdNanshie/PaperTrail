import { useEffect, useRef, useState } from 'react';

/** Becomes true once, the first time the element scrolls into view. */
export function useInView(margin = '0px 0px -6% 0px') {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!('IntersectionObserver' in window)) {
      setSeen(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin: margin, threshold: 0.08 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);
  return [ref, seen];
}

/** Scroll reveal: fades and lifts content in once. */
export function Reveal({ as: Tag = 'div', delay = 0, className = '', style, children, ...rest }) {
  const [ref, seen] = useInView();
  return (
    <Tag ref={ref} className={`reveal ${seen ? 'is-in' : ''} ${className}`} style={{ '--d': `${delay}ms`, ...style }} {...rest}>
      {children}
    </Tag>
  );
}

/** A stamp "lands": scales down from 1.18 with a fade when it first appears. */
export function Land({ as: Tag = 'div', rot = 0, op = 1, delay = 0, className = '', style, children, ...rest }) {
  const [ref, seen] = useInView('0px 0px -10% 0px');
  return (
    <Tag ref={ref} className={`land ${seen ? 'is-in' : ''} ${className}`} style={{ '--d': `${delay}ms`, '--op': op, rotate: `${rot}deg`, ...style }} {...rest}>
      {children}
    </Tag>
  );
}

/** A handwritten signature that is written left to right when it first appears. */
export function Sign({ children, delay = 0, className = '' }) {
  // The observer watches an unclipped wrapper: a clipped element never reports as intersecting.
  const [ref, seen] = useInView('0px 0px -10% 0px');
  return (
    <span ref={ref} className="sig-wrap">
      <span className={`sig ${seen ? 'is-in' : ''} ${className}`} style={{ '--d': `${delay}ms` }}>
        {children}
      </span>
    </span>
  );
}
