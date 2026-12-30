import { parseCsv } from './csv.js';
import { readJson, writeJson } from './store.js';

const columns = {
  timestamp: 'timestamp',
  'email address': 'email',
  'industry:': 'industry',
  'current focus': 'focus / problem',
  'what are you currently working on': 'currently working on',
  'are you looking to build': 'goal',
  'what is your budget': 'budget',
  'when do you expect to start': 'start',
  'when do you need': 'deliver',
  'investment status': 'funding',
  'which engagement model': 'engagement',
  'is there anything else': 'additional notes',
  'phone number': 'phone',
  status: 'status',
};

export function journeyRows(text) {
  const [header, ...rows] = parseCsv(text);
  const keys = (header || []).map(h => columns[Object.keys(columns).find(prefix =>
    h.trim().toLowerCase().startsWith(prefix))]);
  if (!keys.includes('timestamp') || !keys.includes('email') || !keys.includes('focus / problem'))
    throw new Error('Unexpected Journey form headers');
  const seen = new Set();
  const out = [];
  for (const row of rows) {
    const raw = {source: 'Journey form'};
    keys.forEach((key, i) => { if (key) raw[key] = (row[i] || '').trim(); });
    if (!raw.email && !raw['focus / problem']) continue;
    // Form Responses 1 exports US dates in the spreadsheet's Asia/Kolkata timezone.
    const m = raw.timestamp.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}) (\d{1,2}):(\d{2}):(\d{2})$/);
    if (!m) throw new Error('Unexpected Journey form timestamp');
    raw.timestamp = new Date(Date.UTC(+m[3], +m[1]-1, +m[2], +m[4], +m[5]-330, +m[6])).toISOString();
    raw.message = [raw['focus / problem'], raw['additional notes']].filter(Boolean).join('\n\n');
    const id = JSON.stringify(raw);
    if (!seen.has(id)) out.push(raw);
    seen.add(id);
  }
  return out;
}

export async function readJourney() {
  const id = process.env.SHEET_ID_JOURNEY;
  if (!id) throw new Error('Journey source not configured');
  const r = await fetch('https://docs.google.com/spreadsheets/d/' + id + '/export?format=csv&gid=838910883',
    {signal: AbortSignal.timeout(20000), cache: 'no-store'});
  if (!r.ok) throw new Error('Journey form HTTP ' + r.status);
  return journeyRows(await r.text());
}

export async function dailyJourney() {
  if (!process.env.SHEET_ID_JOURNEY) return {configured:false};
  const rows = await readJourney();
  const fetchedAt = new Date().toISOString();
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new Error('Private storage unavailable');
  await writeJson('journey-latest', {rows, fetchedAt});
  return {configured:true, count:rows.length, fetchedAt};
}

export async function journeySource() {
  try { return { rows: await readJourney() }; }
  catch (err) {
    const backup = process.env.BLOB_READ_WRITE_TOKEN && await readJson('journey-latest', null);
    if (!backup?.rows) throw err;
    return { rows:backup.rows, error:'Using daily snapshot from ' + backup.fetchedAt };
  }
}
