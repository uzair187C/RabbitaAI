import '@fontsource-variable/gabarito'
import '@fontsource-variable/figtree'
import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'
import './styles/layout.css'
import './styles/scenes.css'
import './styles/sign-in.css'
import './styles/home.css'
import './styles/request.css'
import './styles/bookings.css'
import './styles/booking.css'
import './styles/profile.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
