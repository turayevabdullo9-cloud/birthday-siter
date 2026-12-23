import {Heart} from 'lucide-react';
import {useEffect, useState} from 'react';

interface FloatingHeart {
  id: number;
  offsetX: number;
  driftX: number;
  size: number;
  delayMs: number;
  tone: 'burgundy' | 'champagne';
}

interface HeartBurstProps {
  triggerCount: number;
  theme: 'light' | 'dark';
}

/**
 * Refined, compositor-only animated heart blessing layer.
 * Spawns a restrained cluster of delicate rising outlined hearts when tapped.
 */
export function HeartBurst({triggerCount, theme}: HeartBurstProps) {
  const [items, setItems] = useState<FloatingHeart[]>([]);

  useEffect(() => {
    if (triggerCount <= 0) return;

    const batchId = triggerCount * 100;
    const offsets = [-92, -48, -12, 22, 64, 98];
    const nextBatch: FloatingHeart[] = offsets.map((x, idx) => ({
      id: batchId + idx,
      offsetX: x,
      driftX: (idx % 2 === 0 ? -1 : 1) * (18 + idx * 5),
      size: 16 + (idx % 3) * 5,
      delayMs: idx * 75,
      tone: idx % 2 === 0 ? 'burgundy' : 'champagne',
    }));

    setItems((prev) => [...prev.slice(-12), ...nextBatch]);

    const timer = window.setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id < batchId || item.id >= batchId + offsets.length));
    }, 2400);

    return () => window.clearTimeout(timer);
  }, [triggerCount]);

  if (items.length === 0) return null;

  return (
    <div className="heart-burst" aria-hidden="true">
      {items.map((item) => (
        <span
          key={item.id}
          className={`heart-burst__item heart-burst__item--${item.tone} heart-burst__item--on-${theme}`}
          style={{
            left: `calc(50% + ${item.offsetX}px)`,
            animationDelay: `${item.delayMs}ms`,
            ['--drift-x' as string]: `${item.driftX}px`,
          }}
        >
          <Heart size={item.size} strokeWidth={1.35} fill="currentColor" fillOpacity={0.22} />
        </span>
      ))}
    </div>
  );
}
