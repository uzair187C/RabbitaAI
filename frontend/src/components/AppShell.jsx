import { CalendarCheck, House, LogOut, MapPin, SlidersHorizontal } from 'lucide-react'
import { useLayoutEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { isOpen } from '../lib/bookings'
import { useBookings, useProfile } from '../state/queries'
import { useSession } from '../state/session'
import { Logo } from './Logo'

const firstLetter = (name) => [...name.trim()][0]?.toUpperCase()

export default function AppShell() {
  const { signOut } = useSession()
  const { pathname } = useLocation()
  const { data: profile } = useProfile()
  const { data: bookings = [] } = useBookings()
  const waiting = bookings.filter((b) => b.needsReply && isOpen(b.status)).length

  // Without this, a new page opens as far down as the last one was scrolled.
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <div className="topbar-start">
          <NavLink to="/" className="topbar-logo" aria-label="RabbitaAI, home">
            <Logo />
          </NavLink>
          <Link to="/settings" className="topbar-area" title="Change your area">
            <MapPin size={20} aria-hidden="true" />
            <span>
              <small>Your area</small>
              <strong>{profile.preferences.defaultArea}</strong>
            </span>
          </Link>
        </div>
        <nav aria-label="Main">
          <NavLink to="/" end>
            <House size={20} aria-hidden="true" />
            Home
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
            <SlidersHorizontal size={20} aria-hidden="true" />
            Settings
          </NavLink>
        </nav>
        <div className="topbar-account">
          <span className="avatar" aria-hidden="true">
            {firstLetter(profile.name)}
          </span>
          <strong>{profile.name}</strong>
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
