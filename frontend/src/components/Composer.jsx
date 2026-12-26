import { ArrowUp, Mic } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

const SpeechRecognition = window.SpeechRecognition ?? window.webkitSpeechRecognition

// On a phone, focusing the box would open the keyboard over the page.
const hasKeyboard = window.matchMedia('(pointer: fine)').matches

/** Adds dictated words to the text. `isSupported` is false in browsers without speech input. */
function useDictation(onText) {
  const [isListening, setIsListening] = useState(false)
  const recognition = useRef(null)
  useEffect(() => () => recognition.current?.abort(), [])

  function toggle() {
    if (isListening) {
      recognition.current.stop()
      return
    }
    const session = new SpeechRecognition()
    recognition.current = session
    session.onresult = (event) => onText(event.results[0][0].transcript)
    session.onend = () => setIsListening(false)
    session.start()
    setIsListening(true)
  }
  return { isSupported: Boolean(SpeechRecognition), isListening, toggle }
}

/**
 * Message box that grows with its text. Enter sends, Shift+Enter starts a new line.
 * `starter` is text to begin with. Give the composer a new `key` to begin again with another one.
 */
export function Composer({ label, placeholder, busy, onSend, children, starter = '' }) {
  const [text, setText] = useState(starter)
  const input = useRef(null)
  const dictation = useDictation((words) => {
    setText((prev) => (prev ? `${prev.trimEnd()} ${words}` : words))
    input.current?.focus()
  })
  const canSend = text.trim() !== '' && !busy

  async function send() {
    if (!canSend) return
    const message = text.trim()
    setText('')
    // Gives the words back if they could not be sent.
    if ((await onSend(message)) === false) setText((current) => current || message)
  }

  return (
    <form
      className="composer"
      onSubmit={(event) => {
        event.preventDefault()
        send()
      }}
    >
      <div className="composer-box">
        <textarea
          ref={input}
          rows={1}
          aria-label={label}
          placeholder={placeholder}
          value={text}
          maxLength={1000}
          autoFocus={hasKeyboard || starter !== ''}
          onFocus={(event) => event.target.setSelectionRange(text.length, text.length)}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            // While composing, for example in Japanese, Enter picks a word.
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              send()
            }
          }}
        />
        {dictation.isSupported && (
          <button
            type="button"
            className="icon-button"
            aria-pressed={dictation.isListening}
            aria-label={dictation.isListening ? 'Stop listening' : 'Speak instead of typing'}
            onClick={dictation.toggle}
          >
            <Mic size={20} aria-hidden="true" />
          </button>
        )}
        <button type="submit" className="icon-button composer-send" disabled={!canSend} aria-label="Send">
          <ArrowUp size={20} aria-hidden="true" />
        </button>
      </div>
      {children}
    </form>
  )
}
