import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { pacificDate, parseTahoeDonner, parseRoyalGorge } from '../web/tahoe.mjs';
import { regions, validateVisit, visitRegion } from '../web/core.mjs';
import { parseSubmission } from '../scripts/prepare-field-note.mjs';

test('Tahoe publisher dates use Pacific time in winter and summer',()=>{
  assert.equal(pacificDate('12/21/2026 06:20 AM'),'2026-12-21T14:20:00.000Z');
  assert.equal(pacificDate('07/21/2026 06:20 AM'),'2026-07-21T13:20:00.000Z');
  assert.throws(()=>pacificDate('02/30/2026 06:20 AM'));
});
const pulse=(text)=>'<script id="ng-state" type="application/json">'+JSON.stringify({report:{b:{clubId:'US-CA-TahoeDonner',reportLatest:{content:{en:text},timestamp:'2026-12-21T00:04:19.252Z'}}}})+'</script>';
test('Tahoe Donner uses its dated Nordic report, including partial trail closures',()=>{
  assert.equal(parseTahoeDonner(pulse('<p>Open 8:30-5PM Daily. Trails are open and groomed.</p>')).reportedStatus,'Open');
  assert.equal(parseTahoeDonner(pulse('<p>Open 8:30-5PM Daily. Upper Mountain will be closed on Monday.</p>')).reportedStatus,'Partial');
  assert.equal(parseTahoeDonner(pulse('<p>All trails are closed. Cafe is open.</p>')).reportedStatus,'Closed');
  assert.equal(parseTahoeDonner(pulse('<p>The cafe is open daily.</p>')).reportedStatus,'Unknown');
  assert.throws(()=>parseTahoeDonner('<p>Downhill is open.</p>'));
});
function royal(text,counts='4 of 8 trails') {
  return `<p>Last Updated: 12/21/2026 11:30 AM</p><p>Everything you need before you hit the trail.</p><p>Last Updated: 12/21/2026 06:20 AM</p><p>Trails Open ${counts}</p><p>Surface Conditions Packed snow Road Conditions I-80 Closed</p><p>The Inside Track ${text} Forecast Today Monday</p>`;
}
test('Royal Gorge ignores navigation camera time, alpine conditions and road closure',()=>{
  const r=parseRoyalGorge(royal('Nordic trails are open.'));
  assert.equal(r.reportedAt,'2026-12-21T14:20:00.000Z');
  assert.equal(r.reportedStatus,'Partial');
  assert.equal(parseRoyalGorge(royal('Nordic trails are open.','8 of 8 trails')).reportedStatus,'Open');
  assert.equal(parseRoyalGorge(royal('All trails are closed.','8 of 8 trails')).reportedStatus,'Closed');
  assert.equal(parseRoyalGorge(royal('Nordic trails are open.','0 of 8 trails')).reportedStatus,'Closed');
  assert.throws(()=>parseRoyalGorge('<p>Sugar Bowl alpine lifts open</p>'));
});
test('Tahoe field notes stay separate and validate against their local date',()=>{
  const now=Date.parse('2026-12-22T06:00:00Z'); // Dec 21 Pacific, Dec 22 Eastern.
  const v={id:'tahoe-note',place:'royal-gorge',date:'2026-12-21',text:'A real visit.'};
  assert.equal(visitRegion(validateVisit(v,now)),'tahoe');
  assert.throws(()=>validateVisit({...v,date:'2026-12-22'},now));
  assert.throws(()=>validateVisit({...v,region:'ithaca'},now));
  assert.equal(visitRegion({place:'hammond'}),'ithaca');
  const issue={number:8,user:{login:'visitor'},body:'### Region\nTahoe\n### Place\nOther\n### Visit date\n2026-12-21\n### Notes\nA different Tahoe trail.'};
  const note=parseSubmission(issue,now,'dyjin2/nordic-dj');
  assert.equal(note.region,'tahoe');assert.equal(note.source,'https://github.com/dyjin2/nordic-dj/issues/8');
  assert.equal(regions.tahoe.places.length,3);
});
test('built region routes use the right data, navigation and submission form',async()=>{
  execFileSync(process.execPath,['scripts/build-static.mjs']);
  const html=await readFile('dist/tahoe/index.html','utf8');
  assert.match(html,/data-region="tahoe"/);
  assert.match(html,/>Ithaca<\/a><a href="\.\.\/tahoe\/" aria-current="page">Tahoe/);
  assert.match(html,/8 PM PT/);assert.match(html,/Pacific Time/);
  assert.match(html,/field-note-tahoe.yml/);assert.doesNotMatch(html,/around Ithaca|Cayuga Nordic/);
  const notes=JSON.parse(await readFile('dist/tahoe/data/visits.json','utf8'));
  assert.ok(notes.every(v=>visitRegion(v)==='tahoe'));
  const snapshot=JSON.parse(await readFile('dist/tahoe/data/conditions.json','utf8'));
  assert.equal(snapshot.region,'tahoe');assert.ok(snapshot.weather.truckee);
  assert.ok(!(snapshot.weather.ithaca));
  const original=await readFile('dist/index.html','utf8');
  assert.match(original,/data-region="ithaca"/);assert.match(original,/8 PM ET/);
});
