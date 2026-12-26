import { STATUS, STEPS, describeStatus } from '../lib/bookings'

export function StatusTag({ booking }) {
  const { label, tone } = describeStatus(booking)
  return <span className={`tag tag-${tone}`}>{label}</span>
}

/** The three stages every booking goes through. Not shown for cancelled bookings. */
export function StatusSteps({ status }) {
  const current = STATUS[status]?.step ?? 0
  return (
    <ol className="steps">
      {STEPS.map((step, index) => (
        <li key={step} className={index <= current ? 'steps-reached' : undefined} aria-current={index === current ? 'step' : undefined}>
          {step}
        </li>
      ))}
    </ol>
  )
}
