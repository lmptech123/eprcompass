import { NextRequest, NextResponse } from 'next/server';
import { createServerComponentClient } from '@/lib/supabase/createServerComponentClient';

export async function PATCH(req: NextRequest) {
  try {
    const supabase = await createServerComponentClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const allowed = ['full_name', 'phone', 'state', 'company_name'];
    const updates: Record<string, string> = {};
    for (const key of allowed) {
      if (key in body && typeof body[key] === 'string') {
        const value = body[key].trim();
        const maxLength = key === 'phone' ? 40 : key === 'state' ? 100 : 160;
        if (value.length > maxLength) return NextResponse.json({ error: `${key.replace('_', ' ')} is too long` }, { status: 400 });
        updates[key] = value;
      }
    }
    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No valid fields provided' }, { status: 400 });
    }

    const { error } = await supabase.from('profiles').update(updates).eq('id', user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Server error' }, { status: 500 });
  }
}
