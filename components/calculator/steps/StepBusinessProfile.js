const BUSINESS_TYPES = [
  { id: 'retail', label: 'Retail / E-commerce', icon: '🛍️' },
  { id: 'restaurant', label: 'Restaurant / Food Service', icon: '🍽️' },
  { id: 'professional-services', label: 'Professional Services', icon: '💼' },
  { id: 'healthcare', label: 'Healthcare / Wellness', icon: '🩺' },
  { id: 'home-services', label: 'Home / Trade Services', icon: '🔧' },
  { id: 'nonprofit', label: 'Nonprofit', icon: '🤝' },
  { id: 'other', label: 'Other', icon: '✨' },
];

const BUSINESS_SIZES = [
  { id: 'solo', label: 'Solo / 1–2 people' },
  { id: 'small', label: 'Small team (3–10)' },
  { id: 'growing', label: 'Growing (11–50)' },
  { id: 'established', label: 'Established (50+)' },
];

export default function StepBusinessProfile({ businessType, setBusinessType, businessSize, setBusinessSize }) {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-forest-900 font-black text-2xl">Tell us about your business</h2>
        <p className="text-forest-700 mt-1">This helps us tailor recommendations to what actually works for businesses like yours.</p>
      </div>

      <div>
        <label className="block text-forest-800 font-semibold text-sm mb-3">What type of business are you?</label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {BUSINESS_TYPES.map(t => (
            <button key={t.id} type="button" onClick={() => setBusinessType(t.id)}
              aria-pressed={businessType === t.id}
              className={`text-left px-4 py-3 rounded-xl border-2 transition-all ${
                businessType === t.id ? 'border-ember-500 bg-ember-50' : 'border-sand-200 bg-white hover:border-forest-300'
              }`}>
              <span className="text-xl">{t.icon}</span>
              <div className="text-sm font-semibold text-forest-900 mt-1">{t.label}</div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-forest-800 font-semibold text-sm mb-3">How big is your team?</label>
        <div className="grid grid-cols-2 gap-3">
          {BUSINESS_SIZES.map(s => (
            <button key={s.id} type="button" onClick={() => setBusinessSize(s.id)}
              aria-pressed={businessSize === s.id}
              className={`px-4 py-3 rounded-xl border-2 text-sm font-semibold transition-all ${
                businessSize === s.id ? 'border-ember-500 bg-ember-50 text-forest-900' : 'border-sand-200 bg-white text-forest-700 hover:border-forest-300'
              }`}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export { BUSINESS_TYPES, BUSINESS_SIZES };
