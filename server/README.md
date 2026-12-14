# AI server for the Voice Dashboard

Without this server, the GitHub Pages site runs in **offline mode**: short commands only ("top 10 …", "total … by …").
With it, every visitor gets full AI understanding (long sentences in Hindi, Arabic or English, percentages, ratios) and nobody has to enter a key.

The page never sends the data rows. It sends the question, the column names and a few example values. All calculations still run in the visitor's browser.

## Set up (about 10 minutes, free Cloudflare plan)

1. **Anthropic key**: at console.anthropic.com create an API key. Set a monthly spend limit there so costs can never surprise you.
2. **Cloudflare**: sign up at dash.cloudflare.com (free).
3. **Create the Worker**: Workers & Pages → Create → Worker → give it a name such as `voicedb-ai` → Deploy.
4. **Paste the code**: open the Worker → Edit code → replace everything with `worker.js` from this folder → Deploy.
5. **Add the key**: Worker → Settings → Variables and Secrets → Add → type **Secret**, name `ANTHROPIC_API_KEY`, value = your key → Save and deploy.
6. **Copy the Worker address**, for example `https://voicedb-ai.yourname.workers.dev`.
7. **Turn it on for the site**: in `config.js` (repository root) set `server: 'https://voicedb-ai.yourname.workers.dev'` and commit.

### Optional: daily limit per visitor
Workers & Pages → KV → Create a namespace (e.g. `voicedb-rate`) → in the Worker: Settings → Bindings → Add → KV namespace, variable name `RATE`.
Then add a Text variable `DAILY_LIMIT` (default 200 questions per visitor per day).

### Optional: other sites
Add a Text variable `ALLOWED_ORIGINS`, e.g. `https://mjahansikar.github.io,https://voicedb.example.com`.
`http://localhost` is always allowed for testing.

## Cost
Each question is one short request to Claude Haiku (about 1–2 thousand tokens). See current prices at anthropic.com/pricing.
