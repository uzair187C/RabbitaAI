import { createContext, useContext } from 'react'

export const SessionContext = createContext(null)
/** { status: 'loading' | 'signed-out' | 'signed-in', uid, signIn, signOut } */
export const useSession = () => useContext(SessionContext)
