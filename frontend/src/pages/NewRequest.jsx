import { LocateFixed, MapPin, SquarePen } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { BookingGroup } from '../components/BookingGroup'
import { Button } from '../components/Button'
import { Composer } from '../components/Composer'
import { HowItWorks } from '../components/HowItWorks'
import { LiveBooking } from '../components/LiveBooking'
import { ChatRabbit, Runner } from '../components/Logo'
import { ProviderOptions } from '../components/ProviderOptions'
import { Errand, Trail } from '../components/Scenery'
import { ServiceArt } from '../components/ServiceArt'
import { useToast } from '../components/toastContext'
import { isOpen } from '../lib/bookings'
import { getPosition } from '../lib/geolocation'
import { describeService } from '../lib/services'
import { useConversation } from '../state/conversation'
import { useBookings, useProfile } from '../state/queries'

/** `starter` is a complete request already, and the person can add to it before sending. */
const SERVICES = [
  { name: 'Plumber', starter: 'I need a plumber today. ' },
  { name: 'Electrician', starter: 'I need an electrician today. ' },
  { name: 'Cleaner', starter: 'I need a cleaner this week. ' },
  { name: 'AC repair', starter: 'My AC needs a service. ' },
  { name: 'Food', starter: 'I want food delivered tonight. ' },
  { name: 'Barber', starter: 'I need a haircut today. ' },
  { name: 'Mechanic', starter: 'My car needs a mechanic. ' },
  { name: 'Groceries', starter: 'I need groceries delivered. ' },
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
      <span className="location-switch-area">
        <span className="wide-only">Searching near </span>
        <span className="mobile-only">Near </span>
        {position ? 'where you are now' : area}
      </span>
      <button type="button" className="text-button" onClick={position ? () => onChange(null) : useCurrent} disabled={isLocating}>
        {isLocating ? 'Finding you' : position ? 'Use my saved area' : 'Use current location'}
      </button>
    </p>
  )
}

function Entry({ entry, showOptions, onRetry }) {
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
      {showOptions && <ProviderOptions result={entry} />}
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
        <Trail />
        <div className="home-ask">
          <Runner shaded />
          <h1>
            <span>
              {greeting()}, {profile.name.trim().split(/\s+/)[0]}
            </span>
            What do you need done?
          </h1>
          {renderComposer(starter)}
        </div>
      </div>
      <div className="home-below">
        <section aria-label="Start with a service">
          <ul className="services">
            {SERVICES.map(({ name, starter: words }) => {
              const { picture, tint } = describeService(name)
              return (
                <li key={name}>
                  <button type="button" className={`tint-${tint}`} onClick={() => start(words)}>
                    <ServiceArt picture={picture} />
                    <strong>{name}</strong>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
        {open.length > 0 && <LiveBooking booking={open[0]} />}
        <BookingGroup title="Also on the go" bookings={open.slice(1, 4)} />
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
  // The newest options get their own column. Older ones stay where they were in the conversation.
  const latest = isSearching ? null : entries.findLast((entry) => entry.kind === 'options')

  useEffect(() => {
    // Bring the latest exchange to the top, so a long list of options is read from its start.
    const mine = log.current?.querySelectorAll('.bubble-mine')
    mine?.[mine.length - 1]?.scrollIntoView({ block: 'start' })
    // On a wide screen the conversation scrolls by itself, next to the options. Those start at the top of the page.
    if (latest && window.matchMedia('(min-width: 64.01rem)').matches) window.scrollTo(0, 0)
  }, [entries, latest])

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
    <div className={latest ? 'request request-with-options' : 'request'}>
      <title>Your request | RabbitaAI</title>
      <header className="request-bar">
        <h1>Your request</h1>
        <Button variant="secondary" size="small" onClick={clear} disabled={isSearching}>
          <SquarePen size={16} aria-hidden="true" />
          Start over
        </Button>
      </header>
      <div className="request-chat">
        <div className="request-log" ref={log} role="log" aria-label="Conversation">
          {entries.map((entry) => (
            <Entry key={entry.id} entry={entry} showOptions={entry.kind === 'options' && entry !== latest} onRetry={submit} />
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
      {latest && <ProviderOptions key={latest.id} result={latest} />}
    </div>
  )
}
