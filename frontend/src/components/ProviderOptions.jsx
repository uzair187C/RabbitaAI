import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { MODE_WARNING } from '../lib/bookings'
import { describeService } from '../lib/services'
import { useConversation } from '../state/conversation'
import { useBookingAction } from '../state/queries'
import { Button, ButtonLink } from './Button'
import { Dialog } from './Dialog'
import { ProviderFacts } from './ProviderFacts'
import { ShopFront } from './Street'

function ConfirmBooking({ provider, result, onClose }) {
  const navigate = useNavigate()
  const { markBooked } = useConversation()
  const book = useBookingAction(() => api.book(result.requestId, provider.placeId))

  const confirm = () =>
    book.mutate(undefined, {
      onSuccess: () => {
        markBooked(result.requestId, provider.placeId)
        navigate(`/bookings/${result.requestId}`)
      },
    })

  return (
    <Dialog
      title={`Book ${provider.name}?`}
      onClose={onClose}
      actions={
        <>
          <Button variant="quiet" onClick={onClose} disabled={book.isPending}>
            Not yet
          </Button>
          <Button onClick={confirm} busy={book.isPending}>
            Send request
          </Button>
        </>
      }
    >
      <p>
        RabbitaAI writes to them with your request and asks you if anything is unclear. They get your name, phone number and
        address once they confirm, or earlier if they ask for them.
      </p>
      <p className="note">{MODE_WARNING[result.messagingMode]}</p>
      {book.isError && (
        <p className="field-error" role="alert">
          {book.error.message}
        </p>
      )}
    </Dialog>
  )
}

export function ProviderOptions({ result }) {
  const [chosen, setChosen] = useState(null)
  const { bookedPlaceId, providers, source } = result
  const { drawing } = describeService(result.service ?? providers[0].name)

  return (
    <div className="options">
      <ol className="options-list">
        {providers.map((provider, index) => (
          <li key={provider.placeId} className="option">
            <ShopFront name={provider.name} drawing={drawing} />
            <div className="option-text">
              {index === 0 && providers.length > 1 && <span className="tag tag-attention option-best">Best match</span>}
              <h3>{provider.name}</h3>
              <ProviderFacts provider={provider} />
              {provider.reason && <p>{provider.reason}</p>}
              <p className="option-address">{provider.address}</p>
            </div>
            {!bookedPlaceId && (
              <Button variant={index === 0 ? 'primary' : 'secondary'} onClick={() => setChosen(provider)} aria-label={`Book ${provider.name}`}>
                Book
              </Button>
            )}
            {bookedPlaceId === provider.placeId && (
              <ButtonLink variant="secondary" to={`/bookings/${result.requestId}`}>
                View booking
              </ButtonLink>
            )}
          </li>
        ))}
      </ol>
      <p className="options-source">
        {source === 'google' ? 'Business details from Google Maps' : 'Sample businesses for development'}
      </p>
      {chosen && <ConfirmBooking provider={chosen} result={result} onClose={() => setChosen(null)} />}
    </div>
  )
}
