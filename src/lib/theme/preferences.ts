import 'server-only';
import {resolveTheme} from './palette.mjs';
import type {db} from '@/lib/supabase/server';
export type Preferences={theme:string;large_text:boolean;reduced_motion:boolean;high_contrast:boolean;density:'comfortable'|'compact'};
export async function preferences(client:Awaited<ReturnType<typeof db>>,user:string,tenant:string,kind:'student'|'adult'):Promise<Preferences>{
  const {data,error}=await client.from('preferences').select('theme,large_text,reduced_motion,high_contrast,density').eq('user_id',user).eq('tenant_id',tenant).eq('surface',kind).maybeSingle();
  if(error)throw new Error('Could not load appearance preferences');
  return {theme:resolveTheme(data?.theme??'',kind,false),large_text:data?.large_text??false,reduced_motion:data?.reduced_motion??false,high_contrast:data?.high_contrast??false,density:data?.density==='compact'?'compact':'comfortable'};
}
