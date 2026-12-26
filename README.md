# RabbitaAI

Say what you need in your own words. RabbitaAI finds local businesses nearby, writes to the one you
pick, and checks with you before agreeing to anything you have not said.

**This is a demo.** Bookings run against a simulated business, or against a WhatsApp test number you
own. No setting contacts a real business.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer. No accounts or keys are required.

```sh
npm run setup
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Then start each half in its own terminal and open <http://localhost:5173>:

```sh
npm run dev:backend
npm run dev:frontend
```

The first backend start downloads a temporary MongoDB, which takes a minute. Its data is wiped on
every restart.

Out of the box you get a made-up user, sample businesses and simple keyword rules in place of the
AI. Add real services one at a time. [docs/setup.md](docs/setup.md) says where each value comes from:

| To use | Set |
| --- | --- |
| Google sign-in | `AUTH_MODE=firebase` and `FIREBASE_PROJECT_ID`, plus `VITE_AUTH_MODE=firebase` and `VITE_FIREBASE_*` in `frontend/.env` |
| A database that keeps its data | `MONGODB_URI` |
| Gemini as the assistant | `GEMINI_API_KEY` |
| Real business search | `GOOGLE_MAPS_API_KEY`, with Places API (New) and Geocoding API enabled |
| WhatsApp to your own test number | `MESSAGING_MODE=test`, the `WHATSAPP_*` values and `TEST_PROVIDER_PHONE` |

## Check your changes

```sh
npm run lint
npm test
```

The same checks run on every pull request.

## How it is built

A React app talks to an Express API, which stores bookings in MongoDB, asks Gemini to read and write
messages, and searches Google Places. Changes reach the browser over Socket.IO.
[docs/architecture.md](docs/architecture.md) explains the parts and the rules they follow.

## Deploy

Deploy both halves together, because they share one API.

1. **Backend, to Cloud Run.** Put the settings from `backend/.env.example` in `backend/env.yaml`,
   which git ignores. Production needs `FRONTEND_URL`, `MONGODB_URI`, `GEMINI_API_KEY`,
   `GOOGLE_MAPS_API_KEY` and `AUTH_MODE: firebase` with the `FIREBASE_*` values. The server refuses
   to start and names anything missing. Leave out `PORT`, which Cloud Run sets.

   ```sh
   cd backend
   gcloud run deploy rabbita-backend --source . --region us-central1 --allow-unauthenticated --env-vars-file env.yaml
   ```

2. **Frontend, to Firebase Hosting.** Set `VITE_AUTH_MODE=firebase`, the `VITE_FIREBASE_*` values and
   `VITE_BACKEND_URL` in `frontend/.env`.

   ```sh
   cd frontend
   npm run build
   npx firebase-tools deploy --only hosting
   ```

For WhatsApp test mode, also point the webhook in the Meta developer console at
`https://<backend>/webhook/whatsapp` and subscribe to `messages`.

## License

MIT
