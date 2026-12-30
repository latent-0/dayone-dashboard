import { saveStatus } from '../lib/lead-status.js';
import { HttpError } from '../lib/growth.js';

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('allow', 'POST'); return res.status(405).json({ error: 'Method not allowed' }); }
  // Same-origin only: the dashboard sends JSON, which a cross-site form cannot.
  if (!/application\/json/i.test(req.headers['content-type'] || '')) return res.status(415).json({ error: 'Send JSON' });
  try {
    return res.status(200).json(await saveStatus(req.body));
  } catch (e) {
    return res.status(e instanceof HttpError ? e.status : 500).json({ error: e.message });
  }
}
