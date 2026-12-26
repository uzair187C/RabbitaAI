import { Star } from 'lucide-react'
import { formatDistance } from '../lib/format'

export function ProviderFacts({ provider }) {
  const { rating, ratingCount, distanceKm, isOpen } = provider
  return (
    <ul className="facts">
      <li>
        {rating ? (
          <>
            <Star size={14} className="facts-star" aria-hidden="true" />
            <strong>{rating.toFixed(1)}</strong> ({ratingCount.toLocaleString()} {ratingCount === 1 ? 'review' : 'reviews'})
          </>
        ) : (
          'No reviews yet'
        )}
      </li>
      {distanceKm !== null && <li>{formatDistance(distanceKm)}</li>}
      {isOpen !== null && <li className={isOpen ? 'facts-open' : 'facts-closed'}>{isOpen ? 'Open now' : 'Closed now'}</li>}
    </ul>
  )
}
