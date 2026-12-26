import { useId } from 'react'

/** Label, control, help and error, tied together for screen readers. `children` gets the props to spread. */
export function Field({ label, help, error, children }) {
  const id = useId()
  const describedBy = [help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': Boolean(error) })}
      {help && (
        <p className="field-help" id={`${id}-help`}>
          {help}
        </p>
      )}
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}

/** A row of options of which one (radio) or several (checkbox) can be on. */
export function Choices({ legend, help, type = 'radio', options, isOn, onToggle }) {
  const name = useId()
  return (
    <fieldset className="field choices">
      <legend>{legend}</legend>
      <div className="choices-row">
        {options.map(({ value, label }) => (
          <label key={value} className="choice">
            <input type={type} name={name} checked={isOn(value)} onChange={() => onToggle(value)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
      {help && <p className="field-help">{help}</p>}
    </fieldset>
  )
}
