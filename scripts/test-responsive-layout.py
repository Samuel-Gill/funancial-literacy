from pathlib import Path
from html import escape
import re
import os
from playwright.sync_api import sync_playwright
# Optional synthetic browser layout check; never connects to Supabase or the app.
root=Path(__file__).resolve().parents[1]
css=(root/'src/app/globals.css').read_text()
nav='''<header class="topbar workspace-topbar"><a class="brand" href="#"><img class="brand-mark" alt="" width="54" height="54"><span class="brand-copy"><strong>Funancial Literacy</strong><small>Make it Make Cents!</small></span></a><div class="workspace-menu" data-open="false"><button class="secondary menu-toggle" type="button" aria-expanded="false" onclick="const open=this.getAttribute('aria-expanded')==='false';this.setAttribute('aria-expanded',open);this.parentNode.dataset.open=open">☰ Menu</button><nav class="workspace-links" aria-label="Workspace"><a href="#">Dashboard</a><a href="#">Appearance</a><a href="#">Switch workspace</a><form><button class="secondary">Sign out</button></form></nav></div></header>'''
side='''<aside class="instruction-nav"><p class="eyebrow">Administration</p><a href="#">Overview</a><a href="#">Schools &amp; classrooms</a><a href="#">User provisioning</a><a href="#">Manage roster</a><a href="#">Guardian access</a></aside>'''
values={'Name':'Demo Elementary School','Type':'school','Organization UUID (for CSV)':'<code>12345678-1234-4321-abcd-123456789012</code>','Role / organization':'student · Grade 1 - Class A','Grade / term':'1 · 2026–2027 Demo','Status':'Active','Action':'<form class="assignment-form"><fieldset><label class="check"><input type="checkbox" required>Confirm deactivation</label><button>Deactivate</button></fieldset></form>','Guardian':'Demo Parent','Student':'Money Explorer 1','Role':'student','Organization':'Long classroom organization name','Auth UUID':'<code>12345678-1234-4321-abcd-123456789012</code>','Learner':'Money Explorer 1','Grade':'1','Activities tried':'17','Correct at least once':'12','Recommended next step':'Review practice responses; choose a follow-up activity','Skill':'Money-purpose','Learners attempted':'12','Total attempts':'42','Correct attempts':'33','Learning goal':'Save for a classroom celebration','Activity':'Penny Parade','Answer':'Count five pennies','Result':'Correct','Date (UTC)':'2026-12-07','Student answer':'Group B: 7 pennies'}
parts=[]
for f in (root/'src').rglob('*.tsx'):
 for m in re.finditer(r'<div className="table-scroll" role="region" aria-label="([^"]+)" tabIndex=\{0\}>\s*<table.*?</table>',f.read_text(),re.S):
  title=m.group(1); heads=re.findall(r'<th scope="col" role="columnheader">([^<]+)</th>',m.group())
  heads=[h.strip() for h in heads]
  th=''.join(f'<th scope="col" role="columnheader">{escape(h)}</th>' for h in heads)
  cells=''.join(f'<td role="cell"><span class="cell-label" aria-hidden="true">{escape(h)}</span><div class="cell-value">{values.get(h,escape(h))}</div></td>' for h in heads)
  parts.append(f'<section class="panel"><h2>{escape(title)}</h2><div class="table-scroll" role="region" aria-label="{escape(title)}" tabindex="0"><table class="responsive-table" role="table"><thead role="rowgroup"><tr role="row">{th}</tr></thead><tbody role="rowgroup"><tr role="row">{cells}</tr></tbody></table></div></section>')
assert len(parts)==10,len(parts)
forms='''<section class="panel"><h2>Roster and assignment forms</h2><form class="assignment-form"><fieldset><legend>Assignment details</legend><label>Choose classroom<select><option>A very long classroom or school organization name for testing mobile width</option></select></label><label>Due date<input type="date"></label><label>CSV<textarea rows="4">user_id,organization_id,role,display_name,grade,term</textarea></label><label class="check"><input type="checkbox" required>I verified each identity and am authorized to grant access.</label><button>Apply roster atomically</button></fieldset></form></section>'''
student='''<section class="panel practice"><h1>Ten-Penny Treasure</h1><p class="question">How many pennies are in this ten-frame?</p><div class="coins ten-frame">'''+ '<span>1¢</span>'*10+'''</div><form><fieldset><legend>Pick your answer</legend><label class="answer"><input type="radio" name="a">Ten pennies are worth ten cents.</label></fieldset><button>Check my answer</button></form></section><form class="settings-form panel"><fieldset><legend>Color theme</legend><div class="theme-grid"><label class="theme-choice"><input type="radio" name="theme"><span class="swatch">Aa</span>Ocean Adventure</label></div></fieldset><div class="actions"><button>Save preferences</button><button type="button" class="secondary">Reset preview</button></div></form>'''
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None); page=b.new_page(); n=0
 for w in [320,375,390,430,768,1024,1440]:
  for theme,large in [('professional','false'),('dark','true'),('contrast','true')]:
   page.set_viewport_size({'width':w,'height':900}); page.set_content(f'<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>{css}</style></head><body><main class="adult" data-theme="{theme}" data-large="{large}">{nav}<section class="content"><div class="instruction-layout">{side}<div class="instruction-main">'+''.join(parts)+forms+student+'</div></div></section></main></body></html>')
   page.wait_for_timeout(40)
   result=page.evaluate('''() => ({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,tables:[...document.querySelectorAll('.responsive-table')].map(t=>({display:getComputedStyle(t).display,container:t.parentElement.clientWidth,scroll:t.parentElement.scrollWidth})),buttons:[...document.querySelectorAll('.responsive-table button')].map(b=>({width:b.clientWidth,height:b.clientHeight,scroll:b.scrollWidth})),ten:document.querySelector('.ten-frame').scrollWidth,tenWidth:document.querySelector('.ten-frame').clientWidth,menu:getComputedStyle(document.querySelector('.menu-toggle')).display})''')
   assert result['scroll']<=w+1,(w,theme,result)
   if w<=768:
    assert all(t['display']=='block' and t['scroll']<=t['container']+1 for t in result['tables']),(w,theme,result['tables'])
   if w<=430:
    assert all(x['width']>=130 and x['height']>=42 and x['scroll']<=x['width']+1 for x in result['buttons']),(w,theme,result['buttons'])
   assert result['ten']<=result['tenWidth']+1,(w,theme,result)
   if w<=900:
    assert result['menu'] in ('flex','inline-flex'); assert not page.locator('.workspace-links').is_visible();page.locator('.menu-toggle').click();assert page.locator('.workspace-links').is_visible();page.locator('.menu-toggle').click();assert not page.locator('.workspace-links').is_visible()
   n+=1
 print(f'{n} Chromium layout combinations passed; 10 table fixtures + forms, ten-frame, themes, and menu CSS.'); b.close()
