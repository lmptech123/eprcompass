import { NextRequest,NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createServerComponentClient } from '@/lib/supabase/createServerComponentClient';
import { adminEprClient } from '@/lib/supabase/adminEprClient';
import { rejectUnsafeWorkspaceWrite } from '@/lib/saas/requestGuard';
import { maskRecyclerApplicationSensitiveValues } from '@/lib/recyclerPortal/recyclerOnboardingApplication';

export async function GET(req:NextRequest) {
  try {
    const db:SupabaseClient=await createServerComponentClient();
    const {data:{user}}=await db.auth.getUser();
    if(!user) return NextResponse.json({error:'Sign in required'},{status:401});
    const reviewer=await db.rpc('registration_reviewer_allowed');
    if(reviewer.error) throw reviewer.error;
    if(!reviewer.data) return NextResponse.json({error:'Admin or manager access required'},{status:403});
    const status=req.nextUrl.searchParams.get('status') ?? 'pending';
    const page=Number(req.nextUrl.searchParams.get('page') ?? 0);
    if(!['pending','approved','rejected'].includes(status) || !Number.isInteger(page) || page<0 || page>10000) return NextResponse.json({error:'Invalid filter'},{status:400});
    const {data,error,count}=await db.from('registration_profiles').select('*',{count:'exact'}).eq('status',status).not('review_submitted_at','is',null).order('created_at').order('user_id').range(page*25,page*25+24);
    if(error) throw error;
    const admin=adminEprClient() as any;
    const rows=await Promise.all((data ?? []).map(async (row:any)=>{
      const [{data:userResult}, workspaceResult] = await Promise.all([
        admin.auth.admin.getUserById(row.user_id),
        row.purpose==='company'
          ? admin.from('clients').select('id').eq('profile_id',row.user_id).maybeSingle()
          : admin.from('recyclers').select('id').eq('user_id',row.user_id).limit(1).maybeSingle(),
      ]);
      const workspaceId=workspaceResult?.data?.id;
      const bucket=row.purpose==='company'?'client-docs':'recycler-docs';
      const docTable=row.purpose==='company'?'documents':'recycler_documents';
      let documents:any[]=[];
      if(workspaceId){
        const query=docTable==='documents'
          ? admin.from(docTable).select('id,doc_type,file_path,status,created_at').eq('client_id',workspaceId).order('created_at',{ascending:false})
          : admin.from(docTable).select('id,doc_type,file_path,file_name,status,uploaded_at').eq('recycler_id',workspaceId).order('uploaded_at',{ascending:false});
        const {data:docs}=await query;
        documents=await Promise.all((docs??[]).map(async(doc:any)=>{
          const {data:signed}=doc.file_path?await admin.storage.from(bucket).createSignedUrl(doc.file_path,600):{data:null};
          return {id:doc.id,doc_type:doc.doc_type,file_name:doc.file_name||String(doc.file_path||'').split('/').pop()||doc.doc_type,status:doc.status,uploaded_at:doc.uploaded_at||doc.created_at,download_url:signed?.signedUrl||null};
        }));
      }
      let recyclerApplication:any=null;
      if(row.purpose==='recycler' && workspaceId){
        const {data:onboarding}=await admin.from('recycler_onboarding_applications')
          .select('application_data').eq('recycler_id',workspaceId).maybeSingle();
        recyclerApplication=onboarding?.application_data
          ? maskRecyclerApplicationSensitiveValues(onboarding.application_data)
          : null;
      }
      return {...row,email:userResult?.user?.email||null,documents,recyclerApplication};
    }));
    return NextResponse.json({rows,total:count ?? 0},{headers:{'Cache-Control':'private, no-store'}});
  } catch {return NextResponse.json({error:'Registration queue is unavailable. Check configuration and migrations.'},{status:503});}
}
export async function POST(req:NextRequest) {
  const rejected=rejectUnsafeWorkspaceWrite(req);if(rejected)return rejected;
  try {
    const db:SupabaseClient=await createServerComponentClient();
    const {data:{user}}=await db.auth.getUser();
    if(!user)return NextResponse.json({error:'Sign in required'},{status:401});
    const b=await req.json().catch(()=>null);
    if(!b || typeof b.userId!=='string' || !['approved','rejected'].includes(b.decision) || typeof b.reason!=='string' || !b.reason.trim() || b.reason.length>2000) return NextResponse.json({error:'A decision and reason are required'},{status:400});
    const {error}=await db.rpc('review_registration',{p_user_id:b.userId,p_decision:b.decision,p_reason:b.reason.trim()});
    if(error)return NextResponse.json({error:error.code==='42501'?'An independent active admin or manager must review this registration.':'This registration could not be reviewed. Refresh the queue and try again.'},{status:error.code==='42501'?403:409});
    let notificationSent=false;
    try{
      const service=adminEprClient() as any;
      const {data:registration}=await service.from('registration_profiles').select('purpose').eq('user_id',b.userId).maybeSingle();
      const portal=registration?.purpose==='recycler'?'/recycler-portal/dashboard':'/portal/dashboard';
      const approved=b.decision==='approved';
      const {error:notifyError}=await service.from('notifications').insert({
        profile_id:b.userId,
        type:'system',
        message:approved
          ? 'The team reviewed and approved your profile. Your portal access remains active.'
          : `The team requested changes to your profile: ${b.reason.trim()}`,
        link:portal,
        delivery_key:`profile_review_result:${b.userId}:${new Date().toISOString()}`,
      });
      notificationSent=!notifyError;
    }catch(error){console.warn('[admin/registrations] Review result notification failed',error);}
    return NextResponse.json({saved:true,notificationSent});
  } catch {return NextResponse.json({error:'Review service is unavailable'},{status:503});}
}
