import { BookingGroup } from '../components/BookingGroup'
import { Button, ButtonLink } from '../components/Button'
import { Empty } from '../components/Empty'
import { isOpen } from '../lib/bookings'
import { useBookings } from '../state/queries'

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
      <Empty heading="h2" title="Your bookings did not load" text={error.message}>
        <Button onClick={() => refetch()}>Try again</Button>
      </Empty>
    )
  } else if (!bookings.length) {
    content = (
      <Empty heading="h2" title="No bookings yet" text="Once you pick a place, the booking and its messages show up here.">
        <ButtonLink to="/">Ask for something</ButtonLink>
      </Empty>
    )
  } else {
    const open = bookings.filter((b) => isOpen(b.status))
    content = (
      <>
        <BookingGroup title="On the go" bookings={[...open].sort((a, b) => b.needsReply - a.needsReply)} />
        <BookingGroup title="Finished" bookings={bookings.filter((b) => !isOpen(b.status))} />
      </>
    )
  }

  return (
    <div className="page">
      <title>Bookings | RabbitaAI</title>
      <header className="page-header">
        <h1>Your bookings</h1>
      </header>
      {content}
    </div>
  )
}
