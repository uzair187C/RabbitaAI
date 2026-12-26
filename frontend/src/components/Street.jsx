import { Runner } from './Logo'
import { ServiceArt } from './ServiceArt'

const GROUND = 320
const AWNING_TOP = GROUND - 128
const STRIPE = 20

/** One shop front standing on the ground line. `wall` is a number from 1 to 6. Width is a multiple of 20. */
function Shop({ x = 0, width, height, wall, awning, drawing, roof = 'flat' }) {
  const top = GROUND - height
  const stripes = Array.from({ length: width / STRIPE + 1 }, (_, i) => x - STRIPE / 2 + i * STRIPE)
  const upstairs = height > 230 ? [0.16, 0.62] : []
  return (
    <g>
      {roof === 'gable' && <path className="street-roof" d={`M${x - 8} ${top + 4}L${x + width / 2} ${top - 46}L${x + width + 8} ${top + 4}Z`} />}
      <rect x={x} y={top} width={width} height={height} rx="6" fill={`var(--wall-${wall})`} />
      {roof === 'flat' && <rect className="street-roof" x={x - 6} y={top - 8} width={width + 12} height="16" rx="6" />}
      {upstairs.map((at) => (
        <g key={at}>
          <rect className="street-frame" x={x + width * at - 4} y={top + 28} width={width * 0.22 + 8} height="50" rx="8" />
          <rect className="street-glass" x={x + width * at} y={top + 32} width={width * 0.22} height="42" rx="5" />
        </g>
      ))}
      <circle className="street-frame" cx={x + width / 2} cy={AWNING_TOP - 26} r="27" />
      <ServiceArt drawing={drawing} x={x + width / 2 - 18} y={AWNING_TOP - 44} width="36" height="36" />
      <rect className="street-frame" x={x + 12} y={GROUND - 84} width={width * 0.5} height="58" rx="6" />
      <rect className="street-glass" x={x + 17} y={GROUND - 79} width={width * 0.5 - 10} height="48" rx="4" />
      <rect className="street-door" x={x + width - width * 0.32 - 10} y={GROUND - 88} width={width * 0.32} height="88" rx="6" />
      <rect className="street-glass" x={x + width - width * 0.32 - 2} y={GROUND - 78} width={width * 0.32 - 16} height="34" rx="4" />
      <circle cx={x + width - 20} cy={GROUND - 34} r="3" fill="#ffc145" />
      {stripes.map((left, i) => (
        <path
          key={left}
          fill={i % 2 ? '#fff8f1' : awning}
          d={`M${left} ${AWNING_TOP}h${STRIPE}v32a${STRIPE / 2} ${STRIPE / 2} 0 0 1-${STRIPE} 0z`}
        />
      ))}
    </g>
  )
}

const Tree = ({ x, scale = 1 }) => (
  <g transform={`translate(${x} ${GROUND}) scale(${scale})`}>
    <rect className="street-trunk" x="-5" y="-60" width="10" height="60" rx="4" />
    <circle className="street-leaf" cx="-20" cy="-76" r="26" />
    <circle className="street-leaf" cx="20" cy="-80" r="28" />
    <circle className="street-leaf-light" cx="0" cy="-104" r="30" />
  </g>
)

const Lamp = ({ x }) => (
  <g>
    <rect className="street-post" x={x - 3} y={GROUND - 130} width="6" height="130" rx="3" />
    <circle className="street-glow" cx={x} cy={GROUND - 138} r="34" />
    <circle className="street-bulb" cx={x} cy={GROUND - 138} r="12" />
  </g>
)

const Flowers = ({ x }) => (
  <g>
    <path className="street-leaf" d={`M${x} ${GROUND - 18}q-4-18-12-20M${x + 14} ${GROUND - 18}q0-20 0-26M${x + 28} ${GROUND - 18}q4-18 12-20`} fill="none" stroke="#2f8a55" strokeWidth="4" />
    <circle cx={x - 12} cy={GROUND - 40} r="8" fill="#ff8fa3" />
    <circle cx={x + 14} cy={GROUND - 48} r="9" fill="#ffc145" />
    <circle cx={x + 40} cy={GROUND - 40} r="8" fill="#fff8f1" />
    <path fill="#c4593c" d={`M${x - 12} ${GROUND - 22}h52l-6 22h-40z`} />
  </g>
)

/**
 * The neighbourhood RabbitaAI works in: sunny in the light theme, lit up at night in the dark one.
 * It keeps its height and is cropped at the sides, so the middle shops show on a phone.
 */
export const Street = ({ className = '' }) => (
  <svg className={`street ${className}`} viewBox="0 0 1600 340" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path className="street-hill" d="M0 250C180 150 330 170 520 230C700 120 900 130 1080 220C1260 130 1450 150 1600 230V340H0Z" />
    <Tree x={40} scale={1.1} />
    <Shop x={90} width={180} height={250} wall={5} awning="#2f8a55" drawing="basket" />
    <Tree x={302} scale={0.85} />
    <Shop x={336} width={160} height={205} wall={2} awning="#7d5bbf" drawing="scissors" roof="gable" />
    <Shop x={520} width={180} height={270} wall={3} awning="#d63c2b" drawing="pizza" />
    <Lamp x={728} />
    <Flowers x={752} />
    <Shop x={820} width={180} height={215} wall={4} awning="#2b7fae" drawing="tap" roof="gable" />
    <Shop x={1022} width={160} height={260} wall={1} awning="#e58a00" drawing="bulb" />
    <Tree x={1222} scale={0.95} />
    <Shop x={1262} width={180} height={225} wall={6} awning="#c2456b" drawing="bucket" />
    <Lamp x={1470} />
    <Tree x={1540} scale={1.2} />
    <rect className="street-ground" y={GROUND} width="1600" height="20" />
  </svg>
)

const FRONTS = [
  { wall: 3, awning: '#d63c2b' },
  { wall: 4, awning: '#2b7fae' },
  { wall: 1, awning: '#e58a00' },
  { wall: 5, awning: '#2f8a55' },
  { wall: 6, awning: '#c2456b' },
  { wall: 2, awning: '#7d5bbf' },
]

/** A shop front for one business. The same name always gets the same colours. */
export function ShopFront({ name, drawing }) {
  const front = FRONTS[[...name].reduce((sum, letter) => sum + letter.codePointAt(0), 0) % FRONTS.length]
  return (
    <svg className="shop-front" viewBox="-20 112 200 220" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <Shop width={160} height={196} drawing={drawing} {...front} />
      <rect className="street-ground" x="-600" y={GROUND} width="1400" height="20" />
    </svg>
  )
}

/** The rabbit on an errand, for anything that takes a while. */
export const Errand = () => (
  <div className="errand">
    <div className="errand-streets">
      <Street />
      <Street />
    </div>
    <Runner />
  </div>
)
