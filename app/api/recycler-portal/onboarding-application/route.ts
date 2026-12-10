import { NextRequest, NextResponse } from 'next/server';
import { rejectUnsafeWorkspaceWrite } from '@/lib/saas/requestGuard';
import { resolveRecyclerActor, adminClient } from '@/lib/recyclerPortal/recyclerAuth';
import { sanitizeRecyclerOnboardingApplication } from '@/lib/recyclerPortal/recyclerOnboardingApplication';

export async function GET() {
  const actor = await resolveRecyclerActor();
  if (!actor) return NextResponse.json({ error: 'Recycler sign-in is required.' }, { status: 401 });
  if (actor.memberRole !== 'OWNER') return NextResponse.json({ error: 'Only the primary recycler account can access this application.' }, { status: 403 });

  try {
    const db = adminClient() as any;
    const [{ data: saved, error: savedError }, { data: review, error: reviewError }, { data: recycler, error: recyclerError }] = await Promise.all([
      db.from('recycler_onboarding_applications')
        .select('application_data')
        .eq('recycler_id', actor.recyclerId)
        .maybeSingle(),
      db.from('registration_profiles')
        .select('status, review_reason, review_submitted_at')
        .eq('user_id', actor.userId)
        .maybeSingle(),
      db.from('recyclers')
        .select('name, contact_email, contact_phone')
        .eq('id', actor.recyclerId)
        .maybeSingle(),
    ]);
    if (savedError) throw savedError;
    if (reviewError) throw reviewError;
    if (recyclerError) throw recyclerError;

    const application = sanitizeRecyclerOnboardingApplication(saved?.application_data);
    if (!application.legalEntityName && recycler?.name) application.legalEntityName = recycler.name;
    if (!application.officialEmail && recycler?.contact_email) application.officialEmail = recycler.contact_email;
    if (!application.contactNumber && recycler?.contact_phone) application.contactNumber = recycler.contact_phone;

    const submitted = Boolean(review?.review_submitted_at);
    return NextResponse.json({
      application,
      reviewStatus: submitted ? review?.status ?? 'pending' : null,
      reviewReason: submitted ? review?.review_reason ?? '' : '',
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('[recycler onboarding] Load failed', error);
    return NextResponse.json({ error: 'The onboarding application is temporarily unavailable.' }, { status: 503 });
  }
}

export async function PATCH(request: NextRequest) {
  const rejected = rejectUnsafeWorkspaceWrite(request);
  if (rejected) return rejected;

  const actor = await resolveRecyclerActor();
  if (!actor) return NextResponse.json({ error: 'Recycler sign-in is required.' }, { status: 401 });
  if (actor.memberRole !== 'OWNER') return NextResponse.json({ error: 'Only the primary recycler account can edit this application.' }, { status: 403 });

  try {
    const rawBody = await request.text();
    if (rawBody.length > 200_000) return NextResponse.json({ error: 'The application is too large to save.' }, { status: 413 });
    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'The application request is not valid JSON.' }, { status: 400 });
    }
    if (!body || typeof body !== 'object' || Array.isArray(body) || !('application' in body) || !body.application || typeof body.application !== 'object' || Array.isArray(body.application)) {
      return NextResponse.json({ error: 'A valid onboarding application is required.' }, { status: 400 });
    }

    const db = adminClient() as any;
    const { data: review, error: reviewError } = await db.from('registration_profiles')
      .select('status, review_submitted_at')
      .eq('user_id', actor.userId)
      .maybeSingle();
    if (reviewError) throw reviewError;
    if (review?.status === 'approved') {
      return NextResponse.json({ error: 'This application has already been approved.' }, { status: 409 });
    }
    if (review?.status === 'pending' && review.review_submitted_at) {
      return NextResponse.json({ error: 'The application is in review and cannot be edited right now.' }, { status: 409 });
    }

    const application = sanitizeRecyclerOnboardingApplication(body.application);
    const { error: saveError } = await db.from('recycler_onboarding_applications').upsert({
      recycler_id: actor.recyclerId,
      user_id: actor.userId,
      application_data: application,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'recycler_id' });
    if (saveError) throw saveError;

    return NextResponse.json({ saved: true, application }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('[recycler onboarding] Save failed', error);
    return NextResponse.json({ error: 'The onboarding application could not be saved. Please retry.' }, { status: 503 });
  }
}
