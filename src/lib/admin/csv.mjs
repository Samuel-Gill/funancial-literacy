// Small bounded RFC 4180-style parser. No automatic identity matching.
export const header=['user_id','organization_id','role','display_name','grade','term'];
export function parseRoster(text){
 if(typeof text!=='string'||text.length>64000)throw Error('CSV is too large.');
 const rows=[];let row=[],field='',quoted=false,closed=false;
 const push=()=>{row.push(field);field='';closed=false;};
 const line=()=>{push();if(row.some(x=>x.trim()!==''))rows.push(row);row=[];};
 text=text.replace(/^\uFEFF/,'');
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=c;continue;}
  if(c===','){push();continue;}if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;line();continue;}
  if(closed)throw Error('Unexpected character after quoted field.');
  if(c==='"'){if(field!=='')throw Error('Unexpected quote.');quoted=true;}else field+=c;
 }
 if(quoted)throw Error('Unclosed CSV quote.');line();
 if(!rows.length||rows[0].length!==header.length||rows[0].some((x,i)=>x.trim()!==header[i]))throw Error('Use the exact CSV header shown.');
 if(rows.length<2||rows.length>101)throw Error('Provide 1–100 roster rows.');
 return rows.slice(1).map((r,i)=>{if(r.length!==header.length)throw Error(`Row ${i+2}: expected six columns.`);return Object.fromEntries(header.map((k,j)=>[k,r[j].trim()]));});
}
