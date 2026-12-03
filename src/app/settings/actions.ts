'use server';
import {requireMembership} from '@/lib/auth/context';
import {themes} from '@/lib/theme/palette.mjs';
import {redirect} from 'next/navigation';
import {z} from 'zod';
export async function saveSettings(form:FormData){
 const id=z.uuid().safeParse(form.get('membership')); if(!id.success) redirect('/workspace');
 const {client,user,m}=await requireMembership(id.data,'either');const kind=m.role==='student'?'student':'adult';
 const theme=String(form.get('theme')??''); if(!Object.hasOwn(themes,theme)||!['both',kind].includes(themes[theme as keyof typeof themes].kind)) throw new Error('Invalid theme');
 const {error}=await client.from('preferences').upsert({user_id:user.id,tenant_id:m.tenant_id,surface:kind,theme,large_text:form.get('large_text')==='on',reduced_motion:form.get('reduced_motion')==='on',high_contrast:form.get('high_contrast')==='on',density:kind==='adult'&&form.get('density')==='compact'?'compact':'comfortable'},{onConflict:'tenant_id,user_id,surface'});if(error)throw new Error('Unable to save settings');redirect(`/settings?membership=${m.id}&saved=1`);
}
