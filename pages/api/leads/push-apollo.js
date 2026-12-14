/**
 * /api/leads/push-apollo — owner-only push of approved CabinMind leads into Apollo.
 *
 * GET   → { enabled, enrichEnabled, sequenceEnabled }   (no secrets, no PII)
 *         The dashboard hides the Apollo tab unless enabled is true.
 * POST  → headers: x-admin-secret: <ADMIN_SECRET>
 *         body: { leads: [...], dryRun?: boolean (default true), enrich?: boolean,
 *                 sequenceId?: string, mailboxId?: string, sequenceStatus?: 'paused'|'active' }
 *
 * Off by default. Turn on with APOLLO_PUSH_ENABLED=true and APOLLO_API_KEY.
 * Only leads with approved === true are pushed (the approval step in the UI).
 */
import { readApolloConfig, isApolloReady, pushLeadsToApollo } from '../../../lib/apollo';

export default async function handler(req, res) {
  const cfg = readApolloConfig();

  if (req.method === 'GET') {
    return res.status(200).json({
      enabled: isApolloReady(cfg),
      enrichEnabled: isApolloReady(cfg) && cfg.enrichEnabled,
      sequenceEnabled: isApolloReady(cfg) && cfg.sequenceEnabled,
    });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'GET or POST only' });

  const secret = req.headers['x-admin-secret'];
  if (!process.env.ADMIN_SECRET || secret !== process.env.ADMIN_SECRET) {
    return res.status(401).json({ error: 'Owner only.' });
  }
  if (!isApolloReady(cfg)) {
    return res.status(403).json({ error: 'Apollo push is switched off. Set APOLLO_PUSH_ENABLED=true and APOLLO_API_KEY.' });
  }

  const { leads, dryRun, enrich, sequenceId, mailboxId, sequenceStatus } = req.body || {};
  if (!Array.isArray(leads) || leads.length === 0) {
    return res.status(400).json({ error: 'No leads supplied.' });
  }

  try {
    const summary = await pushLeadsToApollo(cfg, leads, {
      dryRun: dryRun !== false,
      enrich: !!enrich,
      sequenceId: typeof sequenceId === 'string' && sequenceId.trim() ? sequenceId.trim() : undefined,
      mailboxId: typeof mailboxId === 'string' && mailboxId.trim() ? mailboxId.trim() : undefined,
      sequenceStatus: sequenceStatus === 'active' ? 'active' : 'paused',
    });
    // Counts only. No emails or names in logs.
    console.log('[push-apollo]', JSON.stringify({ dryRun: summary.dryRun, counts: summary.counts, sequenceAdded: summary.sequence.added }));
    return res.status(200).json(summary);
  } catch (err) {
    console.error('[push-apollo] error:', err.message);
    return res.status(400).json({ error: err.message });
  }
}
