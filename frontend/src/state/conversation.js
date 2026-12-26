import { createContext, useContext } from 'react'

export const ConversationContext = createContext(null)
/** The request being typed right now: { entries, isSearching, send, markBooked, clear } */
export const useConversation = () => useContext(ConversationContext)
