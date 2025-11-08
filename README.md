# Outreach Assistant (Static)

Fast, compliant assistant to plan, personalize, and track 100 LinkedIn HR/MNC connection requests. No automation; you operate LinkedIn manually while this app gives you one-click notes, tracking, and import/export.

## Live

- Production: https://agentic-79e255b6.vercel.app

## Features

- Target tracking bar toward 100 requests
- Contact list with statuses: Not contacted, Requested, Accepted, Skipped
- One-click "Copy note" with smart variable substitution
- Editable templates with variables: `{firstName}`, `{company}`, `{role}`, `{yourRole}`, `{mutualContext}`
- Quick links to common LinkedIn HR/TA searches
- Bulk add contacts (paste lines: `Name | Company | Role | URL`)
- JSON/CSV import & export
- LocalStorage persistence

## Usage

1. Open the app and set your target (default 100).
2. Use Quick Search links to open LinkedIn people search in new tabs.
3. For each relevant profile:
   - Click Add, paste Name/Company/Role/URL
   - Click Copy note to copy a personalized connection note
   - Switch to LinkedIn and paste the note in the connection dialog
   - Status updates automatically to Requested
4. Update status to Accepted or Skipped as you progress.

Note: This tool does not automate LinkedIn actions and should be used in line with LinkedIn Terms of Service.

## Local Development

This is a static site—no build step required.

- Serve locally with any static server, e.g.:

```bash
python3 -m http.server 5173
# open http://localhost:5173
```

Or open `index.html` directly in a modern browser.

## Deploy (Vercel)

Assumes Vercel CLI is authenticated in your environment.

```bash
vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-79e255b6
```

After a few seconds, verify:

```bash
curl https://agentic-79e255b6.vercel.app
```

## Project Structure

```
/ (static root)
  index.html
  styles.css
  app.js
  vercel.json
```

## License

MIT
