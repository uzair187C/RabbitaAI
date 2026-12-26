import { CalendarCheck, LogOut, MessageCircle, Settings } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { isOpen } from '../lib/bookings'
import { useBookings, useProfile } from '../state/queries'
import { useSession } from '../state/session'
import { Logo } from './Logo'

export default function AppShell() {
  const { signOut } = useSession()
  const { data: profile } = useProfile()
  const { data: bookings = [] } = useBookings()
  const waiting = bookings.filter((b) => b.needsReply && isOpen(b.status)).length

  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="sidebar">
        <NavLink to="/" className="sidebar-logo" aria-label="RabbitaAI, new request">
          <Logo />
        </NavLink>
        <nav aria-label="Main">
          <NavLink to="/" end>
            <MessageCircle size={20} aria-hidden="true" />
            New request
          </NavLink>
          <NavLink to="/bookings">
            <CalendarCheck size={20} aria-hidden="true" />
            Bookings
            {waiting > 0 && (
              <span className="nav-badge">
                {waiting}
                <span className="visually-hidden"> waiting for your answer</span>
              </span>
            )}
          </NavLink>
          <NavLink to="/settings">
            <Settings size={20} aria-hidden="true" />
            Settings
          </NavLink>
        </nav>
        <div className="sidebar-account">
          <div>
            <strong>{profile.name}</strong>
            <span>{profile.email}</span>
          </div>
          <button type="button" className="icon-button" onClick={signOut} aria-label="Sign out" title="Sign out">
            <LogOut size={18} aria-hidden="true" />
          </button>
        </div>
      </header>
      <main id="main" className="main" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  )
}
