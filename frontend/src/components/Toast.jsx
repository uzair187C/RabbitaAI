import { useCallback, useEffect, useState } from 'react'
import { ToastContext } from './toastContext'

const VISIBLE_MS = 5000

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const show = useCallback((text, tone = 'info') => setToast({ text, tone, id: crypto.randomUUID() }), [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext value={show}>
      {children}
      <div className="toast-region" role="status">
        {toast && (
          <p key={toast.id} className={`toast toast-${toast.tone}`}>
            {toast.text}
          </p>
        )}
      </div>
    </ToastContext>
  )
}
