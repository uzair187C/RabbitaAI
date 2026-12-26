import { Logo } from '../components/Logo'
import { ProfileForm } from '../components/ProfileForm'
import { useSession } from '../state/session'
import { Button } from '../components/Button'

export default function Onboarding({ profile }) {
  const { signOut } = useSession()
  return (
    <div className="onboarding">
      <header>
        <Logo />
        <Button variant="quiet" size="small" onClick={signOut}>
          Sign out
        </Button>
      </header>
      <main>
        <h1>Two things before your first booking</h1>
        <ProfileForm profile={profile} submitLabel="Save and start" />
      </main>
    </div>
  )
}
