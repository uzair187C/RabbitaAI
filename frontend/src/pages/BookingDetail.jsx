import { ArrowLeft } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button, ButtonLink } from '../components/Button'
import { Composer } from '../components/Composer'
import { Dialog } from '../components/Dialog'
import { Empty } from '../components/Empty'
import { ChatRabbit, Runner } from '../components/Logo'
import { ProviderFacts } from '../components/ProviderFacts'
import { ServiceIcon } from '../components/ServiceArt'
import { StatusSteps, StatusTag } from '../components/Status'
import { ShopFront } from '../components/Street'
import { useToast } from '../components/toastContext'
import { api } from '../lib/api'
import { MODE_NOTE, isOpen } from '../lib/bookings'
import { formatDay, formatTime } from '../lib/format'
import { describeService } from '../lib/services'
import { useBooking, useBookingAction } from '../state/queries'

function Messages({ booking }) {
  const end = useRef(null)
  const count = booking.messages.length
  const isWaiting = booking.status === 'pending' && !booking.question && booking.messages.at(-1)?.from === 'assistant'
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' })
  }, [count, booking.question])

  return (
    <div className="messages" role="log" aria-label={`Messages with ${booking.provider.name}`}>
      {booking.messages.map((message) => (
        <div key={message.id} className={`message message-${message.from}`}>
          {message.from === 'provider' ? <ServiceIcon service={booking.service} /> : <ChatRabbit />}
          <p className="message-sender">{message.from === 'provider' ? booking.provider.name : 'RabbitaAI, for you'}</p>
          <p className="bubble">{message.text}</p>
          <time dateTime={message.sentAt}>{formatTime(message.sentAt)}</time>
        </div>
      ))}
      {isWaiting && (
        <p className="waiting">
          <Runner />
          Waiting to hear back from {booking.provider.name}
        </p>
      )}
      {booking.status === 'confirmed' && (
        <div className="booked" role="status">
          <h2>You are booked in</h2>
          <p>{booking.scheduledTime}</p>
          <Runner />
        </div>
      )}
      <div ref={end} className="messages-end" />
    </div>
  )
}

function CancelDialog({ booking, onClose }) {
  const cancel = useBookingAction(() => api.cancel(booking.requestId))
  return (
    <Dialog
      title="Cancel this booking?"
      onClose={onClose}
      actions={
        <>
          <Button variant="quiet" onClick={onClose} disabled={cancel.isPending}>
            Keep booking
          </Button>
          <Button variant="danger" busy={cancel.isPending} onClick={() => cancel.mutate(undefined, { onSuccess: onClose })}>
            Cancel booking
          </Button>
        </>
      }
    >
      <p>{booking.provider.name} will be told that you cancelled. You cannot undo this.</p>
      {cancel.isError && (
        <p className="field-error" role="alert">
          {cancel.error.message}
        </p>
      )}
    </Dialog>
  )
}

function Details({ booking }) {
  const toast = useToast()
  const [isCancelling, setIsCancelling] = useState(false)
  const complete = useBookingAction(() => api.complete(booking.requestId))

  async function copy() {
    const lines = [
      `${booking.service} with ${booking.provider.name}`,
      booking.scheduledTime && `When: ${booking.scheduledTime}`,
      `Where they are: ${booking.provider.address}`,
      `Reference: ${booking.requestId}`,
    ]
    try {
      await navigator.clipboard.writeText(lines.filter(Boolean).join('\n'))
      toast('Details copied')
    } catch {
      toast('Your browser did not allow copying.', 'error')
    }
  }

  return (
    <aside className="details" aria-label="Booking details">
      <ShopFront name={booking.provider.name} drawing={describeService(booking.service).drawing} />
      <div className="details-body">
        {booking.status !== 'cancelled' && <StatusSteps status={booking.status} />}
        <dl>
          {booking.scheduledTime && (
            <div className="details-when">
              <dt>When</dt>
              <dd>{booking.scheduledTime}</dd>
            </div>
          )}
          <div>
            <dt>Request</dt>
            <dd>{booking.originalRequest}</dd>
          </div>
          <div>
            <dt>Business</dt>
            <dd>
              {booking.provider.name}
              <ProviderFacts provider={booking.provider} />
              <span className="details-address">{booking.provider.address}</span>
            </dd>
          </div>
          <div>
            <dt>Reference</dt>
            <dd>{booking.requestId}</dd>
          </div>
        </dl>
        <div className="details-actions">
          {booking.status === 'confirmed' && (
            <Button
              busy={complete.isPending}
              onClick={() => complete.mutate(undefined, { onError: (error) => toast(error.message, 'error') })}
            >
              Mark as done
            </Button>
          )}
          <Button variant="secondary" onClick={copy}>
            Copy details
          </Button>
          {isOpen(booking.status) && (
            <Button variant="quiet-danger" onClick={() => setIsCancelling(true)}>
              Cancel booking
            </Button>
          )}
        </div>
        {MODE_NOTE[booking.messagingMode] && <p className="note">{MODE_NOTE[booking.messagingMode]}</p>}
      </div>
      {isCancelling && <CancelDialog booking={booking} onClose={() => setIsCancelling(false)} />}
    </aside>
  )
}

function Reply({ booking }) {
  const toast = useToast()
  const send = useBookingAction((message) => api.sendMessage(booking.requestId, message))

  if (!isOpen(booking.status)) {
    return <p className="closed-note">This booking is closed, so you can no longer send messages.</p>
  }
  if (!booking.messagingMode) {
    return <p className="closed-note">This booking was made with an earlier version and can no longer send messages.</p>
  }

  const submit = async (message) => {
    try {
      await send.mutateAsync(message)
      return true
    } catch (error) {
      toast(error.message, 'error')
      return false
    }
  }

  return (
    <div className={booking.question ? 'reply reply-asked' : 'reply'}>
      {booking.question && (
        <div className="question" role="alert">
          <ChatRabbit />
          <p>{booking.question}</p>
        </div>
      )}
      <Composer
        key={booking.question ?? 'message'}
        label={booking.question ? 'Your answer' : `Message to ${booking.provider.name}`}
        placeholder={booking.question ? 'Type your answer' : 'Add a detail or ask something'}
        busy={send.isPending}
        onSend={submit}
      />
    </div>
  )
}

export default function BookingDetail() {
  const { requestId } = useParams()
  const { data: booking, isPending, isError, error, refetch } = useBooking(requestId)

  if (isPending) return <div className="page" aria-busy="true" aria-label="Loading the booking" />
  if (isError || !booking.provider) {
    return (
      <div className="page">
        <Empty title="This booking did not load" text={error?.message ?? 'No business has been picked for this request.'}>
          {error?.status !== 404 && <Button onClick={() => refetch()}>Try again</Button>}
          <ButtonLink variant="secondary" to="/bookings">
            All bookings
          </ButtonLink>
        </Empty>
      </div>
    )
  }

  return (
    <div className="booking">
      <title>{`${booking.provider.name} | RabbitaAI`}</title>
      <header className="booking-header">
        <Link to="/bookings" className="icon-button" aria-label="All bookings">
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <ServiceIcon service={booking.service} />
        <div>
          <h1>{booking.provider.name}</h1>
          <p>
            {booking.service}, requested {formatDay(booking.createdAt).replace(/^(Today|Yesterday)$/, (day) => day.toLowerCase())}
          </p>
        </div>
        <StatusTag booking={{ ...booking, needsReply: Boolean(booking.question) }} />
      </header>
      <section className="thread">
        <Messages booking={booking} />
        <Reply booking={booking} />
      </section>
      <Details booking={booking} />
    </div>
  )
}
