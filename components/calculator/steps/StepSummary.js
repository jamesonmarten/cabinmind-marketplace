import { useState } from 'react';
import { downloadQuotePdf } from '../quotePdf';
import { defaultConfig, formatPrice } from '../../../lib/calculator/pricingEngine';

const { contactUrl, pricingUrl } = defaultConfig.meta;

function linePrice(li) {
  if (li.hourlyRate != null) return `$${li.hourlyRate}/hour`;
  return [formatPrice(li.oneTime), li.monthly && `${formatPrice(li.monthly)}/mo`].filter(Boolean).join(' + ');
}

export default function StepSummary({ quote, items, businessType, businessSize, goals, utms, lead, setLead, revealed, setRevealed }) {
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const canSubmit = lead.name.trim() && lead.email.trim().includes('@') && lead.business.trim();

  async function handleReveal(e) {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setSubmitError('');

    try {
      const res = await fetch('/api/calculator-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lead, businessType, businessSize, goals, utms,
          items: items.map(({ categoryId, serviceId, quantity }) => ({ categoryId, serviceId, quantity })),
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
    } catch {
      // Never block the estimate on a delivery hiccup; say so plainly instead.
      setSubmitError(`We couldn't send your details to Dev Cabin. Email info@devcabin.tech if you'd like a follow-up.`);
    }

    setRevealed(true);
    setSubmitting(false);
  }

  if (!revealed) {
    return (
      <div className="max-w-lg mx-auto text-center space-y-6">
        <div>
          <h2 className="text-forest-900 font-black text-2xl">Your estimate is ready</h2>
          <p className="text-forest-700 mt-1">Enter your details to see the itemized breakdown and download a PDF. Jameson will follow up personally.</p>
        </div>

        <div className="rounded-2xl border-2 border-dashed border-forest-300 bg-sand-50 p-6 blur-[3px] select-none pointer-events-none" aria-hidden="true">
          <div className="text-forest-900 font-black text-3xl">$X,XXX</div>
          <div className="text-forest-600 text-sm mt-1">{quote.lineItems.length} services selected</div>
        </div>

        <form onSubmit={handleReveal} className="text-left space-y-3">
          <div>
            <label htmlFor="calc-lead-name" className="block text-forest-800 text-sm font-semibold mb-1">Full name *</label>
            <input id="calc-lead-name" required autoComplete="name" value={lead.name} onChange={e => setLead(l => ({ ...l, name: e.target.value }))}
              className="w-full border-2 border-sand-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-ember-500" />
          </div>
          <div>
            <label htmlFor="calc-lead-email" className="block text-forest-800 text-sm font-semibold mb-1">Email *</label>
            <input id="calc-lead-email" required type="email" autoComplete="email" value={lead.email} onChange={e => setLead(l => ({ ...l, email: e.target.value }))}
              className="w-full border-2 border-sand-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-ember-500" />
          </div>
          <div>
            <label htmlFor="calc-lead-business" className="block text-forest-800 text-sm font-semibold mb-1">Business name *</label>
            <input id="calc-lead-business" required autoComplete="organization" value={lead.business} onChange={e => setLead(l => ({ ...l, business: e.target.value }))}
              className="w-full border-2 border-sand-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-ember-500" />
          </div>
          <div>
            <label htmlFor="calc-lead-phone" className="block text-forest-800 text-sm font-semibold mb-1">Phone (optional)</label>
            <input id="calc-lead-phone" type="tel" autoComplete="tel" value={lead.phone} onChange={e => setLead(l => ({ ...l, phone: e.target.value }))}
              className="w-full border-2 border-sand-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-ember-500" />
          </div>
          <button type="submit" disabled={!canSubmit || submitting}
            className="w-full py-3 rounded-xl bg-ember-500 hover:bg-ember-600 disabled:opacity-40 text-white font-bold transition">
            {submitting ? 'Sending…' : 'Show My Estimate'}
          </button>
          <p className="text-forest-500 text-xs">
            Your details are emailed to Dev Cabin so we can follow up. See the{' '}
            <a href="https://devcabin.tech/privacy" target="_blank" rel="noopener noreferrer" className="underline">privacy policy</a>.
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-forest-900 font-black text-2xl">Your Dev Cabin estimate</h2>
        <p className="text-forest-700 mt-1">
          Based on <a href={pricingUrl} target="_blank" rel="noopener noreferrer" className="underline">published starting prices</a>.
          Your final scope and fixed price are agreed in writing before any work starts.
        </p>
      </div>

      {submitError && <p className="rounded-xl bg-ember-50 border border-ember-300 text-ember-800 text-sm p-3">{submitError}</p>}

      <div className="rounded-xl border border-sand-200 overflow-hidden">
        {quote.lineItems.map(li => (
          <div key={li.key} className="p-4 border-b border-sand-100 last:border-0 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-semibold text-forest-900 text-sm">
                {li.label}{li.perUnit && li.quantity > 1 ? ` × ${li.quantity}` : ''}
              </div>
              <div className="text-forest-500 text-xs">{li.description}</div>
            </div>
            <div className="text-right text-forest-900 font-bold text-sm">{linePrice(li)}</div>
          </div>
        ))}
      </div>

      <div className="rounded-xl bg-forest-800 text-white p-5 space-y-2">
        {quote.oneTime && (
          <div className="flex justify-between"><span>One-time</span><span className="font-black">{formatPrice(quote.oneTime)}</span></div>
        )}
        {quote.monthly && (
          <div className="flex justify-between">
            <span>Monthly{quote.minimumMonths ? ` (${quote.minimumMonths}-month minimum)` : ''}</span>
            <span className="font-black">{formatPrice(quote.monthly)}/mo</span>
          </div>
        )}
        {quote.scopedItems.length > 0 && (
          <p className="text-sand-200 text-sm pt-2 border-t border-forest-600">
            Hourly CRM work is estimated after a short scoping call.
          </p>
        )}
        <p className="text-sand-300 text-xs pt-2 border-t border-forest-600">
          Third-party costs such as hosting, software licenses, AWS usage and ad spend are billed separately to your accounts.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <a href={contactUrl} target="_blank" rel="noopener noreferrer"
          className="px-6 py-3 rounded-xl bg-ember-500 hover:bg-ember-600 text-white font-bold text-sm transition">
          Book a call with Jameson →
        </a>
        <button onClick={() => downloadQuotePdf(quote, lead)}
          className="px-6 py-3 rounded-xl border-2 border-forest-700 text-forest-800 font-bold text-sm hover:bg-forest-50 transition">
          ⬇ Download PDF estimate
        </button>
      </div>
    </div>
  );
}
