import { LocateFixed, MapPin, SquarePen } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '../components/Button'
import { Composer } from '../components/Composer'
import { Runner } from '../components/Logo'
import { ProviderOptions } from '../components/ProviderOptions'
import { ServiceIcon } from '../components/ServiceIcon'
import { useToast } from '../components/toastContext'
import { getPosition } from '../lib/geolocation'
import { useConversation } from '../state/conversation'
import { useProfile } from '../state/queries'

const EXAMPLES = [
  { service: 'Plumber', text: 'The kitchen sink is leaking and I need a plumber today' },
  { service: 'AC repair', text: 'Someone to service two air conditioners this week' },
  { service: 'Pizza', text: 'A large pizza delivered around 8 tonight' },
  { service: 'Cleaner', text: 'A deep clean of a two-bedroom flat on Saturday' },
]

/** Searches near the saved address, or near the person when they ask for that. */
function LocationSwitch({ area, position, onChange }) {
  const toast = useToast()
  const [isLocating, setIsLocating] = useState(false)

  async function useCurrent() {
    setIsLocating(true)
    try {
      onChange(await getPosition())
    } catch (error) {
      toast(error.message, 'error')
    } finally {
      setIsLocating(false)
    }
  }

  return (
    <p className="location-switch">
      {position ? <LocateFixed size={14} aria-hidden="true" /> : <MapPin size={14} aria-hidden="true" />}
      <span>Searching near {position ? 'where you are now' : area}</span>
      <button type="button" className="text-button" onClick={position ? () => onChange(null) : useCurrent} disabled={isLocating}>
        {isLocating ? 'Finding you' : position ? 'Use my saved area' : 'Use my current location'}
      </button>
    </p>
  )
}

function Entry({ entry, onRetry }) {
  if (entry.from === 'user') return <p className="bubble bubble-mine">{entry.text}</p>
  return (
    <div className="answer">
      <p className={entry.kind === 'error' ? 'answer-error' : undefined}>{entry.text}</p>
      {entry.kind === 'error' && (
        <Button variant="secondary" size="small" onClick={() => onRetry(entry.retry)}>
          Try again
        </Button>
      )}
      {entry.kind === 'options' && <ProviderOptions result={entry} />}
    </div>
  )
}

export default function NewRequest() {
  const { data: profile } = useProfile()
  const { entries, isSearching, send, clear } = useConversation()
  const [position, setPosition] = useState(null)
  const log = useRef(null)
  const isEmpty = entries.length === 0

  useEffect(() => {
    // Bring the latest exchange to the top, so a long list of options is read from its start.
    const mine = log.current?.querySelectorAll('.bubble-mine')
    mine?.[mine.length - 1]?.scrollIntoView({ block: 'start' })
  }, [entries])

  const submit = (message) => send(message, position)

  const composer = (
    <Composer label="What do you need?" placeholder="Describe what you need" busy={isSearching} onSend={submit}>
      <LocationSwitch area={profile.preferences.defaultArea} position={position} onChange={setPosition} />
    </Composer>
  )

  if (isEmpty) {
    return (
      <div className="request request-empty">
        <title>New request | RabbitaAI</title>
        <h1>What do you need done?</h1>
        {composer}
        <h2 className="examples-title">Or start from an example</h2>
        <ul className="examples">
          {EXAMPLES.map(({ service, text }) => (
            <li key={text}>
              <button type="button" onClick={() => submit(text)}>
                <ServiceIcon service={service} />
                {text}
              </button>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <div className="request">
      <title>New request | RabbitaAI</title>
      <header className="request-bar">
        <h1>Your request</h1>
        <Button variant="quiet" size="small" onClick={clear} disabled={isSearching}>
          <SquarePen size={16} aria-hidden="true" />
          Start over
        </Button>
      </header>
      <div className="request-log" ref={log} role="log" aria-label="Conversation">
        {entries.map((entry) => (
          <Entry key={entry.id} entry={entry} onRetry={submit} />
        ))}
        {isSearching && (
          <p className="thinking">
            <Runner className="thinking-runner" />
            Looking into it
          </p>
        )}
      </div>
      <div className="request-composer">{composer}</div>
    </div>
  )
}
