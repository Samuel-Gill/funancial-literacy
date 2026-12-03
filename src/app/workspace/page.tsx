import Link from 'next/link';
import {context} from '@/lib/auth/context';
import {signOut} from '../login/actions';
import {Brand} from '@/components/brand';
export const dynamic='force-dynamic';
export default async function Workspace(){const {memberships}=await context();return <main id="main" className="adult" data-theme="professional"><header className="topbar"><div className="brand"><Brand/>Funancial Literacy</div><form action={signOut}><button className="secondary">Sign out</button></form></header><section className="content"><p className="eyebrow">ACCOUNT ACCESS</p><h1>Choose a workspace</h1><p>Only your current assigned memberships are shown.</p><div className="tiles">{memberships.map(m=><article key={m.id}><p className="eyebrow">{m.role.replaceAll('_',' ')}</p><h2>{m.tenants?.name??'Assigned organization'}</h2><Link className="button" href={`/${m.role==='student'?'student':'adult'}?membership=${m.id}`}>Open workspace</Link></article>)}</div>{!memberships.length&&<p className="notice">No active access has been assigned. Contact your administrator.</p>}</section></main>}
