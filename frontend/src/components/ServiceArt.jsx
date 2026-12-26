import { describeService } from '../lib/services'

/** Small drawings of what each kind of service does, on a 48 by 48 grid. */
const DRAWINGS = {
  tap: (
    <>
      <path fill="#7f9fb4" d="M6 17h15v-5h-6V7h16v5h-5v5h2c8 0 12 5 12 12v2h-9v-2c0-2-1-3-3-3H6z" />
      <path fill="#a9c3d3" d="M6 17h22c4 0 7 1 9 4H6z" />
      <path fill="#2f9bd8" d="M35.5 34c3 4 4 5.5 4 7a4 4 0 0 1-8 0c0-1.5 1-3 4-7z" />
    </>
  ),
  bulb: (
    <>
      <path fill="#ffb61f" d="M24 5a14 14 0 0 1 8 25.5V34H16v-3.5A14 14 0 0 1 24 5z" />
      <path fill="#ffdf85" d="M24 9a10 10 0 0 0-9 6c2 1 4-3 9-6z" />
      <path fill="#fff" d="m26 12-8 10h5l-2 8 9-11h-5z" />
      <rect x="17" y="35" width="14" height="4" rx="2" fill="#7f6a78" />
      <rect x="19" y="40" width="10" height="4" rx="2" fill="#5b4655" />
    </>
  ),
  bucket: (
    <>
      <path fill="none" stroke="#7f6a78" strokeWidth="2.5" d="M11 24C11 8 37 8 37 24" />
      <circle cx="17" cy="17" r="6" fill="#9fd8f3" />
      <circle cx="27" cy="14" r="7.5" fill="#c9ebfa" />
      <circle cx="34" cy="20" r="5" fill="#9fd8f3" />
      <path fill="#e8543f" d="M9 22h30l-3.5 20a3 3 0 0 1-3 2.5h-17a3 3 0 0 1-3-2.5z" />
      <path fill="#b8351f" d="M7 20h34v5H7z" />
    </>
  ),
  cooling: (
    <>
      <rect x="4" y="8" width="40" height="17" rx="5" fill="#fff" />
      <path fill="#c4d5e0" d="M4 18h40v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" />
      <circle cx="37" cy="13.5" r="2" fill="#2f8a55" />
      <path
        fill="none"
        stroke="#2f9bd8"
        strokeWidth="3"
        strokeLinecap="round"
        d="M13 30c-3 4 3 6 0 11M24 30c-3 4 3 7 0 13M35 30c-3 4 3 6 0 11"
      />
    </>
  ),
  pizza: (
    <>
      <path fill="#ffc94d" d="M8 16c10-6 22-6 32 0L24 45z" />
      <path fill="#d17a2c" d="M4.5 14C16 4 32 4 43.5 14c1.5 2-1.5 5-4 3.5-10-5.5-21-5.5-31 0-2.5 1.5-5.5-1.5-4-3.5z" />
      <circle cx="19" cy="21" r="3.5" fill="#d63c2b" />
      <circle cx="29" cy="23" r="3.5" fill="#d63c2b" />
      <circle cx="24" cy="33" r="3" fill="#d63c2b" />
    </>
  ),
  bowl: (
    <>
      <path fill="none" stroke="#c49aa5" strokeWidth="2.5" strokeLinecap="round" d="M17 6c-3 3 3 5 0 8M26 4c-3 3 3 5 0 9" />
      <path fill="#ffc94d" d="M9 25c2-9 28-9 30 0z" />
      <circle cx="18" cy="21" r="3" fill="#2f8a55" />
      <circle cx="28" cy="20" r="3" fill="#e8543f" />
      <path fill="#2b7fae" d="M5 24h38c0 9-6 16-13 18H18C11 40 5 33 5 24z" />
      <path fill="#fff" opacity=".45" d="M8 29h32l-1.5 4h-29z" />
    </>
  ),
  scissors: (
    <>
      <path fill="#a9b8c4" d="M12 4c5 6 13 18 16 26l-4 3C19 24 13 13 12 4z" />
      <path fill="#8496a4" d="M36 4c-5 6-13 18-16 26l4 3c5-9 11-20 12-29z" />
      <circle cx="15" cy="36" r="6" fill="none" stroke="#d63c2b" strokeWidth="4" />
      <circle cx="33" cy="36" r="6" fill="none" stroke="#d63c2b" strokeWidth="4" />
    </>
  ),
  car: (
    <>
      <path fill="#e8543f" d="M5 25l4-1 4-9c1-2 3-3 5-3h12c2 0 4 1 5 3l4 9 4 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
      <path fill="#d8f0fb" d="M16 16h7v8H12.5zM25.5 16H32l3.5 8h-10z" />
      <circle cx="14" cy="37" r="5.5" fill="#47303f" />
      <circle cx="34" cy="37" r="5.5" fill="#47303f" />
      <circle cx="14" cy="37" r="2" fill="#fff" />
      <circle cx="34" cy="37" r="2" fill="#fff" />
    </>
  ),
  basket: (
    <>
      <path fill="#2f8a55" d="M14 6c4 0 6 3 6 8h-4c-3-1-4-4-2-8zM24 4c4 3 4 7 1 11l-4-1c-1-4 0-7 3-10z" />
      <circle cx="17" cy="19" r="7" fill="#e8543f" />
      <circle cx="31" cy="18" r="7.5" fill="#ffa62b" />
      <path fill="#c98a4b" d="M5 21h38l-4 20a3 3 0 0 1-3 2.5H12A3 3 0 0 1 9 41z" />
      <path fill="none" stroke="#93602c" strokeWidth="2" d="M7 28h34M8.5 35h31M17 22l2 21M31 22l-2 21" />
    </>
  ),
  medicine: (
    <>
      <rect x="6" y="6" width="36" height="36" rx="10" fill="#2f8a55" />
      <path fill="#fff" d="M20 13h8v7h7v8h-7v7h-8v-7h-7v-8h7z" />
    </>
  ),
  shop: (
    <>
      <path fill="#fff" d="M8 20h32v23H8z" />
      <path fill="#7f4a3a" d="M27 27h9v16h-9z" />
      <path fill="#9fd3ea" d="M12 27h11v9H12z" />
      <path fill="#e8543f" d="M9 6h30l5 13a5 5 0 0 1-10 0 5 5 0 0 1-10 0 5 5 0 0 1-10 0 5 5 0 0 1-10 0z" />
      <path fill="#fff" d="M18 6h6v13a5 5 0 0 1-10 0zM30 6h4.5L39 19H34a5 5 0 0 1-0 0z" opacity=".55" />
    </>
  ),
}

/** Decorative only: the service is always named in text beside it. */
export const ServiceArt = ({ drawing, ...props }) => (
  <svg viewBox="0 0 48 48" aria-hidden="true" {...props}>
    {DRAWINGS[drawing]}
  </svg>
)

export function ServiceIcon({ service }) {
  const { drawing, tint } = describeService(service)
  return (
    <span className={`service-icon tint-${tint}`}>
      <ServiceArt drawing={drawing} />
    </span>
  )
}
