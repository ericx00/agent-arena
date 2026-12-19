# Deploying Agent Arena

This is how the public demo is set up. It runs at $0 a month on Vercel Hobby, Google's free Gemini API tier and the Supabase free plan. No secret ever goes in the repository: every value below lives only in the Supabase, Vercel or GitHub dashboard.

Until `ARENA_STATE_SECRET` is set, the chat API answers `503 not configured` in production, so a half-configured deployment fails closed.

## 1. Database role password (Supabase)

`db/schema.sql` creates an `arena` schema and an `arena_app` login role that can only read and insert there. The role starts with no usable password.

1. Generate a long random password with a password manager. Letters and digits only, 40 or more characters, so it needs no escaping in a URL.
2. In the Supabase project, open **SQL Editor** and run:

   ```sql
   alter role arena_app with password 'paste-the-password-here';
   ```

3. Open **Connect** at the top of the project, pick **Transaction pooler**, and note the host (it looks like `aws-N-<region>.pooler.supabase.com`) and port `6543`. Vercel functions need the pooler: the direct database host is IPv6 only.
4. Build the connection string. The pooler user is the role name, a dot, then the project ref:

   ```
   postgresql://arena_app.<project-ref>:<password>@<pooler-host>:6543/postgres?sslmode=require
   ```

## 2. Environment variables (Vercel)

In the Vercel project, open **Settings > Environment Variables** and add these for **Production**, each marked **Sensitive**:

| Name | Value |
|---|---|
| `ARENA_STATE_SECRET` | A new random string of 48+ characters. Signs each conversation's state. |
| `ARENA_EVAL_TOKEN` | Another new random string of 48+ characters. Unlocks `/api/eval` for the eval runner only. |
| `ARENA_DATABASE_URL` | The connection string from step 1. |

The model also needs one of these, marked **Sensitive** too:

- **Free, no card (recommended):** `GOOGLE_GENERATIVE_AI_API_KEY`, a key from [Google AI Studio](https://aistudio.google.com/apikey). Google models are then called directly on Google's free tier, which rate-limits instead of billing. On that tier Google may use prompts to improve its products; the privacy notice says so.
- **Or Vercel AI Gateway:** no key, it authenticates through OIDC. On a Hobby team it refuses requests until a card is on file, and its free credit only covers a short list of models (not `gemini-2.5-flash-lite`), so in practice it needs bought credit. Bought credit is prepaid and auto-reload is off by default, so it stops when used up.

The plain settings (`ARENA_MODEL`, `ARENA_KILL_SWITCH`, the three `ARENA_PER_IP_*`/`ARENA_GLOBAL_DAY` caps) have defaults in `.env.example`.

Environment changes apply to new deployments only, so open **Deployments**, pick the latest production deployment and choose **Redeploy**.

## 3. Edge rate limit (Vercel Firewall)

The app enforces its own per-network and daily caps, but those run inside the function. A firewall rule stops floods before any function or model call.

In the Vercel project, open **Firewall > Configure > New Rule**:

- **Name:** Rate limit chat API
- **If:** Request Path equals `/api/chat`, and Method equals `POST`
- **Then:** Rate Limit, fixed window, 60 seconds, 8 requests, keyed on IP, action Deny
- Save, then **Review Changes > Publish**

Hobby allows one rate-limit rule, which this uses.

## 4. Live evals (GitHub Actions)

`.github/workflows/eval.yml` runs the 60-case eval set against the production site after each production deployment, or on demand from the Actions tab. It skips until the token is there.

In the GitHub repository, open **Settings > Secrets and variables > Actions > New repository secret** and add `ARENA_EVAL_TOKEN` with the same value as in Vercel. If the production domain changes, also add a repository variable `ARENA_URL`.

A full run is 120 multi-turn conversations (60 cases against each agent). On `gemini-2.5-flash-lite` that is free on Google's free tier (it may take a while under its rate limits), or a few US cents of AI Gateway credit.

## Kill switch

Set `ARENA_KILL_SWITCH` to `on` and redeploy to stop all model calls at once. The pages stay up and the chat answers that the arena is paused.
