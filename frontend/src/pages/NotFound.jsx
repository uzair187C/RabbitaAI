import { ButtonLink } from '../components/Button'

export default function NotFound() {
  return (
    <div className="page empty">
      <title>Page not found | RabbitaAI</title>
      <h1>This page does not exist</h1>
      <p>The link may be old or mistyped.</p>
      <ButtonLink to="/">Start a request</ButtonLink>
    </div>
  )
}
