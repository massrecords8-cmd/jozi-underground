# JOZI UNDERGROUND — Android-first starter

This is an Expo / React Native starter for the JOZI UNDERGROUND concept.

## Included in this prototype
- Dark neon visual identity
- Curated directory of real South African DJs associated with Johannesburg's house and club scenes (not an official ranking)
- Search and genre filters
- Artist submission form (local demo only)
- Public event submissions and an upcoming-events list (requires Supabase)
- SoundCloud mix search links for listed DJs

## Important limitations
The DJ names are real performers; the directory order is editorial, not a measured popularity ranking. Artist submissions are local demo only. Public event submissions and cloud mix uploads use Supabase and need a configured project before they can be used.

## Enable Supabase features
1. Create a Supabase project and run both SQL files in `supabase/migrations/` in its SQL editor.
2. Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in a local `.env` file using `.env.example` as a template.
3. Add the same values as GitHub Actions repository secrets so APK builds include the Supabase connection.

DJ accounts use Supabase email/password auth. Uploaded mixes are public to stream, while each signed-in DJ can upload only to their own folder. The migration sets a 250 MB bucket limit; the project's Storage upload limit must also permit that size. Never put a Supabase `service_role` key in the app. Press Play once to start; the playlist auto-advances because Android and browsers block sound autoplay before a user gesture.

Anyone can publish event listings without signing in; new submissions appear immediately to all visitors. Do not include private contact details in an event listing. The app lists events dated today or later and does not provide editing or deletion for public submissions.

## Run
Install Node.js, then run:

```bash
npm install
npx expo start
```

Open the QR code with Expo Go on Android.
