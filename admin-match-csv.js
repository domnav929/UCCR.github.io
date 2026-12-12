/* CSV preview only: no network requests, writes, automatic publication or fuzzy guessing. */
const UCCRMatchCSV=(()=>{
 const text=v=>String(v??"").trim();
 const key=v=>text(v).toLowerCase();
 function parse(input, required=["stage","stage_match_number","winner","loser"], rowLabel="match"){
  const s=String(input??"").replace(/^\uFEFF/,"");
  if(s.length>1000000)throw Error("CSV exceeds size limit");
  let rows=[],row=[],cell="",quoted=false,closed=false;
  const finishCell=()=>{row.push(cell);cell="";closed=false};
  const finishRow=()=>{finishCell();if(row.some(x=>text(x)))rows.push(row);row=[]};
  for(let i=0;i<s.length;i++){
   const c=s[i];
   if(quoted){if(c==='"'){if(s[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}else cell+=c;continue}
   if(c==='"'){if(cell||closed)throw Error("Invalid CSV quote");quoted=true;continue}
   if(c===","){finishCell();continue}
   if(c==="\r"||c==="\n"){if(c==="\r"&&s[i+1]==="\n")i++;finishRow();continue}
   if(closed&&c!==" "&&c!=="\t")throw Error("Unexpected text after CSV quote");
   if(!closed)cell+=c;
  }
  if(quoted)throw Error("Unclosed CSV quote");finishRow();
  if(rows.length<2)throw Error("CSV requires headers and at least one "+rowLabel);
  if(rows.length>5001)throw Error("At most 5000 "+(rowLabel==="match"?"matches":rowLabel+"s")+" per file");
  const heads=rows.shift().map(h=>key(h));
  if(new Set(heads).size!==heads.length||required.some(k=>!heads.includes(k)))throw Error("Required unique headers: "+required.join(", "));
  return rows.map((r,i)=>{if(r.length!==heads.length)throw Error("CSV row "+(i+2)+" has wrong column count");return Object.fromEntries(heads.map((h,j)=>[h,text(r[j])]))});
 }
 function preview(input,bots,existing=[],eventName="",aliases=[]){
  const rows=parse(input), names=new Map(), ids=new Set(), seen=new Set(), ext=new Set(), issues=[];
  const add=(n,id)=>{const k=key(n);if(!k)return;if(!names.has(k))names.set(k,new Set());names.get(k).add(id)};
  for(const b of bots){if(b.competition_class!=="plants")continue;ids.add(b.id);add(b.name,b.id);add(b.slug,b.id)}
  for(const a of aliases)if(ids.has(a.bot_id))add(a.alias,a.bot_id);
  let order=0;
  for(const m of existing){seen.add(JSON.stringify([text(m.stage),text(m.stage_match_number)]));if(text(m.external_match_id))ext.add(text(m.external_match_id));order=Math.max(order,Number(m.display_order)||0)}
  const resolve=(value,i,side)=>{const matches=names.get(key(value));if(matches?.size===1)return [...matches][0];issues.push({row:i+2,side,name:value,reason:matches?.size>1?"Ambiguous":"Unknown"});return ""};
  const output=rows.map((m,i)=>{
   if(m.event&&key(m.event)!==key(eventName))throw Error("CSV event does not match selected tournament at row "+(i+2));
   if(!m.stage||!m.stage_match_number||!m.winner||!m.loser)throw Error("Missing match field at row "+(i+2));
   const k=JSON.stringify([m.stage,m.stage_match_number]),x=m.external_match_id||"";
   if(seen.has(k)||x&&ext.has(x))throw Error("Duplicate match or external ID at row "+(i+2));seen.add(k);if(x)ext.add(x);
   const w=resolve(m.winner,i,"winner"),l=resolve(m.loser,i,"loser");
   if(w&&w===l)throw Error("Self-match at row "+(i+2));
   return {stage:m.stage,stage_match_number:m.stage_match_number,display_order:++order,winner_bot_id:w,loser_bot_id:l,winner_label:m.winner,loser_label:m.loser,external_match_id:x,result_status:"unreviewed"};
  });
  return {rows:output,issues};
 }
 return {parse,preview};
})();
