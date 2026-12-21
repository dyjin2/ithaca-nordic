import {test} from 'node:test';
import assert from 'node:assert/strict';
import {places,webcams,parseOsceola,parseBristol,parseHammondPws,reportState} from '../web/core.mjs';
// Synthetic fixtures exercise source formats; they are never shipped as live data.
const bristol=(aries='CLOSED',gemini='CLOSED')=>`<p>Last Updated: Apr 2, 2026 @ 7:53 am</p><h2>Alpine Trails</h2><table><tr><td>Comet</td><td>OPEN</td></tr></table><h2>Nordic/Cross-Country</h2><table><tr><th>Trail</th><th>Status</th><th>Surface</th></tr><tr><td>Aries</td><td>${aries}</td><td>MG</td></tr><tr><td>Gemini</td><td>${gemini}</td><td></td></tr></table>`;
test('Bristol uses only Nordic rows and labels the sitewide page date',()=>{
  const r=parseBristol(bristol());assert.equal(r.reportedStatus,'Closed');assert.equal(r.reportedAt,'2026-04-02T11:53:00.000Z');assert.equal(r.timestampScope,'page');assert.ok(!r.summary.includes('Comet'));
  assert.equal(parseBristol(bristol('OPEN','CLOSED')).reportedStatus,'Partial');
  assert.equal(parseBristol(bristol('OPEN','OPEN')).reportedStatus,'Open');
  assert.throws(()=>parseBristol(bristol().replace('Nordic/Cross-Country','Other')));
  assert.throws(()=>parseBristol(bristol().replace('Gemini','Changed name')));
  assert.equal(reportState(r,Date.parse('2026-12-14T18:00:00Z')).status,'Closed');
});
const osceola=`<p>Current Date: 10/19/26</p><p>Trails: current fall conditions</p><p>Daytime high: 60 ish</p><table><tr><th>New Snow:</th><th></th><th>Total KM open</th></tr><tr><td>Average Depth:</td><td>0</td><td>KM XC Groomed:<br>0</td></tr><tr><td>Surface:</td><td>leaves</td><td>KM Trackset:<br>0</td></tr></table>`;
test('Osceola preserves a date-only report and does not infer closure from grooming',()=>{
  const r=parseOsceola(osceola);assert.equal(r.reportedStatus,'Unknown');assert.equal(r.dateOnly,true);assert.equal(r.reportDay,'2026-10-19');assert.equal(r.reportedAt,'2026-10-19T04:00:00.000Z');assert.ok(r.summary.includes('groomed 0 km'));
  assert.equal(parseOsceola(osceola.replace('current fall conditions','Open for skiing')).reportedStatus,'Open');
  assert.equal(parseOsceola(osceola.replace('current fall conditions','All trails closed')).reportedStatus,'Closed');
  assert.throws(()=>parseOsceola(osceola.replace('10/19/26','2/30/26')));
});
const pws=(unit='e',temp='32')=>`<pws-status data-pws-id="KNYCAROL6" data-status="connected" data-obs-time-utc="Mon Dec 14 2026 17:30:32 GMT+0000 (Coordinated Universal Time)"></pws-status><temp-widget-view data-pws-id="KNYCAROL6"data-unit="${unit}"data-temp="${temp}"></temp-widget-view><wind-widget-view data-unit="${unit}"data-wind-speed="10"></wind-widget-view><rain-widget-view data-unit="${unit}"data-precip-total="1"></rain-widget-view><humidity-widget-view data-humidity="88"></humidity-widget-view><wundermap-view data-latitude="42.413185" data-longitude="-76.294662"></wundermap-view>`;
test('Hammond PWS converts Fahrenheit, mph, and liquid inches with its observation timestamp',()=>{
  const r=parseHammondPws(pws());assert.equal(r.temperature,0);assert.equal(r.windSpeed,16.09344);assert.equal(r.precipitationToday,25.4);assert.equal(r.humidity,88);assert.equal(r.observedAt,'2026-12-14T17:30:32.000Z');assert.deepEqual(r.coords,[-76.294662,42.413185]);assert.equal(r.sensorStatus,'connected');
  assert.equal(parseHammondPws(pws('m','-5')).temperature,-5);assert.equal(parseHammondPws(pws('m')).precipitationToday,1);
  assert.equal(parseHammondPws(pws('e','')).temperature,null);
  assert.throws(()=>parseHammondPws(pws('unknown')));
  assert.throws(()=>parseHammondPws(pws().replaceAll('KNYCAROL6','OTHER')));
  assert.throws(()=>parseHammondPws(pws().replace('data-obs-time-utc','data-missing-time')));
});
test('all added cameras belong to a configured place and retain provider links',()=>{
  assert.equal(webcams.length,8);
  for(const c of webcams){assert.ok(places.some(p=>p.id===c.place&&p.webcamPage));assert.equal(new URL(c.url).protocol,'https:');}
  assert.equal(places.find(p=>p.id==='hammond').stationId,'KNYCAROL6');
});

test('Osceola reads measured depth separately from grooming and missing table values',()=>{
  const now=Date.parse('2026-10-20T12:00:00Z');
  const snow=osceola.replace('leaves','light snow');
  const r=parseOsceola(snow);assert.equal(r.averageDepth,0);assert.equal(r.groomedKm,0);assert.equal(r.tracksetKm,0);assert.match(r.summary,/Average depth: 0/);
  assert.equal(reportState(r,now).status,'Not ready');
  const covered=parseOsceola(snow.replace('<td>0</td>','<td>5</td>'));
  assert.equal(covered.averageDepth,5);assert.equal(reportState(covered,now).status,'Unknown');
  const missing=parseOsceola(snow.replace('<td>0</td>','<td></td>'));
  assert.equal(missing.averageDepth,null);assert.equal(reportState(missing,now).status,'Unknown');
  const declared=parseOsceola(snow.replace('current fall conditions','Open for skiing'));
  assert.equal(reportState(declared,now).status,'Open');
});
