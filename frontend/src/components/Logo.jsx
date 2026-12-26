export function LogoMark({ size = 28 }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 56 56" aria-hidden="true">
      <rect x="14" y="4" width="10" height="28" rx="5" />
      <rect x="32" y="4" width="10" height="28" rx="5" />
      <circle cx="28" cy="38" r="14" />
      <g className="logo-mark-face">
        <circle cx="23" cy="36" r="2.5" />
        <circle cx="33" cy="36" r="2.5" />
        <ellipse cx="28" cy="41" rx="2" ry="1.5" />
      </g>
    </svg>
  )
}

export const Logo = () => (
  <span className="logo">
    <LogoMark />
    RabbitaAI
  </span>
)
