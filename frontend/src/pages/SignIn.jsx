import { useState } from 'react'
import { Button } from '../components/Button'
import { Logo } from '../components/Logo'
import { isLocalAuth } from '../lib/auth'
import { useSession } from '../state/session'

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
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
    <main className="sign-in">
      <div className="sign-in-poster">
        <Logo />
        <h1>
          You type it.
          <br />
          We handle it.
        </h1>
        <svg className="sign-in-rabbit" viewBox="0 0 56 38" aria-hidden="true">
          <g className="sign-in-ears">
            <rect x="14" y="4" width="10" height="28" rx="5" />
            <rect x="32" y="4" width="10" height="28" rx="5" />
          </g>
          <circle cx="28" cy="38" r="14" />
          <g className="sign-in-eyes">
            <circle cx="23" cy="34" r="2" />
            <circle cx="33" cy="34" r="2" />
          </g>
        </svg>
      </div>
      <div className="sign-in-panel">
        <div>
          <h2>Local help, booked by message</h2>
          <p>
            Say what you need in your own words. RabbitaAI finds places nearby, writes to the one you pick, and checks with you
            before agreeing to anything you have not said.
          </p>
          <Button variant="secondary" size="large" onClick={handleSignIn} busy={isBusy}>
            {!isBusy && !isLocalAuth && <GoogleIcon />}
            {isLocalAuth ? 'Continue as the local test user' : 'Continue with Google'}
          </Button>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          <p className="note">This is a demo. Bookings are simulated and no real business is contacted.</p>
        </div>
      </div>
    </main>
  )
}
