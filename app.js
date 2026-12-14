'use strict';
let snap = window.SNAPSHOT;
let sourceAvailable = false;
let refreshing = false;
const origin = 'https://pragma-org.github.io/node-diversity-conformance/';
const descriptions = {
 'cbor-decoding':'Checks whether implementations decode valid binary data consistently and reject invalid samples.',
 'ledger-rules':'Checks whether each implementation accepts or rejects the same transaction fixtures under the specified ledger rules.',
 'uplc-conformance':'Checks whether implementations evaluate the same Plutus script vectors as expected.'
};
const byId = id => document.getElementById(id);
const select = byId('scenario');
const formatDate = new Intl.DateTimeFormat('en-US', {dateStyle:'medium', timeZone:'UTC'});
const snapshotLabel = byId('snapshot');

function render(){
 const previous = select.value || 'ledger-rules';
 select.replaceChildren(...snap.scenarios.filter(s=>s.kind==='functional').map(s=>new Option(s.title,s.id)));
 if ([...select.options].some(option=>option.value===previous)) select.value=previous;
 fill();
}

function readCatalog(data){
 if (!data || !Number.isFinite(Date.parse(data.built_at)) || !Array.isArray(data.scenarios) || !Array.isArray(data.nodes) || !data.nodes.length) throw new Error('Invalid catalog');
 const scenarios = data.scenarios.filter(s=>s?.kind==='functional' && typeof s.id==='string' && typeof s.title==='string' && /^scenarios\/[a-z0-9-]+\/$/.test(s.path));
 if (!scenarios.length || data.nodes.some(n=>!n || typeof n.name!=='string' || !Array.isArray(n.scenario_scores))) throw new Error('Incomplete catalog');
 const nodes = data.nodes.map(n=>({...n, scores:Object.fromEntries(n.scenario_scores.filter(s=>s && typeof s.id==='string').map(s=>[s.id,s]))}));
 return {date:data.built_at,scenarios,nodes};
}

async function refresh(){
 if (refreshing) return;
 refreshing = true;
 try {
   const response = await fetch(new URL('catalog.json',origin), {cache:'no-cache', credentials:'omit', signal:AbortSignal.timeout(8000)});
   if (!response.ok) throw new Error('Source unavailable');
   const next = readCatalog(await response.json());
   if (Date.parse(next.date)<Date.parse(snap.date)) throw new Error('Source returned an older build');
   snap = next;
   sourceAvailable = true;
   snapshotLabel.textContent='Source build: '+formatDate.format(new Date(snap.date))+' (UTC)';
 } catch {
   sourceAvailable = false;
   snapshotLabel.textContent='Could not confirm an up-to-date PRAGMA build. Results are hidden.';
 } finally {
   render();
   refreshing = false;
 }
}

function fill(){
 const s = snap.scenarios.find(item=>item.id===select.value);
 byId('scenario-copy').textContent=descriptions[s.id] || s.description || '';
 const body=byId('rows');
 body.replaceChildren();
 const sorted=[...snap.nodes].sort((a,b)=>a.name.localeCompare(b.name,'en'));
 for(const n of sorted){
   const row=body.insertRow();
   const heading=document.createElement('th'); heading.scope='row';
   const url=n.repository || n.website;
   if(url && url.startsWith('https://')){const a=document.createElement('a');a.href=url;a.textContent=n.name;heading.append(a);}else{heading.textContent=n.name;}
   row.append(heading);row.insertCell().textContent=n.language || 'Not listed';
   const result=row.insertCell();result.className='count';
   const score=n.scores[s.id];
   const has=score && Number.isInteger(score.passed) && Number.isInteger(score.total) && score.total>0 && score.passed>=0 && score.passed<=score.total;
   const fresh = score?.outdated === false;
   result.textContent=!sourceAvailable || (has && !fresh) ? '' : has ? score.passed.toLocaleString('en-US')+' / '+score.total.toLocaleString('en-US')+' passed' : 'Not available';
   const pill=document.createElement('span');
   pill.className='status'+(!sourceAvailable || !has?' missing':!fresh?' old':'');
   pill.textContent=!sourceAvailable?'Source unavailable':!has?'No published result':score.outdated===true?'Outdated in source':fresh?'Published':'Currency not confirmed';
   row.insertCell().append(pill);
 }
 const link=document.createElement('a');
 link.href=new URL(s.path,origin).href;link.textContent='Open source scenario and reports';
 byId('detail').replaceChildren(link,document.createTextNode('. Results apply only to these test cases and reported builds.'));
}
select.addEventListener('change',fill);
render();
refresh();
setInterval(()=>{ if (!document.hidden) refresh(); }, 5 * 60 * 1000);
document.addEventListener('visibilitychange',()=>{ if (!document.hidden) refresh(); });
