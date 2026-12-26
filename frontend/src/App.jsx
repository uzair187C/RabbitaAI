import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell'
import { ErrorBoundary } from './components/ErrorBoundary'
import { LoadingScreen, ProblemScreen } from './components/Screens'
import { ToastProvider } from './components/Toast'
import BookingDetail from './pages/BookingDetail'
import Bookings from './pages/Bookings'
import NewRequest from './pages/NewRequest'
import NotFound from './pages/NotFound'
import Onboarding from './pages/Onboarding'
import Settings from './pages/Settings'
import SignIn from './pages/SignIn'
import { ConversationProvider } from './state/ConversationProvider'
import { LiveUpdates } from './state/LiveUpdates'
import { useProfile } from './state/queries'
import { SessionProvider } from './state/SessionProvider'
import { useSession } from './state/session'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Retrying helps with a dropped connection, not with a request the server refused.
      retry: (count, error) => count < 2 && (!error.status || error.status >= 500),
    },
  },
})

function SignedInApp() {
  const profile = useProfile()
  if (profile.isPending) return <LoadingScreen />
  if (profile.isError) return <ProblemScreen error={profile.error} onRetry={profile.refetch} />
  if (!profile.data.profileComplete) return <Onboarding profile={profile.data} />

  return (
    <ConversationProvider>
      <LiveUpdates />
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<NewRequest />} />
          <Route path="bookings" element={<Bookings />} />
          <Route path="bookings/:requestId" element={<BookingDetail />} />
          <Route path="settings" element={<Settings />} />
          {/* Addresses used by the previous version. */}
          <Route path="home" element={<Navigate to="/" replace />} />
          <Route path="history" element={<Navigate to="/bookings" replace />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </ConversationProvider>
  )
}

function Root() {
  const { status } = useSession()
  if (status === 'loading') return <LoadingScreen />
  return status === 'signed-in' ? <SignedInApp /> : <SignIn />
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <SessionProvider>
            <BrowserRouter>
              <Root />
            </BrowserRouter>
          </SessionProvider>
        </ToastProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
