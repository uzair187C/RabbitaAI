import { LocateFixed, MapPin, SquarePen } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { BookingGroup } from '../components/BookingGroup'
import { Button } from '../components/Button'
import { Composer } from '../components/Composer'
import { HowItWorks } from '../components/HowItWorks'
import { ChatRabbit } from '../components/Logo'
import { ProviderOptions } from '../components/ProviderOptions'
import { ServiceArt } from '../components/ServiceArt'
import { Errand, Street } from '../components/Street'
import { useToast } from '../components/toastContext'
import { isOpen } from '../lib/bookings'
import { getPosition } from '../lib/geolocation'
import { describeService } from '../lib/services'
import { useConversation } from '../state/conversation'
import { useBookings, useProfile } from '../state/queries'

/** `starter` is a complete request already, and the person can add to it before sending. */
const SERVICES = [
  { name: 'Plumber', text: 'Leaks, drains and taps', starter: 'I need a plumber today. ' },
  { name: 'Electrician', text: 'Wiring, fans and fuses', starter: 'I need an electrician today. ' },
  { name: 'Cleaner', text: 'A room or the whole house', starter: 'I need a cleaner this week. ' },
  { name: 'AC repair', text: 'Service, gas and faults', starter: 'My AC needs a service. ' },
  { name: 'Food', text: 'Dinner without cooking', starter: 'I want food delivered tonight. ' },
  { name: 'Barber', text: 'A trim or a fresh start', starter: 'I need a haircut today. ' },
  { name: 'Car mechanic', text: 'Punctures and strange noises', starter: 'My car needs a mechanic. ' },
  { name: 'Groceries', text: 'Milk, bread and the rest', starter: 'I need groceries delivered. ' },
]

function greeting() {
  const hour = new Date().getHours()
  if (hour < 5 || hour >= 17) return 'Good evening'
  return hour < 12 ? 'Good morning' : 'Good afternoon'
}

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
      <ChatRabbit />
      <p className={entry.kind === 'error' ? 'bubble answer-error' : 'bubble'}>{entry.text}</p>
      {entry.kind === 'error' && (
        <Button variant="secondary" size="small" onClick={() => onRetry(entry.retry)}>
          Try again
        </Button>
      )}
      {entry.kind === 'options' && <ProviderOptions result={entry} />}
    </div>
  )
}

function Home({ profile, renderComposer }) {
  const { data: bookings = [] } = useBookings()
  const [starter, setStarter] = useState('')
  const open = bookings.filter((b) => isOpen(b.status)).sort((a, b) => b.needsReply - a.needsReply)

  function start(text) {
    setStarter(text)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      <title>RabbitaAI</title>
      <div className="home-hero">
        <div className="home-ask">
          <h1>
            <span>
              {greeting()}, {profile.name.trim().split(/\s+/)[0]}
            </span>
            What do you need a hand with?
          </h1>
          {renderComposer(starter)}
        </div>
        <Street />
      </div>
      <div className="home-below">
        <BookingGroup title="On the go" bookings={open.slice(0, 3)} />
        <section>
          <h2>Or start with one of these</h2>
          <ul className="services">
            {SERVICES.map(({ name, text, starter: words }) => {
              const { drawing, tint } = describeService(name)
              return (
                <li key={name}>
                  <button type="button" className={`tint-${tint}`} onClick={() => start(words)}>
                    <strong>{name}</strong>
                    <span>{text}</span>
                    <ServiceArt drawing={drawing} />
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
        <HowItWorks />
      </div>
    </>
  )
}

export default function NewRequest() {
  const { data: profile } = useProfile()
  const { entries, isSearching, send, clear } = useConversation()
  const [position, setPosition] = useState(null)
  const log = useRef(null)

  useEffect(() => {
    // Bring the latest exchange to the top, so a long list of options is read from its start.
    const mine = log.current?.querySelectorAll('.bubble-mine')
    mine?.[mine.length - 1]?.scrollIntoView({ block: 'start' })
  }, [entries])

  const submit = (message) => send(message, position)

  const renderComposer = (starter = '') => (
    <Composer
      key={starter}
      starter={starter}
      label="What do you need?"
      placeholder="Tell me what you need"
      busy={isSearching}
      onSend={submit}
    >
      <LocationSwitch area={profile.preferences.defaultArea} position={position} onChange={setPosition} />
    </Composer>
  )

  if (entries.length === 0) return <Home profile={profile} renderComposer={renderComposer} />

  return (
    <div className="request">
      <title>Your request | RabbitaAI</title>
      <header className="request-bar">
        <h1>Your request</h1>
        <Button variant="secondary" size="small" onClick={clear} disabled={isSearching}>
          <SquarePen size={16} aria-hidden="true" />
          Start over
        </Button>
      </header>
      <div className="request-log" ref={log} role="log" aria-label="Conversation">
        {entries.map((entry) => (
          <Entry key={entry.id} entry={entry} onRetry={submit} />
        ))}
        {isSearching && (
          <div className="answer">
            <ChatRabbit />
            <p className="bubble">On it. I am having a look around {position ? 'you' : profile.preferences.defaultArea}.</p>
            <Errand />
          </div>
        )}
      </div>
      <div className="request-composer">{renderComposer()}</div>
    </div>
  )
}
