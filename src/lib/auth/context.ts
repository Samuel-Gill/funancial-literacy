import 'server-only';
import {redirect} from 'next/navigation';
import {db} from '@/lib/supabase/server';
export type Membership={id:string;tenant_id:string;role:string;organization_id:string|null;tenants:{name:string}|null};
export async function context(){
  if(!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) redirect('/login?state=setup');
  const client=await db();
  const {data:{user},error}=await client.auth.getUser();
  if(error||!user) redirect('/login');
  const {data,error:membershipError}=await client.from('memberships').select('id,tenant_id,role,organization_id,tenants(name)').eq('user_id',user.id).eq('active',true).order('id').limit(100);
  if(membershipError) throw new Error('Could not read assigned access');
  const memberships=(data??[]) as unknown as Membership[];
  return {client,user,memberships};
}
export async function requireMembership(id:string|undefined,kind:'student'|'adult'|'either'){
  const c=await context();
  const m=c.memberships.find(x=>x.id===id && (kind==='either'||(kind==='student'?x.role==='student':x.role!=='student')));
  if(!m) redirect('/workspace');
  return {...c,m};
}
