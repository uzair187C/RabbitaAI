import { useState } from 'react'
import { Button } from '../components/Button'
import { HowItWorks } from '../components/HowItWorks'
import { ChatRabbit, Runner, Wordmark } from '../components/Logo'
import { Trail } from '../components/Scenery'
import { isLocalAuth } from '../lib/auth'
import { useSession } from '../state/session'

// Google asks for its coloured mark to sit on white.
const GoogleIcon = () => (
  <span className="google-icon">
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  </span>
)

export default function SignIn() {
  const { signIn } = useSession()
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSignIn() {
    setIsBusy(true)
    setError('')
    try {
      await signIn()
    } catch (err) {
      setError(err.message)
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <>
      <main>
        <div className="welcome">
          <Trail />
          <div className="welcome-top">
            <Wordmark />
          </div>
          <div className="welcome-text">
            <Runner shaded />
            <h1>Need it done? Send the rabbit.</h1>
            <p className="welcome-lead">
              A leaking sink, a haircut, dinner for six. Tell RabbitaAI what you need and it finds someone nearby and sorts out
              the booking with you.
            </p>
            <Button size="large" onClick={handleSignIn} busy={isBusy}>
              {!isBusy && !isLocalAuth && <GoogleIcon />}
              {isLocalAuth ? 'Continue as the local test user' : 'Continue with Google'}
            </Button>
            {error && (
              <p className="welcome-error" role="alert">
                {error}
              </p>
            )}
            <p className="welcome-note">This is a demo. Bookings are simulated and no real business is contacted.</p>
          </div>
        </div>
        <section className="welcome-example">
          <div>
            <h2>It does the asking for you</h2>
            <p>No calling around and no waiting on hold. You say it once, and the messages go back and forth without you.</p>
          </div>
          <figure className="welcome-chat" aria-label="An example conversation">
            <p className="bubble bubble-mine">My kitchen sink is leaking. Can someone come today?</p>
            <div className="answer">
              <ChatRabbit />
              <p className="bubble">I found four plumbers near you. Northside is the closest and open now.</p>
            </div>
            <p className="bubble bubble-mine">Book them for 4pm please</p>
            <div className="answer">
              <ChatRabbit />
              <p className="bubble">Done. They will be with you at 4pm.</p>
            </div>
          </figure>
        </section>
        <HowItWorks className="welcome-how" />
      </main>
      <footer className="welcome-end">
        <Wordmark />
        <p>Your neighbourhood, one message away.</p>
      </footer>
    </>
  )
}
