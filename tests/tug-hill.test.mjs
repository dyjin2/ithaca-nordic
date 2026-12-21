import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTugHill } from '../web/uxc.mjs';
import { places, webcams, validateVisit } from '../web/core.mjs';

test('Tug Hill reads only the latest dated report and preserves station depth provenance',()=>{
  const r=parseTugHill('<p>12/21/26 Current temp 34 degrees at 5 am. The 5" snow depth is compacting. Roller only today.</p><p>Preparing the trails.</p><p>12/20/26 All ski trails are open.</p>');
  assert.equal(r.reportedStatus,'Unknown');assert.equal(r.reportDay,'2026-12-21');
  assert.equal(r.reportedAt,'2026-12-21T05:00:00.000Z');assert.equal(r.dateOnly,true);
  assert.equal(r.stationSnowDepthInches,5);assert.match(r.summary,/On-site station snow depth: 5 in/);
  assert.doesNotMatch(r.summary,/All ski trails are open/);assert.equal(r.averageDepth,undefined);
});
test('Tug Hill separates ski opening from shop hours and rejects missing or impossible dates',()=>{
  const page=text=>'<p>12/21/26 '+text+'</p><p>12/20/26 We are open for skiing.</p>';
  assert.equal(parseTugHill(page('We are open for skiing.')).reportedStatus,'Open');
  assert.equal(parseTugHill(page("We're open for skiing.")).reportedStatus,'Open');
  assert.equal(parseTugHill(page('Not yet open for skiing.')).reportedStatus,'Closed');
  assert.equal(parseTugHill(page('We are open for ski sales by appointment.')).reportedStatus,'Unknown');
  assert.throws(()=>parseTugHill('<p>Business hours 9am-5pm.</p>'));
  assert.throws(()=>parseTugHill(page('We are open for skiing.').replace('12/21/26','2/30/26')));
});
test('both neighboring Osceola centers have separate coordinates, feeds, cameras and visit choices',()=>{
  const a=places.find(p=>p.id==='osceola'),b=places.find(p=>p.id==='osceola-tug-hill');
  assert.ok(a&&b);assert.notEqual(a.source,b.source);assert.notEqual(a.lat,b.lat);
  assert.notEqual(webcams.find(c=>c.place===a.id).url,webcams.find(c=>c.place===b.id).url);
  assert.ok(b.weatherStationPage.includes('stid=osce'));assert.equal(places[0].id,'hammond');
  validateVisit({id:'tug-hill-visit',place:b.id,date:'2026-12-20',text:'A visit.'},Date.parse('2026-12-21T18:00:00Z'));
});
