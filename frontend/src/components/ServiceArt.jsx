import barber from '../assets/services/barber.webp'
import car from '../assets/services/car.webp'
import cleaning from '../assets/services/cleaning.webp'
import cooling from '../assets/services/cooling.webp'
import electrical from '../assets/services/electrical.webp'
import food from '../assets/services/food.webp'
import groceries from '../assets/services/groceries.webp'
import pharmacy from '../assets/services/pharmacy.webp'
import pizza from '../assets/services/pizza.webp'
import plumbing from '../assets/services/plumbing.webp'
import repair from '../assets/services/repair.webp'
import shop from '../assets/services/shop.webp'
import { describeService } from '../lib/services'

const PICTURES = { barber, car, cleaning, cooling, electrical, food, groceries, pharmacy, pizza, plumbing, repair, shop }

/** Decorative only: the service is always named in text beside it. */
export const ServiceArt = ({ picture, className = '' }) => (
  <img className={`service-art ${className}`} src={PICTURES[picture]} width="400" height="400" alt="" />
)

/** The picture on its service colour. It fills whatever size its class gives it. */
export function ServiceIcon({ service, className = 'service-icon' }) {
  const { picture, tint } = describeService(service)
  return (
    <span className={`${className} tint-${tint}`}>
      <ServiceArt picture={picture} />
    </span>
  )
}
