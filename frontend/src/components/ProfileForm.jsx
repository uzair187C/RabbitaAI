import { LocateFixed } from 'lucide-react'
import { useState } from 'react'
import { api } from '../lib/api'
import { getPosition } from '../lib/geolocation'
import { COUNTRIES } from '../lib/phone'
import { LANGUAGES, PRICE_RANGES, RATINGS, TIMES, checkForm, fromServerFields, toForm, toProfile } from '../lib/profile'
import { useSaveProfile } from '../state/queries'
import { Button } from './Button'
import { Choices, Field } from './Field'

/** Used for the first visit (contact details only) and in settings (everything). */
export function ProfileForm({ profile, submitLabel, showPreferences = false, onSaved }) {
  const [form, setForm] = useState(() => toForm(profile))
  const [errors, setErrors] = useState({})
  const [isLocating, setIsLocating] = useState(false)
  const save = useSaveProfile()

  const set = (fields) => {
    setForm((prev) => ({ ...prev, ...fields }))
    setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([key]) => !(key in fields))))
  }
  const bind = (key) => ({ value: form[key], onChange: (event) => set({ [key]: event.target.value }) })

  async function locate() {
    setIsLocating(true)
    try {
      const point = await getPosition()
      const { area } = await api.describePlace(point)
      set({ point, area: area ?? 'My current location' })
    } catch (error) {
      setErrors((prev) => ({ ...prev, area: error.message }))
    } finally {
      setIsLocating(false)
    }
  }

  function submit(event) {
    event.preventDefault()
    const { currentTarget } = event
    const showErrors = (found) => {
      setErrors(found)
      // Wait for the error state to render, then go to the first problem.
      requestAnimationFrame(() => currentTarget.querySelector('[aria-invalid="true"]')?.focus())
    }

    const found = checkForm(form)
    if (Object.keys(found).length) {
      showErrors(found)
      return
    }
    save.mutate(toProfile(form), {
      onSuccess: () => onSaved?.(),
      onError: (error) => showErrors(fromServerFields(error.fields ?? {})),
    })
  }

  return (
    <form className="profile-form" onSubmit={submit} noValidate>
      <section aria-labelledby="contact-heading">
        <div className="section-intro">
          <h2 id="contact-heading">Contact details</h2>
          <p>A business receives these once it confirms your booking, or earlier if it asks.</p>
        </div>
        <div className="section-fields">
          <Field label="Name" error={errors.name}>
            {(props) => <input type="text" autoComplete="name" maxLength={80} {...props} {...bind('name')} />}
          </Field>
          <div className="phone-fields">
            <Field label="Country">
              {(props) => (
                <select autoComplete="country" {...props} {...bind('country')}>
                  {COUNTRIES.map(({ iso, label }) => (
                    <option key={iso} value={iso}>
                      {label}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Phone number" error={errors.phone}>
              {(props) => <input type="tel" autoComplete="tel-national" maxLength={20} {...props} {...bind('phone')} />}
            </Field>
          </div>
        </div>
      </section>

      <section aria-labelledby="place-heading">
        <div className="section-intro">
          <h2 id="place-heading">Where you need things done</h2>
          <p>Your area sets where we search. The full address is for the business that comes to you.</p>
        </div>
        <div className="section-fields">
          <Field label="Area and city" error={errors.area}>
            {(props) => (
              <div className="input-with-button">
                <input
                  type="text"
                  placeholder="Gulberg, Lahore"
                  maxLength={120}
                  {...props}
                  value={form.area}
                  onChange={(event) => set({ area: event.target.value, point: null })}
                />
                <Button variant="secondary" onClick={locate} busy={isLocating}>
                  {!isLocating && <LocateFixed size={18} aria-hidden="true" />}
                  Locate me
                </Button>
              </div>
            )}
          </Field>
          <Field label="Full address" error={errors.address}>
            {(props) => (
              <input
                type="text"
                autoComplete="street-address"
                placeholder="House 42, Street 5"
                maxLength={250}
                {...props}
                {...bind('address')}
              />
            )}
          </Field>
        </div>
      </section>

      {showPreferences && (
        <section aria-labelledby="preferences-heading">
          <div className="section-intro">
            <h2 id="preferences-heading">What you prefer</h2>
            <p>These shape who we suggest and how we answer businesses for you.</p>
          </div>
          <div className="section-fields">
            <Field label={`Search within ${form.radiusKm} km`} help="We look further only when nothing closer fits, and tell you when we do.">
              {(props) => (
                <input
                  type="range"
                  min={1}
                  max={50}
                  {...props}
                  value={form.radiusKm}
                  onChange={(event) => set({ radiusKm: Number(event.target.value) })}
                />
              )}
            </Field>
            <Choices
              legend="Budget"
              help="Decides who comes first. With a small budget, we also ask for the price up front."
              options={PRICE_RANGES}
              isOn={(value) => form.priceRange === value}
              onToggle={(priceRange) => set({ priceRange })}
            />
            <Field label="Lowest rating">
              {(props) => (
                <select {...props} value={form.minRating} onChange={(event) => set({ minRating: Number(event.target.value) })}>
                  {RATINGS.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Choices
              legend="Times that usually suit you"
              help="Mentioned to the business when we ask if they are free."
              type="checkbox"
              options={TIMES.map((value) => ({ value, label: value }))}
              isOn={(value) => form.timing.includes(value)}
              onToggle={(value) =>
                set({ timing: form.timing.includes(value) ? form.timing.filter((t) => t !== value) : [...form.timing, value] })
              }
            />
            <Field label="Language for replies" help="Menus and buttons stay in English for now.">
              {(props) => (
                <select {...props} {...bind('language')}>
                  {LANGUAGES.map((language) => (
                    <option key={language}>{language}</option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Good to know" help="Given to the business together with your address. For example, use the back gate.">
              {(props) => <textarea rows={3} maxLength={300} {...props} {...bind('bio')} />}
            </Field>
          </div>
        </section>
      )}

      <div className="form-actions">
        {save.isError && !Object.keys(errors).length && (
          <p className="field-error" role="alert">
            {save.error.message}
          </p>
        )}
        <Button type="submit" busy={save.isPending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
