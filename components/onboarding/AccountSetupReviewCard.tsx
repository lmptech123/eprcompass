'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

type SetupSnapshot = {
  role: 'client' | 'recycler';
  profileComplete: number;
  profileRequired: number;
  profilePercent: number;
  setupPercent: number;
  documentCount: number;
  reviewStatus: string | null;
  reviewReason: string | null;
  applicationPercent?: number;
  applicationReady?: boolean;
  profileHref: string;
  detailsHref: string | null;
  documentsHref: string;
  canSubmit: boolean;
};

export default function AccountSetupReviewCard() {
  const [data, setData] = useState<SetupSnapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    const response = await fetch('/api/account/setup', { cache: 'no-store' });
    const value = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(value.error || 'Setup progress is unavailable.');
    setData(value);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/account/setup', { cache: 'no-store' })
      .then(async response => {
        const value = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(value.error || 'Setup progress is unavailable.');
        if (active) setData(value);
      })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : 'Setup progress is unavailable.'); });
    return () => { active = false; };
  }, []);

  async function sendForReview() {
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/account/setup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const value = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(value.error || 'Could not send this profile for review.');
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not send this profile for review.');
    } finally { setBusy(false); }
  }

  if (!data && !error) return <section aria-busy="true" className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">Loading profile setup…</section>;
  if (!data) return <section role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">{error}</section>;

  const pending = data.reviewStatus === 'pending';
  const approved = data.reviewStatus === 'approved';
  const rejected = data.reviewStatus === 'rejected';
  const profileLabel = data.role === 'client' ? 'Complete company profile' : 'Complete recycler profile';
  const documentsLabel = data.documentCount === 0 ? 'Upload required documents' : `${data.documentCount} document${data.documentCount === 1 ? '' : 's'} uploaded`;
  const barColor = approved ? 'bg-emerald-600' : 'bg-[#6d2d8a]';

  return <section className="rounded-xl border border-purple-200 bg-white p-5 shadow-sm sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6d2d8a]">Account setup</p>
        <h2 className="mt-1 text-lg font-semibold text-slate-900">Finish your profile and documents</h2>
        <p className="mt-1 text-sm text-slate-600">Portal access is active while the team reviews your submission.</p>
      </div>
      {pending && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">In team review</span>}
      {approved && <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900">Reviewed</span>}
      {rejected && <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-900">Changes requested</span>}
    </div>

    <div className={`mt-5 grid gap-4 ${data.role === 'recycler' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
      <div className="rounded-lg bg-slate-50 p-4">
        <div className="flex items-center justify-between gap-3 text-sm"><span className="font-medium text-slate-800">Profile completion</span><strong>{data.profilePercent}%</strong></div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-[#6d2d8a] transition-all" style={{ width: `${data.profilePercent}%` }} /></div>
        <p className="mt-2 text-xs text-slate-500">{data.profileComplete} of {data.profileRequired} required profile details complete</p>
      </div>
      {data.role === 'recycler' && <div className="rounded-lg bg-slate-50 p-4">
        <div className="flex items-center justify-between gap-3 text-sm"><span className="font-medium text-slate-800">Recycler application</span><strong>{data.applicationPercent ?? 0}%</strong></div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-[#ef7900] transition-all" style={{ width: `${data.applicationPercent ?? 0}%` }} /></div>
        <p className="mt-2 text-xs text-slate-500">Required onboarding details and acknowledgements</p>
      </div>}
      <div className="rounded-lg bg-slate-50 p-4">
        <div className="flex items-center justify-between gap-3 text-sm"><span className="font-medium text-slate-800">Setup progress</span><strong>{data.setupPercent}%</strong></div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"><div className={`h-full rounded-full ${barColor} transition-all`} style={{ width: `${data.setupPercent}%` }} /></div>
        <p className="mt-2 text-xs text-slate-500">Profile details plus at least one uploaded document</p>
      </div>
    </div>

    <div className="mt-4 flex flex-wrap gap-2 text-sm">
      <Link href={data.profileHref} className="rounded-lg border border-slate-200 px-3 py-2 font-medium text-slate-800 hover:bg-slate-50">{profileLabel}</Link>
      {data.detailsHref && <Link href={data.detailsHref} className="rounded-lg border border-slate-200 px-3 py-2 font-medium text-slate-800 hover:bg-slate-50">Business details</Link>}
      <Link href={data.documentsHref} className={`rounded-lg border px-3 py-2 font-medium hover:bg-slate-50 ${data.documentCount > 0 ? 'border-emerald-200 text-emerald-800' : 'border-slate-200 text-slate-800'}`}>{documentsLabel}</Link>
    </div>

    {pending && <p role="status" className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Your profile and documents were sent to the EPR Compass team. You can keep using your portal during review.</p>}
    {approved && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">The team reviewed this submission. Your portal access remains active.</p>}
    {rejected && <p role="status" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-900">{data.reviewReason || 'The team requested an update.'} Update your details or documents, then send them for review again. Your portal access remains active.</p>}
    {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}

    {!pending && !approved && <div className="mt-4 flex flex-wrap items-center gap-3">
      <button type="button" onClick={sendForReview} disabled={!data.canSubmit || busy} className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#421c65] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
        {busy ? 'Sending for review…' : rejected ? 'Resubmit for review' : 'Send profile for review'}
      </button>
      {!data.canSubmit && <p className="text-xs text-slate-500">{data.role === 'recycler' ? 'Complete the recycler onboarding application and profile, then upload at least one supporting document.' : 'Complete your profile and upload at least one document to continue.'}</p>}
    </div>}
  </section>;
}
