# NOTI-HELL setup
1. Create a project at supabase.com.
2. SQL Editor -> paste and run `schema.sql`.
3. Authentication -> Providers: enable **Email** (turn off "Confirm email" for demos) and enable **Anonymous sign-ins** (guest login).
4. Project Settings -> API: copy the Project URL and the **anon** key into `config.js`.
5. Open `index.html` with VS Code Live Server. Deploy the folder as-is to Netlify, Vercel or GitHub Pages.
Without keys the game still runs in offline mode (progress saved on the device, no global leaderboard).
Security: only the public anon key is used; Row Level Security keeps each player's games and achievements private.
Note: scores are submitted by the browser, so for a public competition move score saving into a Supabase Edge Function.
