import { Button } from '../components/Button'
import { ChatRabbit, Wordmark } from '../components/Logo'
import { ProfileForm } from '../components/ProfileForm'
import { Street } from '../components/Street'
import { useSession } from '../state/session'

export default function Onboarding({ profile }) {
  const { signOut } = useSession()
  return (
    <div className="onboarding">
      <title>Welcome | RabbitaAI</title>
      <div className="onboarding-hero">
        <header>
          <Wordmark />
          <Button variant="quiet" size="small" onClick={signOut}>
            Sign out
          </Button>
        </header>
        <div className="onboarding-hello">
          <ChatRabbit />
          <div>
            <h1>Good to meet you</h1>
            <p>Two things before your first booking: how to reach you, and where you are.</p>
          </div>
        </div>
        <Street />
      </div>
      <main>
        <ProfileForm profile={profile} submitLabel="Save and start" />
      </main>
    </div>
  )
}
