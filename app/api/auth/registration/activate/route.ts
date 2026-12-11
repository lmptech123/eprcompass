import { NextRequest, NextResponse } from 'next/server';
import { createServerComponentClient } from '@/lib/supabase/createServerComponentClient';
import { adminEprClient } from '@/lib/supabase/adminEprClient';
import { rejectUnsafeWorkspaceWrite } from '@/lib/saas/requestGuard';

function cleanMetadata(value: unknown) {
  return typeof value === 'string' ? value.trim().slice(0, 160) : '';
}

export async function POST(request: NextRequest) {
  const rejected = rejectUnsafeWorkspaceWrite(request);
  if (rejected) return rejected;

  try {
    const sessionDb = await createServerComponentClient();
    const { data: { user } } = await sessionDb.auth.getUser();
    if (!user || !user.email_confirmed_at || !user.email) {
      return NextResponse.json({ error: 'Verify your email before opening a portal.' }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const workspaceType = body?.workspace_type;
    if (workspaceType !== 'pibo' && workspaceType !== 'pwp') {
      return NextResponse.json({ error: 'Choose a PIBO or PWP portal.' }, { status: 400 });
    }
    const role = workspaceType === 'pibo' ? 'client' : 'recycler';
    const destination = role === 'client' ? '/portal/dashboard' : '/recycler-portal/dashboard';
    const db = adminEprClient() as any;
    const email = user.email.trim().toLowerCase();
    const metadata = user.user_metadata || {};
    const fullName = cleanMetadata(metadata.full_name || metadata.name);
    const companyName = cleanMetadata(metadata.company_name || metadata.organization_name);

    const { data: existingProfile, error: profileReadError } = await db
      .from('profiles').select('role, full_name, company_name').eq('id', user.id).maybeSingle();
    if (profileReadError) throw profileReadError;
    if (existingProfile?.role && existingProfile.role !== role) {
      return NextResponse.json({ error: 'This account already belongs to a different portal. Contact support to change it.' }, { status: 409 });
    }

    let existingWorkspace: any = null;
    if (role === 'client') {
      const { data, error } = await db.from('clients').select('id, profile_id').eq('profile_id', user.id).maybeSingle();
      if (error) throw error;
      existingWorkspace = data;
      if (!existingWorkspace) {
        const { data: emailMatch, error: emailError } = await db.from('clients').select('id, profile_id').eq('email', email).maybeSingle();
        if (emailError) throw emailError;
        if (emailMatch?.profile_id && emailMatch.profile_id !== user.id) {
          return NextResponse.json({ error: 'A company account already uses this email. Contact support to link it safely.' }, { status: 409 });
        }
        existingWorkspace = emailMatch;
      }
    } else {
      const { data, error } = await db.from('recyclers').select('id, user_id, profile_id').eq('user_id', user.id).limit(1).maybeSingle();
      if (error) throw error;
      existingWorkspace = data;
      if (!existingWorkspace) {
        const { data: profileMatch, error: profileError } = await db.from('recyclers').select('id, user_id, profile_id').eq('profile_id', user.id).limit(1).maybeSingle();
        if (profileError) throw profileError;
        existingWorkspace = profileMatch;
      }
      if (existingWorkspace?.user_id && existingWorkspace.user_id !== user.id) {
        return NextResponse.json({ error: 'This recycler workspace is already linked to another account.' }, { status: 409 });
      }
    }

    if (existingProfile) {
      const profileUpdates: Record<string, string> = {};
      if (!existingProfile.role) profileUpdates.role = role;
      if (!existingProfile.full_name && fullName) profileUpdates.full_name = fullName;
      if (!existingProfile.company_name && companyName) profileUpdates.company_name = companyName;
      if (Object.keys(profileUpdates).length) {
        const { error } = await db.from('profiles').update(profileUpdates).eq('id', user.id);
        if (error) throw error;
      }
    } else {
      const { error } = await db.from('profiles').insert({
        id: user.id,
        role,
        full_name: fullName || null,
        company_name: companyName || null,
      });
      if (error) throw error;
    }

    if (role === 'client') {
      if (existingWorkspace) {
        const { error } = await db.from('clients').update({ profile_id: user.id }).eq('id', existingWorkspace.id).is('profile_id', null);
        if (error) throw error;
      } else {
        const { error } = await db.from('clients').insert({ profile_id: user.id, email, name: companyName || fullName || 'New company' });
        if (error) throw error;
      }
    } else if (existingWorkspace) {
      const { error } = await db.from('recyclers').update({ user_id: user.id, profile_id: user.id }).eq('id', existingWorkspace.id);
      if (error) throw error;
    } else {
      const recyclerName = companyName || fullName || 'New recycling business';
      const { error } = await db.from('recyclers').insert({
        user_id: user.id,
        profile_id: user.id,
        email,
        contact_email: email,
        name: recyclerName,
        company_name: recyclerName,
      });
      if (error) throw error;
    }

    return NextResponse.json({ activated: true, destination }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('[registration/activate] Portal activation failed', error);
    return NextResponse.json({ error: 'We could not activate your portal. Please retry or contact support.' }, { status: 503 });
  }
}
