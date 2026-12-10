'use client';

import { Download, FileCheck2, FileText, Upload } from 'lucide-react';
import { useState } from 'react';

export type RecyclerLibraryUpload = {
  doc_type: string;
  file_name: string | null;
  status: string;
};

const TEMPLATES = [
  {
    title: 'Declaration of Truth, Completeness and Currentness',
    code: 'EPRC/DEC/01',
    docType: 'Declaration of Truth, Completeness and Currentness',
    href: '/documents/recycler-onboarding/eprc-dec-01-truth-completeness-currentness.pdf',
    description: 'Confirms that onboarding information and supporting records are accurate and up to date.',
  },
  {
    title: 'Declaration on Regulatory Status',
    code: 'EPRC/DEC/02',
    docType: 'Declaration on Regulatory Status',
    href: '/documents/recycler-onboarding/eprc-dec-02-regulatory-status.pdf',
    description: 'Discloses relevant notices, restrictions, suspensions, cancellations, and related updates.',
  },
  {
    title: 'Declaration on Credit Claim Integrity',
    code: 'EPRC/DEC/03',
    docType: 'Declaration on Credit Claim Integrity',
    href: '/documents/recycler-onboarding/eprc-dec-03-credit-claim-integrity.pdf',
    description: 'Covers duplicate, unsupported, disputed, or potentially invalid EPR credit claims.',
  },
  {
    title: 'Recycler Agreement',
    code: 'EPRC/AGR/01',
    docType: 'Recycler Agreement',
    href: '/documents/recycler-onboarding/eprc-agr-01-recycler-agreement.pdf',
    description: 'Working terms and schedules for onboarding, verification, and separately agreed services.',
  },
  {
    title: 'Compliance Representative Authorisation',
    code: 'EPRC/AUTH/01',
    docType: 'Compliance Representative Authorisation',
    href: '/documents/recycler-onboarding/eprc-auth-01-compliance-representative-authorisation.pdf',
    description: 'Names the operational contact responsible for ongoing compliance coordination.',
  },
] as const;

export default function RecyclerOnboardingDocumentLibrary({
  documents,
  onUpload,
}: {
  documents: RecyclerLibraryUpload[];
  onUpload: (docType: string) => void;
}) {
  const [reviewedTemplates, setReviewedTemplates] = useState<Record<string, boolean>>({});

  return (
    <section className="rounded-2xl border border-[#dfd4ed] bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f6effb] text-[#421c65]">
          <FileText size={20} aria-hidden="true" />
        </span>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.13em] text-[#b85c00]">EPR Compass · Recycler section</p>
          <h2 className="mt-1 text-lg font-semibold text-[#281149]">Onboarding documents and agreements</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">Read each applicable template online. Mark it reviewed to reveal its PDF copy, then upload the completed and signed document here.</p>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-950">
        These are working drafts based on the supplied samples. Complete the EPR Compass contracting-entity details and have the wording reviewed before signing. The Recycler Agreement also refers to three companion documents not included with the supplied files: Environmental Compliance Undertaking, Verification Consent, and Site Inspection Consent.
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {TEMPLATES.map(template => {
          const uploaded = documents.find(document => document.doc_type === template.docType);
          return (
            <article key={template.code} className="rounded-xl border border-slate-200 bg-[#fffdfa] p-4">
              <div className="flex items-start gap-3">
                <FileText size={19} className="mt-0.5 shrink-0 text-[#6d2d8a]" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold leading-5 text-[#281149]">{template.title}</h3>
                    <span className="rounded-full bg-[#f4ecfa] px-2 py-0.5 text-[10px] font-semibold text-[#421c65]">{template.code}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-slate-600">{template.description}</p>
                  {uploaded ? (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                      <FileCheck2 size={14} aria-hidden="true" /> Uploaded: {uploaded.file_name || uploaded.status}
                    </p>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500">No completed copy uploaded</p>
                  )}
                  <details className="mt-3 overflow-hidden rounded-lg border border-[#dfd4ed] bg-white">
                    <summary className="cursor-pointer px-3 py-2.5 text-xs font-semibold text-[#421c65] hover:bg-[#f7f1fb]">Read this document online</summary>
                    <div className="border-t border-[#dfd4ed] p-2">
                      <p className="mb-2 text-right">
                        <a href={template.href} target="_blank" rel="noreferrer" className="text-xs font-semibold text-[#421c65] underline">Open in a new tab</a>
                      </p>
                      <iframe
                        src={template.href}
                        title={`${template.title} online preview`}
                        loading="lazy"
                        className="h-[28rem] w-full rounded-md border border-slate-200 bg-white"
                      />
                    </div>
                  </details>
                  <label className="mt-3 flex min-h-10 cursor-pointer items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(reviewedTemplates[template.code])}
                      onChange={event => setReviewedTemplates(current => ({ ...current, [template.code]: event.target.checked }))}
                      className="h-4 w-4 accent-[#421c65]"
                    />
                    I have reviewed this template
                  </label>
                  <p className="-mt-1 text-[11px] leading-4 text-slate-500">This checkbox only reveals the download. It is not an agreement, declaration, or signature.</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {reviewedTemplates[template.code] && (
                      <a
                        href={template.href}
                        download
                        className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#421c65] px-3 text-xs font-semibold text-[#421c65] hover:bg-[#f7f1fb]"
                      >
                        <Download size={15} aria-hidden="true" /> Download PDF copy
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onUpload(template.docType)}
                      className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#421c65] px-3 text-xs font-semibold text-white hover:bg-[#351650]"
                    >
                      <Upload size={15} aria-hidden="true" /> Upload completed copy
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
