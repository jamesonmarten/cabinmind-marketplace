/**
 * components/calculator/TotalBar.js
 * Live running total — sticky sidebar on desktop, fixed bottom bar on mobile.
 */
import { formatPrice } from '../../lib/calculator/pricingEngine';

export default function TotalBar({ quote, step, onNext, onBack, canAdvance, nextLabel }) {
  const body = (
    <>
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-sand-200 text-xs uppercase tracking-wide font-semibold">One-Time</span>
        <span className="text-white font-black text-lg">{formatPrice(quote.oneTime) || '$0'}</span>
      </div>
      {quote.monthly && (
        <div className="flex items-baseline justify-between gap-4 mt-1">
          <span className="text-sand-200 text-xs uppercase tracking-wide font-semibold">Monthly</span>
          <span className="text-white font-black text-lg">{formatPrice(quote.monthly)}<span className="text-xs font-normal">/mo</span></span>
        </div>
      )}
      {quote.scopedItems.length > 0 && (
        <p className="text-sand-200 text-xs mt-2">+ hourly CRM work, estimated on a call</p>
      )}
    </>
  );

  return (
    <>
      {/* Desktop sticky sidebar */}
      <aside className="hidden lg:block w-72 flex-shrink-0">
        <div className="sticky top-24 bg-forest-800 border border-forest-600 rounded-2xl p-5 shadow-lg">
          {body}
          <div className="flex flex-col gap-2 mt-5">
            {step > 0 && (
              <button onClick={onBack} className="w-full py-2 rounded-xl border border-forest-500 text-sand-100 text-sm font-medium hover:bg-forest-700 transition">Back</button>
            )}
            <button onClick={onNext} disabled={!canAdvance}
              className="w-full py-2.5 rounded-xl bg-ember-500 hover:bg-ember-600 disabled:opacity-40 text-white text-sm font-bold transition">
              {nextLabel}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile fixed bottom bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-forest-800 border-t border-forest-600 px-4 py-3 flex items-center gap-3">
        <div className="flex-1 min-w-0">{body}</div>
        <div className="flex gap-2 flex-shrink-0">
          {step > 0 && (
            <button onClick={onBack} className="px-3 py-2 rounded-xl border border-forest-500 text-sand-100 text-xs font-medium">Back</button>
          )}
          <button onClick={onNext} disabled={!canAdvance}
            className="px-4 py-2 rounded-xl bg-ember-500 disabled:opacity-40 text-white text-xs font-bold">
            {nextLabel}
          </button>
        </div>
      </div>
    </>
  );
}
