# Architecture

## Layout

```
backend/src
  config.js        reads and checks every setting at startup
  server.js        connects the parts and starts listening
  app.js           middleware and routes
  routes/          check input, call a service, shape the answer
  services/
    bookings.js    every booking rule lives here
    agent/         Gemini, and an offline stand-in for development
    places/        Google Places, and sample businesses for development
    messaging/     simulated business, and WhatsApp to a test number
    realtime.js    live updates
  models/          stored data, and what the browser may see of it
frontend/src
  pages/           one file per screen
  components/      shared pieces
  state/           session, server data, the current conversation
  lib/             plain functions and the API client
  styles/          tokens.css holds every colour and font, then one file per page
```

Outside services are passed into `bookings.js` rather than imported by it. Tests use that to run the
real app and database with only those services replaced.

## Life of a booking

```mermaid
stateDiagram-v2
    [*] --> awaiting_selection: search finds options
    awaiting_selection --> pending: customer picks one
    pending --> confirmed: business agrees
    confirmed --> completed: customer marks it done
    pending --> cancelled
    confirmed --> cancelled
```

Each change checks the current status and writes the new one in a single database operation. So a
double click books once, and a cancellation wins over a confirmation the AI is still reading.

A search is stored as `awaiting_selection` and stays out of the bookings list until a business is
picked. Bookings from earlier versions still open, but can no longer send messages.

## Rules worth keeping

- **No real business is contacted.** `messaging/` has two messengers, simulated and test. Reaching
  real businesses would need a third one, approved WhatsApp message templates, and business phone
  numbers, which the Places search deliberately does not request.
- **A booking keeps the messaging mode it was made with**, so changing the setting never redirects
  an existing booking.
- **The AI decides wording and order, never facts.** Its answers are checked against a schema, and
  business details always come from Places. When it fails, the customer is asked instead.
- **The address is shared** when a business confirms, or earlier if it asks. The booking dialog says so.
- **Settings are kept to.** The search first stays within the distance and rating in settings. When that finds nothing it looks
  further, and the results say so.
- **An unfinished choice is remembered** in the browser for a week, for each person separately, and cleared by signing out.
- **Live updates are private.** A socket needs a valid sign-in and only receives its own user's bookings.
- **Webhooks must be signed by Meta** and come from the test number.
- **Logs never contain** message text, addresses, phone numbers or tokens.

## Look and feel

RabbitaAI should feel open and welcoming, and pay attention to detail, without turning into a cartoon. Pages are white with
two strong colours, both set at the top of `styles/tokens.css`. Carrot orange is for the rabbit, the one main button on a page
and small alerts, and nothing else. Leaf green is for links, what is selected, the customer's own messages and progress. Each
kind of service also has its own picture and pastel, picked in `lib/services.js` and shown by `components/ServiceArt.jsx`.

A phone, up to 48rem wide, gets its own arrangement and not a narrower copy of the wide one: text starts on the left, lists run
from edge to edge, dialogs come up from the bottom, and a booking takes the whole screen with its details behind a button.

`components/Scenery.jsx` has the path around the large headings and the rabbit on its errand. Large scenes belong on the home
page, sign-in and empty pages. Working pages, such as results and bookings, keep to small pictures.

The service pictures were made for RabbitaAI in Blender. A new one should match them: seen slightly from above, lit from the
upper left, in its own colours rather than orange, with a soft shadow on a transparent background.

There are four rabbits, all in `components/Logo.jsx`, and none of them has an eye:

| Component | Drawing | Used for |
| --- | --- | --- |
| `LogoMark` | Head from the side | The main logo and the browser icon |
| `Wordmark` | The R of the full name | Sign-in and the first visit |
| `ChatRabbit` | Speech bubble | RabbitaAI talking |
| `Runner` | Running | Searching, waiting and progress |

Yellow means a question is waiting for the customer. It also marks the best match. Green is for good news.
