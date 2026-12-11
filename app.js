'use strict';
const snap = window.SNAPSHOT;
const origin = 'https://pragma-org.github.io/node-diversity-conformance/';
const descriptions = {
 'cbor-decoding':'Checks whether implementations decode valid binary data consistently and reject invalid samples.',
 'ledger-rules':'Checks whether each implementation accepts or rejects the same transaction fixtures under the specified ledger rules.',
 'uplc-conformance':'Checks whether implementations evaluate the same Plutus script vectors as expected.'
};
const byId = id => document.getElementById(id);
const select = byId('scenario');
const scenarios = snap.scenarios.filter(s=>s.kind==='functional');
for (const s of scenarios) select.add(new Option(s.title,s.id));
select.value='ledger-rules';
const date = new Date(snap.date);
byId('snapshot').textContent='Source build: '+new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeZone:'UTC'}).format(date)+' (UTC)';
function fill(){
 const s = scenarios.find(item=>item.id===select.value) || scenarios[0];
 byId('scenario-copy').textContent=descriptions[s.id];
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
   const has=score && Number.isInteger(score.passed) && Number.isInteger(score.total) && score.total>0;
   result.textContent=has && score.outdated ? '' : has ? score.passed.toLocaleString('en-US')+' / '+score.total.toLocaleString('en-US')+' passed' : 'Not available';
   const pill=document.createElement('span');
   pill.className='status'+(!has?' missing':score.outdated?' old':'');
   pill.textContent=!has?'No result in snapshot':score.outdated?'Outdated in source':'Published';
   row.insertCell().append(pill);
 }
 const link=document.createElement('a');
 link.href=new URL(s.path,origin).href;link.textContent='Open source scenario and reports';
 byId('detail').replaceChildren(link,document.createTextNode('. Results apply only to these test cases and reported builds.'));
}
select.addEventListener('change',fill);
fill();
