/** Fixed page background: engraved grooves coming in from the top corner, like a record under a lamp. */
export function Backdrop() {
  const rings = Array.from({ length: 150 }, (_, i) => i);
  return (
    <div className="backdrop" aria-hidden="true">
      <svg viewBox="-1000 -1000 2000 2000" fill="none" stroke="currentColor">
        {rings.map((i) => (
          <circle key={i} r={40 + i * 6.4} strokeWidth={i % 9 === 0 ? 1.1 : 0.55} opacity={i % 9 === 0 ? 0.9 : 0.5} />
        ))}
      </svg>
    </div>
  );
}
