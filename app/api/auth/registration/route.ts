import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createServerComponentClient } from '@/lib/supabase/createServerComponentClient';

export async function GET() {
  try {
    const db:SupabaseClient=await createServerComponentClient();
    const {data:{user}}=await db.auth.getUser();
    if (!user) return NextResponse.json({error:'Sign in required'},{status:401});
    const {data,error}=await db.from('registration_profiles').select('*').eq('user_id',user.id).maybeSingle();
    if(error) throw error;
    return NextResponse.json({registration:data,email:user.email},{headers:{'Cache-Control':'private, no-store'}});
  } catch {return NextResponse.json({error:'Onboarding is unavailable. Please contact support.'},{status:503});}
}
