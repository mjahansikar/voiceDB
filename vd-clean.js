/* Voice Dashboard — auto-clean engine. Used by index.html before any analysis. */
/* ---------- auto-clean: turn any messy sheet (reports, titles, merged cells, subtotals, text numbers, wide months) into one clean table ---------- */
const CL_ERR=/^#(N\/A|DIV\/0!|VALUE!|REF!|NAME\?|NUM!|NULL!|SPILL!|CALC!|GETTING_DATA)$/;
const CL_TOT=/^(grand\s*)?(sub\s*-?\s*)?totals?\b|\btotals?\s*:?$|report\s*total|net\s*(profit|loss|income)\s*(for|$)|carried\s*forward|brought\s*forward|balance\s*c\/?f|^c\/f$|^b\/f$|^المجموع|^الإجمالي|^اجمالي|^المجموع الكلي|^कुल\b|^योग\b|^टोटल/i;
const CL_MON=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const CL_MONAR=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const CL_DASH=/^[-\u2013\u2014]$|^nil$/i;
function clNum(v){if(typeof v==='number')return isFinite(v)?v:null;if(typeof v!=='string'||!v)return null;if(CL_DASH.test(v.trim()))return 0;
 let s=v.replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[०-९]/g,d=>d.charCodeAt(0)-2406).replace(/٫/g,'.').replace(/٬/g,',').trim(),neg=false,pct=false;
 if(/^\(.*\)$/.test(s)){neg=true;s=s.slice(1,-1).trim()}
 s=s.replace(/\b(AED|SAR|USD|INR|EUR|GBP|QAR|OMR|KWD|BHD|PKR|Rs\.?|Dhs?\.?)(?=\s|\d|$)/gi,'').replace(/[$€£₹]|د\.إ|ر\.س/g,'').trim();
 if(/^[-−]/.test(s)){neg=!neg;s=s.slice(1).trim()}else if(/[-−]$/.test(s)){neg=!neg;s=s.slice(0,-1).trim()}
 if(/\s*(cr|dr)\.?$/i.test(s)){if(/cr\.?$/i.test(s))neg=!neg;s=s.replace(/\s*(cr|dr)\.?$/i,'')}
 if(/%$/.test(s)){pct=true;s=s.slice(0,-1).trim()}
 if(!/^(\d{1,3}(,\d{2,3})+|\d+)(\.\d+)?$|^\.\d+$/.test(s))return null;
 if(/^0\d/.test(s)&&!s.includes('.'))return null;if(s.replace(/[,.]/g,'').length>15)return null;
 const n=+s.replace(/,/g,'');return isFinite(n)?(neg?-n:n)/(pct?100:1):null}
function clMonIdx(w){w=String(w).toLowerCase().trim();let i=CL_MON.findIndex(m=>w.startsWith(m)&&/^[a-z]+\.?$/.test(w)&&(w.length<=4||'january february march april may june july august september october november december sept'.includes(w.replace('.',''))));if(i<0)i=CL_MONAR.findIndex(m=>w.replace(/^ا/,'أ')===m||w===m);return i}
const clY=y=>{y=+y;return y<100?2000+y:y};
const clOK=(y,m,d)=>{const D=new Date(y,m,d);return D.getFullYear()===y&&D.getMonth()===m&&D.getDate()===d&&y>1900&&y<2200?D:null};
/* returns a function string->Date|null for one column (dd/mm vs mm/dd decided from the whole column) */
function clDateParser(vals){let dm=0,md=0;vals.forEach(s=>{const m=s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);if(m){if(+m[1]>12)dm++;if(+m[2]>12)md++}});const mdFirst=md>0&&dm===0;
 return s=>{if(typeof s!=='string')return null;s=s.replace(/[\sT]+\d{1,2}:\d{2}(:\d{2})?(\.\d+)?\s*(am|pm|ص|م)?(Z|[+-]\d{2}:?\d{2})?$/i,'').trim();let m;
  if(m=s.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})$/))return clOK(+m[1],m[2]-1,+m[3]);
  if(m=s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/))return mdFirst?clOK(clY(m[3]),m[1]-1,+m[2]):clOK(clY(m[3]),m[2]-1,+m[1]);
  if(m=s.match(/^(\d{1,2})(?:st|nd|rd|th)?[\s\-\/]+([^\s\-\/\d,]+)[\s\-\/,]+(\d{2,4})$/)){const i=clMonIdx(m[2]);return i<0?null:clOK(clY(m[3]),i,+m[1])}
  if(m=s.match(/^([^\s\-\/\d,]+)[\s\-\/]+(\d{1,2})(?:st|nd|rd|th)?,?[\s\-\/]+(\d{4})$/)){const i=clMonIdx(m[1]);return i<0?null:clOK(+m[3],i,+m[2])}
  return null}}
/* header text that names a period: month, month-year, year, quarter, or a real date */
const clMid=d=>new Date(+d+432e5);/* header dates can arrive a few ms/hours early: round to the nearest day */
function clPeriod(h){if(h instanceof Date){h=clMid(h);return{d:new Date(h.getFullYear(),h.getMonth(),1),k:'date'}}const s=String(h).trim();let m;
 if(m=s.match(/^([^\s\-\/\d']+)[\s\-\/']*(\d{2}|\d{4})?$/)){const i=clMonIdx(m[1]);if(i>=0)return m[2]?{d:new Date(clY(m[2]),i,1),k:'date'}:{t:String(i+1).padStart(2,'0')+' '+s.slice(0,3),k:'month'}}
 if(m=s.match(/^(?:fy\s*)?(19|20)(\d{2})$/i))return{t:m[1]+m[2],k:'year'};
 if(m=s.match(/^(q[1-4])[\s\-\/]*((?:19|20)?\d{2})?$/i))return{t:(m[2]?clY(m[2])+'-':'')+m[1].toUpperCase(),k:'q'};
 if(m=s.match(/^((?:19|20)\d{2})[\s\-\/]*(q[1-4])$/i))return{t:m[1]+'-'+m[2].toUpperCase(),k:'q'};
 return null}
const clTitle=s=>s.length>3&&s===s.toUpperCase()&&/[A-Z]/.test(s)?s.toLowerCase().replace(/(^|[\s\-(\/&])([a-z])/g,(a,b,c)=>b+c.toUpperCase()):s;
const clHead=v=>v instanceof Date?(v=clMid(v),CL_MON[v.getMonth()]).replace(/^./,c=>c.toUpperCase())+' '+v.getFullYear():String(v).trim();

function cleanSheet(ws,name,L){L=L||(e=>e);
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
 A=A.map(r=>r.map(v=>{if(typeof v!=='string')return v;const t=v.replace(/[\u200b-\u200d\ufeff]/g,'').replace(/[\s\u00a0\u2007\u202f]+/g,' ').trim();if(CL_ERR.test(t)){er++;return''}if(t!==v)sp++;return t}));
 if(sp)add(sp+' cells had extra or hidden spaces — trimmed','تم حذف المسافات الزائدة من '+sp+' خلية',sp+' cells में फालतू spaces थे — हटाए');
 if(er)add(er+' Excel error cells (#N/A, #DIV/0! …) emptied',er+' خلايا أخطاء Excel أُفرغت',er+' Excel error cells (#N/A, #DIV/0! …) खाली किए');
 const kind=v=>v===''||v==null?0:v instanceof Date||typeof v==='number'||clNum(v)!==null?'n':'s';
 const blank=r=>r.every(v=>v===''||v==null);
 /* 3. find the header row (skips report titles, company name, dates, blank rows above the table) */
 const nb=A.map((r,i)=>i).filter(i=>!blank(A[i]));
 let hi=-1,best=-1;
 const hdrLike=v=>v instanceof Date||(typeof v==='number'&&Number.isInteger(v)&&v>=1900&&v<=2100)||(typeof v==='string'&&/^(19|20)\d{2}$/.test(v.trim()));
 nb.slice(0,30).forEach((i,k)=>{const r=A[i],ne=r.filter(v=>v!=='').length,s0=r.filter(v=>kind(v)==='s').length,st=s0?s0+r.filter(hdrLike).length:0;if(ne<2||st/ne<.7)return;
  const nx=nb.slice(k+1,k+6).map(j=>A[j]),hasN=nx.some(x=>x.some(v=>kind(v)==='n')),fill=nx.length?nx.reduce((s,x)=>s+x.filter(v=>v!=='').length,0)/nx.length:0;
  const sc=ne+(hasN?3:0)+(fill>=ne*.5?1:0)-k*.05;if(sc>best){best=sc;hi=i}});
 let head;
 if(hi<0){hi=nb.length?nb[0]-1:-1;head=Array.from({length:W},(_,c)=>'Column '+(c+1));add('No header row found — columns named Column 1, 2 …','لم يُعثر على صف عناوين','Header row नहीं मिली — columns के नाम Column 1, 2 … रखे')}
 else{head=A[hi].map(clHead);const prev=nb.filter(i=>i<hi);
  if(prev.length){const t=prev.map(i=>A[i].filter(v=>v!=='').join(' ')).filter(Boolean);add(prev.length+' title row(s) above the table skipped: '+t.slice(0,2).join(' | ').slice(0,90),'تم تخطي '+prev.length+' صفوف عنوان فوق الجدول',prev.length+' title rows छोड़ीं: '+t.slice(0,2).join(' | ').slice(0,90))}
  /* two-row header: a group row right above (e.g. "Sales" over "Qty | Amount") */
  const up=hi-1;if(up>=0&&!blank(A[up])&&A[up].filter(v=>v!=='').length>=2&&A[up].every(v=>kind(v)!=='n')){let g='';head=head.map((h,c)=>{if(A[up][c]!=='')g=String(A[up][c]);return h&&g&&g!==h?g+' '+h:h||g});add('Two-row header joined into one','تم دمج صفي العناوين','दो लाइन की header को एक किया')}}
 head=head.map((h,c)=>h||'');
 let D=A.slice(hi+1);let DI=IND.slice(hi+1);
 /* 4. drop blank rows, repeated header rows, page footers */
 let rb=0,rh=0,rp=0;const keepIdx=[];
 D.forEach((r,i)=>{if(blank(r)){rb++;return}const same=r.filter((v,c)=>v!==''&&String(v).toLowerCase()===String(head[c]).toLowerCase()).length;if(same>=Math.max(2,head.filter(Boolean).length*.6)){rh++;return}
  const tx=r.filter(v=>v!=='').map(String).join(' ');if(/^(page\s*\d+(\s*(of|\/)\s*\d+)?|printed\s+(on|by)\b.*|صفحة\s*\d+.*|पृष्ठ\s*\d+.*)$/i.test(tx)){rp++;return}keepIdx.push(i)});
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
 head.forEach((h,c)=>{const v=D.map(r=>r[c]).filter(x=>x!=='');if(!v.length)return;const tx=v.filter(x=>typeof x==='string');if(!tx.length)return;
  const asN=v.filter(x=>clNum(x)!==null).length;if(asN/v.length>=.8&&v.some(x=>clNum(x)!==null&&!(typeof x==='string'&&CL_DASH.test(x.trim())))&&tx.some(x=>clNum(x)!==null)){D.forEach(r=>{if(typeof r[c]==='string'&&r[c]!==''){const n=clNum(r[c]);if(n!==null){r[c]=n;nconv++}}});return}
  const dp=clDateParser(tx),asD=v.filter(x=>x instanceof Date||dp(x)).length;if(asD/v.length>=.8){D.forEach(r=>{if(typeof r[c]==='string'){const d=dp(r[c]);if(d){r[c]=d;dconv++}}});return}});
 head.forEach((h,c)=>{if(!/date|تاريخ|दिनांक|तारीख/i.test(h))return;const v=D.map(r=>r[c]).filter(x=>x!=='');if(v.length&&v.every(x=>typeof x==='number'&&x>20000&&x<80000)){D.forEach(r=>{if(typeof r[c]==='number'){r[c]=new Date(Math.round((r[c]-25569)*864e5)+new Date().getTimezoneOffset()*6e4);dconv++}})}});
 if(nconv)add(nconv+' numbers stored as text converted to real numbers (commas, AED/₹, (brackets) handled)','تم تحويل '+nconv+' أرقام مخزنة كنص',nconv+' text वाले numbers असली numbers में बदले (comma, AED/₹, (bracket) समेत)');
 if(dconv)add(dconv+' dates stored as text converted to real dates','تم تحويل '+dconv+' تواريخ مخزنة كنص',dconv+' text वाली dates असली dates में बदलीं');
 const isNumCol=c=>{const v=D.map(r=>r[c]).filter(x=>x!=='');return v.length>0&&v.filter(x=>typeof x==='number').length/v.length>=.8};
 const numC=head.map((h,c)=>c).filter(isNumCol);
 /* 7. total / subtotal rows and section-title rows */
 const drop=new Set(),secAt=new Map(),tots=[];
 D.forEach((r,i)=>{const st=r.map((v,c)=>[v,c]).filter(([v])=>typeof v==='string'&&v!=='');const ne=r.filter(v=>v!=='').length;
  if(st.length&&st.length<=2&&st.some(([v])=>CL_TOT.test(v))){drop.add(i);tots.push(st.map(x=>x[0]).join(' '));return}
  if(ne===1&&st.length===1&&numC.length&&!numC.includes(st[0][1]))secAt.set(i,st[0][0])});
 if(tots.length)add(tots.length+' total/subtotal rows removed so nothing is counted twice: '+[...new Set(tots)].slice(0,3).join(', '),'تم حذف '+tots.length+' صفوف إجمالي حتى لا يُحسب شيء مرتين',tots.length+' total/subtotal rows हटाईं ताकि कुछ दो बार न गिना जाए: '+[...new Set(tots)].slice(0,3).join(', '));
 let secCol=null;
 if(secAt.size){const idx=[...secAt.keys()],first=D.findIndex((r,i)=>!drop.has(i));const lastData=D.reduce((m,r,i)=>!drop.has(i)&&!secAt.has(i)?i:m,-1);
  idx.forEach(i=>{if(i>lastData){secAt.delete(i);drop.add(i)}});
  if(secAt.size>=2||(secAt.size===1&&[...secAt.keys()][0]===first)){secCol=[];let cur='';D.forEach((r,i)=>{if(secAt.has(i))cur=clTitle(secAt.get(i));secCol[i]=cur||'(none)'})}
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
 return{name,rows,rep,before,after:rows.length,cols:H2}}

window.cleanSheet=cleanSheet;
