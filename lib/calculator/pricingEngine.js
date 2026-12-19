/**
 * lib/calculator/pricingEngine.js
 *
 * Pure pricing functions for the Dev Cabin cost calculator: plain data in,
 * plain data out, no React or fetch, so it can be unit tested directly.
 *
 * Quotes are starting-price estimates. No discounts are applied: Dev Cabin
 * prices every project in writing before work starts.
 *
 * CommonJS on purpose (see pricing.config.js header) — zero-config Jest.
 */

const defaultConfig = require('./pricing.config');

/** Look up a service definition, throwing a clear error if the key is wrong. */
function getService(categoryId, serviceId, config = defaultConfig) {
  const category = config.categories[categoryId];
  if (!category) throw new Error(`Unknown category: ${categoryId}`);
  const service = category.services[serviceId];
  if (!service) throw new Error(`Unknown service: ${categoryId}.${serviceId}`);
  return { category, service };
}

/**
 * One normalized line item.
 * oneTime / monthly are { amount, from } or null. `from` means the amount is a
 * starting price. Hourly work has neither and sets `hourlyRate` + `needsScoping`.
 */
function computeLineItem(categoryId, serviceId, opts = {}, config = defaultConfig) {
  const { category, service } = getService(categoryId, serviceId, config);
  const quantity = service.perUnit ? Math.max(1, Math.floor(opts.quantity || 1)) : 1;

  let oneTime = null;
  let monthly = null;
  let hourlyRate = null;

  if (service.unit === 'flat' || service.unit === 'from') {
    oneTime = { amount: service.price * quantity, from: service.unit === 'from' };
  } else if (service.unit === 'monthly') {
    monthly = { amount: service.price, from: false };
  } else if (service.unit === 'hourly') {
    hourlyRate = service.rate;
  } else {
    throw new Error(`Unknown price unit "${service.unit}" on ${categoryId}.${serviceId}`);
  }

  return {
    key: `${categoryId}.${serviceId}`,
    categoryId,
    serviceId,
    label: service.label,
    categoryLabel: category.label,
    description: service.description || '',
    quantity,
    perUnit: service.perUnit || null,
    oneTime,
    monthly,
    hourlyRate,
    needsScoping: hourlyRate != null,
    minimumMonths: service.minimumMonths || null,
    deliveryWeeksLow: service.deliveryWeeksLow ?? null,
    deliveryWeeksHigh: service.deliveryWeeksHigh ?? null,
  };
}

/** Sums priced items. A total is a starting price if any part of it is. */
function total(items) {
  if (items.length === 0) return null;
  return {
    amount: items.reduce((sum, item) => sum + item.amount, 0),
    from: items.some(item => item.from),
  };
}

/**
 * @param {Array<{categoryId, serviceId, quantity?}>} items
 */
function computeQuote(items, config = defaultConfig) {
  const lineItems = items.map(it => computeLineItem(it.categoryId, it.serviceId, it, config));
  const minimumMonths = Math.max(0, ...lineItems.map(li => li.minimumMonths || 0)) || null;

  return {
    lineItems,
    oneTime: total(lineItems.filter(li => li.oneTime).map(li => li.oneTime)),
    monthly: total(lineItems.filter(li => li.monthly).map(li => li.monthly)),
    scopedItems: lineItems.filter(li => li.needsScoping),
    minimumMonths,
  };
}

/** "$1,000", "From $6,800", "$1,000/mo", "$125/hour" — shared by the UI and PDF. */
function formatMoney(n) {
  return `$${Math.round(n).toLocaleString('en-US')}`;
}

function formatPrice(price, suffix = '') {
  if (!price) return null;
  return `${price.from ? 'From ' : ''}${formatMoney(price.amount)}${suffix}`;
}

function serviceStartingPrice(service) {
  if (service.unit === 'hourly') return `${formatMoney(service.rate)}/hour`;
  const base = `${service.unit === 'from' ? 'From ' : ''}${formatMoney(service.price)}`;
  if (service.unit === 'monthly') return `${base}/mo`;
  return service.perUnit ? `${base} per ${service.perUnit}` : base;
}

module.exports = {
  getService,
  computeLineItem,
  computeQuote,
  formatMoney,
  formatPrice,
  serviceStartingPrice,
  defaultConfig,
};
