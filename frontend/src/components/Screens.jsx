import { useSession } from '../state/session'
import { Button } from './Button'
import { LogoMark } from './Logo'
import { Errand } from './Scenery'

export const LoadingScreen = () => (
  <main className="center-screen" aria-busy="true" aria-label="Loading">
    <Errand />
  </main>
)

export function ProblemScreen({ error, onRetry }) {
  const { signOut } = useSession()
  return (
    <main className="center-screen">
      <LogoMark size={72} />
      <h1>RabbitaAI could not load</h1>
      <p>{error.message}</p>
      <div className="button-row">
        <Button onClick={() => onRetry()}>Try again</Button>
        <Button variant="quiet" onClick={signOut}>
          Sign out
        </Button>
      </div>
    </main>
  )
}
