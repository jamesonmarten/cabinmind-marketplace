// Owner-only Apollo push, shown inside the Integrations modal only when
// /api/leads/push-apollo reports enabled: true (APOLLO_PUSH_ENABLED + APOLLO_API_KEY).
// Approval queue: every lead starts unapproved; only ticked leads are sent, and a
// preview (dry run) must come before the real push of the same set.
import { useMemo, useState } from 'react';

const OUTCOME_LABELS = {
  'would-create': 'would be created',
  'would-reuse': 'already in Apollo',
  created: 'created',
  existing: 'already in Apollo (reused)',
  'skipped-not-approved': 'not approved',
  'skipped-no-email': 'no usable email',
  'skipped-unverified-pattern': 'guessed email, not verified',
  failed: 'failed',
};

const keyOf = (lead, i) => lead._id || `lead-${i}`;

export default function ApolloPushPanel({ leads, status }) {
  const [secret, setSecret] = useState(() =>
    (typeof window !== 'undefined' && window.sessionStorage.getItem('cm_admin_secret')) || '');
  const [approved, setApproved] = useState({});
  const [enrich, setEnrich] = useState(false);
  const [sequenceId, setSequenceId] = useState('');
  const [mailboxId, setMailboxId] = useState('');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null); // { signature, summary }
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const approvedLeads = useMemo(
    () => leads.map((l, i) => ({ ...l, _id: keyOf(l, i), approved: !!approved[keyOf(l, i)] })).filter(l => l.approved),
    [leads, approved],
  );
  const signature = useMemo(
    () => JSON.stringify([approvedLeads.map(l => l._id), enrich, sequenceId.trim(), mailboxId.trim()]),
    [approvedLeads, enrich, sequenceId, mailboxId],
  );
  const previewIsCurrent = preview && preview.signature === signature;

  const toggle = (k) => setApproved(a => ({ ...a, [k]: !a[k] }));
  const approveGrades = (grades) => setApproved(() => {
    const next = {};
    leads.forEach((l, i) => { if (grades.includes(l.grade)) next[keyOf(l, i)] = true; });
    return next;
  });

  const send = async (dryRun) => {
    setBusy(true); setError(''); if (!dryRun) setResult(null);
    try {
      if (typeof window !== 'undefined') window.sessionStorage.setItem('cm_admin_secret', secret);
      const r = await fetch('/api/leads/push-apollo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-secret': secret },
        body: JSON.stringify({
          leads: approvedLeads, dryRun,
          enrich: status.enrichEnabled && enrich,
          sequenceId: status.sequenceEnabled ? sequenceId : '',
          mailboxId: status.sequenceEnabled ? mailboxId : '',
          sequenceStatus: 'paused',
        }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Apollo push failed');
      if (dryRun) setPreview({ signature, summary: data }); else { setResult(data); setPreview(null); }
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };

  const summary = result || preview?.summary;
  const inputCls = 'w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-purple-500/50 font-mono';

  return (
    <div className="space-y-3">
      <p className="text-gray-400 text-xs leading-relaxed">
        Owner only. Tick the leads you approve, preview, then push. New contacts get the
        <code className="text-gray-300"> CabinMind</code> label. Existing Apollo contacts are reused, never duplicated.
        Guessed emails that were never verified are held back.
      </p>

      <input type="password" value={secret} onChange={e => setSecret(e.target.value)}
        placeholder="Admin secret" className={inputCls} />

      <div className="flex gap-2 text-xs">
        <button onClick={() => approveGrades(['A', 'B'])} className="px-2.5 py-1 rounded-lg bg-white/10 text-gray-200 hover:bg-white/20">Approve A + B</button>
        <button onClick={() => setApproved({})} className="px-2.5 py-1 rounded-lg bg-white/10 text-gray-200 hover:bg-white/20">Clear</button>
        <span className="ml-auto text-gray-500 self-center">{approvedLeads.length} of {leads.length} approved</span>
      </div>

      <div className="max-h-48 overflow-y-auto rounded-xl border border-white/10 divide-y divide-white/5">
        {leads.map((l, i) => {
          const k = keyOf(l, i);
          return (
            <label key={k} className="flex items-center gap-2 px-3 py-2 text-xs text-gray-300 cursor-pointer hover:bg-white/5">
              <input type="checkbox" checked={!!approved[k]} onChange={() => toggle(k)} />
              <span className="font-semibold text-white w-5">{l.grade || '?'}</span>
              <span className="truncate">{l.name || 'Contact'} · {l.company || 'Unknown company'}</span>
              {!l.email && <span className="ml-auto text-amber-400">no email</span>}
            </label>
          );
        })}
      </div>

      {status.enrichEnabled && (
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <input type="checkbox" checked={enrich} onChange={e => setEnrich(e.target.checked)} />
          Enrich in Apollo (spends Apollo credits per contact)
        </label>
      )}

      {status.sequenceEnabled && (
        <div className="space-y-2">
          <input value={sequenceId} onChange={e => setSequenceId(e.target.value)}
            placeholder="Apollo sequence id (optional)" className={inputCls} />
          <input value={mailboxId} onChange={e => setMailboxId(e.target.value)}
            placeholder="Sending mailbox id (needed with a sequence)" className={inputCls} />
          <p className="text-gray-500 text-[11px]">Contacts join the sequence paused. Nothing sends until you resume them in Apollo.</p>
        </div>
      )}

      <div className="flex gap-2">
        <button onClick={() => send(true)} disabled={busy || !secret || approvedLeads.length === 0}
          className="flex-1 py-2.5 rounded-xl bg-white/10 text-white font-bold text-sm disabled:opacity-40 hover:bg-white/20">
          Preview {approvedLeads.length}
        </button>
        <button onClick={() => send(false)} disabled={busy || !secret || !previewIsCurrent}
          className="flex-1 py-2.5 rounded-xl bg-orange-500 text-white font-bold text-sm disabled:opacity-40 hover:bg-orange-400">
          {busy ? 'Working…' : `Push ${approvedLeads.length} to Apollo`}
        </button>
      </div>

      {error && <div className="text-sm rounded-xl px-4 py-3 bg-red-500/10 border border-red-500/20 text-red-300">{error}</div>}

      {summary && (
        <div className="text-xs rounded-xl px-4 py-3 bg-white/5 border border-white/10 text-gray-300 space-y-1">
          <p className="font-semibold text-white">{summary.dryRun ? 'Preview (nothing written yet)' : 'Pushed to Apollo'}</p>
          {Object.entries(summary.counts).filter(([, n]) => n > 0).map(([k, n]) => (
            <p key={k}>{n} {OUTCOME_LABELS[k] || k}</p>
          ))}
          {!summary.dryRun && summary.sequence.requested && (
            <p>{summary.sequence.error ? `Sequence: ${summary.sequence.error}` : `${summary.sequence.added} added to the sequence, paused`}</p>
          )}
          {!summary.dryRun && summary.enrichment.requested && <p>{summary.enrichment.enriched} enriched</p>}
        </div>
      )}
    </div>
  );
}
