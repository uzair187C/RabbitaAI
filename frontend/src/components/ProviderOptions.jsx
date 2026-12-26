import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { MODE_WARNING } from '../lib/bookings'
import { SORTS, sortOptions } from '../lib/options'
import { useConversation } from '../state/conversation'
import { useBookingAction } from '../state/queries'
import { Button, ButtonLink } from './Button'
import { Dialog } from './Dialog'
import { ProviderFacts } from './ProviderFacts'
import { ServiceIcon } from './ServiceArt'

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
  const { bookedPlaceId, note, providers, source } = result
  const [sort, setSort] = useState(SORTS[0].key)
  const best = providers[0].placeId

  return (
    <section className="options" aria-label="Places to choose from">
      <header className="options-header">
        <h2>
          {providers.length} {providers.length === 1 ? 'place' : 'places'} near you
        </h2>
        {providers.length > 1 && (
          <div className="sorts" role="group" aria-label="Order by">
            {SORTS.map(({ key, label }) => (
              <button key={key} type="button" aria-pressed={sort === key} onClick={() => setSort(key)}>
                {label}
              </button>
            ))}
          </div>
        )}
      </header>
      {note && (
        <p className="options-note">
          {note} <Link to="/settings">Change settings</Link>
        </p>
      )}
      <ol className="options-list">
        {sortOptions(providers, sort).map((provider) => (
          <li key={provider.placeId} className={provider.placeId === best ? 'option option-best' : 'option'}>
            <ServiceIcon service={result.service ?? provider.name} className="option-picture" />
            <div className="option-text">
              {provider.placeId === best && providers.length > 1 && <span className="tag tag-attention">Best match</span>}
              <h3>{provider.name}</h3>
              <ProviderFacts provider={provider} />
              {provider.reason && <p>{provider.reason}</p>}
              <p className="option-address">{provider.address}</p>
            </div>
            {!bookedPlaceId && (
              <Button variant={provider.placeId === best ? 'primary' : 'secondary'} onClick={() => setChosen(provider)} aria-label={`Book ${provider.name}`}>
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
    </section>
  )
}
