'use client';
import {useState} from 'react';
import {createBrowserClient} from '@supabase/ssr';
export function AdminMfa(){
 const [factor,setFactor]=useState('');const [secret,setSecret]=useState('');const [code,setCode]=useState('');const [factors,setFactors]=useState<{id:string;label:string}[]|null>(null);const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
 const client=()=>createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
 async function run(op:'list'|'enroll'|'verify'){
  setBusy(true);setMessage('');try{const c=client();if(op==='list'){const r=await c.auth.mfa.listFactors();if(r.error)throw r.error;const list=r.data.totp.map(f=>({id:f.id,label:f.friendly_name||'Authenticator'}));setFactors(list);setFactor(list[0]?.id??'');}
  else if(op==='enroll'){const r=await c.auth.mfa.enroll({factorType:'totp'});if(r.error)throw r.error;setFactor(r.data.id);setSecret(r.data.totp.secret);}
  else{const r=await c.auth.mfa.challengeAndVerify({factorId:factor,code});if(r.error)throw r.error;setSecret('');setCode('');window.location.reload();}}
  catch{setMessage('Unable to complete verification. Check your authenticator code or contact your authorized account administrator.');}finally{setBusy(false);}
 }
 return <section className="panel"><h1>Verify administrator access</h1><p>Administration requires an authenticator app. This protects student and school records.</p>{factors===null?<button disabled={busy} onClick={()=>run('list')}>Load authenticator options</button>:factors.length>0?<label>Authenticator<select value={factor} onChange={e=>setFactor(e.target.value)}>{factors.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></label>:!secret?<button disabled={busy} onClick={()=>run('enroll')}>Set up authenticator</button>:null}{secret&&<div className="notice"><p>In your authenticator app, add a time-based account named Funancial Literacy using this setup key. Keep it private.</p><code className="admin-code">{secret}</code><p>Enter the current six-digit code below.</p></div>}{factor&&<form onSubmit={e=>{e.preventDefault();void run('verify');}}><label>Authenticator code<input value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))} inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}"/></label><button disabled={busy||code.length!==6}>Verify and continue</button></form>}{message&&<p role="alert">{message}</p>}</section>;
}
