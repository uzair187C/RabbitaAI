import { LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'

const classes = (variant, size) => `button button-${variant} button-${size}`

export function Button({ variant = 'primary', size = 'medium', busy = false, disabled, children, ...props }) {
  return (
    <button type="button" className={classes(variant, size)} disabled={disabled || busy} aria-busy={busy} {...props}>
      {busy && <LoaderCircle className="spin" size={18} aria-hidden="true" />}
      {children}
    </button>
  )
}

export const ButtonLink = ({ variant = 'primary', size = 'medium', ...props }) => (
  <Link className={classes(variant, size)} {...props} />
)
