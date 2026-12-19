/**
 * /api/calculator-lead
 *
 * POST { lead: { name, email, business, phone? }, businessType, businessSize, goals, items, utms }
 *
 * Emails a project-calculator lead to NOTIFY_EMAIL. The estimate is recomputed
 * here from the selected items, so the email shows real catalog prices rather
 * than whatever the browser sent.
 */
import { Resend } from 'resend';
import { withProtection } from '../../lib/rateLimit';
import { computeQuote, formatPrice } from '../../lib/calculator/pricingEngine';

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.RESEND_FROM_EMAIL || 'CabinMind <info@devcabin.tech>';
const NOTIFY = process.env.NOTIFY_EMAIL || 'jameson@devcabin.tech';
const MAX_ITEMS = 20;

const escape = (value) => String(value ?? '')
  .slice(0, 500)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const row = (label, value) => value
  ? `<tr><td style="color:#64748b;padding:4px 12px 4px 0;vertical-align:top">${label}</td><td style="padding:4px 0">${value}</td></tr>`
  : '';

export default withProtection('calculator-lead', async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const { lead = {}, businessType, businessSize, goals = [], items = [], utms = {} } = req.body || {};
  const email = String(lead.email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !String(lead.name || '').trim() || !String(lead.business || '').trim()) {
    return res.status(400).json({ error: 'Name, business and a valid email are required' });
  }
  if (!Array.isArray(items) || items.length === 0 || items.length > MAX_ITEMS) {
    return res.status(400).json({ error: 'Select between 1 and 20 services' });
  }

  let quote;
  try {
    quote = computeQuote(items.map(({ categoryId, serviceId, quantity }) => ({ categoryId, serviceId, quantity })));
  } catch {
    return res.status(400).json({ error: 'Unknown service in estimate' });
  }

  const lineRows = quote.lineItems.map(li => {
    const price = li.hourlyRate != null
      ? `$${li.hourlyRate}/hour, needs scoping`
      : [formatPrice(li.oneTime), li.monthly && `${formatPrice(li.monthly)}/mo`].filter(Boolean).join(' + ');
    const qty = li.perUnit && li.quantity > 1 ? ` × ${li.quantity} ${li.perUnit}s` : '';
    return row(escape(li.label + qty), escape(price));
  }).join('');

  const totals = [
    quote.oneTime && `One-time: ${formatPrice(quote.oneTime)}`,
    quote.monthly && `Monthly: ${formatPrice(quote.monthly)}/mo${quote.minimumMonths ? ` (${quote.minimumMonths}-month minimum)` : ''}`,
  ].filter(Boolean).join(' · ');

  const utmText = Object.entries(utms || {}).slice(0, 10).map(([k, v]) => `${k}=${v}`).join(', ');

  const html = `
<div style="font-family:-apple-system,Segoe UI,sans-serif;color:#1b1917;max-width:560px">
  <h2 style="margin:0 0 4px">New calculator lead: ${escape(lead.business)}</h2>
  <p style="margin:0 0 16px;color:#64748b">${escape(totals) || 'Scoping needed'}</p>
  <table cellpadding="0" cellspacing="0" style="font-size:14px;margin-bottom:16px">
    ${row('Name', escape(lead.name))}
    ${row('Email', `<a href="mailto:${escape(email)}">${escape(email)}</a>`)}
    ${row('Phone', escape(lead.phone))}
    ${row('Business type', escape(businessType))}
    ${row('Size', escape(businessSize))}
    ${row('Goals', escape(Array.isArray(goals) ? goals.join(', ') : ''))}
    ${row('UTMs', escape(utmText))}
  </table>
  <h3 style="margin:0 0 8px;font-size:15px">Selected services</h3>
  <table cellpadding="0" cellspacing="0" style="font-size:14px">${lineRows}</table>
</div>`;

  try {
    const { error } = await resend.emails.send({
      from: FROM,
      to: NOTIFY,
      reply_to: email,
      subject: `🧮 Calculator lead: ${String(lead.business).slice(0, 80)}${totals ? ` — ${totals}` : ''}`,
      html,
    });
    if (error) throw new Error(error.message);
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('[calculator-lead]', err.message);
    return res.status(502).json({ error: 'Lead email failed' });
  }
});
