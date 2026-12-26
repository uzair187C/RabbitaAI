/** Asks the browser for the current position, with an error message people can act on. */
export function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('This browser cannot share your location. Type your area instead.'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
      (error) =>
        reject(
          new Error(
            error.code === error.PERMISSION_DENIED
              ? 'Location is turned off for this site. Allow it in your browser settings.'
              : 'We could not find your location. Try again.',
          ),
        ),
      { timeout: 10_000, maximumAge: 60_000 },
    )
  })
}
