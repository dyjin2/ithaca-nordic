import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reportDate, reportState, parseHighland, parseGreek, trend } from '../web/core.mjs';
import { sourceSnapshot } from '../scripts/snapshot.mjs';
test('publisher dates are interpreted in Eastern Time, including daylight saving',()=>{
  assert.equal(reportDate('December 12th, 2026 @ 6:54am'),'2026-12-12T11:54:00.000Z');
  assert.equal(reportDate('Saturday, March 28, 2026 1130am'),'2026-03-28T15:30:00.000Z');
});
test('latest explicit official status is retained with its report age and retrieval state',()=>{
  const now=Date.parse('2026-12-18T18:00:00Z');
  const old={reportedAt:'2026-03-28T15:30:00Z',reportedStatus:'Closed'};
  assert.equal(reportState(old,now).status,'Closed');assert.equal(reportState(old,now).stale,true);
  assert.equal(reportState({...old,reportedStatus:'Open',fetchError:'HTTP 500'},now).status,'Open');
  assert.equal(reportState({...old,reportedStatus:'Partial'},now).status,'Open');
  assert.equal(reportState({...old,reportedStatus:'Partial',fetchError:'HTTP 500'},now).status,'Open');
  assert.equal(reportState({...old,reportedAt:'not a date'},now).status,'Unknown');
  assert.equal(reportState({...old,reportedAt:'2026-12-19T18:00:00Z'},now).status,'Unknown');
  assert.equal(reportState(null,now).status,'No report');
});
test('zero base and bare ground mean Not ready, while zero grooming alone does not',()=>{
  const now=Date.parse('2026-12-18T18:00:00Z'), r={reportedAt:'2026-12-17T13:10:00Z',reportedStatus:'Unknown'};
  for(const summary of ['0" Base.','Base 0 inches.','Base Depth: 0.0 inches','surface Bare.','current fall conditions; surface leaves; groomed 0 km.'])assert.equal(reportState({...r,summary},now).status,'Not ready',summary);
  for(const summary of ['0.5" Base.','Base 0.5 inches.','Base 10 inches.','surface Bare spots.','groomed 0 km.'])assert.equal(reportState({...r,summary},now).status,'Unknown',summary);
  assert.equal(reportState({...r,reportedStatus:'Open',summary:'0" Base.'},now).status,'Open');
});

test('park opening and rentals do not imply Nordic opening',()=>{
  const raw=JSON.stringify({MainContent:'<div id="SkiInfoContent"><h3>Rentals</h3><p>Available</p><h3>Snowfall</h3><p>Dusting</p><h3>Conditions</h3><p>0&quot; Base</p><h3>Additional Information</h3><p>PARK OPEN: 8:30am</p><p>Last updated: December 12th, 2026 @ 6:54am</p></div>'});
  assert.equal(parseHighland(raw).reportedStatus,'Unknown');
  assert.throws(()=>parseHighland(JSON.stringify({MainContent:'New layout without conditions'})));
});
test('Greek parser reads Nordic fields and retains the actual report date',()=>{
  const r=parseGreek('<p>Last Update : Saturday, March 28, 2026 1130am</p><p>Base Depth: 0&#8243;</p><p>New Snow Last 48 hours: 00″</p><p>Surface Conditions: Bare</p><p>Air Temperature: F</p><h3>ALL TRAILS CLOSED</h3>');
  assert.equal(r.reportedStatus,'Closed');assert.equal(r.reportedAt,'2026-03-28T15:30:00.000Z');
});
test('failed retrieval and parser changes retain payload and successful fetch time', async()=>{
  const previous={summary:'Old real report',fetchedAt:'2026-12-12T12:00:00Z',reportedAt:'2026-12-12T11:00:00Z'};
  const attempt='2026-12-14T17:00:00Z';
  for (const [retrieve,parse] of [[async()=>{throw Error('HTTP 503');},JSON.parse],[async()=>'<new layout>',JSON.parse]]) {
    const result=await sourceSnapshot(previous,retrieve,parse,attempt);
    assert.equal(result.summary,previous.summary);assert.equal(result.fetchedAt,previous.fetchedAt);assert.equal(result.reportedAt,previous.reportedAt);assert.equal(result.attemptedAt,attempt);assert.ok(result.fetchError);
  }
  const recovered=await sourceSnapshot({...previous,fetchError:'HTTP 503'},async()=>'{}',()=>({summary:'New real report'}),attempt);
  assert.equal(recovered.fetchError,null);assert.equal(recovered.summary,'New real report');
});
const now=Date.parse('2026-12-14T17:00:00Z');
function forecast({snow=0,rain=0,temp=-4,depth=.1}={}){return {fetchedAt:new Date(now).toISOString(),hourly:{time:Array.from({length:96},(_,i)=>now/1000+i*3600),temperature_2m:Array(96).fill(temp),snowfall:Array(96).fill(snow/48),rain:Array(96).fill(rain/48),snow_depth:Array(96).fill(depth)}};}
test('trend rules prioritize rain/warmth, require cover, reject missing and stale data',()=>{
  assert.equal(trend(forecast({snow:6}),now).label,'Improving');
  assert.equal(trend(forecast({snow:8,rain:3}),now).label,'Worsening');
  assert.equal(trend(forecast({temp:4}),now).label,'Worsening');
  assert.equal(trend(forecast(),now).label,'Steady');
  assert.equal(trend(forecast({depth:0}),now).label,'Limited snow');
  assert.equal(trend(forecast({depth:0,snow:3}),now).label,'Improving');
  assert.equal(trend(forecast({depth:0}),now+15*3600000).label,'Not enough information');
  const w=forecast();w.hourly.snowfall[4]=null;assert.equal(trend(w,now).label,'Not enough information');
  assert.equal(trend(forecast(),now+7*3600000).label,'Steady');
  assert.equal(trend(forecast(),now+15*3600000).label,'Not enough information');
});

test('reports stay recent for 72 hours, then receive an Older report marker',()=>{
  const report={reportedAt:'2026-12-18T12:00:00Z',reportedStatus:'Open'};
  const start=Date.parse(report.reportedAt);
  for(const hours of [36,48,72])assert.equal(reportState(report,start+hours*3600000).stale,false);
  assert.equal(reportState(report,start+72*3600000+1).stale,true);
  assert.equal(reportState(report,start+96*3600000).status,'Open');
});
