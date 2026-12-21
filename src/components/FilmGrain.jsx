'use client';
export default function FilmGrain() {
  return (
    <div aria-hidden="true" style={{
      position: 'fixed', inset: 0, width: '100%', height: '100%',
      backgroundImage: 'url("/grain.png")',
      backgroundSize: '128px 128px', opacity: 0.025, pointerEvents: 'none',
      contain: 'strict',
      zIndex: 9998,
    }} />
  );
}
