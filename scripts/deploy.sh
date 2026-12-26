#!/usr/bin/env bash
# Puts the backend (Cloud Run) and the site (Firebase Hosting) online together.
# Made for Google Cloud Shell, where you are signed in already. See "Going live" in docs/setup.md.
# Keys that the Cloud Run service already has are kept. What you type is never shown or saved to a file that stays.
set -euo pipefail
cd "$(dirname "$0")/.."

SERVICE=${SERVICE:-rabbita-backend}
REGION=${REGION:-us-central1}
SITE_PROJECT=$(node -p 'JSON.parse(require("fs").readFileSync("frontend/.firebaserc")).projects.default')
SITE=https://$SITE_PROJECT.web.app

say() { printf '\n\033[1m%s\033[0m\n' "$*"; }
stop() { printf '\n\033[31m%s\033[0m\n' "$*" >&2; exit 1; }

work=$(mktemp -d)
chmod 700 "$work"
trap 'rm -rf "$work"' EXIT

say "Looking for the backend"
node -e 'const [major, minor] = process.versions.node.split(".").map(Number); process.exit(major > 22 || (major === 22 && minor >= 12) ? 0 : 1)' ||
  stop "Node.js 22.12 or newer is needed. Run: nvm install 22, then start this again."

# The service can live in the same project as the site or in another one of yours.
BACKEND_PROJECT=${BACKEND_PROJECT:-}
if [ -z "$BACKEND_PROJECT" ]; then
  for project in "$SITE_PROJECT" $(gcloud projects list --format='value(projectId)'); do
    if gcloud run services describe "$SERVICE" --project "$project" --region "$REGION" --format=json --quiet \
      >"$work/service.json" 2>/dev/null </dev/null; then
      BACKEND_PROJECT=$project
      break
    fi
  done
fi
[ -n "$BACKEND_PROJECT" ] || stop "No service called $SERVICE was found. Check that you are signed in with the Google account that owns it."
gcloud run services describe "$SERVICE" --project "$BACKEND_PROJECT" --region "$REGION" --format=json >"$work/service.json"
echo "Found $SERVICE in $BACKEND_PROJECT."

# Names only. Values are never printed.
node -e '
  const service = JSON.parse(require("fs").readFileSync(process.argv[1]))
  const env = service.spec.template.spec.containers[0].env ?? []
  console.log(env.filter((e) => e.value || e.valueFrom).map((e) => e.name).join("\n"))
' "$work/service.json" >"$work/present"
has() { grep -qx "$1" "$work/present"; }

# Early versions of this public repository contained a password and a token. A server still using one has to get a new one.
git log --all -p --no-color >"$work/history"
node -e '
  const fs = require("fs")
  const history = fs.readFileSync(process.argv[2], "utf8")
  const { env = [] } = JSON.parse(fs.readFileSync(process.argv[1])).spec.template.spec.containers[0]
  const value = (name) => env.find((e) => e.name === name)?.value ?? ""
  const password = value("MONGODB_URI").match(/^mongodb(?:\+srv)?:\/\/[^:@\/]+:(.*)@/)?.[1] ?? ""
  const secrets = { MONGODB_URI: password, WHATSAPP_TOKEN: value("WHATSAPP_TOKEN") }
  for (const [name, secret] of Object.entries(secrets)) if (secret && history.includes(secret)) console.log(name)
' "$work/service.json" "$work/history" >"$work/leaked"
rm "$work/history"
leaked() { grep -qx "$1" "$work/leaked"; }

declare -A answers=()
# ask NAME "question": hidden while typing. Enter keeps the value the server has.
ask() {
  local value hint=""
  if leaked "$1"; then
    echo "The one on the server was published in this repository, so it has to be replaced."
  elif has "$1"; then
    hint=" (Enter keeps the current one)"
  fi
  while true; do
    read -rsp "$2$hint: " value </dev/tty
    echo
    value=${value//[$'\r\n']/}
    if [ -n "$value" ]; then answers[$1]=$value && return; fi
    if has "$1" && ! leaked "$1"; then return; fi
    echo "This one is needed."
  done
}

say "Keys. Nothing you paste is shown."
if has MONGODB_URI; then
  ask MONGODB_URI "New MongoDB password, or a full mongodb+srv:// address"
else
  ask MONGODB_URI "MongoDB address, starting with mongodb+srv://"
fi
if [[ -n ${answers[MONGODB_URI]:-} && ${answers[MONGODB_URI]} != mongodb* ]]; then
  # Only a password was given, so the rest of the address stays as it is on the server.
  answers[MONGODB_URI]=$(printf '%s' "${answers[MONGODB_URI]}" | node -e '
    const fs = require("fs")
    const { env } = JSON.parse(fs.readFileSync(process.argv[1])).spec.template.spec.containers[0]
    const address = env?.find((e) => e.name === "MONGODB_URI")?.value ?? ""
    const parts = address.match(/^(mongodb(?:\+srv)?:\/\/[^:@\/]+):.*@([^@]+)$/)
    if (!parts) process.exit(1)
    console.log(`${parts[1]}:${encodeURIComponent(fs.readFileSync(0, "utf8"))}@${parts[2]}`)
  ' "$work/service.json") || stop "The address on the server could not be read. Start again and paste the full mongodb+srv:// address."
fi
has GEMINI_API_KEY || ask GEMINI_API_KEY "Gemini key"
has GOOGLE_MAPS_API_KEY || ask GOOGLE_MAPS_API_KEY "Google Maps key"

# check_key NAME gemini|maps "label" "where to get a new one": tries the key and asks for another if Google refuses it.
check_key() {
  local key result
  while true; do
    key=${answers[$1]:-$(node -p '
      JSON.parse(require("fs").readFileSync(process.argv[1])).spec.template.spec.containers[0].env
        ?.find((e) => e.name === process.argv[2])?.value ?? ""
    ' "$work/service.json" "$1")}
    [ -n "$key" ] || return 0 # Kept in Secret Manager, so it cannot be read here.
    echo "Trying the $3."
    result=0
    KEY=$key IS_NEW=${answers[$1]:+1} node scripts/check-key.mjs "$2" || result=$?
    [ "$result" -ne 1 ] || echo "The key was not refused, but something is wrong. The app will have the same trouble until it is solved."
    [ "$result" -eq 2 ] || return 0
    echo "Google refuses this key, so the app cannot answer with it. $4"
    unset "answers[$1]"
    ask "$1" "New $3"
    if [ -z "${answers[$1]:-}" ]; then
      echo "Keeping the refused key. Requests in the app will fail until it is replaced."
      return 0
    fi
  done
}
check_key GEMINI_API_KEY gemini "Gemini key" "Make a new one at https://aistudio.google.com/apikey"
check_key GOOGLE_MAPS_API_KEY maps "Google Maps key" "Check it at https://console.cloud.google.com/apis/credentials: it needs Places API (New) and Geocoding API."

read -rp "Send bookings to your own WhatsApp? Otherwise a simulated shop replies. [y/N] " whatsapp </dev/tty
if [[ $whatsapp =~ ^[Yy] ]]; then
  MODE=test
  ask TEST_PROVIDER_PHONE "Your WhatsApp number, with the country code"
  ask WHATSAPP_PHONE_ID "Phone number ID"
  ask WHATSAPP_TOKEN "New access token"
  ask WHATSAPP_VERIFY_TOKEN "Verify token, any words you choose"
  ask WHATSAPP_APP_SECRET "App secret"
else
  MODE=simulated
fi

say "Checking the database"
npm ci --prefix backend --omit=dev --no-audit --no-fund --loglevel=error
# Cloud Shell is outside your network too, so what works here will usually work for the server.
database=${answers[MONGODB_URI]:-$(node -p '
  JSON.parse(require("fs").readFileSync(process.argv[1])).spec.template.spec.containers[0].env
    .find((e) => e.name === "MONGODB_URI").value ?? ""
' "$work/service.json")}
if [ -n "$database" ]; then
  (cd backend && MONGODB_URI=$database node --input-type=module -e '
    import mongoose from "mongoose"
    const NETWORK = `The database did not answer. In MongoDB Atlas, check these two:
  1. Database > Clusters: if the cluster says Paused, press Resume and wait until it is ready.
  2. Network Access: there has to be an active entry 0.0.0.0/0, because the server has no fixed address.`
    try {
      await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 })
      await mongoose.connection.db.command({ ping: 1 })
      console.log("The database answers.")
      process.exit(0)
    } catch (error) {
      const text = String(error.message)
      if (error.code === 8000 || error.code === 18 || /auth/i.test(text)) {
        console.error("MongoDB does not accept this user name and password. In MongoDB Atlas, open Database Access, set a new password and use it here.")
      } else if (/ENOTFOUND|ENODATA|querySrv/.test(text)) {
        console.error("The address of the database does not exist, or the cluster is paused or deleted.\n" + NETWORK)
      } else if (error.name === "MongoParseError") {
        console.error("The database address is not written correctly. Copy it again from Atlas > Connect > Drivers.")
      } else {
        console.error(NETWORK)
      }
      process.exit(1)
    }
  ') || stop "Nothing was changed. Fix this first, then run the same command again."
fi

say "Building the site"
# Hosting publishes these two values itself. They are not secrets.
curl -fsS "$SITE/__/firebase/init.json" -o "$work/firebase.json" ||
  stop "Could not read the Firebase settings of $SITE_PROJECT. Check that the project has a web app in the Firebase console."
firebase_value() { node -p 'JSON.parse(require("fs").readFileSync(process.argv[1]))[process.argv[2]] ?? ""' "$work/firebase.json" "$1"; }
VITE_FIREBASE_API_KEY=$(firebase_value apiKey)
[ -n "$VITE_FIREBASE_API_KEY" ] || stop "The Firebase project has no web app yet. Add one under Project settings, then start this again."
VITE_BACKEND_URL=$(node -p 'JSON.parse(require("fs").readFileSync(process.argv[1])).status.url' "$work/service.json")
export VITE_FIREBASE_API_KEY VITE_BACKEND_URL VITE_FIREBASE_PROJECT_ID=$SITE_PROJECT VITE_AUTH_MODE=firebase
npm ci --prefix frontend --no-audit --no-fund
npm run build --prefix frontend

say "Ready to put this online"
echo "  Site:     $SITE"
echo "  Backend:  $VITE_BACKEND_URL"
echo "  Messages: $([ "$MODE" = test ] && echo "your own WhatsApp number" || echo "simulated"). No real business is contacted."
read -rp "Continue? [y/N] " go </dev/tty
[[ $go =~ ^[Yy] ]] || stop "Nothing was changed."

# Shows what the new version logged before it gave up. The backend never logs keys or personal details.
explain_failed_start() {
  local revision
  revision=$(gcloud run services describe "$SERVICE" --project "$BACKEND_PROJECT" --region "$REGION" \
    --format='value(status.latestCreatedRevisionName)') || revision=""
  if [ -n "$revision" ]; then
    say "What the backend said"
    sleep 10 # Logs arrive a little later.
    gcloud logging read "resource.type=cloud_run_revision AND resource.labels.revision_name=$revision AND severity>=ERROR" \
      --project "$BACKEND_PROJECT" --limit 5 --format='value(textPayload,jsonPayload.message,jsonPayload.error.message)' || true
  fi
  stop "The backend did not start, so the old one is still running and the site was not changed."
}

say "Updating the backend. This takes a few minutes."
# A file keeps the keys out of the list of running programs.
{
  for name in "${!answers[@]}"; do printf '%s\0%s\0' "$name" "${answers[$name]}"; done
  printf '%s\0' NODE_ENV production AUTH_MODE firebase FIREBASE_PROJECT_ID "$SITE_PROJECT" MESSAGING_MODE "$MODE" \
    FRONTEND_URL "$SITE,https://$SITE_PROJECT.firebaseapp.com"
} | node -e '
  const parts = require("fs").readFileSync(0, "utf8").split("\0").slice(0, -1)
  const env = {}
  for (let i = 0; i < parts.length; i += 2) env[parts[i]] = parts[i + 1]
  console.log(JSON.stringify({ "--update-env-vars": env }))
' >"$work/flags.yaml"
# One instance, because live updates only reach people connected to the instance that made them.
gcloud run deploy "$SERVICE" --project "$BACKEND_PROJECT" --region "$REGION" --source backend \
  --allow-unauthenticated --max-instances 1 --timeout 3600 --quiet \
  --remove-env-vars DEMO_MODE,DEMO_PROVIDER_PHONE,MONGODB_MCP_URL,FIREBASE_CLIENT_EMAIL,FIREBASE_PRIVATE_KEY \
  --flags-file "$work/flags.yaml" ||
  explain_failed_start
curl -fsS --retry 5 --retry-delay 3 --retry-all-errors "$VITE_BACKEND_URL/api/health" >/dev/null ||
  stop "The backend started but cannot reach the database. The site was not changed."

say "Updating the site"
command -v firebase >/dev/null || npm install --global firebase-tools
firebase projects:list >/dev/null 2>&1 || firebase login --no-localhost
(cd frontend && firebase deploy --only hosting --project "$SITE_PROJECT")

say "Live at $SITE"
if [ "$MODE" = test ]; then
  echo "In Meta, set the WhatsApp callback address to $VITE_BACKEND_URL/webhook/whatsapp and subscribe to messages."
  echo "Then send any message from your phone to the WhatsApp test number."
fi
