import { Runner } from './Logo'
import { ServiceArt } from './ServiceArt'

const AROUND = [
  ['food', 'pink'],
  ['electrical', 'lilac'],
  ['plumbing', 'sky'],
  ['car', 'pink'],
  ['barber', 'leaf'],
  ['groceries', 'sun'],
]

/** The rabbit on its round: a loose path with the things it takes care of along the way. */
export const Trail = ({ className = '' }) => (
  <div className={`trail ${className}`} aria-hidden="true">
    <svg viewBox="0 0 1280 480" preserveAspectRatio="xMidYMid slice">
      <path d="M-20 214C90 70 236 40 262 158S124 312 176 384 330 420 372 300 400 96 556 104" />
      <path d="M716 104C840 60 890 190 990 186S1170 50 1226 140 1090 270 1126 330 1220 410 1310 340" />
    </svg>
    {AROUND.map(([picture, tint]) => (
      <ServiceArt key={picture} picture={picture} className={`tint-${tint}`} />
    ))}
  </div>
)

const PASSING = ['food', 'plumbing', 'groceries', 'electrical', 'car', 'cleaning', 'barber', 'cooling']

const PassingBy = () => (
  <div>
    {PASSING.map((picture) => (
      <ServiceArt key={picture} picture={picture} />
    ))}
  </div>
)

/** The rabbit on an errand, for anything that takes a while. The second set makes the loop seamless. */
export const Errand = () => (
  <div className="errand" aria-hidden="true">
    <div className="errand-passing">
      <PassingBy />
      <PassingBy />
    </div>
    <Runner />
  </div>
)
