import React from 'react';

interface PetalSpec {
  id: number;
  left: string;
  size: number;
  duration: string;
  delay: string;
  opacity: number;
  tint: string;
}

const PETALS: PetalSpec[] = [
  { id: 1, left: '6%', size: 16, duration: '15s', delay: '-2s', opacity: 0.6, tint: '#F2B8C6' },
  { id: 2, left: '16%', size: 12, duration: '19s', delay: '-8s', opacity: 0.45, tint: '#E89EB2' },
  { id: 3, left: '28%', size: 18, duration: '17s', delay: '-5s', opacity: 0.55, tint: '#F6CCD6' },
  { id: 4, left: '41%', size: 13, duration: '21s', delay: '-11s', opacity: 0.4, tint: '#E5A3B6' },
  { id: 5, left: '54%', size: 15, duration: '16s', delay: '-3s', opacity: 0.5, tint: '#F4C2CF' },
  { id: 6, left: '68%', size: 19, duration: '20s', delay: '-14s', opacity: 0.55, tint: '#EBABC0' },
  { id: 7, left: '81%', size: 13, duration: '18s', delay: '-7s', opacity: 0.45, tint: '#F6D1DB' },
  { id: 8, left: '92%', size: 16, duration: '16s', delay: '-12s', opacity: 0.5, tint: '#E99FB5' },
];

export const FloatingPetals: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-10"
    >
      {PETALS.map((petal) => (
        <svg
          key={petal.id}
          viewBox="0 0 32 32"
          width={petal.size}
          height={petal.size}
          className="petal-drift absolute -top-10"
          style={{
            left: petal.left,
            animationDuration: petal.duration,
            animationDelay: petal.delay,
            opacity: petal.opacity,
          }}
        >
          <path
            d="M16 2 C24 6 29 15 24 24 C20 30 10 30 7 23 C3 15 8 6 16 2 Z"
            fill={petal.tint}
          />
        </svg>
      ))}
    </div>
  );
};
