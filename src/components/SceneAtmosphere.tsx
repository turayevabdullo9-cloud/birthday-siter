import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {Heart} from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from 'react';
import type {LocalizedContent} from '../i18n/translations';
import {CrescentEmblem, GeometricLatticeBackdrop} from './IslamicOrnaments';

gsap.registerPlugin(ScrollTrigger);

interface SceneAtmosphereProps {
  copy: LocalizedContent['atmosphere'];
}

interface SpawnedPetal {
  id: number;
  x: number;
  y: number;
  driftX: string;
}

const PETALS = [
  {left: '7%', size: '14px', sway: '46px', rot: '150deg', duration: '15s', delay: '0s', opacity: 0.56},
  {left: '18%', size: '18px', sway: '-38px', rot: '-165deg', duration: '19s', delay: '-4s', opacity: 0.48},
  {left: '33%', size: '13px', sway: '54px', rot: '185deg', duration: '17s', delay: '-9s', opacity: 0.52},
  {left: '50%', size: '16px', sway: '-42px', rot: '140deg', duration: '21s', delay: '-2s', opacity: 0.44},
  {left: '68%', size: '15px', sway: '40px', rot: '-150deg', duration: '16s', delay: '-11s', opacity: 0.58},
  {left: '82%', size: '19px', sway: '-52px', rot: '170deg', duration: '20s', delay: '-6s', opacity: 0.48},
  {left: '93%', size: '14px', sway: '-28px', rot: '-130deg', duration: '18s', delay: '-13s', opacity: 0.52},
];

const HEARTS = [
  {left: '15%', bottom: '18%', size: 16, sway: '14px', duration: '10s', delay: '-1s', opacity: 0.4},
  {left: '29%', bottom: '30%', size: 12, sway: '-12px', duration: '13s', delay: '-5s', opacity: 0.3},
  {left: '73%', bottom: '22%', size: 17, sway: '-16px', duration: '11s', delay: '-3s', opacity: 0.42},
  {left: '85%', bottom: '34%', size: 13, sway: '12px', duration: '14s', delay: '-8s', opacity: 0.3},
];

export function SceneAtmosphere({copy}: SceneAtmosphereProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const latticeRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [spawned, setSpawned] = useState<SpawnedPetal[]>([]);
  const idCounterRef = useRef(0);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        // Gentle geometric rotation + depth synced to scroll
        gsap.fromTo(
          latticeRef.current,
          {rotation: -18, scale: 0.92, opacity: 0.08},
          {
            rotation: 26,
            scale: 1.08,
            opacity: 0.14,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1.3,
            },
          },
        );

        // Coherent text entrance timeline
        gsap.fromTo(
          contentRef.current?.querySelectorAll('[data-atmo-reveal]') ?? [],
          {y: 34, opacity: 0},
          {
            y: 0,
            opacity: 1,
            stagger: 0.12,
            duration: 1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 72%',
              toggleActions: 'play none none reverse',
            },
          },
        );
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  const spawnAt = (x: number, y: number) => {
    const id = ++idCounterRef.current;
    const driftX = `${(id % 2 === 0 ? 1 : -1) * (14 + (id % 3) * 8)}px`;
    setSpawned((prev) => [...prev.slice(-8), {id, x, y, driftX}]);
    window.setTimeout(() => {
      setSpawned((prev) => prev.filter((item) => item.id !== id));
    }, 2300);
  };

  const handleSurfaceClick = (event: MouseEvent<HTMLElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    spawnAt(event.clientX - rect.left, event.clientY - rect.top);
  };

  const handleButtonSpawn = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const offset = ((idCounterRef.current % 5) - 2) * 34;
    spawnAt(rect.width / 2 + offset, rect.height * 0.62);
  };

  return (
    <section
      id="atmosphere"
      ref={sectionRef}
      className="scene-atmosphere"
      aria-labelledby="atmosphere-heading"
      onClick={handleSurfaceClick}
    >
      {/* Smooth curved ivory-to-burgundy arch transition */}
      <div className="scene-atmosphere__arch-top" aria-hidden="true" />

      <div
        ref={latticeRef}
        className="scene-atmosphere__lattice"
        aria-hidden="true"
      >
        <GeometricLatticeBackdrop />
      </div>

      <div
        ref={stageRef}
        className="scene-atmosphere__particles"
        aria-hidden="true"
      >
        {PETALS.map((petal, index) => (
          <span
            key={`petal-${index}`}
            className="scene-atmosphere__petal"
            style={
              {
                '--petal-left': petal.left,
                '--petal-size': petal.size,
                '--petal-sway': petal.sway,
                '--petal-rot': petal.rot,
                '--petal-duration': petal.duration,
                '--petal-delay': petal.delay,
                '--petal-opacity': petal.opacity,
              } as CSSProperties
            }
          />
        ))}

        {HEARTS.map((heart, index) => (
          <span
            key={`heart-${index}`}
            className="scene-atmosphere__heart"
            style={
              {
                '--heart-left': heart.left,
                '--heart-bottom': heart.bottom,
                '--heart-sway': heart.sway,
                '--heart-duration': heart.duration,
                '--heart-delay': heart.delay,
                '--heart-opacity': heart.opacity,
              } as CSSProperties
            }
          >
            <Heart size={heart.size} strokeWidth={1.15} />
          </span>
        ))}

        {spawned.map((item) => (
          <span
            key={item.id}
            className="scene-atmosphere__spawned"
            style={
              {
                left: `${item.x}px`,
                top: `${item.y}px`,
                '--drift-x': item.driftX,
              } as CSSProperties
            }
          >
            <Heart size={18} strokeWidth={1.2} />
          </span>
        ))}
      </div>

      <div ref={contentRef} className="scene-atmosphere__content">
        <span className="scene-atmosphere__chapter" data-atmo-reveal>
          {copy.chapter}
        </span>
        <CrescentEmblem
          className="scene-atmosphere__crescent"
          size={28}
        />
        <blockquote
          id="atmosphere-heading"
          className="scene-atmosphere__quote"
          data-atmo-reveal
        >
          {copy.quote}
        </blockquote>
        <p className="scene-atmosphere__subtext" data-atmo-reveal>
          {copy.subtext}
        </p>
        <button
          type="button"
          className="scene-atmosphere__hint"
          data-atmo-reveal
          onClick={handleButtonSpawn}
        >
          <Heart size={13} strokeWidth={1.4} aria-hidden="true" />
          <span>{copy.hint}</span>
        </button>
      </div>

      <div className="scene-atmosphere__arch-bottom" aria-hidden="true" />
    </section>
  );
}
