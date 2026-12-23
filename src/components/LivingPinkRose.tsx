import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';

interface LivingPinkRoseProps {
  alt: string;
}

export const LivingPinkRose: React.FC<LivingPinkRoseProps> = ({ alt }) => {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { stiffness: 120, damping: 20, mass: 0.6 };
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-10, 10]), springConfig);
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [10, -10]), springConfig);
  const sheenX = useSpring(useTransform(mouseX, [-0.5, 0.5], ['15%', '85%']), springConfig);
  const sheenY = useSpring(useTransform(mouseY, [-0.5, 0.5], ['15%', '85%']), springConfig);
  const innerX = useSpring(useTransform(mouseX, [-0.5, 0.5], [-8, 8]), springConfig);
  const innerY = useSpring(useTransform(mouseY, [-0.5, 0.5], [-8, 8]), springConfig);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(nx);
    mouseY.set(ny);
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const specularBg = useTransform(
    [sheenX, sheenY],
    ([x, y]) =>
      `radial-gradient(circle at ${x} ${y}, rgba(255,255,255,0.28) 0%, rgba(255,240,244,0.08) 38%, rgba(255,255,255,0) 68%)`,
  );

  return (
    <div
      ref={frameRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative w-full h-full flex items-center justify-center"
      style={{ perspective: '1000px' }}
    >
      <motion.div
        style={{
          transformPerspective: 1000,
          rotateX,
          rotateY,
        }}
        animate={{ y: [0, -3, 0] }}
        transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
        className="relative w-full h-full rounded-xl overflow-hidden shadow-[0_24px_50px_-20px_rgba(105,46,66,0.28)] border border-[#EAD4DB] bg-[#FAF1F4]"
      >
        {!imgFailed ? (
          <motion.img
            src="/src/assets/images/pink_rose_macro_real_1797837819037.jpg"
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            style={{
              x: innerX,
              y: innerY,
              scale: 1.07,
            }}
            className="w-full h-full object-cover object-center select-none pointer-events-none"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#FBEFF2] to-[#EED2DC]">
            <span className="font-display text-2xl text-[#9D4463]">Sevinch Opa</span>
          </div>
        )}

        {/* Delicate moving specular light highlight */}
        <motion.div
          aria-hidden="true"
          style={{ background: specularBg }}
          className="pointer-events-none absolute inset-0"
        />

        {/* Subtle inner hairline frame for depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-lg border border-white/35"
        />
      </motion.div>
    </div>
  );
};
