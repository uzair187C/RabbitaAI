import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, ButtonLink } from '../components/Button'
import { ServiceIcon } from '../components/ServiceIcon'
import { StatusTag } from '../components/Status'
import { isOpen } from '../lib/bookings'
import { formatDay } from '../lib/format'
import { useBookings } from '../state/queries'

function BookingRow({ booking }) {
  return (
    <li>
      <Link to={`/bookings/${booking.requestId}`} className="booking-row">
        <ServiceIcon service={booking.service} />
        <div className="booking-row-main">
          <strong>{booking.providerName}</strong>
          <span>{booking.originalRequest}</span>
        </div>
        <StatusTag booking={booking} />
        <time dateTime={booking.createdAt}>{formatDay(booking.createdAt)}</time>
        <ChevronRight size={18} aria-hidden="true" />
      </Link>
    </li>
  )
}

function Group({ title, bookings }) {
  if (!bookings.length) return null
  return (
    <section>
      <h2>{title}</h2>
      <ul className="booking-list">
        {bookings.map((booking) => (
          <BookingRow key={booking.requestId} booking={booking} />
        ))}
      </ul>
    </section>
  )
}

export default function Bookings() {
  const { data: bookings, isPending, isError, error, refetch } = useBookings()

  let content
  if (isPending) {
    content = (
      <div className="skeleton-list" aria-busy="true" aria-label="Loading your bookings">
        <span />
        <span />
        <span />
      </div>
    )
  } else if (isError) {
    content = (
      <div className="empty">
        <h2>Your bookings did not load</h2>
        <p>{error.message}</p>
        <Button onClick={() => refetch()}>Try again</Button>
      </div>
    )
  } else if (!bookings.length) {
    content = (
      <div className="empty">
        <h2>No bookings yet</h2>
        <p>Once you pick a business, the booking and its messages appear here.</p>
        <ButtonLink to="/">Start a request</ButtonLink>
      </div>
    )
  } else {
    const open = bookings.filter((b) => isOpen(b.status))
    content = (
      <>
        <Group title="Open" bookings={[...open].sort((a, b) => b.needsReply - a.needsReply)} />
        <Group title="Past" bookings={bookings.filter((b) => !isOpen(b.status))} />
      </>
    )
  }

  return (
    <div className="page">
      <title>Bookings | RabbitaAI</title>
      <header className="page-header">
        <h1>Bookings</h1>
      </header>
      {content}
    </div>
  )
}
