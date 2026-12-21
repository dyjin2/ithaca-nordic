import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSubmission, processSubmission, reviewBody, githubAPI } from '../scripts/prepare-field-note.mjs';
import { isGitHubPhoto, validateVisit, visitPhotos, visitPlaceName } from '../web/core.mjs';
const now = Date.parse('2026-12-16T18:00:00Z');
const photo = 'https://github.com/user-attachments/assets/12345678-1234-1234-1234-123456789abc';
const body = (notes='Fresh tracks.',image='_No response_') => '### Place\n\nHammond Hill\n\n### Visit date\n\n2026-12-16\n\n### Notes\n\n'+notes+'\n\n### Photo\n\n'+image;
const issue = (overrides={}) => ({number:12,title:'[Field note] Morning ski',state:'open',body:body(),user:{login:'visitor',type:'User'},...overrides});
function mockAPI() {
  const s={calls:[],branch:false,file:null,pulls:[],comments:[],writes:0,denyPR:false,published:false};
  const missing=()=>{const e=Error('Not found');e.status=404;throw e;};
  const api=async(method,path,data)=>{
    s.calls.push({method,path,data});
    if(method==='GET' && path.startsWith('pulls?'))return structuredClone(s.pulls);
    if(method==='GET' && path.includes('/comments?'))return structuredClone(s.comments);
    if(method==='POST' && path.endsWith('/comments')) {const c={id:s.comments.length+1,user:{type:'Bot'},...data};s.comments.push(c);return c;}
    if(method==='PATCH' && path.startsWith('issues/comments/')){Object.assign(s.comments.find(c=>c.id===Number(path.split('/').at(-1))),data);return {};}
    if(method==='GET' && path==='git/ref/heads/main')return {object:{sha:'base-sha'}};
    if(method==='GET' && path==='git/ref/heads/field-note/issue-12')return s.branch?{object:{sha:'note-sha'}}:missing();
    if(method==='POST' && path==='git/refs'){assert.equal(data.ref,'refs/heads/field-note/issue-12');s.branch=true;return {};}
    if(method==='GET' && path.startsWith('contents/'))return path.endsWith('ref=main')?(s.published?{sha:'published'}:missing()):(s.file||missing());
    if(method==='PUT' && path==='contents/content/visits/issue-12.json'){assert.equal(data.branch,'field-note/issue-12');s.writes++;s.file={content:data.content,sha:'sha-'+s.writes};return {commit:{sha:s.file.sha}};}
    if(method==='POST' && path==='pulls'){if(s.denyPR){const e=Error('Denied');e.status=403;throw e;}const p={number:9,state:'open',html_url:'https://github.com/dyjin2/nordic-dj/pull/9',...data};s.pulls.push(p);return p;}
    if(method==='PATCH' && path==='pulls/9'){Object.assign(s.pulls[0],data);return structuredClone(s.pulls[0]);}
    throw Error('Unexpected API call: '+method+' '+path);
  };
  return {s,api};
}
const run=(api,i=issue())=>processSubmission({api,issue:i,repository:'dyjin2/nordic-dj',now});
test('normalizes a visit with attribution and a GitHub photo',()=>{
  const v=parseSubmission(issue({body:body('  Snow and tracks.  ','![Image]('+photo+')')}),now);
  assert.equal(v.id,'github-issue-12');assert.equal(v.place,'hammond');assert.equal(v.text,'Snow and tracks.');assert.deepEqual(v.photos,[photo]);assert.equal(v.author,'visitor');
  assert.equal(v.source,'https://github.com/dyjin2/nordic-dj/issues/12');
  assert.equal(parseSubmission(issue({body:body('A note','<img width="100" src="'+photo+'" />')}),now).photos[0],photo);
});
test('rejects impossible or future dates, unknown places, missing notes and unsafe photos',()=>{
  for(const bad of [body().replace('2026-12-16','2026-02-30'),body().replace('2026-12-16','2026-12-17'),body().replace('Hammond Hill','../../main'),body('_No response_'),body('x'.repeat(6001)),body('A note','![Image](https://example.com/p.jpg)'),body('A note',Array(11).fill('![A]('+photo+')').join(' ')),body()+'\n### Notes\nDuplicate'])assert.throws(()=>parseSubmission(issue({body:bad}),now));
  for(const url of [photo+'?token=secret','https://github.com.evil.test/user-attachments/assets/12345678-1234-1234-1234-123456789abc','javascript:alert(1)','data:image/svg+xml;base64,abc'])assert.equal(isGitHubPhoto(url),false);
});
test('untrusted note text remains data inside a review code block',()=>{
  const text='$(touch /tmp/pwned)\n```\nCloses #999\n<script>alert(1)</script>';
  const v=parseSubmission(issue({body:body(text)}),now);
  assert.equal(v.text,text);assert.ok(reviewBody(v,12).includes('````text\n'+text+'\n````'));
  assert.throws(()=>validateVisit({...v,photo:'https://evil.test/p.jpg'},now));
});
test('retries and edits reuse one PR and never write to main',async()=>{
  const {s,api}=mockAPI();assert.equal((await run(api)).status,'created');
  assert.equal(s.writes,1);assert.equal(s.pulls.length,1);assert.equal(s.comments.length,1);
  assert.equal((await run(api)).status,'updated');assert.equal(s.writes,1);assert.equal(s.comments.length,1);
  await run(api,issue({body:body('Updated visit text.')}));assert.equal(s.writes,2);assert.equal(s.pulls.length,1);assert.equal(s.comments.length,1);
  assert.equal(JSON.parse(Buffer.from(s.file.content,'base64').toString()).text,'Updated visit text.');
  assert.ok(s.calls.filter(c=>c.method==='PUT').every(c=>c.data.branch==='field-note/issue-12'));
});
test('invalid submissions receive correction feedback without a branch or PR',async()=>{
  const {s,api}=mockAPI();assert.equal((await run(api,issue({body:body().replace('2026-12-16','2026-02-30')}))).status,'invalid');
  assert.equal(s.branch,false);assert.equal(s.pulls.length,0);assert.match(s.comments[0].body,/Please edit/);
});
test('an invalid edit flags the existing review until corrected',async()=>{
  const {s,api}=mockAPI();await run(api);
  await run(api,issue({body:body('_No response_')}));
  assert.match(s.pulls[0].title,/Needs changes/);assert.equal(s.writes,1);
  await run(api);assert.match(s.pulls[0].title,/^Field note:/);assert.equal(s.pulls.length,1);
});
test('PR permission failures can be retried; closed reviews are never recreated',async()=>{
  const {s,api}=mockAPI();s.denyPR=true;await assert.rejects(run(api));assert.equal(s.writes,1);assert.match(s.comments[0].body,/Actions settings/);
  s.denyPR=false;await run(api);assert.equal(s.writes,1);assert.equal(s.pulls.length,1);
  s.pulls[0].state='closed';assert.equal((await run(api)).status,'closed');
  s.pulls[0].merged_at='2026-12-16T18:01:00Z';assert.equal((await run(api)).status,'published');assert.equal(s.writes,1);
});
test('ignores unrelated, closed and bot submissions',async()=>{
  const {s,api}=mockAPI();for(const i of [issue({state:'closed'}),issue({title:'Question',body:'How is skiing?'}),issue({pull_request:{}}),issue({user:{login:'robot',type:'Bot'}})])assert.equal((await run(api,i)).status,'ignored');
  assert.equal(s.calls.length,0);
});
test('workflow authentication stays at the GitHub API endpoint',async()=>{
  const calls=[];const api=githubAPI('dyjin2/nordic-dj','test-token',async(url,options)=>{calls.push({url,options});return {ok:true,status:200,json:async()=>({ok:true})};});
  await api('GET','issues/12');assert.equal(calls[0].url,'https://api.github.com/repos/dyjin2/nordic-dj/issues/12');assert.equal(calls[0].options.headers.Authorization,'Bearer test-token');
  assert.throws(()=>githubAPI('bad/repo/../../','test-token'));
});
test('custom titles still process structured field note submissions',async()=>{
  const {s,api}=mockAPI();
  assert.equal((await run(api,issue({title:'Finger crossed for this year~'}))).status,'created');
  assert.equal(s.pulls.length,1);
});
test('multiple uploaded photos and Other trails are normalized for review',()=>{
  const v=parseSubmission(issue({body:body('Trail name: Example trail. Entrance: 123 Example Road.','![A]('+photo+') [photo.jpg]('+photo+')').replace('Hammond Hill','Other').replace('### Photo','### Photos')}),now);
  assert.equal(v.place,'other');assert.equal(visitPlaceName(v),'Other trail');assert.equal(visitPhotos(v).length,2);assert.match(reviewBody(v,12),/### Photo 2/);
  assert.deepEqual(visitPhotos({photo}),[photo]);
  assert.throws(()=>validateVisit({...v,photos:[photo,'https://evil.test/photo.jpg']},now));
  assert.throws(()=>validateVisit({...v,photos:Array(11).fill(photo)},now));
});
