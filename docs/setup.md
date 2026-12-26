# Connecting the real services

The app runs without any of this. Each part below can be turned on by itself, in any order.

Values go in two places:

| Where | On your computer | Deployed |
| --- | --- | --- |
| Backend | `backend/.env` | Cloud Run > your service > Edit and deploy > Variables and secrets |
| Frontend | `frontend/.env` | Filled in by `scripts/deploy.sh`. Values are read during `npm run build` |

Neither `.env` file is ever committed. Do not put keys in chats, issues or commits.

## Google sign-in

1. Open the [Firebase console](https://console.firebase.google.com) and choose your project.
2. **Authentication > Sign-in method**: turn on **Google**.
3. **Authentication > Settings > Authorized domains**: check that your web address is listed, and add
   `localhost` to try it on your computer.
4. **Project settings > General > Your apps**: copy `apiKey` and `projectId` from the web app. Add a web app if there is none.

| Setting | Where | Value |
| --- | --- | --- |
| `AUTH_MODE` | Backend | `firebase` |
| `FIREBASE_PROJECT_ID` | Backend | `projectId` |
| `VITE_AUTH_MODE` | Frontend | `firebase` |
| `VITE_FIREBASE_API_KEY` | Frontend | `apiKey` |
| `VITE_FIREBASE_PROJECT_ID` | Frontend | `projectId` |

There is no secret among these. Anyone who opens the site can see the frontend values, and Firebase is built for that.
Service account keys from earlier versions are no longer used and can be deleted.

| The sign-in page says | What is missing |
| --- | --- |
| "is not set up on this site yet" | Step 2, or one of the frontend values |
| "is not allowed on this web address yet" | Step 3 |
| "Your session has expired" straight after signing in | The project ID differs between backend and frontend |

## WhatsApp, to your own phone only

Every message goes to `TEST_PROVIDER_PHONE`, whichever business was picked. Your phone plays the business. The first line
of each message says which booking and business it is for. Swipe a message to answer that booking.

1. Open your app in [Meta for Developers](https://developers.facebook.com/apps), then **WhatsApp > API Setup**.
2. Add your phone under the recipient list and confirm the code Meta sends you.
3. **WhatsApp > Configuration**: set the callback address to `https://<your backend>/webhook/whatsapp`, enter the verify
   token you chose, and subscribe to `messages`. The backend has to be running with the settings below at that moment.
4. From your phone, send any message to the WhatsApp test number. Meta only delivers for 24 hours after your last message.

| Setting (all backend) | Value |
| --- | --- |
| `MESSAGING_MODE` | `test` |
| `TEST_PROVIDER_PHONE` | Your number, with the country code |
| `WHATSAPP_PHONE_ID` | Phone number ID, from API Setup |
| `WHATSAPP_TOKEN` | Access token. The one in API Setup expires after about a day. A system user token lasts |
| `WHATSAPP_VERIFY_TOKEN` | Any words you make up |
| `WHATSAPP_APP_SECRET` | App settings > Basic > App secret |

Whoever uses the app in this mode sends you their name, phone number and address when you confirm. Tell them before
they try it.

## Business search, assistant and database

| Setting (all backend) | Where it comes from | Without it |
| --- | --- | --- |
| `GOOGLE_MAPS_API_KEY` | [Google Cloud](https://console.cloud.google.com/apis/credentials), with Places API (New) and Geocoding API enabled. Needs a billing account | Four sample businesses |
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) | Simple keyword rules, in English only |
| `MONGODB_URI` | MongoDB Atlas > Connect | Data is wiped on every restart |

Google refuses old Gemini keys that have no restrictions. If the app says its key was refused, make a new one in
[Google AI Studio](https://aistudio.google.com/apikey) and run the deploy command below, which tries both Google keys and
asks for a new one if needed.

Restrict the Maps key to those two APIs, so that it is of little use to anyone else.

## Going live

`scripts/deploy.sh` puts the backend and the site online together. It keeps the keys the Cloud Run service already has,
asks for the ones that are missing, and says what it is about to do before it changes anything.

1. Do steps 2 and 3 of [Google sign-in](#google-sign-in) once.
2. Open [Google Cloud Shell](https://shell.cloud.google.com) with the Google account that owns the Firebase project. Nothing
   has to be installed.
3. Paste this and press Enter:

```sh
rm -rf RabbitaAI && git clone https://github.com/uzair187C/RabbitaAI.git && bash RabbitaAI/scripts/deploy.sh
```

A deployed backend refuses to start until it has the database, Gemini, Maps and Google sign-in, plus `FRONTEND_URL` with
the address of the site. The log names whatever is missing, and the version that was running stays online.
