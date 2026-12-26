import { ArrowRight } from 'lucide-react'
import { ButtonLink } from './Button'
import { ServiceIcon } from './ServiceArt'
import { StatusSteps } from './Status'

function describe({ needsReply, status, providerName, originalRequest, scheduledTime }) {
  if (needsReply) return { title: `${providerName} has a question`, text: originalRequest, action: 'Answer them' }
  if (status === 'confirmed') {
    return { title: `You are booked in with ${providerName}`, text: scheduledTime ?? originalRequest, action: 'See the booking' }
  }
  return { title: `Waiting for ${providerName} to reply`, text: originalRequest, action: 'See the messages' }
}

/** The booking that matters most right now, on the home page. */
export function LiveBooking({ booking }) {
  const { title, text, action } = describe(booking)
  const tone = booking.needsReply ? 'live-asked' : booking.status === 'confirmed' ? 'live-confirmed' : ''
  return (
    <section className={`live ${tone}`} aria-label="Your current booking">
      <ServiceIcon service={booking.service} className="live-picture" />
      <div className="live-text">
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      <StatusSteps status={booking.status} />
      <ButtonLink variant={booking.needsReply ? 'primary' : 'secondary'} to={`/bookings/${booking.requestId}`}>
        {action}
        <ArrowRight size={18} aria-hidden="true" />
      </ButtonLink>
    </section>
  )
}
