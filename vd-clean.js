/* Voice Dashboard — auto-clean engine. Used by index.html before any analysis. */
/* ---------- auto-clean: turn any messy sheet (reports, titles, merged cells, subtotals, text numbers, wide months) into one clean table ---------- */
const CL_ERR=/^#(N\/A|DIV\/0!|VALUE!|REF!|NAME\?|NUM!|NULL!|SPILL!|CALC!|GETTING_DATA)$/;
const CL_TOT=/^(grand\s*)?(sub\s*-?\s*)?totals?\b|\btotals?\s*:?$|report\s*total|net\s*(profit|loss|income)\s*(for|$)|carried\s*forward|brought\s*forward|balance\s*c\/?f|^c\/f$|^b\/f$|^(opening|closing)\s*balance\b|^المجموع|^الإجمالي|^اجمالي|^المجموع الكلي|^الرصيد\s*(الافتتاحي|الختامي)|^कुल\b|^योग\b|^टोटल|^gesamt|^summe\b/i;
const CL_MON=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const CL_MONAR=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const CL_DASH=/^[-–—]$|^nil$/i;
/* placeholder text that means "no value" inside a number column */
const CL_NA=/^(n\/?a|na|tbd|tba|none|null|nan|\?|--|\.\.\.|pending|not available)$/i;
const CL_UNIT=/^(.*\d)\s*(pcs?|pieces?|kgs?|g|gms?|grams?|l|ltrs?|litres?|liters?|ml|m|mtrs?|meters?|cm|mm|units?|nos?|box(es)?|ctns?|cartons?|pkts?|packs?|sets?|bags?|rolls?|dozens?|doz|hrs?|hours?|days?)\.?$/i;
const clDig=s=>String(s).replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).replace(/[०-९]/g,d=>d.charCodeAt(0)-2406).replace(/٫/g,'.').replace(/٬/g,',');
/* o.eu: the column writes 1.234,56; o.crSign: the column mixes CR and DR, so CR is negative */
function clNum(v,o){if(typeof v==='number')return isFinite(v)?v:null;if(typeof v!=='string'||!v)return null;if(CL_DASH.test(v.trim()))return 0;o=o||{};
 let s=clDig(v).trim(),neg=false,pct=false;
 if(/^\(.*\)$/.test(s)){neg=true;s=s.slice(1,-1).trim()}
 s=s.replace(/\b(AED|SAR|USD|INR|EUR|GBP|QAR|OMR|KWD|BHD|PKR|Rs\.?|Dhs?\.?)(?=\s|\d|$)/gi,'').replace(/[$€£₹]|د\.إ|ر\.س/g,'').trim();
 const u=s.match(CL_UNIT);if(u)s=u[1].trim();
 if(/^[-−]/.test(s)){neg=!neg;s=s.slice(1).trim()}else if(/[-−]$/.test(s)){neg=!neg;s=s.slice(0,-1).trim()}
 if(/\s*(cr|dr)\.?$/i.test(s)){if(o.crSign&&/cr\.?$/i.test(s))neg=!neg;s=s.replace(/\s*(cr|dr)\.?$/i,'').trim()}
 if(/%$/.test(s)){pct=true;s=s.slice(0,-1).trim()}
 if(o.eu){if(!/^(\d{1,3}(\.\d{3})+|\d+)(,\d+)?$/.test(s))return null;s=s.replace(/\./g,'').replace(',','.')}
 else if(!/^(\d{1,3}(,\d{2,3})+|\d+)(\.\d+)?$|^\.\d+$/.test(s))return null;
 if(/^0\d/.test(s)&&!s.includes('.'))return null;if(s.replace(/[,.]/g,'').length>15)return null;
 const n=+s.replace(/,/g,'');return isFinite(n)?(neg?-n:n)/(pct?100:1):null}
/* decide per column: European decimals, CR/DR signs */
function clNumOpts(vals){const t=vals.filter(x=>typeof x==='string').map(x=>clDig(x).trim().replace(/\s*(cr|dr)\.?$/i,''));
 const eu=t.filter(x=>/^[-(]?\d{1,3}(\.\d{3})*,\d{1,3}\)?$|^[-(]?\d{1,3}(\.\d{3})+\)?$/.test(x)&&!/^\d{1,3}\.\d{3}$/.test(x)).length,us=t.filter(x=>/^[-(]?\d{1,3}(,\d{3})*\.\d+\)?$|^[-(]?\d{1,3}(,\d{3})+\)?$/.test(x)).length;
 const cr=vals.some(x=>typeof x==='string'&&/cr\.?\s*$/i.test(x)),dr=vals.some(x=>typeof x==='string'&&/dr\.?\s*$/i.test(x));
 return{eu:eu>0&&us===0,crSign:cr&&dr}}
function clMonIdx(w){w=String(w).toLowerCase().trim();let i=CL_MON.findIndex(m=>w.startsWith(m)&&/^[a-z]+\.?$/.test(w)&&(w.length<=4||'january february march april may june july august september october november december sept'.includes(w.replace('.',''))));if(i<0)i=CL_MONAR.findIndex(m=>w.replace(/^ا/,'أ')===m||w===m);return i}
const clY=y=>{y=+y;return y<100?2000+y:y};
const clOK=(y,m,d)=>{const D=new Date(y,m,d);return D.getFullYear()===y&&D.getMonth()===m&&D.getDate()===d&&y>1900&&y<2200?D:null};
/* returns a function value->Date|null for one column (dd/mm vs mm/dd decided from the whole column, the other order tried when one is impossible) */
function clDateParser(vals){let dm=0,md=0;vals.forEach(s=>{const m=clDig(s).match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);if(m){if(+m[1]>12)dm++;if(+m[2]>12)md++}});const mdFirst=md>dm;
 return s=>{if(typeof s!=='string')return null;s=clDig(s).replace(/[\sT]+\d{1,2}:\d{2}(:\d{2})?(\.\d+)?\s*(am|pm|ص|م)?(Z|[+-]\d{2}:?\d{2})?$/i,'').trim();let m;
  if(m=s.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})$/))return clOK(+m[1],m[2]-1,+m[3]);
  if(m=s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/)){const y=clY(m[3]),a=+m[1],b=+m[2];return mdFirst?(clOK(y,a-1,b)||clOK(y,b-1,a)):(clOK(y,b-1,a)||clOK(y,a-1,b))}
  if(m=s.match(/^(\d{1,2})(?:st|nd|rd|th)?[\s\-\/]+([^\s\-\/\d,]+)[\s\-\/,]+(\d{2,4})$/)){const i=clMonIdx(m[2]);return i<0?null:clOK(clY(m[3]),i,+m[1])}
  if(m=s.match(/^([^\s\-\/\d,]+)[\s\-\/]+(\d{1,2})(?:st|nd|rd|th)?,?[\s\-\/]+(\d{4})$/)){const i=clMonIdx(m[1]);return i<0?null:clOK(+m[3],i,+m[2])}
  return null}}
/* header text that names a period: month, month-year, year, quarter, or a real date ("Q1 Jan" and "Jan FY26" count as months) */
const clMid=d=>new Date(+d+432e5);/* header dates can arrive a few ms/hours early: round to the nearest day */
function clPeriod(h){if(h instanceof Date){h=clMid(h);return{d:new Date(h.getFullYear(),h.getMonth(),1),k:'date'}}const s=clDig(h).trim();let m;
 if(m=s.match(/^([^\s\-\/\d']+)[\s\-\/']*(\d{2}|\d{4})?$/)){const i=clMonIdx(m[1]);if(i>=0)return m[2]?{d:new Date(clY(m[2]),i,1),k:'date'}:{t:String(i+1).padStart(2,'0')+' '+CL_MON[i].replace(/^./,c=>c.toUpperCase()),k:'month'}}
 if(m=s.match(/^(?:fy\s*)?(19|20)(\d{2})$/i))return{t:m[1]+m[2],k:'year'};
 if(m=s.match(/^(q[1-4])[\s\-\/]*((?:19|20)?\d{2})?$/i))return{t:(m[2]?clY(m[2])+'-':'')+m[1].toUpperCase(),k:'q'};
 if(m=s.match(/^((?:19|20)\d{2})[\s\-\/]*(q[1-4])$/i))return{t:m[1]+'-'+m[2].toUpperCase(),k:'q'};
 const tk=s.split(/[\s\-\/']+/).filter(Boolean);let mi=-1,yr='';
 if(tk.length>1&&tk.every(w=>{const i=clMonIdx(w);if(i>=0&&mi<0){mi=i;return true}if(/^(fy)?((19|20)\d{2}|\d{2})$/i.test(w)&&!yr){yr=w.replace(/^fy/i,'');return true}return/^(q[1-4]|h[12]|fy)$/i.test(w)})&&mi>=0)
  return yr?{d:new Date(clY(yr),mi,1),k:'date'}:{t:String(mi+1).padStart(2,'0')+' '+CL_MON[mi].replace(/^./,c=>c.toUpperCase()),k:'month'};
 return null}
const clTitle=s=>s.length>3&&s===s.toUpperCase()&&/[A-Z]/.test(s)?s.toLowerCase().replace(/(^|[\s\-(\/&])([a-z])/g,(a,b,c)=>b+c.toUpperCase()):s;
const clHead=v=>v instanceof Date?(v=clMid(v),CL_MON[v.getMonth()]).replace(/^./,c=>c.toUpperCase())+' '+v.getFullYear():String(v).trim();

const clSer=n=>{const t=Math.round((n-25569)*864e5);return new Date(t+new Date(t).getTimezoneOffset()*6e4)};
function clOne(ws,name,L,part){L=L||(e=>e);part=part||1;
 const rep=[],add=(en,ar,hi)=>rep.push(L(en,ar,hi));
 if(!ws||!ws['!ref'])return{name,rows:[],rep,before:0};
 const R0=XLSX.utils.decode_range(ws['!ref']);
 let A=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:true,blankrows:true});
 const W=A.reduce((m,r)=>Math.max(m,r.length),0);A=A.map(r=>{r=r.slice();while(r.length<W)r.push('');return r});
 const before=A.filter(r=>r.some(v=>v!=='')).length;
 /* 1. merged cells: vertical merges fill down, horizontal ones stay in the first cell */
 const mg=ws['!merges']||[];let mfill=0;
 mg.forEach(m=>{const r0=m.s.r-R0.s.r,c0=m.s.c-R0.s.c,r1=m.e.r-R0.s.r;if(r0<0||c0<0||!A[r0]||r1<=r0)return;const v=A[r0][c0];for(let r=r0+1;r<=r1&&r<A.length;r++)if(A[r][c0]===''){A[r][c0]=v;mfill++}});
 if(mg.length)add(mg.length+' merged cell ranges un-merged'+(mfill?' ('+mfill+' cells filled down)':''),'تم فك '+mg.length+' خلايا مدمجة','Merged cells हटाए: '+mg.length+(mfill?' ('+mfill+' cells नीचे तक भरे)':''));
 /* 2. spaces, invisible characters, Excel errors (indent is remembered for hierarchy) */
 const IND=A.map(r=>r.map(v=>typeof v==='string'?(v.replace(/[\u00a0\u2007\u202f]/g,' ').match(/^[ \t]*/)[0].replace(/\t/g,'    ').length):0));
 let sp=0,er=0;
 A=A.map(r=>r.map(v=>{if(typeof v!=='string')return v;const t=v.replace(/[\u200b-\u200d\ufeff]/g,'').replace(/[\s\u00a0\u2007\u202f]+/g,' ').trim();if(CL_ERR.test(t)||t==='(blank)'){er++;return''}if(t!==v)sp++;return t}));
 if(sp)add(sp+' cells had extra or hidden spaces — trimmed','تم حذف المسافات الزائدة من '+sp+' خلية',sp+' cells में फालतू spaces थे — हटाए');
 if(er)add(er+' Excel error cells (#N/A, #DIV/0! …) emptied',er+' خلايا أخطاء Excel أُفرغت',er+' Excel error cells (#N/A, #DIV/0! …) खाली किए');
 const kind=v=>v===''||v==null?0:v instanceof Date||typeof v==='number'||clNum(v)!==null||clNum(v,{eu:true})!==null||/^\d{1,4}[\/\-.]\d{1,2}[\/\-.]\d{1,4}\b/.test(clDig(v).trim())?'n':'s';
 const blank=r=>r.every(v=>v===''||v==null);
 /* 3. find the header row (skips report titles, company name, dates, blank rows above the table) */
 const nb=A.map((r,i)=>i).filter(i=>!blank(A[i]));
 let hi=-1,best=-1;
 const hdrLike=v=>v instanceof Date||(typeof v==='number'&&Number.isInteger(v)&&v>=1900&&v<=2100)||(typeof v==='string'&&/^(19|20)\d{2}$/.test(v.trim()));
 let firstOK=-1;
 nb.slice(0,30).forEach((i,k)=>{const r=A[i],ne=r.filter(v=>v!=='').length,s0=r.filter(v=>kind(v)==='s').length,st=s0?s0+r.filter(hdrLike).length:0;if(ne<2||st/ne<.7)return;
  const n1=nb[k+1]!=null?A[nb[k+1]]:null;if(firstOK<0&&n1&&n1.some(v=>kind(v)==='n')&&n1.filter(v=>v!=='').length>=2)firstOK=i;
  const nx=nb.slice(k+1,k+6).map(j=>A[j]),hasN=nx.some(x=>x.some(v=>kind(v)==='n')),fill=nx.length?nx.reduce((s,x)=>s+x.filter(v=>v!=='').length,0)/nx.length:0;
  const sc=ne+(hasN?3:0)+(fill>=ne*.5?1:0)-k*.05;if(sc>best){best=sc;hi=i}});
 if(firstOK>=0)hi=firstOK;
 let head,ttl='';
 if(hi<0){hi=nb.length?nb[0]-1:-1;head=Array.from({length:W},(_,c)=>'Column '+(c+1));add('No header row found — columns named Column 1, 2 …','لم يُعثر على صف عناوين','Header row नहीं मिली — columns के नाम Column 1, 2 … रखे')}
 else{head=A[hi].map(clHead);const prev=nb.filter(i=>i<hi);
  if(prev.length){const t=prev.map(i=>A[i].filter(v=>v!=='').join(' ')).filter(Boolean);ttl=String(t[t.length-1]||'');add(prev.length+' title row(s) above the table skipped: '+t.slice(0,2).join(' | ').slice(0,90),'تم تخطي '+prev.length+' صفوف عنوان فوق الجدول',prev.length+' title rows छोड़ीं: '+t.slice(0,2).join(' | ').slice(0,90))}
  /* two-row header: a group row right above (e.g. "Sales" over "Qty | Amount") */
  const up=hi-1;if(up>=0&&!blank(A[up])&&A[up].filter(v=>v!=='').length>=2&&A[up].every(v=>kind(v)!=='n')&&!A[up].some(v=>/^(sum|count|average|max|min) of |^(column|row) labels$/i.test(String(v)))){let g='';head=head.map((h,c)=>{if(A[up][c]!=='')g=String(A[up][c]);return h&&g&&g!==h?g+' '+h:h||g});add('Two-row header joined into one','تم دمج صفي العناوين','दो लाइन की header को एक किया')}}
 head=head.map((h,c)=>h||'');
 let D=A.slice(hi+1);let DI=IND.slice(hi+1);
 /* a second table further down (blank row, maybe a title, then its own header) becomes its own data view */
 let rest=null;
 for(let i=1;i<D.length;i++){if(!blank(D[i-1])||blank(D[i]))continue;let h2=i;const r1=D[h2],one=r1.filter(v=>v!=='');if(one.length===1&&kind(one[0])==='s'&&h2+1<D.length)h2++;
  const r=D[h2],ne=r.filter(v=>v!=='').length,s0=r.filter(v=>kind(v)==='s').length,nx=D[h2+1];
  const above=D.slice(0,i).filter(x=>!blank(x)),numAbove=c=>{const v=above.map(x=>x[c]).filter(x=>x!=='');return v.length>0&&v.filter(x=>kind(x)==='n').length/v.length>=.8};
  const mism=r.filter((v,c)=>v!==''&&kind(v)==='s'&&numAbove(c)).length,anyNum=W&&Array.from({length:W},(_,c)=>c).some(numAbove);
  if(ne>=2&&s0/ne>=.7&&nx&&nx.some(v=>kind(v)==='n')&&(anyNum?mism>=1:s0===ne)){const same=r.filter((v,c)=>v!==''&&String(v).toLowerCase()===String(head[c]).toLowerCase()).length;
   if(same<Math.max(2,ne*.6)){rest=A.slice(hi+1+i);D=D.slice(0,i);DI=DI.slice(0,i);break}}}
 /* 4. drop blank rows, repeated header rows, page footers */
 let rb=0,rh=0,rp=0;const keepIdx=[];
 D.forEach((r,i)=>{if(blank(r)){rb++;return}const same=r.filter((v,c)=>v!==''&&String(v).toLowerCase()===String(head[c]).toLowerCase()).length;if(same>=Math.max(2,head.filter(Boolean).length*.6)){rh++;return}
  const tx=r.filter(v=>v!=='').map(String).join(' ');if(/^(page\s*\d+(\s*(of|\/)\s*\d+)?|printed\s+(on|by)\b.*|(continued|cont'?d)\.*|صفحة\s*\d+.*|पृष्ठ\s*\d+.*)$/i.test(tx)){rp++;return}keepIdx.push(i)});
 D=keepIdx.map(i=>D[i]);DI=keepIdx.map(i=>DI[i]);
 if(rb)add(rb+' blank rows removed','تم حذف '+rb+' صفوف فارغة',rb+' खाली rows हटाईं');
 if(rh)add(rh+' repeated header rows removed (from page breaks)','تم حذف '+rh+' صفوف عناوين مكررة',rh+' दोहराई गई header rows हटाईं (page break वाली)');
 if(rp)add(rp+' page/printed footer rows removed','تم حذف '+rp+' صفوف تذييل',rp+' page footer rows हटाईं');
 /* 5. empty columns */
 let cols=head.map((h,c)=>c).filter(c=>head[c]!==''||D.some(r=>r[c]!==''));const ec=W-cols.length;
 cols=cols.filter(c=>D.some(r=>r[c]!=='')||head[c]!=='');const emptyC=cols.filter(c=>!D.some(r=>r[c]!==''));cols=cols.filter(c=>!emptyC.includes(c));
 if(ec+emptyC.length)add((ec+emptyC.length)+' empty columns removed','تم حذف '+(ec+emptyC.length)+' أعمدة فارغة',(ec+emptyC.length)+' खाली columns हटाए');
 head=cols.map(c=>head[c]);D=D.map(r=>cols.map(c=>r[c]));DI=DI.map(r=>cols.map(c=>r[c]));
 head=head.map((h,i)=>h||'Column '+(i+1));const seenH={};let dupH=0;head=head.map(h=>{const k=h.toLowerCase();if(seenH[k]){dupH++;seenH[k]++;return h+' ('+seenH[k]+')'}seenH[k]=1;return h});
 if(dupH)add(dupH+' duplicate column names renamed','تمت إعادة تسمية '+dupH+' أعمدة مكررة',dupH+' एक जैसे column नाम बदले');
 /* 6. numbers and dates typed as text */
 let nconv=0,dconv=0;
 let nna=0,cu=0;
 head.forEach((h,c)=>{const v0=D.map(r=>r[c]).filter(x=>x!=='');if(!v0.length||!v0.some(x=>typeof x==='string'))return;
  const o=clNumOpts(v0),isNA=x=>typeof x==='string'&&CL_NA.test(x.trim()),na=v0.filter(isNA).length,v=v0.filter(x=>!isNA(x)&&!(typeof x==='string'&&CL_TOT.test(x))),tx=v.filter(x=>typeof x==='string');
  const asN=v.filter(x=>clNum(x,o)!==null).length;
  if(v.length&&asN/v.length>=.8&&v.some(x=>clNum(x,o)!==null&&!(typeof x==='string'&&CL_DASH.test(x.trim())))&&(tx.some(x=>clNum(x,o)!==null)||na)){
   D.forEach(r=>{if(typeof r[c]==='string'&&r[c]!==''){if(isNA(r[c])){r[c]='';nna++;return}const n=clNum(r[c],o);if(n!==null){r[c]=n;nconv++}}});return}
  if(!tx.length)return;const dp=clDateParser(tx),isSer=x=>typeof x==='number'&&x>20000&&x<80000,asD=v.filter(x=>x instanceof Date||dp(x)||isSer(x)).length;
  if(tx.some(x=>dp(x))&&asD/v.length>=.8){D.forEach(r=>{if(typeof r[c]==='string'){const d=dp(r[c]);if(d){r[c]=d;dconv++}}else if(isSer(r[c])){r[c]=clSer(r[c]);dconv++}});return}});
 head.forEach((h,c)=>{if(!/date|تاريخ|दिनांक|तारीख|datum/i.test(h))return;const v=D.map(r=>r[c]).filter(x=>x!=='');if(v.length&&v.every(x=>typeof x==='number'&&x>20000&&x<80000)){D.forEach(r=>{if(typeof r[c]==='number'){r[c]=clSer(r[c]);dconv++}})}});
 /* same word typed with different capitals ("Sales", "sales") becomes one value */
 head.forEach((h,c)=>{const g=new Map();D.forEach(r=>{const x=r[c];if(typeof x!=='string'||!x)return;const k=x.toLowerCase();if(!g.has(k))g.set(k,new Map());const m=g.get(k);m.set(x,(m.get(x)||0)+1)});
  const map=new Map();g.forEach(m=>{if(m.size<2)return;const best=[...m].sort((a,b)=>b[1]-a[1]||(/^[A-Z]/.test(b[0])-/^[A-Z]/.test(a[0])))[0][0];m.forEach((n,x)=>{if(x!==best)map.set(x,best)})});
  if(map.size)D.forEach(r=>{if(map.has(r[c])){r[c]=map.get(r[c]);cu++}})});
 if(nconv)add(nconv+' numbers stored as text converted to real numbers (commas, AED/₹, (brackets) handled)','تم تحويل '+nconv+' أرقام مخزنة كنص',nconv+' text वाले numbers असली numbers में बदले (comma, AED/₹, (bracket) समेत)');
 if(nna)add(nna+' placeholder values (N/A, TBD …) in number columns emptied',nna+' قيم مثل N/A أو TBD أُفرغت',nna+' N/A, TBD जैसी values number columns में खाली कीं');
 if(cu)add(cu+' cells with different capital letters made the same (e.g. "sales" → "Sales")','تم توحيد '+cu+' قيم مكتوبة بأحرف مختلفة',cu+' cells की capital/small letters एक जैसी कीं (जैसे "sales" → "Sales")');
 if(dconv)add(dconv+' dates stored as text converted to real dates','تم تحويل '+dconv+' تواريخ مخزنة كنص',dconv+' text वाली dates असली dates में बदलीं');
 const isNumCol=c=>{const v=D.map(r=>r[c]).filter(x=>x!=='');return v.length>0&&v.filter(x=>typeof x==='number').length/v.length>=.8};
 let numC=head.map((h,c)=>c).filter(isNumCol);
 /* 7. total / subtotal rows and section-title rows */
 const drop=new Set(),secAt=new Map(),tots=[];
 D.forEach((r,i)=>{const st=r.map((v,c)=>[v,c]).filter(([v])=>typeof v==='string'&&v!=='');const ne=r.filter(v=>v!=='').length;
  if(st.length&&st.length<=2&&st.some(([v])=>CL_TOT.test(v))){drop.add(i);tots.push(st.map(x=>x[0]).join(' '));return}
  if(ne===1&&st.length===1&&numC.length&&!numC.includes(st[0][1]))secAt.set(i,st[0][0])});
 if(tots.length)add(tots.length+' total/subtotal rows removed so nothing is counted twice: '+[...new Set(tots)].slice(0,3).join(', '),'تم حذف '+tots.length+' صفوف إجمالي حتى لا يُحسب شيء مرتين',tots.length+' total/subtotal rows हटाईं ताकि कुछ दो बार न गिना जाए: '+[...new Set(tots)].slice(0,3).join(', '));
 /* a "Total" column that is just the sum of the other number columns would count everything twice */
 const totCols=numC.length>=3?numC.filter(c=>/^(grand\s*)?totals?$|^row\s*totals?$|^المجموع|^الإجمالي|^कुल$|^gesamt$/i.test(head[c])):[];const dropC=[];
 totCols.forEach(tc=>{const others=numC.filter(c=>!totCols.includes(c)),rr=D.filter((r,i)=>!drop.has(i)&&typeof r[tc]==='number');if(!rr.length)return;
  const ok=rr.filter(r=>Math.abs(r[tc]-others.reduce((s,c)=>s+(+r[c]||0),0))<=Math.max(.011,Math.abs(r[tc])*1e-6)).length;if(ok/rr.length>=.9)dropC.push(tc)});
 if(dropC.length){add('"'+dropC.map(c=>head[c]).join(', ')+'" column removed (it only adds up the other columns)','تم حذف عمود الإجمالي لأنه مجموع الأعمدة الأخرى','"'+dropC.map(c=>head[c]).join(', ')+'" column हटाया (वो बाकी columns का जोड़ ही था)');
  const keep=head.map((h,c)=>c).filter(c=>!dropC.includes(c));head=keep.map(c=>head[c]);D=D.map(r=>keep.map(c=>r[c]));DI=DI.map(r=>keep.map(c=>r[c]));numC=head.map((h,c)=>c).filter(isNumCol)}
 let secCol=null;
 if(secAt.size){const idx=[...secAt.keys()],first=D.findIndex((r,i)=>!drop.has(i));const lastData=D.reduce((m,r,i)=>!drop.has(i)&&!secAt.has(i)?i:m,-1);
  idx.forEach(i=>{if(i>lastData){secAt.delete(i);drop.add(i)}});
  const titles=new Set(nb.filter(i=>i<hi).map(i=>A[i].filter(v=>v!=='').join(' ').toLowerCase()));secAt.forEach((v,i)=>{if(titles.has(String(v).toLowerCase())){secAt.delete(i);drop.add(i)}});
  const nLab=new Set([...secAt.values()].map(v=>String(v).toLowerCase())).size;
  if(nLab>=2||(secAt.size===1&&[...secAt.keys()][0]===first)){secCol=[];let cur='';D.forEach((r,i)=>{if(secAt.has(i))cur=clTitle(secAt.get(i));secCol[i]=cur||'(none)'})}
  secAt.forEach((v,i)=>drop.add(i));
  add(secAt.size+' section title row(s) '+(secCol?'turned into a "Section" column':'removed')+': '+[...secAt.values()].slice(0,3).join(', '),'تم تحويل '+secAt.size+' عناوين أقسام',secAt.size+' section title rows '+(secCol?'"Section" column में बदलीं':'हटाईं')+': '+[...secAt.values()].slice(0,3).join(', '))}
 /* 8. hierarchy: account-code trees (4 → 4-1 → 4-1-2) or indented names; keep only detail rows, add group columns */
 let live=D.map((r,i)=>i).filter(i=>!drop.has(i));const groups=[];let hier=null;
 const textC=head.map((h,c)=>c).filter(c=>!numC.includes(c));
 for(const c of textC){const v=live.map(i=>String(D[i][c])).filter(Boolean);if(v.length<4)continue;
  const okv=v.filter(x=>/^[A-Za-z]{0,3}\d+([.\-\/]\d+)*$/.test(x));if(okv.length/v.length<.8)continue;
  const sepC=(okv.join('').match(/[.\-\/]/g)||[]).reduce((m,s)=>(m[s]=(m[s]||0)+1,m),{}),sep=Object.keys(sepC).sort((a,b)=>sepC[b]-sepC[a])[0];if(!sep)continue;
  const set=new Set(okv);const anc=x=>{const p=x.split(sep),a=[];for(let k=p.length-1;k>=1;k--){const q=p.slice(0,k).join(sep);if(set.has(q))a.unshift(q)}return a};
  const withP=okv.filter(x=>anc(x).length).length;if(withP/okv.length<.3)continue;
  hier={type:'code',c,sep,anc,isParent:x=>okv.some(y=>y.startsWith(x+sep))};break}
 if(!hier){for(const c of textC.slice(0,2)){const lv=live.filter(i=>D[i][c]!=='');if(lv.length<4)continue;const ind=lv.map(i=>DI[i][c]);const ds=new Set(ind);
   const nIn=ind.filter(x=>x>0).length;let par=0;lv.forEach((i,k)=>{const nx=lv[k+1];if(nx!=null&&DI[nx][c]>DI[i][c])par++});
   if(ds.size>=2&&nIn>=2&&nIn/ind.length>=.3&&par>=2){hier={type:'indent',c};break}}}
 if(hier){const nameC=hier.type==='indent'?hier.c:(textC.filter(c=>c!==hier.c).sort((a,b)=>new Set(live.map(i=>D[i][b])).size-new Set(live.map(i=>D[i][a])).size)[0]);
  const lbl=i=>clTitle(String(nameC!=null&&D[i][nameC]!==''?D[i][nameC]:D[i][hier.c]));const path=new Map(),parents=new Set();
  if(hier.type==='code'){const byCode=new Map();live.forEach(i=>{const k=String(D[i][hier.c]);if(k&&!byCode.has(k))byCode.set(k,i)});
   live.forEach(i=>{const k=String(D[i][hier.c]);if(k&&hier.isParent(k))parents.add(i);path.set(i,k?hier.anc(k).map(a=>byCode.get(a)):[])})}
  else{const st=[];live.forEach((i,k)=>{const lvl=DI[i][hier.c];while(st.length&&DI[st[st.length-1]][hier.c]>=lvl)st.pop();path.set(i,st.slice());const nx=live[k+1];if(nx!=null&&D[nx][hier.c]!==''&&DI[nx][hier.c]>lvl)parents.add(i);st.push(i)})}
  if(parents.size){let ok=0,chk=0;const vc=numC[0];
   if(vc!=null)parents.forEach(p=>{if(typeof D[p][vc]!=='number')return;const kids=live.filter(i=>{const a=path.get(i);return a.length&&a[a.length-1]===p});if(!kids.length)return;chk++;const s=kids.reduce((t,i)=>t+(+D[i][vc]||0),0);if(Math.abs(s-D[p][vc])<=Math.max(.011,Math.abs(D[p][vc])*1e-6))ok++});
   const leaves=live.filter(i=>!parents.has(i)),depth=Math.min(3,leaves.reduce((m,i)=>Math.max(m,path.get(i).length),0));
   const gn=['Category','Sub Category','Group'];for(let k=0;k<depth;k++){let g=gn[k];while(head.includes(g))g+=' ';groups.push({name:g,val:i=>{const a=path.get(i);return a.length?lbl(a[Math.min(k,a.length-1)]):'(none)'}})}
   parents.forEach(i=>drop.add(i));live=leaves;
   add('Report layout with '+(depth+1)+' levels found ('+(hier.type==='code'?'by '+head[hier.c]:'by indentation')+'): '+parents.size+' subtotal lines removed, '+leaves.length+' detail rows kept'+(depth?', added '+groups.map(g=>g.name.trim()).join(' / ')+' columns':'')+(chk?' — subtotals check: '+ok+'/'+chk+' match':''),'تم اكتشاف تقرير متعدد المستويات: حُذفت '+parents.size+' أسطر إجمالي فرعي وبقي '+leaves.length+' صف تفصيلي','Report की '+(depth+1)+' levels मिलीं: '+parents.size+' subtotal lines हटाईं, '+leaves.length+' detail rows रखीं'+(depth?', नए columns: '+groups.map(g=>g.name.trim()).join(' / '):'')+(chk?' — subtotal जाँच: '+chk+' में से '+ok+' सही':''))}}
 /* indented names lose their spaces already; build rows */
 let H2=[...(secCol?['Section']:[]),...groups.map(g=>g.name),...head];
 let rows=live.map(i=>{const o={};if(secCol)o['Section']=secCol[i];groups.forEach(g=>o[g.name]=g.val(i));head.forEach((h,c)=>o[h]=D[i][c]);return o});
 /* 9. income + expense mixed in one amount column → Income, Expense, Net */
 const amt=head.filter((h,c)=>numC.includes(c));
 if(amt.length===1){const gcs=H2.filter(h=>h==='Section'||groups.some(g=>g.name===h));
  for(const g of gcs){const t=r=>/income|revenue|sales|إيراد|ايراد|دخل|مبيعات|आय|आमदनी/i.test(r[g])?1:/expense|expenditure|cost|مصروف|مصاريف|تكلف|खर्च|व्यय/i.test(r[g])?-1:0;
   if(rows.length&&rows.every(r=>t(r))&&rows.some(r=>t(r)>0)&&rows.some(r=>t(r)<0)){const a=amt[0];rows.forEach(r=>{const v=+r[a]||0,s=t(r);r['Type']=s>0?'Income':'Expense';r['Income']=s>0?v:0;r['Expense']=s<0?v:0;r['Net']=s*v;delete r[a]});
    H2=['Type',...H2.filter(h=>h!==a),'Income','Expense','Net'];
    /* a group column that only repeats Income/Expense adds nothing next to Type */
    H2=H2.filter(h=>h==='Type'||!gcs.includes(h)||new Set(rows.map(r=>String(r[h]).toLowerCase())).size>2||!rows.every(r=>String(r[h]).toLowerCase()===r['Type'].toLowerCase()));add('"'+a+'" mixed income and expense — split into Income, Expense and Net columns','تم فصل الدخل والمصروف في أعمدة Income وExpense وNet','"'+a+'" में income और expense मिले हुए थे — Income, Expense और Net columns बनाए');break}}}
 /* 10. wide tables (one column per month / year / quarter) → long: Period + Amount */
 const per=H2.map(h=>({h,p:clPeriod(h)})).filter(x=>x.p&&rows.length&&rows.every(r=>r[x.h]===''||typeof r[x.h]==='number'));
 if(per.length>=3){const ph=new Set(per.map(x=>x.h)),totC=H2.filter(h=>/^(grand\s*)?totals?$|^المجموع|^الإجمالي|^कुल$|^ytd$/i.test(h)),ids=H2.filter(h=>!ph.has(h)&&!totC.includes(h));let vn='Amount';while(ids.includes(vn))vn+=' ';const out=[];
  rows.forEach(r=>per.forEach(x=>{if(r[x.h]===''||r[x.h]==null)return;const o={};ids.forEach(h=>o[h]=r[h]);o['Period']=x.p.d||x.p.t;o[vn]=r[x.h];out.push(o)}));
  add('Wide table ('+per.length+' period columns: '+per.slice(0,3).map(x=>x.h).join(', ')+' …) turned into Period + '+vn.trim()+' rows'+(totC.length?'; "'+totC.join(', ')+'" column dropped (it repeats the sum)':''),'تم تحويل الجدول العريض ('+per.length+' أعمدة فترات) إلى صفوف','चौड़ी table ('+per.length+' महीने/साल वाले columns) को Period + '+vn.trim()+' rows में बदला'+(totC.length?'; "'+totC.join(', ')+'" column हटाया (वो जोड़ ही था)':''));
  rows=out;H2=[...ids,'Period',vn]}
 rows=rows.map(r=>{const o={};H2.forEach(h=>o[h]=r[h]===undefined?'':r[h]);return o});
 const me={name:rest?name+' ('+part+')':name,rows,rep,before,after:rows.length,cols:H2,title:ttl};
 if(rest){const sub=clOne(XLSX.utils.aoa_to_sheet(rest,{cellDates:true}),name,L,part+1);const subs=sub.parts||[sub];if(!sub.parts)sub.name=name+' ('+(part+1)+')';
  rep.push(L('Another table found further down in this sheet — shown as its own data view: '+subs.map(x=>x.name).join(', '),'تم العثور على جدول آخر في نفس الورقة — يظهر كبيانات منفصلة','इसी sheet में नीचे एक और table मिली — अलग data view में दिखाई: '+subs.map(x=>x.name).join(', ')));
  return Object.assign(me,{parts:[me,...subs]})}
 return me}

/* ---------- many tables in one sheet: side by side, one below another, or a grid ---------- */
const clBlankV=v=>v===''||v==null||(typeof v==='string'&&!v.trim());
const clKind=v=>clBlankV(v)?0:v instanceof Date||typeof v==='number'||clNum(v)!==null||clNum(v,{eu:true})!==null||/^\d{1,4}[\/\-.]\d{1,2}[\/\-.]\d{1,4}\b/.test(clDig(v).trim())?'n':'s';
/* a block is a table when some row of words is followed by a row holding values */
function clHeadAt(A,r0,r1,c0,c1){const nb=[];for(let r=r0;r<=r1;r++){let ne=0;for(let c=c0;c<=c1;c++)if(!clBlankV(A[r][c]))ne++;if(ne)nb.push([r,ne])}
 for(let k=0;k<nb.length-1&&k<30;k++){const[r,ne]=nb[k];if(ne<2)continue;let st=0;for(let c=c0;c<=c1;c++)if(clKind(A[r][c])==='s')st++;if(st/ne<.7)continue;
  const n1=nb[k+1][0];let hasV=0,ne1=0;for(let c=c0;c<=c1;c++){const v=A[n1][c];if(!clBlankV(v)){ne1++;if(clKind(v)==='n')hasV=1}}if(hasV&&ne1>=2)return r}
 return -1}
function clBox(A,r0,r1,c0,c1){let a=r1+1,b=r0-1,c=c1+1,d=c0-1;for(let r=r0;r<=r1;r++)for(let k=c0;k<=c1;k++)if(!clBlankV(A[r][k])){if(r<a)a=r;if(r>b)b=r;if(k<c)c=k;if(k>d)d=k}return b<a?null:[a,b,c,d]}
/* data columns of a block that hold mostly numbers */
function clNumCols(A,r0,r1,c0,c1,h){const out=new Set();for(let c=c0;c<=c1;c++){let n=0,t=0;for(let r=h+1;r<=r1;r++){const v=A[r][c];if(clBlankV(v))continue;t++;if(clKind(v)==='n')n++}if(t&&n/t>=.8)out.add(c)}return out}
function clCut(A,r0,r1,c0,c1,depth){const bx=clBox(A,r0,r1,c0,c1);if(!bx)return[];[r0,r1,c0,c1]=bx;if(depth>8)return[[r0,r1,c0,c1]];
 /* side by side: empty columns that run the full height of the block */
 const strips=[];let s=null;for(let c=c0;c<=c1;c++){let e=true;for(let r=r0;r<=r1;r++)if(!clBlankV(A[r][c])){e=false;break}if(e){if(s){strips.push(s);s=null}}else{if(!s)s=[c,c];s[1]=c}}if(s)strips.push(s);
 if(strips.length>1){/* a strip without its own word column (a spacer inside one table) joins the strip on its left */
  const ok=st=>{const b=clBox(A,r0,r1,st[0],st[1]);if(!b)return false;const h=clHeadAt(A,b[0],b[1],st[0],st[1]);if(h<0)return false;const nc=clNumCols(A,b[0],b[1],st[0],st[1],h);for(let c=st[0];c<=st[1];c++)if(!nc.has(c)){let t=0;for(let r=h+1;r<=b[1];r++)if(clKind(A[r][c])==='s')t++;if(t)return true}return false};
  const m=[];strips.forEach(st=>{if(m.length&&!ok(st))m[m.length-1][1]=st[1];else m.push(st.slice())});if(m.length>1&&!ok(m[0])){m[1][0]=m[0][0];m.shift()}
  if(m.length>1)return[].concat(...m.map(st=>clCut(A,r0,r1,st[0],st[1],depth+1)))}
 /* one below another: blank-row gaps split the block into bands */
 const bands=[];let b=null;for(let r=r0;r<=r1;r++){let e=true;for(let c=c0;c<=c1;c++)if(!clBlankV(A[r][c])){e=false;break}if(e){if(b){bands.push(b);b=null}}else{if(!b)b=[r,r];b[1]=r}}if(b)bands.push(b);
 if(bands.length<2)return[[r0,r1,c0,c1]];
 const groups=[];let pend=null,cur=null;
 bands.forEach(([a,z])=>{const h=clHeadAt(A,a,z,c0,c1);let isNew=h>=0;
  if(isNew&&cur){/* rows after a blank line that look like the table above are its continuation, not a new table */
   const nc=clNumCols(A,cur[0],cur[1],c0,c1,cur[4]),bx2=clBox(A,a,z,c0,c1),same=bx2&&bx2[2]>=cur[2]&&bx2[3]<=cur[3];
   let mism=0;for(let c=c0;c<=c1;c++){const v=A[h][c];if(!clBlankV(v)&&clKind(v)==='s'&&nc.has(c))mism++}
   if(same&&(nc.size?mism===0:false))isNew=false;
   /* same header text as the table above: a repeated page header, keep together */
   if(isNew){let eq=0,ne=0;for(let c=c0;c<=c1;c++){const v=A[h][c];if(clBlankV(v))continue;ne++;if(String(v).trim().toLowerCase()===String(A[cur[4]][c]).trim().toLowerCase())eq++}const tl=(x,y)=>{const t=[];for(let r=x;r<y;r++)t.push(A[r].slice(c0,c1+1).filter(v=>!clBlankV(v)).join(' ').trim().toLowerCase());return t.filter(Boolean).join('|')};
   if(ne&&eq===ne&&!pend&&(h===a||tl(a,h)===tl(cur[0],cur[4])))isNew=false}}
  if(isNew){const bx3=clBox(A,a,z,c0,c1);cur=[pend?pend[0]:a,z,bx3[2],bx3[3],h];groups.push(cur);pend=null}
  else if(cur&&!pend){cur[1]=z;const bx3=clBox(A,a,z,c0,c1);cur[2]=Math.min(cur[2],bx3[2]);cur[3]=Math.max(cur[3],bx3[3])}
  else pend=pend?[pend[0],z]:[a,z]});
 if(pend&&cur)cur[1]=Math.max(cur[1],pend[1]);
 if(groups.length<2)return[[r0,r1,c0,c1]];
 /* the stretch between two tables (a title like "Customers") belongs to the next one */
 for(let k=1;k<groups.length;k++)if(groups[k][0]>groups[k-1][1]+1){/* rows between were blank or title text; titles were already given to the next group via pend */}
 return[].concat(...groups.map(g=>clCut(A,g[0],g[1],c0,c1,depth+1)))}
function cleanSheet(ws,name,L){L=L||(e=>e);if(!ws||!ws['!ref'])return clOne(ws,name,L);
 const R0=XLSX.utils.decode_range(ws['!ref']);let A=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:true,blankrows:true});const W=A.reduce((m,r)=>Math.max(m,r.length),0);A=A.map(r=>{r=r.slice();while(r.length<W)r.push('');return r});
 if(!A.length||A.length*W>4e6)return clOne(ws,name,L);
 const regs=clCut(A,0,A.length-1,0,W-1,0);if(regs.length<2)return clOne(ws,name,L);
 const mg=ws['!merges']||[],parts=[];
 regs.forEach(([r0,r1,c0,c1])=>{const aoa=A.slice(r0,r1+1).map(r=>r.slice(c0,c1+1)),sub=XLSX.utils.aoa_to_sheet(aoa,{cellDates:true});
  sub['!merges']=mg.map(m=>({s:{r:m.s.r-R0.s.r-r0,c:m.s.c-R0.s.c-c0},e:{r:Math.min(m.e.r-R0.s.r,r1)-r0,c:Math.min(m.e.c-R0.s.c,c1)-c0}})).filter(m=>m.s.r>=0&&m.s.c>=0&&m.s.r<=r1-r0&&m.s.c<=c1-c0);
  const c=clOne(sub,name,L,1);(c.parts||[c]).forEach(p=>{if(p.rows.length)parts.push(p)})});
 if(parts.length<2)return parts[0]||clOne(ws,name,L);
 const side=regs.some(a=>regs.some(b=>a!==b&&!(a[1]<b[0]||b[1]<a[0])));
 parts.forEach((p,i)=>{const lb=(p.title&&p.title.length<=40&&!/^(page|printed)/i.test(p.title)?p.title:p.cols.filter(h=>!/^(Section|Category|Sub Category|Group|Type|Period)$/.test(h)).slice(0,2).join(' · ')).replace(/\s*\(\d+\)$/,'');p.name=name+' — '+lb+' ('+(i+1)+')';p.rep=p.rep.filter(x=>!/^Another table found|^تم العثور على جدول آخر|^इसी sheet में नीचे/.test(x))});
 parts[0].rep.unshift(L('This sheet holds '+parts.length+' separate tables'+(side?' (side by side and/or one below another)':' (one below another)')+' — each gets its own dashboard','تحتوي هذه الورقة على '+parts.length+' جداول منفصلة — لكل جدول لوحة خاصة','इस sheet में '+parts.length+' अलग-अलग tables हैं'+(side?' (बगल-बगल और/या ऊपर-नीचे)':' (ऊपर-नीचे)')+' — हर table का अपना dashboard'));
 return Object.assign({},parts[0],{parts})}

window.cleanSheet=cleanSheet;
