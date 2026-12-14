import {
  readApolloConfig, isApolloReady, pushBlocker, toApolloContact, pushLeadsToApollo,
  ApolloClient, ApolloConfig, CabinMindLead,
} from './apollo';

type Call = { url: string; body: Record<string, unknown> };

function fakeFetch(existingEmails: string[] = []) {
  const calls: Call[] = [];
  let n = 0;
  const impl = async (url: string, init?: { body?: string }) => {
    const body = JSON.parse(init?.body || '{}') as Record<string, unknown>;
    calls.push({ url, body });
    let payload: unknown = {};
    if (url.endsWith('/contacts/search')) {
      const q = String(body.q_keywords);
      payload = { contacts: existingEmails.includes(q) ? [{ id: `existing-${q}`, email: q }] : [] };
    } else if (url.endsWith('/contacts')) {
      payload = { contact: { id: `new-${++n}` } };
    } else if (url.endsWith('/people/match')) {
      payload = { person: { id: 'p1' } };
    } else if (url.includes('/add_contact_ids')) {
      payload = { contacts: [] };
    }
    return { ok: true, status: 200, json: async () => payload };
  };
  return { calls, client: new ApolloClient('test-key', impl, 1000, 0) };
}

const on: ApolloConfig = { enabled: true, apiKey: 'k', enrichEnabled: true, sequenceEnabled: true };
const lead = (over: Partial<CabinMindLead> = {}): CabinMindLead => ({
  _id: 'a', name: 'Pat Lee', company: 'Lee Plumbing', email: 'pat@leeplumbing.com',
  data_source: 'hunter-verified', email_verified: true, grade: 'A', approved: true, ...over,
});

describe('config', () => {
  it('is off by default', () => {
    const cfg = readApolloConfig({});
    expect(cfg.enabled).toBe(false);
    expect(isApolloReady(cfg)).toBe(false);
  });
  it('needs both the switch and a key', () => {
    expect(isApolloReady(readApolloConfig({ APOLLO_PUSH_ENABLED: 'true' }))).toBe(false);
    expect(isApolloReady(readApolloConfig({ APOLLO_API_KEY: 'x' }))).toBe(false);
    expect(isApolloReady(readApolloConfig({ APOLLO_PUSH_ENABLED: 'true', APOLLO_API_KEY: 'x' }))).toBe(true);
  });
  it('refuses to push when switched off', async () => {
    await expect(pushLeadsToApollo(readApolloConfig({}), [lead()])).rejects.toThrow('switched off');
  });
});

describe('approval and email rules', () => {
  it('blocks unapproved leads', () => expect(pushBlocker(lead({ approved: false }))).toBe('skipped-not-approved'));
  it('blocks masked or missing emails', () => {
    expect(pushBlocker(lead({ email: null }))).toBe('skipped-no-email');
    expect(pushBlocker(lead({ email: 's••••••@a••••.com' }))).toBe('skipped-no-email');
  });
  it('blocks unverified guessed emails', () => {
    expect(pushBlocker(lead({ data_source: 'ai-pattern', email_verified: false }))).toBe('skipped-unverified-pattern');
    expect(pushBlocker(lead({ data_source: 'ai-pattern', email_verified: true }))).toBeNull();
  });
  it('maps to an Apollo contact with the CabinMind label and dedupe on', () => {
    const c = toApolloContact(lead({ domain: 'leeplumbing.com' }));
    expect(c).toMatchObject({ first_name: 'Pat', last_name: 'Lee', run_dedupe: true, website_url: 'https://leeplumbing.com' });
    expect(c.label_names).toContain('CabinMind');
  });
});

describe('pushLeadsToApollo', () => {
  it('defaults to a dry run that writes nothing', async () => {
    const { calls, client } = fakeFetch(['old@x.com']);
    const s = await pushLeadsToApollo(on, [lead(), lead({ _id: 'b', email: 'old@x.com' })], {}, client);
    expect(s.dryRun).toBe(true);
    expect(s.counts['would-create']).toBe(1);
    expect(s.counts['would-reuse']).toBe(1);
    expect(calls.every(c => c.url.endsWith('/contacts/search'))).toBe(true);
  });

  it('creates new contacts, reuses existing ones, and skips duplicates in the batch', async () => {
    const { calls, client } = fakeFetch(['old@x.com']);
    const s = await pushLeadsToApollo(on, [
      lead(), lead({ _id: 'b', email: 'old@x.com' }), lead({ _id: 'c' }), lead({ _id: 'd', approved: false }),
    ], { dryRun: false }, client);
    expect(s.counts.created).toBe(1);
    expect(s.counts.existing).toBe(2);
    expect(s.counts['skipped-not-approved']).toBe(1);
    expect(calls.filter(c => c.url.endsWith('/contacts')).length).toBe(1);
    expect(calls.some(c => c.url.includes('/people/match'))).toBe(false);
    expect(calls.some(c => c.url.includes('add_contact_ids'))).toBe(false);
  });

  it('only enriches when both the switch and the request allow it', async () => {
    const f1 = fakeFetch();
    await pushLeadsToApollo({ ...on, enrichEnabled: false }, [lead()], { dryRun: false, enrich: true }, f1.client);
    expect(f1.calls.some(c => c.url.includes('/people/match'))).toBe(false);
    const f2 = fakeFetch();
    const s = await pushLeadsToApollo(on, [lead()], { dryRun: false, enrich: true }, f2.client);
    expect(s.enrichment.enriched).toBe(1);
  });

  it('adds to a sequence paused, only with the switch, a sequence and a mailbox', async () => {
    const off = fakeFetch();
    const s1 = await pushLeadsToApollo({ ...on, sequenceEnabled: false }, [lead()], { dryRun: false, sequenceId: 'seq1', mailboxId: 'mb1' }, off.client);
    expect(off.calls.some(c => c.url.includes('add_contact_ids'))).toBe(false);
    expect(s1.sequence.error).toMatch(/switched off/);

    await expect(pushLeadsToApollo(on, [lead()], { dryRun: false, sequenceId: 'seq1' }, fakeFetch().client))
      .rejects.toThrow('mailbox');

    const f = fakeFetch();
    const s = await pushLeadsToApollo(on, [lead()], { dryRun: false, sequenceId: 'seq1', mailboxId: 'mb1' }, f.client);
    const seqCall = f.calls.find(c => c.url.includes('add_contact_ids'));
    expect(seqCall?.body.status).toBe('paused');
    expect(s.sequence.added).toBe(1);
  });

  it('never puts an email in a result id', async () => {
    const { client } = fakeFetch();
    const s = await pushLeadsToApollo(on, [lead({ _id: undefined })], {}, client);
    expect(s.results[0]?.id).toBe('lead-0');
  });
});
