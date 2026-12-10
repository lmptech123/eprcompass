'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';

type WorkspaceType = 'pibo' | 'pwp';
const WORKSPACES: { value: WorkspaceType; title: string; description: string }[] = [
  { value: 'pibo', title: 'PIBO / Client', description: 'For producers, importers, and brand owners managing EPR obligations.' },
  { value: 'pwp', title: 'PWP / Recycler', description: 'For plastic waste processors and recyclers managing their facility and documents.' },
];

export default function WelcomePage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<1 | 2>(1);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [workspace, setWorkspace] = useState<WorkspaceType | ''>('');
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/auth/registration', { cache: 'no-store' })
      .then(async response => {
        const value = await response.json().catch(() => ({}));
        if (response.status === 401) { router.replace('/signup'); return null; }
        if (!response.ok) throw new Error(value.error || 'Account setup is unavailable.');
        return value;
      })
      .then(value => {
        if (!active || !value) return;
        setEmail(typeof value.email === 'string' ? value.email : '');
        if (value.registration?.purpose === 'company') setWorkspace('pibo');
        if (value.registration?.purpose === 'recycler') setWorkspace('pwp');
        setLoaded(true);
      })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : 'Account setup is unavailable.'); });
    return () => { active = false; };
  }, [router]);

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (password.length < 8) return setError('Use a password with at least 8 characters.');
    if (password !== confirmPassword) return setError('The passwords do not match.');
    if (!isSupabaseConfigured) return setError('Account setup is unavailable. Please contact support.');
    setBusy(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setPassword(''); setConfirmPassword(''); setStep(2);
    } catch {
      setError('Unable to save your password. Your verified session may have expired; sign in and try again.');
    } finally { setBusy(false); }
  }

  async function activateWorkspace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspace) return setError('Choose a portal to continue.');
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/auth/registration/activate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ workspace_type: workspace }),
      });
      const value = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(value.error || 'We could not activate your portal. Please try again.');
      window.location.assign(value.destination);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not activate your portal. Please try again.');
      setBusy(false);
    }
  }

  const inputClass = 'mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm';
  const buttonClass = 'inline-flex min-h-11 items-center justify-center rounded-lg bg-[#421c65] px-5 text-sm font-semibold text-white disabled:opacity-50';
  return <main className="min-h-screen bg-[#fffaf5] px-5 py-10 text-slate-900">
    <div className="mx-auto max-w-2xl">
      <p className="text-sm font-semibold text-[#421c65]">EPR Compass account setup</p>
      <h1 className="mt-2 text-3xl font-semibold">Welcome to EPR Compass</h1>
      <p className="mt-2 text-sm text-slate-600">Your email has been verified{email ? <>: <strong>{email}</strong></> : ''}.</p>
      <ol aria-label="Signup progress" className="mt-6 grid grid-cols-3 gap-2 text-xs sm:text-sm">
        {['Email OTP ✓', 'Password', 'Choose portal'].map((label, index) => {
          const current = index === (step === 1 ? 1 : 2);
          const done = index === 0 || (index === 1 && step === 2);
          return <li key={label} className={`rounded-lg border px-3 py-2 ${done ? 'border-purple-200 bg-purple-100 text-[#421c65]' : current ? 'border-[#421c65] bg-white text-[#421c65]' : 'border-slate-200 text-slate-500'}`}>{index + 1}. {label}</li>;
        })}
      </ol>
      {error && <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {!loaded && !error && <p role="status" className="mt-5 text-sm text-slate-600">Loading your account…</p>}
      {loaded && step === 1 && <section className="mt-7 rounded-xl border border-purple-200 bg-white p-5 sm:p-7">
        <h2 className="text-xl font-semibold">Set your password</h2>
        <p className="mt-2 text-sm text-slate-600">Choose a password to use when you sign in.</p>
        <form onSubmit={savePassword} className="mt-5 space-y-4">
          <label className="block text-sm font-medium">Password<input required minLength={8} maxLength={128} autoComplete="new-password" type="password" value={password} onChange={event => setPassword(event.target.value)} className={inputClass} /></label>
          <label className="block text-sm font-medium">Confirm password<input required minLength={8} maxLength={128} autoComplete="new-password" type="password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} className={inputClass} /></label>
          <button disabled={busy} className={buttonClass}>{busy ? 'Saving password…' : 'Save password and continue'}</button>
        </form>
      </section>}
      {loaded && step === 2 && <section className="mt-7 rounded-xl border border-purple-200 bg-white p-5 sm:p-7">
        <h2 className="text-xl font-semibold">Choose your portal</h2>
        <p className="mt-2 text-sm text-slate-600">You will enter the portal immediately. Complete your profile and upload documents there, then send them to the team for review. Your access stays active during review.</p>
        <form onSubmit={activateWorkspace} className="mt-5 space-y-4">
          <fieldset className="grid gap-3 sm:grid-cols-2"><legend className="sr-only">Portal type</legend>
            {WORKSPACES.map(option => <label key={option.value} className={`cursor-pointer rounded-xl border p-4 ${workspace === option.value ? 'border-[#421c65] bg-purple-50 ring-1 ring-[#421c65]' : 'border-slate-200'}`}>
              <input type="radio" name="workspace_type" value={option.value} checked={workspace === option.value} onChange={() => setWorkspace(option.value)} className="mr-2 accent-[#421c65]" />
              <span className="font-semibold">{option.title}</span><span className="mt-2 block text-sm leading-5 text-slate-600">{option.description}</span>
            </label>)}
          </fieldset>
          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={busy} onClick={() => { setStep(1); setError(''); }} className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-4 text-sm font-semibold">Back</button>
            <button disabled={busy || !workspace} className={buttonClass}>{busy ? 'Opening portal…' : 'Open my portal'}</button>
          </div>
        </form>
      </section>}
      <Link href="/contact" className="mt-8 inline-block text-sm text-[#421c65]">Contact support</Link>
    </div>
  </main>;
}
