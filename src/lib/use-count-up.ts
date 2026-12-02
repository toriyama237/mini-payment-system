import { useEffect, useRef, useState } from "react";

export const easeOutCubic = (progress: number) => 1 - (1 - progress) ** 3;

// Slides the displayed number from where it is now to `target`.
export function useCountUp(target: number, duration = 800) {
  const [shown, setShown] = useState(0);
  const latest = useRef(0);

  useEffect(() => {
    const from = latest.current;
    const started = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const progress = Math.min((now - started) / duration, 1);
      latest.current = Math.round(from + (target - from) * easeOutCubic(progress));
      setShown(latest.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return shown;
}
