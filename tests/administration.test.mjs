import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseRoster,header} from '../src/lib/admin/csv.mjs';
const h=header.join(',');
test('roster CSV handles BOM, CRLF, quoted commas and escaped quotes',()=>{
 const [r]=parseRoster('\uFEFF'+h+'\r\nu,o,student,"Learner, ""A""",1,2026\r\n');
 assert.equal(r.display_name,'Learner, "A"');assert.equal(r.grade,'1');
});
test('roster CSV rejects malformed, oversized and missing input',()=>{
 for(const s of ['', 'wrong\n1',h+'\nu,o,student,"unterminated',h+'\nu,o,student,"A"x,1,term',h+'\nu,o,student,A,1',h+'\n'+Array(101).fill('u,o,parent,A,,').join('\n'),'x'.repeat(64001)])assert.throws(()=>parseRoster(s));
});
test('administration migration declares restricted RPCs and private data',()=>{
 const sql=readFileSync(new URL('../supabase/migrations/202612070001_v04_administration.sql',import.meta.url),'utf8');
 for(const name of ['admin_overview','admin_create_organization','admin_roster','admin_set_active','admin_guardian_link','admin_create_tenant'])assert.ok(sql.includes('function public.'+name+'('));
 for(const key of ["auth.jwt()->>'aal'","f.status='verified'",'private.admin_scope','private.admin_can_manage','private.admin_unassigned_identity','pg_advisory_xact_lock','receipt.payload<>p_rows','if not p_preview','admin.guardian.revoke','revoke all on function public.admin_overview'])assert.ok(sql.includes(key),key);
 assert.ok(sql.includes('alter table private.admin_roster_receipts enable row level security'));
 assert.ok(sql.includes('alter table private.admin_member_names enable row level security'));
});
test('admin and learning route responses are not publicly cached',()=>{
 const config=readFileSync(new URL('../next.config.ts',import.meta.url),'utf8');const proxy=readFileSync(new URL('../src/proxy.ts',import.meta.url),'utf8');
 for(const route of ['/admin/:path*','/learning/:path*']){assert.ok(config.includes(route));assert.ok(proxy.includes(route));}
});
