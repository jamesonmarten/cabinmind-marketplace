/**
 * lib/apollo.ts
 * Owner-only adapter that pushes approved CabinMind leads into Apollo.io.
 *
 * Everything here is OFF unless the owner turns it on with env vars:
 *   APOLLO_PUSH_ENABLED=true        master switch (default off)
 *   APOLLO_API_KEY=...              the owner's Apollo API key (master key needed
 *                                   for sequences)
 *   APOLLO_ENRICH_ENABLED=true      allow per-push enrichment (spends credits)
 *   APOLLO_SEQUENCE_ENABLED=true    allow adding contacts to a sequence
 *
 * Rules this adapter enforces, whatever the caller asks for:
 *   - Only leads a human approved are pushed (approved === true).
 *   - Only leads with a real, unmasked email; AI-pattern emails must be verified.
 *   - Existing Apollo contacts are reused, never duplicated.
 *   - Enrichment and sequence enrollment each need their own switch AND an
 *     explicit request on the push. Enrollment also needs a sequence id and a
 *     sending mailbox id. Contacts are added to a sequence as "paused" unless the
 *     caller asks for "active".
 *   - No contact PII in logs.
 */

export const APOLLO_BASE = 'https://api.apollo.io/api/v1';
export const APOLLO_LABEL = 'CabinMind';
export const MAX_PUSH = 100;

type Env = Record<string, string | undefined>;
type FetchLike = (url: string, init?: {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  signal?: AbortSignal;
}) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

export interface ApolloConfig {
  enabled: boolean;
  apiKey: string | null;
  enrichEnabled: boolean;
  sequenceEnabled: boolean;
}

export interface CabinMindLead {
  _id?: string;
  name?: string;
  title?: string;
  company?: string;
  domain?: string;
  email?: string | null;
  email_verified?: boolean;
  data_source?: string;
  phone?: string | null;
  location?: string;
  grade?: string;
  score?: number;
  approved?: boolean;
  _demo_masked?: boolean;
}

export interface PushOptions {
  dryRun?: boolean;
  enrich?: boolean;
  sequenceId?: string;
  mailboxId?: string;
  sequenceStatus?: 'paused' | 'active';
}

export type LeadOutcome =
  | 'created'
  | 'existing'
  | 'would-create'
  | 'would-reuse'
  | 'skipped-not-approved'
  | 'skipped-no-email'
  | 'skipped-unverified-pattern'
  | 'failed';

export interface LeadResult {
  id: string;          // CabinMind lead id, never the email
  outcome: LeadOutcome;
  contactId?: string;
  enriched?: boolean;
  error?: string;
}

export interface PushSummary {
  dryRun: boolean;
  results: LeadResult[];
  counts: Record<LeadOutcome, number>;
  sequence: { requested: boolean; added: number; error?: string };
  enrichment: { requested: boolean; enriched: number };
}

const flag = (v: string | undefined): boolean => /^(1|true|on|yes)$/i.test(String(v || '').trim());

export function readApolloConfig(env: Env = process.env): ApolloConfig {
  const key = (env.APOLLO_API_KEY || '').trim();
  return {
    enabled: flag(env.APOLLO_PUSH_ENABLED),
    apiKey: key || null,
    enrichEnabled: flag(env.APOLLO_ENRICH_ENABLED),
    sequenceEnabled: flag(env.APOLLO_SEQUENCE_ENABLED),
  };
}

export function isApolloReady(cfg: ApolloConfig): boolean {
  return cfg.enabled && !!cfg.apiKey;
}

const EMAIL_RE = /^[^\s@•]+@[^\s@•]+\.[a-z]{2,}$/i;

/** Why a lead may not be pushed, or null when it may. */
export function pushBlocker(lead: CabinMindLead): LeadOutcome | null {
  if (lead.approved !== true) return 'skipped-not-approved';
  const email = (lead.email || '').trim();
  if (!email || lead._demo_masked || !EMAIL_RE.test(email)) return 'skipped-no-email';
  // Rule 1: an email the pipeline only guessed is not a fact. Push it only once verified.
  if (lead.data_source === 'ai-pattern' && !lead.email_verified) return 'skipped-unverified-pattern';
  return null;
}

export function leadId(lead: CabinMindLead, index: number): string {
  return lead._id || `lead-${index}`;
}

export function toApolloContact(lead: CabinMindLead): Record<string, unknown> {
  const parts = (lead.name || '').trim().split(/\s+/).filter(Boolean);
  const contact: Record<string, unknown> = {
    first_name: parts[0] || '',
    last_name: parts.slice(1).join(' '),
    email: (lead.email || '').trim().toLowerCase(),
    organization_name: lead.company || '',
    title: lead.title || '',
    label_names: [APOLLO_LABEL, ...(lead.grade ? [`${APOLLO_LABEL} grade ${lead.grade}`] : [])],
    run_dedupe: true,
  };
  if (lead.domain) contact.website_url = `https://${lead.domain.replace(/^https?:\/\//, '')}`;
  if (lead.location) contact.present_raw_address = lead.location;
  if (lead.phone) contact.corporate_phone = lead.phone;
  return contact;
}

function emptyCounts(): Record<LeadOutcome, number> {
  return {
    created: 0, existing: 0, 'would-create': 0, 'would-reuse': 0,
    'skipped-not-approved': 0, 'skipped-no-email': 0, 'skipped-unverified-pattern': 0, failed: 0,
  };
}

export class ApolloClient {
  constructor(private apiKey: string, private fetchImpl: FetchLike = fetch as unknown as FetchLike,
              private timeoutMs = 15000, private retries = 2) {}

  async call(path: string, body: Record<string, unknown>): Promise<Record<string, unknown>> {
    let lastErr = 'unknown error';
    for (let attempt = 0; attempt <= this.retries; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), this.timeoutMs);
      try {
        const r = await this.fetchImpl(`${APOLLO_BASE}${path}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache', 'X-Api-Key': this.apiKey },
          body: JSON.stringify(body),
          signal: ctrl.signal,
        });
        if (r.ok) return (await r.json()) as Record<string, unknown>;
        lastErr = r.status === 403 ? 'Apollo refused (403): this key or plan cannot use this endpoint'
          : r.status === 401 ? 'Apollo rejected the API key (401)'
          : `Apollo returned ${r.status}`;
        // Retry only rate limits and server errors.
        if (r.status !== 429 && r.status < 500) break;
      } catch (e) {
        lastErr = (e as Error).name === 'AbortError' ? 'Apollo timed out' : 'Apollo request failed';
      } finally {
        clearTimeout(timer);
      }
      if (attempt < this.retries) await new Promise(res => setTimeout(res, 500 * 2 ** attempt));
    }
    throw new Error(lastErr);
  }

  /** Free: looks for a contact already in the owner's Apollo with this email. */
  async findContactId(email: string): Promise<string | null> {
    const data = await this.call('/contacts/search', { q_keywords: email, per_page: 5 });
    const contacts = (data.contacts as Array<{ id?: string; email?: string }>) || [];
    const hit = contacts.find(c => (c.email || '').toLowerCase() === email.toLowerCase());
    return hit?.id || null;
  }

  async createContact(contact: Record<string, unknown>): Promise<string> {
    const data = await this.call('/contacts', contact);
    const id = (data.contact as { id?: string } | undefined)?.id;
    if (!id) throw new Error('Apollo did not return a contact id');
    return id;
  }

  /** Spends Apollo credits. Only called when both the switch and the request allow it. */
  async enrich(lead: CabinMindLead): Promise<boolean> {
    const parts = (lead.name || '').trim().split(/\s+/).filter(Boolean);
    const data = await this.call('/people/match', {
      email: (lead.email || '').trim().toLowerCase(),
      first_name: parts[0] || undefined,
      last_name: parts.slice(1).join(' ') || undefined,
      organization_name: lead.company || undefined,
      domain: lead.domain || undefined,
      reveal_personal_emails: false,
      reveal_phone_number: false,
    });
    return !!data.person;
  }

  async addToSequence(sequenceId: string, mailboxId: string, contactIds: string[], status: 'paused' | 'active') {
    return this.call(`/emailer_campaigns/${encodeURIComponent(sequenceId)}/add_contact_ids`, {
      emailer_campaign_id: sequenceId,
      contact_ids: contactIds,
      send_email_from_email_account_id: mailboxId,
      sequence_no_email: false,
      sequence_active_in_other_campaigns: false,
      sequence_finished_in_other_campaigns: false,
      status,
    });
  }
}

export async function pushLeadsToApollo(
  cfg: ApolloConfig,
  leads: CabinMindLead[],
  opts: PushOptions = {},
  client?: ApolloClient,
): Promise<PushSummary> {
  if (!isApolloReady(cfg)) throw new Error('Apollo push is switched off');
  const api = client || new ApolloClient(cfg.apiKey as string);
  const dryRun = opts.dryRun !== false; // default to a preview
  const wantEnrich = !!opts.enrich && cfg.enrichEnabled && !dryRun;
  const wantSequence = !!opts.sequenceId && cfg.sequenceEnabled && !dryRun;

  const summary: PushSummary = {
    dryRun,
    results: [],
    counts: emptyCounts(),
    sequence: { requested: !!opts.sequenceId, added: 0 },
    enrichment: { requested: !!opts.enrich, enriched: 0 },
  };
  if (opts.sequenceId && !cfg.sequenceEnabled) summary.sequence.error = 'Sequence enrollment is switched off (APOLLO_SEQUENCE_ENABLED).';
  if (wantSequence && !opts.mailboxId) throw new Error('A sending mailbox id is required to add contacts to a sequence.');

  const seen = new Set<string>();
  const forSequence: string[] = [];

  for (const [i, lead] of leads.slice(0, MAX_PUSH).entries()) {
    const id = leadId(lead, i);
    const blocker = pushBlocker(lead);
    if (blocker) { summary.results.push({ id, outcome: blocker }); summary.counts[blocker]++; continue; }

    const email = (lead.email as string).trim().toLowerCase();
    if (seen.has(email)) { summary.results.push({ id, outcome: dryRun ? 'would-reuse' : 'existing' }); summary.counts[dryRun ? 'would-reuse' : 'existing']++; continue; }
    seen.add(email);

    try {
      const existingId = await api.findContactId(email);
      if (dryRun) {
        const outcome: LeadOutcome = existingId ? 'would-reuse' : 'would-create';
        summary.results.push({ id, outcome, contactId: existingId || undefined });
        summary.counts[outcome]++;
        continue;
      }
      const contactId = existingId || await api.createContact(toApolloContact(lead));
      const outcome: LeadOutcome = existingId ? 'existing' : 'created';
      const result: LeadResult = { id, outcome, contactId };
      if (wantEnrich) {
        try { result.enriched = await api.enrich(lead); if (result.enriched) summary.enrichment.enriched++; }
        catch { result.enriched = false; }
      }
      summary.results.push(result);
      summary.counts[outcome]++;
      forSequence.push(contactId);
    } catch (e) {
      summary.results.push({ id, outcome: 'failed', error: (e as Error).message });
      summary.counts.failed++;
    }
  }

  if (wantSequence && forSequence.length) {
    try {
      await api.addToSequence(opts.sequenceId as string, opts.mailboxId as string, forSequence, opts.sequenceStatus === 'active' ? 'active' : 'paused');
      summary.sequence.added = forSequence.length;
    } catch (e) {
      summary.sequence.error = (e as Error).message;
    }
  }

  return summary;
}
