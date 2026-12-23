interface OrnamentProps {
  className?: string;
  size?: number;
}

/**
 * Minimal 8-pointed Islamic geometric star (Rub el Hizb) rendered as crisp SVG hairline.
 */
export function GeometricStar({className = '', size = 28}: OrnamentProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="11"
        y="11"
        width="26"
        height="26"
        stroke="currentColor"
        strokeWidth="1"
      />
      <rect
        x="11"
        y="11"
        width="26"
        height="26"
        transform="rotate(45 24 24)"
        stroke="currentColor"
        strokeWidth="1"
      />
      <circle cx="24" cy="24" r="3.2" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

/**
 * Understated minimalist crescent moon hairline emblem.
 */
export function CrescentEmblem({className = '', size = 24}: OrnamentProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M25.6 8.6A12.4 12.4 0 1 0 31.4 25.4A9.8 9.8 0 1 1 25.6 8.6Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="26.5" cy="14" r="1.25" fill="currentColor" />
    </svg>
  );
}

/**
 * Subtle large geometric mashrabiya-inspired lattice SVG for background depth parallax.
 */
export function GeometricLatticeBackdrop({className = ''}: {className?: string}) {
  return (
    <svg
      className={className}
      viewBox="0 0 420 420"
      fill="none"
      aria-hidden="true"
    >
      <g stroke="currentColor" strokeWidth="0.65">
        <circle cx="210" cy="210" r="196" />
        <circle cx="210" cy="210" r="154" />
        <rect x="86" y="86" width="248" height="248" />
        <rect
          x="86"
          y="86"
          width="248"
          height="248"
          transform="rotate(45 210 210)"
        />
        <rect x="132" y="132" width="156" height="156" />
        <rect
          x="132"
          y="132"
          width="156"
          height="156"
          transform="rotate(45 210 210)"
        />
        <circle cx="210" cy="210" r="56" />
      </g>
    </svg>
  );
}
