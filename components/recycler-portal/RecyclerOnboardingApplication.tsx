'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  createEmptyRecyclerOnboardingApplication,
  getRecyclerOnboardingProgress,
  RECYCLER_ONBOARDING_SECTIONS,
  sanitizeRecyclerOnboardingApplication,
  type RecyclerApplicationField,
  type RecyclerApplicationValue,
  type RecyclerOnboardingApplication as ApplicationData,
} from '@/lib/recyclerPortal/recyclerOnboardingApplication';

type ReviewStatus = 'pending' | 'approved' | 'rejected' | null;

function inputType(type: RecyclerApplicationField['type']) {
  return type === 'email' || type === 'tel' || type === 'url' || type === 'date' ? type : 'text';
}

function ApplicationField({
  field,
  value,
  onChange,
  disabled,
}: {
  field: RecyclerApplicationField;
  value: RecyclerApplicationValue;
  onChange: (name: string, next: RecyclerApplicationValue) => void;
  disabled: boolean;
}) {
  const inputId = `recycler-onboarding-${field.name}`;
  const baseClass = 'mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-[#ef7900] focus:ring-2 focus:ring-[#ef7900]/20 disabled:bg-slate-50 disabled:text-slate-600';

  return (
    <div className={field.type === 'checkboxes' || field.type === 'textarea' ? 'sm:col-span-2' : ''}>
      {field.type === 'checkboxes' ? (
        <fieldset>
          <legend className="text-sm font-semibold text-slate-800">
            {field.label}{field.required && <span className="ml-1 text-rose-600" aria-hidden="true">*</span>}
          </legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {(field.options ?? []).map(option => {
              const selected = Array.isArray(value) && value.includes(option);
              return (
                <label key={option} className="flex min-h-11 items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 hover:border-slate-300">
                  <input
                    type="checkbox"
                    checked={selected}
                    disabled={disabled}
                    onChange={event => {
                      const current = Array.isArray(value) ? value : [];
                      onChange(field.name, event.target.checked ? [...current, option] : current.filter(item => item !== option));
                    }}
                    className="mt-0.5 h-4 w-4 accent-[#421c65]"
                  />
                  <span>{option}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : (
        <label htmlFor={inputId} className="block text-sm font-semibold text-slate-800">
          {field.label}{field.required && <span className="ml-1 text-rose-600" aria-hidden="true">*</span>}
          {field.type === 'textarea' ? (
            <textarea
              id={inputId}
              value={typeof value === 'string' ? value : ''}
              onChange={event => onChange(field.name, event.target.value)}
              maxLength={4000}
              rows={3}
              required={field.required}
              disabled={disabled}
              className={`${baseClass} min-h-24 resize-y`}
            />
          ) : field.type === 'select' ? (
            <select
              id={inputId}
              value={typeof value === 'string' ? value : ''}
              onChange={event => onChange(field.name, event.target.value)}
              required={field.required}
              disabled={disabled}
              className={baseClass}
            >
              <option value="">Select an option</option>
              {(field.options ?? []).map(option => <option key={option} value={option}>{option}</option>)}
            </select>
          ) : (
            <input
              id={inputId}
              type={inputType(field.type)}
              value={typeof value === 'string' ? value : ''}
              onChange={event => onChange(field.name, event.target.value)}
              maxLength={500}
              required={field.required}
              disabled={disabled}
              autoComplete="off"
              className={baseClass}
            />
          )}
          {field.helper && <span className="mt-1.5 block text-xs font-normal leading-5 text-slate-500">{field.helper}</span>}
        </label>
      )}
      {field.type === 'checkboxes' && field.helper && <p className="mt-1.5 text-xs text-slate-500">{field.helper}</p>}
    </div>
  );
}

export default function RecyclerOnboardingApplication() {
  const [application, setApplication] = useState<ApplicationData>(createEmptyRecyclerOnboardingApplication);
  const [reviewStatus, setReviewStatus] = useState<ReviewStatus>(null);
  const [reviewReason, setReviewReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedAt, setSavedAt] = useState('');
  const progress = useMemo(() => getRecyclerOnboardingProgress(application), [application]);
  const readOnly = reviewStatus === 'pending' || reviewStatus === 'approved';

  useEffect(() => {
    let active = true;
    fetch('/api/recycler-portal/onboarding-application', { cache: 'no-store' })
      .then(async response => {
        const value = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(value.error || 'The onboarding application could not be loaded.');
        if (!active) return;
        setApplication(sanitizeRecyclerOnboardingApplication(value.application));
        setReviewStatus(value.reviewStatus ?? null);
        setReviewReason(value.reviewReason ?? '');
      })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : 'The onboarding application could not be loaded.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function changeField(name: string, value: RecyclerApplicationValue) {
    setApplication(current => ({ ...current, [name]: value }));
    setSavedAt('');
  }

  async function saveApplication(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/recycler-portal/onboarding-application', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ application }),
      });
      const value = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(value.error || 'The application could not be saved.');
      setApplication(sanitizeRecyclerOnboardingApplication(value.application ?? application));
      setSavedAt(new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The application could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section id="recycler-onboarding-application" className="scroll-mt-6 rounded-2xl border border-[#e7d9f0] bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#b85c00]">EPR Compass · Recycler onboarding</p>
          <h2 className="mt-1 text-xl font-bold text-[#281149]">Recycler onboarding application</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Complete the applicable details in sections A–K. Save a draft at any time, then upload supporting files in My Documents before sending the profile for review.</p>
        </div>
        <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${reviewStatus === 'approved' ? 'bg-emerald-100 text-emerald-800' : reviewStatus === 'pending' ? 'bg-amber-100 text-amber-900' : reviewStatus === 'rejected' ? 'bg-rose-100 text-rose-800' : 'bg-violet-100 text-[#421c65]'}`}>
          {reviewStatus === 'approved' ? 'Approved' : reviewStatus === 'pending' ? 'In review' : reviewStatus === 'rejected' ? 'Changes requested' : 'Draft'}
        </span>
      </div>

      <div className="mt-5 rounded-xl bg-[#f7f1fb] p-4">
        <div className="flex items-center justify-between gap-3 text-sm text-[#281149]">
          <span className="font-semibold">Required details</span>
          <span className="font-bold">{progress.percent}%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
          <div className="h-full rounded-full bg-[#ef7900] transition-all" style={{ width: `${progress.percent}%` }} />
        </div>
        <p className="mt-2 text-xs text-slate-600">{progress.completed} of {progress.required} required details are complete. Fields marked with * are needed to send the application for review.</p>
      </div>

      {reviewStatus === 'pending' && <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Your application is with the EPR Compass team for review. You can continue using the portal while it is reviewed.</p>}
      {reviewStatus === 'approved' && <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">This onboarding application has been approved.</p>}
      {reviewStatus === 'rejected' && reviewReason && <p role="status" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">Changes requested: {reviewReason}</p>}
      {error && <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {loading && <p className="mt-4 text-sm text-slate-500">Loading saved application…</p>}

      {!loading && (
        <form onSubmit={saveApplication} className="mt-4 space-y-3">
          {RECYCLER_ONBOARDING_SECTIONS.map((section, sectionIndex) => (
            <details key={section.id} open={sectionIndex === 0} className="group rounded-xl border border-slate-200 bg-white">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-4 p-4 marker:hidden [&::-webkit-details-marker]:hidden">
                <span>
                  <span className="block font-semibold text-[#281149]">{section.title}</span>
                  {section.description && <span className="mt-1 block text-xs leading-5 text-slate-500">{section.description}</span>}
                </span>
                <span aria-hidden="true" className="mt-0.5 text-lg font-semibold text-[#b85c00] transition-transform group-open:rotate-180">⌄</span>
              </summary>
              <div className="grid grid-cols-1 gap-4 border-t border-slate-100 p-4 sm:grid-cols-2">
                {section.fields.map(field => (
                  <ApplicationField
                    key={field.name}
                    field={field}
                    value={application[field.name] ?? ''}
                    onChange={changeField}
                    disabled={readOnly}
                  />
                ))}
                {section.id === 'documents' && (
                  <div className="sm:col-span-2">
                    <Link href="/recycler-portal/my-documents" className="inline-flex min-h-11 items-center rounded-xl border border-[#421c65] px-4 text-sm font-semibold text-[#421c65] hover:bg-[#f7f1fb]">
                      Open My Documents to upload files <span aria-hidden="true" className="ml-2">→</span>
                    </Link>
                  </div>
                )}
                {section.id === 'bank' && (
                  <p className="sm:col-span-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">Bank details are kept in the restricted onboarding application and are not part of your public recycler profile. You may leave this section blank when it is not applicable.</p>
                )}
              </div>
            </details>
          ))}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button type="submit" disabled={saving || readOnly} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#421c65] px-5 text-sm font-semibold text-white hover:bg-[#351650] disabled:cursor-not-allowed disabled:opacity-50">
              {saving ? 'Saving application…' : 'Save application draft'}
            </button>
            {savedAt && <p role="status" className="text-sm text-emerald-700">Saved at {savedAt}.</p>}
            {readOnly && <p className="text-sm text-slate-500">Editing is paused while the application is in review or already approved.</p>}
          </div>
        </form>
      )}
    </section>
  );
}
