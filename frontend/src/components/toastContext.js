import { createContext, useContext } from 'react'

export const ToastContext = createContext(() => {})
/** Returns a function that shows a short message: toast('Saved'), toast(error.message, 'error'). */
export const useToast = () => useContext(ToastContext)
