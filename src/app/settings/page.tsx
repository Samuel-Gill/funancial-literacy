import {requireMembership} from '@/lib/auth/context';
import {preferences} from '@/lib/theme/preferences';
import {themes} from '@/lib/theme/palette.mjs';
import {Shell} from '@/components/shell';
import {saveSettings} from './actions';
import {ThemeForm} from '@/components/theme-form';
export const dynamic='force-dynamic';
export default async function Settings({searchParams}:{searchParams:Promise<{membership?:string;saved?:string}>}){const {membership,saved}=await searchParams;const {client,user,m}=await requireMembership(membership,'either');const kind=m.role==='student'?'student':'adult';const p=await preferences(client,user.id,m.tenant_id,kind);const available=Object.entries(themes).filter(([,t])=>t.kind===kind||t.kind==='both').map(([id,t])=>({id,name:t.name}));return <Shell kind={kind} p={p} membership={m.id}><h1>Make it yours</h1><p>Choose your colors and reading preferences.</p>{saved==='1'&&<p role="status" className="notice">Your settings have been saved to your account.</p>}<ThemeForm action={saveSettings} membership={m.id} kind={kind} p={p} available={available}/></Shell>}
