export const GOALS = [
  { id: 'more-leads', label: 'Get more leads', icon: '📈', description: 'Capture enquiries and answer them faster.' },
  { id: 'get-found', label: 'Get found online', icon: '🔎', description: 'Show up in Google and in AI answers like ChatGPT.' },
  { id: 'save-time', label: 'Save time', icon: '⏱️', description: 'Automate the busywork eating your week.' },
  { id: 'better-website', label: 'Get a better website', icon: '✨', description: 'A clear, fast site that matches the quality of your work.' },
];

export default function StepGoals({ goals, toggleGoal }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-forest-900 font-black text-2xl">What are you hoping to accomplish?</h2>
        <p className="text-forest-700 mt-1">Pick everything that applies — we&apos;ll recommend services based on this.</p>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        {GOALS.map(g => {
          const active = goals.includes(g.id);
          return (
            <button key={g.id} type="button" onClick={() => toggleGoal(g.id)}
              aria-pressed={active}
              className={`text-left p-5 rounded-2xl border-2 transition-all ${
                active ? 'border-ember-500 bg-ember-50' : 'border-sand-200 bg-white hover:border-forest-300'
              }`}>
              <div className="flex items-center gap-3">
                <span className="text-2xl">{g.icon}</span>
                <span className="font-bold text-forest-900">{g.label}</span>
                {active && <span className="ml-auto text-ember-600 font-bold">✓</span>}
              </div>
              <p className="text-forest-600 text-sm mt-2">{g.description}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
