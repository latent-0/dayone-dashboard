// Manual lead statuses, set from the dashboard. Stored apart from the Google Sheets, which stay read-only.
import { createHash } from 'node:crypto';
import { updateJson, readJsonStrict } from './store.js';
import { HttpError } from './growth.js';

const NAME = 'lead-status';
export const STATUSES = ['pursuing', 'hot', 'warm', 'qualified', 'bant', 'appointment', 'not_qualified', 'not_interested', 'junk'];

// Row numbers shift when someone deletes or sorts sheet rows, so a status is tied to the submission itself.
export function leadKey(l) {
  const parts = [l.site, l.email, l.ts];
  if (!l.email || !l.ts) parts.push(l.name, l.fullMessage);
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 24);
}

// Adds the saved statuses to a getLeads() result without touching its cached copy.
export async function withStatuses(data) {
  let marks = {}, statusError = null;
  try { marks = (await readJsonStrict(NAME)).data?.marks || {}; } catch (e) { console.error('lead status read failed:', e.message); statusError = 'Saved statuses could not be loaded'; }
  return {
    ...data, statusError,
    leads: data.leads.map((l) => { const key = leadKey(l); return { ...l, key, status: marks[key]?.status || null, statusAt: marks[key]?.at || null }; }),
  };
}

export async function saveStatus(body) {
  const { key, status } = body && typeof body === 'object' ? body : {};
  if (!/^[a-f0-9]{24}$/.test(key || '')) throw new HttpError(400, 'Bad lead key');
  if (status !== null && !STATUSES.includes(status)) throw new HttpError(400, 'Unknown status');
  const at = new Date().toISOString();
  try {
    await updateJson(NAME, (d) => {
      const marks = { ...d.marks };
      if (status) marks[key] = { status, at }; else delete marks[key];
      return { ...d, marks };
    });
  } catch (e) {
    console.error('lead status save failed:', e.message);
    throw new HttpError(500, 'Could not save the status');
  }
  return { key, status, statusAt: status ? at : null };
}
