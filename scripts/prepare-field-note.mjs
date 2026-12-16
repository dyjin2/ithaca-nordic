import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { places, isGitHubPhoto, validateVisit } from '../web/core.mjs';

const marker = '<!-- ithaca-nordic-field-note -->';
export function parseSubmission(issue, now = Date.now()) {
  if (!Number.isSafeInteger(issue.number) || issue.number < 1) throw Error('Invalid issue number.');
  if (!issue.user?.login) throw Error('A GitHub contributor is required.');
  const body = (issue.body || '').replace(/\r\n/g, '\n');
  if (body.length > 20000) throw Error('Keep the submission under 20,000 characters.');
  const headings = [...body.matchAll(/^### (Place|Visit date|Notes|Photo)\s*$/gm)];
  const fields = {};
  for (let i = 0; i < headings.length; i++) {
    const h = headings[i], name = h[1];
    if (name in fields) throw Error('Keep one section each for Place, Visit date, Notes and Photo.');
    fields[name] = body.slice(h.index + h[0].length, headings[i+1]?.index ?? body.length).trim();
  }
  const place = places.find(p => p.name === fields.Place);
  const text = fields.Notes;
  if (!text || text === '_No response_') throw Error('Please add your visit notes.');
  let photo = null;
  if (fields.Photo && fields.Photo !== '_No response_') {
    const images = [...fields.Photo.matchAll(/!\[[^\]]*\]\((https:\/\/[^\s)]+)\)|<img\b[^>]*\bsrc=["'](https:\/\/[^"']+)["'][^>]*>/gi)].map(m => m[1] || m[2]);
    if (images.length !== 1 || !isGitHubPhoto(images[0])) throw Error('Upload one photo in the Photo box using GitHub drag-and-drop, or leave it empty.');
    photo = images[0];
  }
  return validateVisit({ id:'github-issue-'+issue.number, place:place?.id, date:fields['Visit date'], text, photo, author:issue.user?.login, source:'https://github.com/dyjin2/ithaca-nordic/issues/'+issue.number }, now);
}

function fenced(text) {
  const longest = Math.max(2, ...[...text.matchAll(/`+/g)].map(m => m[0].length));
  const fence = '`'.repeat(longest+1);
  return fence+'text\n'+text+'\n'+fence;
}
export function reviewBody(visit, number) {
  const place = places.find(p => p.id === visit.place).name;
  return ['A field note is ready for review. Merge this PR to publish it on Ithaca Nordic.',
    '**Place:** '+place, '**Visit date:** '+visit.date, '**Contributor:** @'+visit.author,
    '### Note', fenced(visit.text), ...(visit.photo ? ['### Photo', '![Visit photo]('+visit.photo+')'] : []),
    'Validated: known place, valid date, note length and GitHub photo link.',
    'Closes #'+number].join('\n\n');
}

export async function processSubmission({issue, api, repository, defaultBranch='main', now=Date.now()}) {
  const formSubmission = ['Place','Visit date','Notes'].every(name => new RegExp('^### '+name+'\\s*
  const owner = repository.split('/')[0];
  async function comment(message) {
    const comments = await api('GET', 'issues/'+issue.number+'/comments?per_page=100');
    const existing = comments.find(c => c.user?.type === 'Bot' && c.body?.includes(marker));
    const body = marker+'\n'+message;
    if (existing?.body === body) return;
    if (existing) await api('PATCH', 'issues/comments/'+existing.id, {body});
    else await api('POST', 'issues/'+issue.number+'/comments', {body});
  }
  const branch = 'field-note/issue-'+issue.number;
  const pulls = await api('GET', 'pulls?state=all&head='+encodeURIComponent(owner+':'+branch));
  const previous = pulls[0];
  if (previous?.state === 'closed') {
    await comment(previous.merged_at ? 'This field note was accepted: '+previous.html_url : 'The review request was closed: '+previous.html_url+'\n\nSubmit a new field note if you would like to send a revised visit.');
    return {status:previous.merged_at?'published':'closed', pr:previous};
  }
  let visit;
  try { visit = parseSubmission(issue, now); }
  catch (error) {
    if (previous) await api('PATCH', 'pulls/'+previous.number, {title:'Needs changes: field note #'+issue.number,body:'The submission was edited and needs correction: '+error.message+'\n\nThis PR still contains the previous valid version. Check issue #'+issue.number+' before publishing.'});
    await comment('Please edit this submission to continue: '+error.message+'\n\nAfter you save the issue, it will be checked again.');
    return {status:'invalid'};
  }
  const path = 'content/visits/issue-'+issue.number+'.json';
  async function optional(path) { try { return await api('GET', path); } catch (e) { if (e.status === 404) return null; throw e; } }
  // If a maintainer published the record another way, never create a duplicate.
  if (await optional('contents/'+path+'?ref='+encodeURIComponent(defaultBranch))) { await comment('This field note is already in the published collection.'); return {status:'published'}; }
  const base = await api('GET', 'git/ref/heads/'+defaultBranch);
  if (!await optional('git/ref/heads/'+branch)) await api('POST', 'git/refs', {ref:'refs/heads/'+branch, sha:base.object.sha});
  const existing = await optional('contents/'+path+'?ref='+encodeURIComponent(branch));
  const content = Buffer.from(JSON.stringify(visit,null,2)+'\n').toString('base64');
  let commit = null;
  if ((existing?.content || '').replace(/\s/g,'') !== content) {
    const result = await api('PUT', 'contents/'+path, {message:'Prepare field note from issue #'+issue.number, content, branch, ...(existing?.sha ? {sha:existing.sha} : {})});
    commit = result.commit.sha;
  }
  const title = 'Field note: '+places.find(p=>p.id===visit.place).name+' · '+visit.date;
  const body = reviewBody(visit, issue.number);
  let pr;
  try {
    pr = previous ? await api('PATCH', 'pulls/'+previous.number, {title,body}) : await api('POST', 'pulls', {title,body,head:branch,base:defaultBranch});
  } catch (error) {
    await comment('The note was formatted, but the review request could not be created. David can check Actions settings → Workflow permissions → “Allow GitHub Actions to create and approve pull requests”, then rerun “Prepare field note for review” for issue #'+issue.number+'.');
    throw error;
  }
  await comment('Your field note is ready for David to review: '+pr.html_url+'\n\nIt will appear on the website after the pull request is merged. Edits to this open issue update the same review request.');
  return {status:previous?'updated':'created',pr,commit,visit};
}

export function githubAPI(repository, token, fetcher=fetch) {
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository) || !token) throw Error('Missing repository or workflow token.');
  return async function api(method, path, data) {
    const response = await fetcher('https://api.github.com/repos/'+repository+'/'+path, {
      method, headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},
      ...(data ? {body:JSON.stringify(data)} : {}), signal:AbortSignal.timeout(20000)
    });
    if (!response.ok) { const error=new Error('GitHub request failed (HTTP '+response.status+').'); error.status=response.status; throw error; }
    return response.status === 204 ? null : response.json();
  };
}
async function main() {
  const event = JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH,'utf8'));
  const repository = process.env.GITHUB_REPOSITORY;
  const api = githubAPI(repository, process.env.GH_TOKEN);
  const rawNumber = process.env.ISSUE_NUMBER || event.issue?.number;
  if (!/^[1-9]\d*$/.test(String(rawNumber))) throw Error('Enter a valid issue number.');
  const issue = await api('GET','issues/'+rawNumber);
  const result = await processSubmission({issue,api,repository,defaultBranch:event.repository.default_branch});
  console.log('Field note: '+result.status+(result.pr ? ' · '+result.pr.html_url : ''));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode=1; });
}, 'm').test(issue.body || ''));
  if (issue.pull_request || issue.state !== 'open' || issue.user?.type === 'Bot' || !(formSubmission || issue.title?.startsWith('[Field note]'))) return {status:'ignored'};
  const owner = repository.split('/')[0];
  async function comment(message) {
    const comments = await api('GET', 'issues/'+issue.number+'/comments?per_page=100');
    const existing = comments.find(c => c.user?.type === 'Bot' && c.body?.includes(marker));
    const body = marker+'\n'+message;
    if (existing?.body === body) return;
    if (existing) await api('PATCH', 'issues/comments/'+existing.id, {body});
    else await api('POST', 'issues/'+issue.number+'/comments', {body});
  }
  const branch = 'field-note/issue-'+issue.number;
  const pulls = await api('GET', 'pulls?state=all&head='+encodeURIComponent(owner+':'+branch));
  const previous = pulls[0];
  if (previous?.state === 'closed') {
    await comment(previous.merged_at ? 'This field note was accepted: '+previous.html_url : 'The review request was closed: '+previous.html_url+'\n\nSubmit a new field note if you would like to send a revised visit.');
    return {status:previous.merged_at?'published':'closed', pr:previous};
  }
  let visit;
  try { visit = parseSubmission(issue, now); }
  catch (error) {
    if (previous) await api('PATCH', 'pulls/'+previous.number, {title:'Needs changes: field note #'+issue.number,body:'The submission was edited and needs correction: '+error.message+'\n\nThis PR still contains the previous valid version. Check issue #'+issue.number+' before publishing.'});
    await comment('Please edit this submission to continue: '+error.message+'\n\nAfter you save the issue, it will be checked again.');
    return {status:'invalid'};
  }
  const path = 'content/visits/issue-'+issue.number+'.json';
  async function optional(path) { try { return await api('GET', path); } catch (e) { if (e.status === 404) return null; throw e; } }
  // If a maintainer published the record another way, never create a duplicate.
  if (await optional('contents/'+path+'?ref='+encodeURIComponent(defaultBranch))) { await comment('This field note is already in the published collection.'); return {status:'published'}; }
  const base = await api('GET', 'git/ref/heads/'+defaultBranch);
  if (!await optional('git/ref/heads/'+branch)) await api('POST', 'git/refs', {ref:'refs/heads/'+branch, sha:base.object.sha});
  const existing = await optional('contents/'+path+'?ref='+encodeURIComponent(branch));
  const content = Buffer.from(JSON.stringify(visit,null,2)+'\n').toString('base64');
  let commit = null;
  if ((existing?.content || '').replace(/\s/g,'') !== content) {
    const result = await api('PUT', 'contents/'+path, {message:'Prepare field note from issue #'+issue.number, content, branch, ...(existing?.sha ? {sha:existing.sha} : {})});
    commit = result.commit.sha;
  }
  const title = 'Field note: '+places.find(p=>p.id===visit.place).name+' · '+visit.date;
  const body = reviewBody(visit, issue.number);
  let pr;
  try {
    pr = previous ? await api('PATCH', 'pulls/'+previous.number, {title,body}) : await api('POST', 'pulls', {title,body,head:branch,base:defaultBranch});
  } catch (error) {
    await comment('The note was formatted, but the review request could not be created. David can check Actions settings → Workflow permissions → “Allow GitHub Actions to create and approve pull requests”, then rerun “Prepare field note for review” for issue #'+issue.number+'.');
    throw error;
  }
  await comment('Your field note is ready for David to review: '+pr.html_url+'\n\nIt will appear on the website after the pull request is merged. Edits to this open issue update the same review request.');
  return {status:previous?'updated':'created',pr,commit,visit};
}

export function githubAPI(repository, token, fetcher=fetch) {
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository) || !token) throw Error('Missing repository or workflow token.');
  return async function api(method, path, data) {
    const response = await fetcher('https://api.github.com/repos/'+repository+'/'+path, {
      method, headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},
      ...(data ? {body:JSON.stringify(data)} : {}), signal:AbortSignal.timeout(20000)
    });
    if (!response.ok) { const error=new Error('GitHub request failed (HTTP '+response.status+').'); error.status=response.status; throw error; }
    return response.status === 204 ? null : response.json();
  };
}
async function main() {
  const event = JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH,'utf8'));
  const repository = process.env.GITHUB_REPOSITORY;
  const api = githubAPI(repository, process.env.GH_TOKEN);
  const rawNumber = process.env.ISSUE_NUMBER || event.issue?.number;
  if (!/^[1-9]\d*$/.test(String(rawNumber))) throw Error('Enter a valid issue number.');
  const issue = await api('GET','issues/'+rawNumber);
  const result = await processSubmission({issue,api,repository,defaultBranch:event.repository.default_branch});
  console.log('Field note: '+result.status+(result.pr ? ' · '+result.pr.html_url : ''));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode=1; });
}
