import { ButtonLink } from '../components/Button'
import { Empty } from '../components/Empty'

export default function NotFound() {
  return (
    <div className="page">
      <title>Page not found | RabbitaAI</title>
      <Empty title="Nothing at this address" text="The link may be old or mistyped.">
        <ButtonLink to="/">Go to the home page</ButtonLink>
      </Empty>
    </div>
  )
}
