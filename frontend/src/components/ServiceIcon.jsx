import { BrushCleaning, CarFront, Pill, Pizza, Scissors, ShoppingBasket, Snowflake, Store, Utensils, Wrench, Zap } from 'lucide-react'
import { createElement } from 'react'

const ICONS = [
  [Wrench, /plumb|repair|handyman|carpent/i],
  [Zap, /electric/i],
  [BrushCleaning, /clean|maid/i],
  [Pizza, /pizza/i],
  [Utensils, /food|burger|restaurant|biryani|cafe|coffee|bakery/i],
  [Scissors, /barber|salon|hair|beauty/i],
  [CarFront, /mechanic|\bcar\b|tyre|tire/i],
  [Pill, /pharmac|medic/i],
  [ShoppingBasket, /grocer|supermarket/i],
]

function iconFor(service) {
  // "AC repair" would otherwise count as a repair.
  if (/\bac\b|air.?con|cooling/i.test(service)) return Snowflake
  return ICONS.find(([, pattern]) => pattern.test(service))?.[0] ?? Store
}

/** A small picture of the kind of service, to make lists quicker to scan. Decorative only. */
export function ServiceIcon({ service }) {
  return (
    <span className="service-icon" aria-hidden="true">
      {createElement(iconFor(service), { size: 20 })}
    </span>
  )
}
