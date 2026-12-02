const colors = ["bg-emerald-400", "bg-amber-300", "bg-sky-400", "bg-pink-400", "bg-lime-300", "bg-violet-400"];

// Twelve dots flying out in a circle. Fixed angles, so there is nothing random to render.
const particles = Array.from({ length: 12 }, (_, index) => {
  const angle = (index / 12) * Math.PI * 2;
  const distance = 46 + (index % 3) * 16;
  return {
    dx: `${Math.round(Math.cos(angle) * distance)}px`,
    dy: `${Math.round(Math.sin(angle) * distance)}px`,
    color: colors[index % colors.length],
  };
});

export function Confetti() {
  return (
    <span className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
      {particles.map((particle, index) => (
        <span
          key={index}
          className={`absolute h-1.5 w-1.5 animate-burst rounded-full ${particle.color}`}
          style={{ "--dx": particle.dx, "--dy": particle.dy } as React.CSSProperties}
        />
      ))}
    </span>
  );
}
