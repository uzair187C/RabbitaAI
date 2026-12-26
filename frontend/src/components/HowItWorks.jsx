import { CircleCheckBig } from 'lucide-react'
import { ChatRabbit, Runner } from './Logo'

const STEPS = [
  {
    title: 'Tell us in your own words',
    text: 'Type it or say it, the way you would ask a neighbour.',
    tint: 'pink',
    picture: <ChatRabbit />,
  },
  {
    title: 'We ask around for you',
    text: 'RabbitaAI finds places nearby. You pick one, and it writes to them for you.',
    tint: 'sun',
    picture: <Runner />,
  },
  {
    title: 'You have the last word',
    text: 'If they ask something you have not covered, you get to answer it.',
    tint: 'leaf',
    picture: <CircleCheckBig strokeWidth={2.25} aria-hidden="true" />,
  },
]

export const HowItWorks = ({ className = '' }) => (
  <section className={`how ${className}`}>
    <h2>How it works</h2>
    <ol>
      {STEPS.map(({ title, text, tint, picture }) => (
        <li key={title}>
          <div className={`how-picture tint-${tint}`}>{picture}</div>
          <div>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        </li>
      ))}
    </ol>
  </section>
)
