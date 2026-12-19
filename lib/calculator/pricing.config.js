/**
 * lib/calculator/pricing.config.js
 *
 * Catalog for the Dev Cabin project cost calculator. Every price here mirrors a
 * published starting price on https://devcabin.tech/pricing (source of truth:
 * content/pricing.ts in the devcabin-site repo). When a price changes there,
 * change it here too — `pricingEngine.test.js` pins each one so drift fails CI.
 *
 * Only services Dev Cabin actually sells are listed. Managed IT, social media
 * management, ad spend management, branding and e-commerce are deliberately
 * absent. There are no discounts, rush fees or "typical agency" comparisons:
 * every project is scoped in writing with a fixed price before work starts.
 *
 * Price fields:
 *   price + unit 'flat'     fixed price
 *   price + unit 'from'     starting price; final scope priced in writing
 *   price + unit 'monthly'  monthly fee
 *   rate  + unit 'hourly'   hourly rate; estimate follows a scoping call
 *   perUnit                 noun for quantity-based items (e.g. 'workflow')
 *
 * CommonJS on purpose so the pure engine can be unit-tested with zero config.
 */

const meta = {
  pricingUrl: 'https://devcabin.tech/pricing',
  contactUrl: 'https://devcabin.tech/contact',
  pricesVerified: '2026-12-19',
};

const categories = {
  websites: {
    label: 'Websites',
    url: 'https://devcabin.tech/websites',
    services: {
      'one-page-launch': {
        label: 'One-page launch', price: 2000, unit: 'flat',
        deliveryWeeksLow: 1, deliveryWeeksHigh: 2,
        description: 'One responsive landing page for one offer, with a lead form. You supply approved copy and assets.',
      },
      'core-website': {
        label: 'Core website (up to 5 pages)', price: 6800, unit: 'from',
        deliveryWeeksLow: 3, deliveryWeeksHigh: 4,
        description: 'A compact business site with responsive design, metadata, schema, analytics and launch QA.',
      },
      'growth-website': {
        label: 'Growth website (up to 8 pages)', price: 11200, unit: 'from',
        deliveryWeeksLow: 4, deliveryWeeksHigh: 6,
        description: 'A multi-page rebuild on Next.js or WordPress with SEO and AI-search structure, redirects and performance testing.',
      },
    },
  },

  'seo-aio': {
    label: 'SEO & AI search',
    url: 'https://devcabin.tech/seo-aio',
    services: {
      'baseline-audit': {
        label: 'SEO + AI search baseline audit', price: 775, unit: 'flat',
        deliveryWeeksLow: 1, deliveryWeeksHigh: 2,
        description: 'Technical review of one site, an AI visibility sample and prioritized next steps.',
      },
      retainer: {
        label: 'SEO + AIO retainer', price: 1000, unit: 'monthly', minimumMonths: 3,
        description: 'Monthly AI visibility testing, technical fixes, content and Google Business Profile management. Three-month minimum.',
      },
    },
  },

  'ai-automation': {
    label: 'AI automation',
    url: 'https://devcabin.tech/ai-automation',
    services: {
      'automation-starter': {
        label: 'Automation starter', price: 1000, unit: 'from', perUnit: 'workflow',
        deliveryWeeksLow: 1, deliveryWeeksHigh: 1,
        description: 'One workflow in Make, Zapier or n8n, usually lead intake, follow-up or quoting, with a runbook.',
      },
      'ai-agent': {
        label: 'AI agent build', price: 5000, unit: 'from',
        deliveryWeeksLow: 3, deliveryWeeksHigh: 4,
        description: 'A custom agent that answers, qualifies or routes, wired into your CRM, inbox or phone, with an evaluation set.',
      },
    },
  },

  crm: {
    label: 'CRM automation',
    url: 'https://devcabin.tech/salesforce',
    services: {
      'workflow-audit': {
        label: 'CRM workflow audit', price: 500, unit: 'flat',
        deliveryWeeksLow: 1, deliveryWeeksHigh: 1,
        description: 'Review of one Salesforce, HubSpot or Airtable workflow with written findings and next steps.',
      },
      'automation-integration': {
        label: 'CRM automation and integration', rate: 125, unit: 'hourly',
        description: 'Workflows and integrations across Salesforce, HubSpot and Airtable. Estimated after a scope review.',
      },
    },
  },

  'aws-cloud': {
    label: 'AWS cloud development',
    url: 'https://devcabin.tech/aws-cloud',
    services: {
      'architecture-review': {
        label: 'AWS architecture review', price: 1000, unit: 'flat',
        deliveryWeeksLow: 1, deliveryWeeksHigh: 1,
        description: 'A review of one proposed workload with architecture options and cost assumptions.',
      },
      'cloud-build': {
        label: 'AWS cloud development', price: 4000, unit: 'from',
        deliveryWeeksLow: 2, deliveryWeeksHigh: 4,
        description: 'Serverless APIs, event workflows or integrations, with a usage estimate and handover. AWS charges are billed to your account.',
      },
    },
  },

  'add-ons': {
    label: 'Ads add-ons',
    url: 'https://devcabin.tech/add-ons',
    services: {
      'ad-account-review': {
        label: 'Ad account review', price: 500, unit: 'flat',
        deliveryWeeksLow: 1, deliveryWeeksHigh: 1,
        description: 'A one-time review of one ad account and its conversion tracking. No ad spend or management.',
      },
      'ad-account-setup': {
        label: 'Ad account setup', price: 1500, unit: 'from',
        deliveryWeeksLow: 1, deliveryWeeksHigh: 2,
        description: 'Account, pixel and conversion tracking setup with an initial campaign. Not full-service ad management.',
      },
    },
  },
};

// Goal -> services to star in the picker and add with one click. Keys are "categoryId.serviceId".
const starterPlans = {
  'more-leads': {
    name: 'Faster lead response',
    description: 'Capture leads on a focused page and answer them automatically.',
    services: ['websites.one-page-launch', 'ai-automation.automation-starter'],
  },
  'get-found': {
    name: 'Get found in search and AI answers',
    description: 'Diagnose what is holding you back, then work on it monthly.',
    services: ['seo-aio.baseline-audit', 'seo-aio.retainer'],
  },
  'save-time': {
    name: 'Take work off your plate',
    description: 'Automate one repetitive task and audit the CRM workflow around it.',
    services: ['ai-automation.automation-starter', 'crm.workflow-audit'],
  },
  'better-website': {
    name: 'A website that works for you',
    description: 'A clear business site with SEO and AI-search structure built in.',
    services: ['websites.core-website'],
  },
};

module.exports = { meta, categories, starterPlans };
