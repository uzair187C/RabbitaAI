import { LogOut } from 'lucide-react'
import { Button } from '../components/Button'
import { ProfileForm } from '../components/ProfileForm'
import { useToast } from '../components/toastContext'
import { useProfile } from '../state/queries'
import { useSession } from '../state/session'

export default function Settings() {
  const { data: profile } = useProfile()
  const { signOut } = useSession()
  const toast = useToast()
  return (
    <div className="page">
      <title>Settings | RabbitaAI</title>
      <header className="page-header">
        <div>
          <h1>Settings</h1>
          <p>{profile.email ? `Signed in as ${profile.email}` : 'The more we know, the fewer questions you get.'}</p>
        </div>
        <div className="mobile-only">
          <Button variant="quiet" size="small" onClick={signOut}>
            <LogOut size={16} aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </header>
      <ProfileForm profile={profile} submitLabel="Save changes" showPreferences onSaved={() => toast('Changes saved')} />
    </div>
  )
}
