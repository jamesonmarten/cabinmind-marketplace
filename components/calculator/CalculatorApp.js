import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { computeQuote } from '../../lib/calculator/pricingEngine';
import StepBusinessProfile from './steps/StepBusinessProfile';
import StepGoals from './steps/StepGoals';
import StepServices from './steps/StepServices';
import StepSummary from './steps/StepSummary';
import TotalBar from './TotalBar';

const STEPS = ['Business', 'Goals', 'Services', 'Quote'];
const QUOTE_STEP = STEPS.length - 1;
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid'];

export default function CalculatorApp() {
  const router = useRouter();

  const [step, setStep] = useState(0);
  const [businessType, setBusinessType] = useState('');
  const [businessSize, setBusinessSize] = useState('');
  const [goals, setGoals] = useState([]);
  const [selectedKeys, setSelectedKeys] = useState([]);
  const [serviceOptions, setServiceOptions] = useState({});
  const [lead, setLead] = useState({ name: '', email: '', business: '', phone: '' });
  const [revealed, setRevealed] = useState(false);
  const [utms, setUtms] = useState({});

  // Capture UTM/click-id params on load — kept in memory only (no localStorage)
  useEffect(() => {
    if (!router.isReady) return;
    const captured = {};
    UTM_KEYS.forEach(k => { if (router.query[k]) captured[k] = router.query[k]; });
    setUtms(captured);
  }, [router.isReady, router.query]);

  const toggleGoal = (id) => setGoals(g => g.includes(id) ? g.filter(x => x !== id) : [...g, id]);

  const toggleService = (categoryId, serviceId) => {
    const key = `${categoryId}.${serviceId}`;
    setSelectedKeys(keys => keys.includes(key) ? keys.filter(k => k !== key) : [...keys, key]);
    setServiceOptions(o => o[key] ? o : { ...o, [key]: { quantity: 1 } });
  };

  const addBundle = (keys) => {
    setSelectedKeys(existing => [...new Set([...existing, ...keys])]);
    setServiceOptions(o => {
      const next = { ...o };
      keys.forEach(k => { if (!next[k]) next[k] = { quantity: 1 }; });
      return next;
    });
  };

  const updateOption = (key, field, value) => {
    setServiceOptions(o => ({ ...o, [key]: { ...o[key], [field]: value } }));
  };

  const items = useMemo(() => selectedKeys.map(key => {
    const [categoryId, serviceId] = key.split('.');
    const opts = serviceOptions[key] || {};
    return { categoryId, serviceId, ...opts };
  }), [selectedKeys, serviceOptions]);

  const quote = useMemo(() => computeQuote(items), [items]);

  const canAdvance = [
    !!businessType && !!businessSize,
    goals.length > 0,
    selectedKeys.length > 0,
    false, // The quote step has its own gated CTA; TotalBar is hidden there
  ][step];

  const goNext = () => setStep(s => Math.min(STEPS.length - 1, s + 1));
  const goBack = () => setStep(s => Math.max(0, s - 1));

  return (
    <div className="min-h-screen bg-sand-50">
      {/* Progress header */}
      <div className="bg-forest-900 pt-8 pb-6">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <h1 className="text-white font-black text-2xl sm:text-3xl">Dev Cabin Project Cost Calculator</h1>
          <p className="text-sand-200 text-sm mt-1">Pewaukee, WI · Published starting prices, no surprises</p>
          <div className="flex gap-1.5 mt-5">
            {STEPS.map((s, i) => (
              <div key={s} className={`flex-1 h-1.5 rounded-full ${i <= step ? 'bg-ember-500' : 'bg-forest-700'}`} />
            ))}
          </div>
          <div className="flex justify-between text-sand-300 text-xs mt-1.5">
            {STEPS.map((s, i) => <span key={s} className={i === step ? 'text-white font-semibold' : ''}>{s}</span>)}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 pb-28 lg:pb-8 flex gap-8 items-start">
        <div className="flex-1 min-w-0 bg-white rounded-2xl border border-sand-200 p-6 sm:p-8">
          {step === 0 && <StepBusinessProfile businessType={businessType} setBusinessType={setBusinessType} businessSize={businessSize} setBusinessSize={setBusinessSize} />}
          {step === 1 && <StepGoals goals={goals} toggleGoal={toggleGoal} />}
          {step === 2 && <StepServices goals={goals} selectedKeys={selectedKeys} toggleService={toggleService} addBundle={addBundle} serviceOptions={serviceOptions} updateOption={updateOption} />}
          {step === QUOTE_STEP && (
            <StepSummary
              quote={quote} items={items} businessType={businessType} businessSize={businessSize} goals={goals} utms={utms}
              lead={lead} setLead={setLead} revealed={revealed} setRevealed={setRevealed}
            />
          )}
        </div>

        {step < QUOTE_STEP && (
          <TotalBar quote={quote} step={step} onNext={goNext} onBack={goBack} canAdvance={canAdvance} nextLabel={step === QUOTE_STEP - 1 ? 'See My Estimate' : 'Continue'} />
        )}
        {step === QUOTE_STEP && (
          <div className="hidden lg:block w-72 flex-shrink-0">
            <div className="sticky top-24">
              <button onClick={goBack} className="w-full py-2 rounded-xl border border-forest-300 text-forest-700 text-sm font-medium hover:bg-forest-50 transition">
                ← Back to Services
              </button>
            </div>
          </div>
        )}
      </div>

      {step === QUOTE_STEP && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-sand-200 px-4 py-3">
          <button onClick={goBack} className="w-full py-2.5 rounded-xl border border-forest-300 text-forest-700 text-sm font-semibold">
            ← Back to Services
          </button>
        </div>
      )}
    </div>
  );
}
