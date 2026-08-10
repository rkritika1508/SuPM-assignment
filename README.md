# Claim Confidence — Deployable Demo

A working prototype of the "claim confidence" fix: labels each factual claim in an
AI response as Verified (live source directly confirms it), Fetched-but-unconfirmed
(a source was found but doesn't precisely confirm this detail), or From memory
(no live check performed).

## What's in this folder

- `index.html` — the frontend UI (chat interface with a Claim Confidence toggle)
- `api/ask.js` — a Vercel serverless function that calls the Claude API server-side,
  keeping your API key hidden from the browser
- `package.json` — minimal config so Vercel recognizes this as a Node project

## Deploy to Vercel (takes ~5 minutes)

1. **Have your OpenAI API key ready**
   `api/ask.js` calls OpenAI's Responses API (`/v1/responses`) with the
   `web_search_preview` tool, using model `gpt-4.1`. If your key has access to
   a different model, edit the `model` field in `api/ask.js` accordingly.
   Never paste the key directly into the code or commit it to GitHub — it goes
   into Vercel's environment variables only (step 4).

2. **Push this folder to a GitHub repo**
   ```
   cd claim-confidence-app
   git init
   git add .
   git commit -m "claim confidence demo"
   git remote add origin <your-empty-github-repo-url>
   git push -u origin main
   ```

3. **Import into Vercel**
   - Go to https://vercel.com/new
   - Import the GitHub repo you just pushed
   - Framework preset: "Other" (no build step needed)

4. **Add your API key as an environment variable**
   - In the Vercel project → Settings → Environment Variables
   - Add: `OPENAI_API_KEY` = `<your OpenAI key>`
   - Redeploy after adding it (Vercel doesn't auto-pick up env vars on an existing deploy)

5. **Done** — Vercel gives you a live URL (e.g. `your-project.vercel.app`).
   Open it, toggle "Claim Confidence" on, and ask a factual question.

## Notes / honest limitations for your writeup

- The model self-reports its own verification status — there's no independent
  second system cross-checking it. A production version would want a separate
  verification pass rather than trusting the same model to grade its own claims.
- JSON parsing can occasionally fail if the model doesn't follow the requested
  format exactly; there's a raw-text fallback in that case.
- This demonstrates the *mechanism* of the fix, not a literal patch to ChatGPT —
  frame it in your writeup as "prototype of the verification-labeling layer,
  built to demonstrate what this would look like as a shipped feature."
