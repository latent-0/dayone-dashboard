# Dayone Command Centre

Admin dashboard for **Day One Technologies** (day1tech.com) and **Dayone Venture Partners** (dayoneventurepartners.com).

- **Live leads**: every tab of both Google Sheets is fetched server-side (cached 30 s, UI polls every 60 s). Rows are normalised, scored 0–100, and test submissions / cold solicitations are auto-flagged and excluded from the numbers (toggle "Show junk & filtered" to see them). Each lead can be given a status by hand (Pursuing, Hot, Warm, Qualified, BANT, Appointment, Not qualified, Not interested, Junk); it overrides the automatic score and is saved in `lead-status.json` (Vercel Blob in production, `data/` locally), never in the sheets.
- **Search & AI visibility**: both sites are audited live for SEO, AEO, GEO, performance and security, with ranked fixes. Audits re-run every 6 h and score history is stored in `data/history.json`.
- **Growth tracker**: results and plan for each company. Inbound funnel and region mix are read live from the sheets; outbound, posts and briefings are logged weekly (they have no automatic source); monthly targets and a 90-day checklist are saved (Vercel Blob in production, `data/` locally). Add a `Status` column (New, Contacted, Briefing, Diagnostic, Mandate, Lost) to a lead sheet to see pipeline stage.
- **Email campaigns**: outreach sent from a Gmail / Workspace mailbox (e.g. Kim's): emails and follow-ups sent, reply rate, positive / not-interested replies, bounces, auto-replies, follow-ups due and time to reply, per campaign and per recipient with an "Open in Gmail" link. A read-only Apps Script in the mailbox (`apps-script/campaigns.gs`, setup steps at the top) publishes the stats; set `CAMPAIGN_FEEDS` to its URL. Campaigns are Gmail labels under `Campaign/`, otherwise subject lines. Opens and clicks are not available from Gmail.
- **Insights**: lead-quality funnel, demand breakdowns, sheet data-quality issues, playbook.

## Run

```bash
npm start            # http://localhost:3000   (Node 20+, zero dependencies)
```

| Env var | Purpose |
| --- | --- |
| `SHEET_ID_TECH`, `SHEET_ID_VENTURES` | Google Sheet IDs for the two lead sheets. **Required.** Copy `.env.example` to `.env` locally. |
| `PORT` | Port (default 3000) |
| `DASH_PASSWORD` | If set, the whole dashboard requires this password (HTTP Basic). **Set this before deploying.** |
| `DASH_USERNAME` | Optional: also require this username (case-insensitive). |
| `CAMPAIGN_FEEDS` | Apps Script feed URL(s) for the Email campaigns view, each with `?key=`; comma-separated for several mailboxes. Treat as a secret. |
| `PSI_API_KEY` | Free Google PageSpeed API key; adds Lighthouse scores + LCP/CLS/TBT to the Websites view. |

## Configure

`lib/config.js` holds the tab gids; the sheet IDs come from env vars. Add a tab = add one line. Sheets must be shared as "Anyone with the link: Viewer".

## Notes

- Performance numbers (TTFB, HTML weight, compression) are measured from the machine running this server, not from real users.
- Real-user traffic (visitors, sources, conversions) is not included; that needs Google Search Console / GA4 access.
- Needs a long-running Node host (Render, Railway, Fly, a VPS). It is not a static site.
