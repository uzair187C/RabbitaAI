import { Component } from 'react'
import { Button } from './Button'

/** Shows a way out instead of a blank page when a component crashes. */
export class ErrorBoundary extends Component {
  state = { hasFailed: false }

  static getDerivedStateFromError() {
    return { hasFailed: true }
  }

  render() {
    if (!this.state.hasFailed) return this.props.children
    return (
      <main className="center-screen">
        <h1>This page stopped working</h1>
        <p>Your bookings are safe. Reload to carry on.</p>
        <Button onClick={() => window.location.reload()}>Reload</Button>
      </main>
    )
  }
}
