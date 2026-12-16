import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');

test('every application data table has matching accessible headers and narrow-screen labels',()=>{
  let count=0;
  for(const path of readdirSync(new URL('src/',root),{recursive:true})){
    if(!path.endsWith('.tsx'))continue;
    const source=read('src/'+path);
    for(const [table] of source.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/g)){
      count++;
      assert.match(table,/className="responsive-table" role="table"/);
      assert.match(table,/<thead role="rowgroup">/);
      const headers=[...table.matchAll(/<th scope="col" role="columnheader">([^<]+)<\/th>/g)].map(x=>x[1].trim());
      const labels=[...table.matchAll(/<span className="cell-label" aria-hidden="true">([^<]+)<\/span>/g)].map(x=>x[1].trim());
      assert.ok(headers.length>0,path);
      assert.deepEqual(labels,headers,path);
      assert.equal((table.match(/<td role="cell">/g)||[]).length,headers.length,path);
    }
  }
  assert.equal(count,10);
});
test('responsive table rules retain readable cells and a contained scrolling fallback',()=>{
  const css=read('src/app/globals.css');
  assert.match(css,/\.table-scroll\{position:relative;[^}]*overflow-x:auto;[^}]*container-type:inline-size/);
  assert.match(css,/@container \(max-width: 48rem\)/);
  assert.match(css,/@container \(max-width: 25rem\)/);
  assert.match(css,/\.responsive-table td:has\(form\)\{display:block;min-width:0\}/);
  assert.match(css,/\.responsive-table td form button\{width:100%;min-height:46px\}/);
  assert.doesNotMatch(css,/overflow-x:\s*hidden/);
});
test('workspace navigation is one disclosure with accessible state and existing sign-out action',()=>{
  const shell=read('src/components/shell.tsx'), menu=read('src/components/workspace-menu.tsx');
  assert.match(shell,/<WorkspaceMenu>/);
  assert.equal((shell.match(/action=\{signOut\}/g)||[]).length,1);
  assert.match(menu,/aria-controls=\{id\}/);
  assert.match(menu,/aria-expanded=\{open\}/);
  assert.match(menu,/event.key === 'Escape'/);
  assert.match(menu,/event.target.closest\('a'\)/);
});
test('administrator destructive actions retain required confirmation and form fields',()=>{
  const page=read('src/app/admin/page.tsx'),form=read('src/components/admin-fields.tsx');
  assert.match(page,/operation="active"[^>]*confirmation=\{x\.active\s*\?\s*'Confirm deactivation'\s*:\s*'Confirm reactivation'\}/);
  assert.match(page,/operation="guardian"\s+label="Revoke"\s+confirmation="Confirm revocation"/);
  assert.match(form,/showModal\(\)/);
  assert.match(form,/onClose=\{.*focus\(\)/);
  assert.match(form,/type="checkbox" name="confirmed" required/);
});
