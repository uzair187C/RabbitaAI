import { Link } from 'react-router-dom'
import { isOpen } from '../lib/bookings'
import { formatDay } from '../lib/format'
import { ServiceIcon } from './ServiceArt'
import { StatusTag } from './Status'

function BookingRow({ booking }) {
  const isAsked = booking.needsReply && isOpen(booking.status)
  return (
    <li>
      <Link to={`/bookings/${booking.requestId}`} className={isAsked ? 'booking-row booking-row-asked' : 'booking-row'}>
        <ServiceIcon service={booking.service} />
        <div className="booking-row-main">
          <strong>{booking.providerName}</strong>
          <span>{booking.originalRequest}</span>
        </div>
        <StatusTag booking={booking} />
        <time dateTime={booking.createdAt}>{formatDay(booking.createdAt)}</time>
      </Link>
    </li>
  )
}

export function BookingGroup({ title, bookings }) {
  if (!bookings.length) return null
  return (
    <section className="booking-group">
      <h2>{title}</h2>
      <ul className="booking-list">
        {bookings.map((booking) => (
          <BookingRow key={booking.requestId} booking={booking} />
        ))}
      </ul>
    </section>
  )
}
