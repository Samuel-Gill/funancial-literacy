export const themes = {
  ocean:{name:'Ocean Adventure',kind:'student',bg:'#eefbff',surface:'#ffffff',ink:'#123348',muted:'#385769',accent:'#075985',onAccent:'#ffffff',soft:'#cdeefa'},
  garden:{name:'Money Garden',kind:'student',bg:'#effcf2',surface:'#ffffff',ink:'#143a27',muted:'#395a48',accent:'#166534',onAccent:'#ffffff',soft:'#d8f5dc'},
  galaxy:{name:'Galaxy Quest',kind:'student',bg:'#f4efff',surface:'#ffffff',ink:'#332253',muted:'#55456e',accent:'#6332a8',onAccent:'#ffffff',soft:'#e8dbff'},
  candy:{name:'Candy Cents',kind:'student',bg:'#fff1f6',surface:'#ffffff',ink:'#48243e',muted:'#6b415c',accent:'#a21c64',onAccent:'#ffffff',soft:'#fbd5e8'},
  treasure:{name:'Treasure Island',kind:'student',bg:'#fff8e6',surface:'#ffffff',ink:'#433018',muted:'#695131',accent:'#92400e',onAccent:'#ffffff',soft:'#ffedb8'},
  professional:{name:'Professional Light',kind:'adult',bg:'#f3f6fb',surface:'#ffffff',ink:'#142238',muted:'#475569',accent:'#234d8c',onAccent:'#ffffff',soft:'#dbe8ff'},
  navy:{name:'Executive Navy',kind:'adult',bg:'#eef3f9',surface:'#ffffff',ink:'#132b49',muted:'#41546c',accent:'#153e67',onAccent:'#ffffff',soft:'#d6e4f5'},
  forest:{name:'Forest Professional',kind:'adult',bg:'#f0f6f1',surface:'#ffffff',ink:'#163b2c',muted:'#435d50',accent:'#225e43',onAccent:'#ffffff',soft:'#dceee3'},
  dark:{name:'Dark',kind:'both',bg:'#111827',surface:'#1e293b',ink:'#f8fafc',muted:'#cbd5e1',accent:'#a5d8ff',onAccent:'#10243a',soft:'#334155'},
  contrast:{name:'High Contrast',kind:'both',bg:'#ffffff',surface:'#ffffff',ink:'#000000',muted:'#202020',accent:'#000000',onAccent:'#ffffff',soft:'#eeeeee'}
};
export function luminance(hex){const [r,g,b]=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;}
export function ratio(a,b){const [x,y]=[luminance(a),luminance(b)].sort((a,b)=>b-a);return (x+.05)/(y+.05);}
export function resolveTheme(id,kind,highContrast=false){if(highContrast)return 'contrast';const t=Object.hasOwn(themes,id)?themes[id]:null;return t&&(t.kind===kind||t.kind==='both')?id:kind==='student'?'ocean':'professional';}
