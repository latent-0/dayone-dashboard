// Called by Vercel Cron (see vercel.json). Runs a fresh audit so history keeps growing even when nobody opens the dashboard.
import { dailyJourney } from '../lib/journey.js';
import { getAudits } from '../lib/audit.js';

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: 'unauthorized' });
  const [audit, sync] = await Promise.allSettled([getAudits(true), dailyJourney()]);
  if (audit.status !== 'fulfilled' || sync.status !== 'fulfilled')
    return res.status(502).json({ok:false, audit:audit.status, journey:sync.status});
  const d = audit.value;
  res.status(200).json({ ok: true, journey:sync.value, scores: Object.fromEntries(Object.entries(d.sites).map(([k, s]) => [k, s.scores?.overall ?? null])) });
}
