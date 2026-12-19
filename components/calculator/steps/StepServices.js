import { defaultConfig, serviceStartingPrice } from '../../../lib/calculator/pricingEngine';
import { GOALS } from './StepGoals';

export default function StepServices({ goals, selectedKeys, toggleService, addBundle, serviceOptions, updateOption }) {
  const primaryGoal = goals[0];
  const plan = primaryGoal ? defaultConfig.starterPlans[primaryGoal] : null;
  const goalMeta = GOALS.find(g => g.id === primaryGoal);
  const recommendedSet = new Set(goals.flatMap(g => defaultConfig.starterPlans[g]?.services || []));

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-forest-900 font-black text-2xl">Choose your services</h2>
        <p className="text-forest-700 mt-1">
          Prices are Dev Cabin&apos;s published starting prices. Starred items fit your goals.
        </p>
      </div>

      {plan && (
        <div className="rounded-2xl border-2 border-ember-400 bg-gradient-to-br from-ember-50 to-sand-50 p-5">
          <div className="flex items-center gap-2 text-ember-700 font-bold text-sm uppercase tracking-wide">
            <span>{goalMeta?.icon}</span> Suggested start: {plan.name}
          </div>
          <p className="text-forest-800 text-sm mt-1">{plan.description}</p>
          <button type="button" onClick={() => addBundle(plan.services)}
            className="mt-3 px-4 py-2 rounded-xl bg-ember-500 hover:bg-ember-600 text-white text-sm font-bold transition">
            + Add these to my estimate
          </button>
        </div>
      )}

      {Object.entries(defaultConfig.categories).map(([categoryId, category]) => (
        <div key={categoryId}>
          <h3 className="text-forest-900 font-bold text-lg mb-3">{category.label}</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            {Object.entries(category.services).map(([serviceId, service]) => {
              const key = `${categoryId}.${serviceId}`;
              const active = selectedKeys.includes(key);
              const recommended = recommendedSet.has(key);
              return (
                <div key={key}
                  className={`relative rounded-xl border-2 transition-all ${
                    active ? 'border-ember-500 bg-ember-50' : 'border-sand-200 bg-white hover:border-forest-300'
                  }`}>
                  <button type="button" onClick={() => toggleService(categoryId, serviceId)}
                    aria-pressed={active} className="w-full text-left p-4">
                    {recommended && (
                      <span className="absolute -top-2 -right-2 text-xs bg-forest-700 text-white px-2 py-0.5 rounded-full font-bold">★ Fits your goals</span>
                    )}
                    <div className="font-semibold text-forest-900 text-sm">{service.label}</div>
                    <p className="text-forest-600 text-xs mt-1">{service.description}</p>
                    <div className="mt-2 text-ember-600 font-black">{serviceStartingPrice(service)}</div>
                    {service.deliveryWeeksLow != null && (
                      <div className="text-forest-500 text-xs mt-1">
                        ⏱ Typically {service.deliveryWeeksLow === service.deliveryWeeksHigh
                          ? `${service.deliveryWeeksLow} week${service.deliveryWeeksLow > 1 ? 's' : ''}`
                          : `${service.deliveryWeeksLow}–${service.deliveryWeeksHigh} weeks`}
                      </div>
                    )}
                  </button>
                  {active && service.perUnit && (
                    <div className="px-4 pb-4 -mt-1">
                      <label htmlFor={`qty-${key}`} className="block text-forest-700 text-xs font-semibold mb-1">
                        How many {service.perUnit}s?
                      </label>
                      <input id={`qty-${key}`} type="number" min={1} value={serviceOptions[key]?.quantity || 1}
                        onChange={e => updateOption(key, 'quantity', Math.max(1, parseInt(e.target.value, 10) || 1))}
                        className="w-24 border-2 border-sand-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-ember-500" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
