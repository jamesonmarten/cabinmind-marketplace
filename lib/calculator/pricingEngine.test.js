/**
 * lib/calculator/pricingEngine.test.js
 * Run with: npm test
 */
const {
  computeLineItem,
  computeQuote,
  formatPrice,
  serviceStartingPrice,
  defaultConfig,
} = require('./pricingEngine');

// Published starting prices on https://devcabin.tech/pricing. Update both
// together; a mismatch here means the calculator would quote a wrong price.
const PUBLISHED = {
  'websites.one-page-launch': '$2,000',
  'websites.core-website': 'From $6,800',
  'websites.growth-website': 'From $11,200',
  'seo-aio.baseline-audit': '$775',
  'seo-aio.retainer': '$1,000/mo',
  'ai-automation.automation-starter': 'From $1,000 per workflow',
  'ai-automation.ai-agent': 'From $5,000',
  'crm.workflow-audit': '$500',
  'crm.automation-integration': '$125/hour',
  'aws-cloud.architecture-review': '$1,000',
  'aws-cloud.cloud-build': 'From $4,000',
  'add-ons.ad-account-review': '$500',
  'add-ons.ad-account-setup': 'From $1,500',
};

describe('catalog', () => {
  const offered = Object.entries(defaultConfig.categories).flatMap(([categoryId, category]) =>
    Object.keys(category.services).map(serviceId => `${categoryId}.${serviceId}`));

  test('offers exactly the published services at the published prices', () => {
    expect(offered.sort()).toEqual(Object.keys(PUBLISHED).sort());
    for (const key of offered) {
      const [categoryId, serviceId] = key.split('.');
      expect([key, serviceStartingPrice(defaultConfig.categories[categoryId].services[serviceId])])
        .toEqual([key, PUBLISHED[key]]);
    }
  });

  test('starter plans only reference real services', () => {
    for (const plan of Object.values(defaultConfig.starterPlans)) {
      for (const key of plan.services) expect(offered).toContain(key);
    }
  });
});

describe('computeQuote', () => {
  test('sums one-time prices without discounts', () => {
    const quote = computeQuote([
      { categoryId: 'websites', serviceId: 'one-page-launch' },
      { categoryId: 'crm', serviceId: 'workflow-audit' },
      { categoryId: 'seo-aio', serviceId: 'baseline-audit' },
    ]);
    expect(quote.oneTime).toEqual({ amount: 3275, from: false });
    expect(formatPrice(quote.oneTime)).toBe('$3,275');
  });

  test('a total that includes a starting price is shown as "From"', () => {
    const quote = computeQuote([
      { categoryId: 'websites', serviceId: 'core-website' },
      { categoryId: 'crm', serviceId: 'workflow-audit' },
    ]);
    expect(formatPrice(quote.oneTime)).toBe('From $7,300');
  });

  test('per-workflow automation scales with quantity', () => {
    const item = computeLineItem('ai-automation', 'automation-starter', { quantity: 3 });
    expect(item.oneTime).toEqual({ amount: 3000, from: true });
  });

  test('monthly retainer is kept separate and carries its minimum term', () => {
    const quote = computeQuote([
      { categoryId: 'seo-aio', serviceId: 'retainer' },
      { categoryId: 'seo-aio', serviceId: 'baseline-audit' },
    ]);
    expect(quote.monthly).toEqual({ amount: 1000, from: false });
    expect(quote.oneTime).toEqual({ amount: 775, from: false });
    expect(quote.minimumMonths).toBe(3);
  });

  test('hourly CRM work is flagged for scoping and left out of totals', () => {
    const quote = computeQuote([{ categoryId: 'crm', serviceId: 'automation-integration' }]);
    expect(quote.oneTime).toBeNull();
    expect(quote.monthly).toBeNull();
    expect(quote.scopedItems.map(li => li.hourlyRate)).toEqual([125]);
  });
});
