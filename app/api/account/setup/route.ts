import { NextRequest, NextResponse } from 'next/server';
import { createServerComponentClient } from '@/lib/supabase/createServerComponentClient';
import { adminEprClient } from '@/lib/supabase/adminEprClient';
import { rejectUnsafeWorkspaceWrite } from '@/lib/saas/requestGuard';
import { getRecyclerOnboardingProgress } from '@/lib/recyclerPortal/recyclerOnboardingApplication';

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

function present(value: unknown) {
  return typeof value === 'string' ? value.trim().length > 0 : value != null;
}

async function snapshot(userId: string): Promise<SetupSnapshot | null> {
  const db = adminEprClient() as any;
  const { data: profile, error: profileError } = await db.from('profiles')
    .select('role, full_name, company_name, phone, state, comms_region').eq('id', userId).maybeSingle();
  if (profileError) throw profileError;
  if (profile?.role !== 'client' && profile?.role !== 'recycler') return null;

  const { data: registration, error: registrationError } = await db.from('registration_profiles')
    .select('status, review_reason, review_submitted_at').eq('user_id', userId).maybeSingle();
  if (registrationError) throw registrationError;

  if (profile.role === 'client') {
    const { data: client, error: clientError } = await db.from('clients')
      .select('id, business_activity').eq('profile_id', userId).maybeSingle();
    if (clientError) throw clientError;
    if (!client) return null;
    const { count, error: documentsError } = await db.from('documents')
      .select('id', { count: 'exact', head: true }).eq('client_id', client.id);
    if (documentsError) throw documentsError;
    const complete = [profile.full_name, profile.company_name, profile.phone, profile.state, client.business_activity]
      .filter(present).length;
    const documentCount = count ?? 0;
    const total = 5;
    const profilePercent = Math.round((complete / total) * 100);
    const setupPercent = Math.round(((complete + (documentCount > 0 ? 1 : 0)) / (total + 1)) * 100);
    const submitted = Boolean(registration?.review_submitted_at);
    return {
      role: 'client', profileComplete: complete, profileRequired: total, profilePercent, setupPercent, documentCount,
      reviewStatus: submitted ? registration?.status || 'pending' : null,
      reviewReason: submitted ? registration?.review_reason || null : null,
      profileHref: '/portal/profile', detailsHref: '/portal/onboarding', documentsHref: '/portal/documents',
      canSubmit: complete === total && documentCount > 0 && registration?.status !== 'approved',
    };
  }

  const { data: recycler, error: recyclerError } = await db.from('recyclers')
    .select('id, name, contact_phone, contact_address, city, state, epr_categories')
    .eq('user_id', userId).limit(1).maybeSingle();
  if (recyclerError) throw recyclerError;
  if (!recycler) return null;
  const { count, error: documentsError } = await db.from('recycler_documents')
    .select('id', { count: 'exact', head: true }).eq('recycler_id', recycler.id);
  if (documentsError) throw documentsError;
  const { data: onboarding, error: onboardingError } = await db.from('recycler_onboarding_applications')
    .select('application_data').eq('recycler_id', recycler.id).maybeSingle();
  if (onboardingError) throw onboardingError;
  const applicationProgress = getRecyclerOnboardingProgress(onboarding?.application_data);
  const complete = [
    recycler.name,
    recycler.contact_phone,
    recycler.contact_address,
    recycler.city,
    recycler.state,
    Array.isArray(recycler.epr_categories) && recycler.epr_categories.length > 0,
  ].filter(present).length;
  const documentCount = count ?? 0;
  const total = 6;
  const profilePercent = Math.round((complete / total) * 100);
  const setupPercent = Math.round(((complete + applicationProgress.completed + (documentCount > 0 ? 1 : 0)) / (total + applicationProgress.required + 1)) * 100);
  const submitted = Boolean(registration?.review_submitted_at);
  return {
    role: 'recycler', profileComplete: complete, profileRequired: total, profilePercent, setupPercent, documentCount,
    applicationPercent: applicationProgress.percent, applicationReady: applicationProgress.ready,
    reviewStatus: submitted ? registration?.status || 'pending' : null,
    reviewReason: submitted ? registration?.review_reason || null : null,
    profileHref: '/recycler-portal/profile#recycler-onboarding-application', detailsHref: null, documentsHref: '/recycler-portal/my-documents',
    canSubmit: complete === total && applicationProgress.ready && documentCount > 0 && registration?.status !== 'approved',
  };
}

export async function GET() {
  try {
    const sessionDb = await createServerComponentClient();
    const { data: { user } } = await sessionDb.auth.getUser();
    if (!user?.email) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
    const data = await snapshot(user.id);
    if (!data) return NextResponse.json({ error: 'Portal setup is unavailable for this account.' }, { status: 404 });
    return NextResponse.json(data, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return NextResponse.json({ error: 'Account setup progress is temporarily unavailable.' }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const rejected = rejectUnsafeWorkspaceWrite(request);
  if (rejected) return rejected;
  try {
    const sessionDb = await createServerComponentClient();
    const { data: { user } } = await sessionDb.auth.getUser();
    if (!user?.email) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
    const data = await snapshot(user.id);
    if (!data) return NextResponse.json({ error: 'Portal setup is unavailable for this account.' }, { status: 404 });
    if (data.profileComplete < data.profileRequired || data.documentCount < 1 || (data.role === 'recycler' && !data.applicationReady)) {
      return NextResponse.json({
        error: data.role === 'recycler'
          ? 'Complete the recycler onboarding application, finish the required profile details, and upload at least one document before sending for review.'
          : 'Complete every required profile field and upload at least one document before sending for review.',
      }, { status: 409 });
    }
    if (data.reviewStatus === 'approved') {
      return NextResponse.json({ error: 'This profile is already approved. Your portal remains active.' }, { status: 409 });
    }

    const db = adminEprClient() as any;
    const purpose = data.role === 'client' ? 'company' : 'recycler';
    let fullName = '';
    let companyName = '';
    let businessActivity: string | null = null;
    if (data.role === 'client') {
      const [{ data: profile }, { data: client }] = await Promise.all([
        db.from('profiles').select('full_name, company_name, comms_region').eq('id', user.id).maybeSingle(),
        db.from('clients').select('business_activity').eq('profile_id', user.id).maybeSingle(),
      ]);
      fullName = profile?.full_name || '';
      companyName = profile?.company_name || '';
      businessActivity = client?.business_activity || null;
    } else {
      const [{ data: recycler }, { data: profile }] = await Promise.all([
        db.from('recyclers').select('id, name').eq('user_id', user.id).limit(1).maybeSingle(),
        db.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
      ]);
      const { data: onboarding } = recycler?.id
        ? await db.from('recycler_onboarding_applications').select('application_data').eq('recycler_id', recycler.id).maybeSingle()
        : { data: null };
      companyName = onboarding?.application_data?.legalEntityName || recycler?.name || '';
      fullName = onboarding?.application_data?.signatoryName || profile?.full_name || '';
    }

    if (!fullName || !companyName) {
      return NextResponse.json({ error: 'Save your name and organisation details before sending for review.' }, { status: 409 });
    }
    const { data: prior, error: priorError } = await db.from('registration_profiles')
      .select('status, review_submitted_at').eq('user_id', user.id).maybeSingle();
    if (priorError) throw priorError;
    if (prior?.status === 'pending' && prior.review_submitted_at) {
      const { data: existingNotification, error: notificationReadError } = await db.from('notifications')
        .select('id').eq('delivery_key', `profile_review:${user.id}:${prior.review_submitted_at}`).limit(1).maybeSingle();
      if (notificationReadError) throw notificationReadError;
      if (existingNotification) return NextResponse.json({ submitted: true, reviewStatus: 'pending', alreadySubmitted: true });
    }
    const submittedAt = prior?.status === 'pending' && prior.review_submitted_at
      ? prior.review_submitted_at
      : new Date().toISOString();
    const { error: saveError } = await db.from('registration_profiles').upsert({
      user_id: user.id,
      full_name: fullName,
      purpose,
      company_name: companyName,
      country: 'India',
      business_activity: businessActivity,
      status: 'pending',
      review_submitted_at: submittedAt,
      reviewed_at: null,
      reviewed_by: null,
      review_reason: null,
      created_at: submittedAt,
    }, { onConflict: 'user_id' });
    if (saveError) throw saveError;

    const deliveryKey = `profile_review:${user.id}:${submittedAt}`;
    const { data: alreadyNotified, error: notificationReadError } = await db.from('notifications')
      .select('id').eq('delivery_key', deliveryKey).limit(1).maybeSingle();
    if (notificationReadError) throw notificationReadError;
    if (!alreadyNotified) {
      const { data: reviewers, error: reviewersError } = await db.from('profiles').select('id').in('role', ['admin', 'manager']);
      if (reviewersError) throw reviewersError;
      const portalLabel = data.role === 'client' ? 'PIBO / Client' : 'PWP / Recycler';
      const message = `New ${portalLabel} profile submitted by ${fullName} (${user.email}) for ${companyName}. Profile is complete and ${data.documentCount} document(s) are ready. Open Registration Reviews to inspect the profile and documents.`;
      const rows = (reviewers || []).map((reviewer: { id: string }) => ({
        profile_id: reviewer.id,
        type: 'system',
        message,
        link: '/admin/registrations',
        delivery_key: deliveryKey,
      }));
      if (rows.length) {
        const { error: notifyError } = await db.from('notifications').insert(rows);
        if (notifyError) throw notifyError;
      }
    }
    return NextResponse.json({ submitted: true, reviewStatus: 'pending' }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('[account/setup] Review submission failed', error);
    return NextResponse.json({ error: 'We could not send the profile for review. Please retry.' }, { status: 503 });
  }
}
