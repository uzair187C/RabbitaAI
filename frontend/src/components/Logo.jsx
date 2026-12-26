import { useId } from 'react'

/*
 * The brand has four rabbits, each with its own job. None of them has an eye.
 *   LogoMark    the head from the side: the main logo
 *   Wordmark    the full name, with a rabbit as its R: for front doors such as sign-in
 *   ChatRabbit  a speech bubble: RabbitaAI talking
 *   Runner      a running rabbit: RabbitaAI working on something
 */

const HEAD =
  'M60 43C60 50 52 55 41 55C27 55 18 48 18 39C18 34 20 31 23 28C14 24 6 17 4 8C16 8 27 14 33 23C28 16 26 10 27 3C37 7 43 15 45 25C53 29 60 36 60 43Z'
const LETTER_R =
  'M13 60V35C13 27.5 18.5 22 26 22C17 19 9 12 7 4C18.5 4.5 29 9.5 35.5 17.5C33.5 12.5 33 7 34.5 2C42 6.5 47 14 48 23C54.5 25.5 59 30.5 59 36C59 42.5 52.5 47 43.5 47L55 60H41L27 44V60Z'
const BUBBLE =
  'M34 20C48 20 60 27 60 38C60 49 48 56 34 56C29 56 24 55 20 53L6 58L11 46C9 44 8 41 8 38C8 31 13 26 20 23C12 19 6 12 5 4C17 5 27 11 33 20C29 14 28 8 29 2C38 6 44 13 45 22Z'
const BODY =
  'M3 49C9 47 13 43 16 38C18 29 26 24 35 25C39 25.5 42 25 44 23C37 21 28 15 24 8C33 8 42 13 47 19C45 14 44 9 45 4C51 8 54 14 54 20C59 22 62.5 26 62.5 29.5C61.5 32.5 57 33.5 53 33.5C51 36 51 38 53 40C56 43 60 44 62 47C55 49 48 46 43 42C37 43.5 33 43 29 43C22 48 12 53 3 49Z'

export const LogoMark = ({ size = 40 }) => (
  <svg className="logo-mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    <rect className="logo-mark-tile" width="64" height="64" rx="20" />
    <path transform="translate(8.5 11) scale(.72)" d={HEAD} />
  </svg>
)

export const Logo = () => (
  <span className="logo">
    <LogoMark />
    <span className="logo-name">RabbitaAI</span>
  </span>
)

export const Wordmark = () => (
  <span className="wordmark" role="img" aria-label="RabbitaAI">
    <svg viewBox="7 2 52 58" aria-hidden="true">
      <path d={LETTER_R} />
    </svg>
    <span aria-hidden="true">abbitaAI</span>
  </span>
)

export const ChatRabbit = ({ className = '' }) => (
  <svg className={`chat-rabbit ${className}`} viewBox="2 0 62 62" aria-hidden="true">
    <path d={BUBBLE} />
  </svg>
)

/** `shaded` gives it some depth, for the few places where it is shown large. */
export function Runner({ className = '', shaded = false }) {
  const id = useId()
  return (
    <svg className={`runner ${shaded ? 'runner-shaded' : ''} ${className}`} viewBox="2 3 61 49" aria-hidden="true">
      {shaded && (
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="38" y1="4" x2="26" y2="52">
          <stop offset="0" stopColor="var(--rabbit-light)" />
          <stop offset="1" stopColor="var(--rabbit-deep)" />
        </linearGradient>
      )}
      <g fill={shaded ? `url(#${id})` : undefined}>
        <path d={BODY} />
        <circle cx="14.5" cy="31.5" r="4.2" />
      </g>
    </svg>
  )
}
