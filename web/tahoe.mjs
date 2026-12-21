import { textOnly } from './core.mjs';

// Convert a publisher's Pacific wall clock to UTC, independently of the runner.
export function pacificDate(value) {
  const m=value.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if(!m || +m[1]<1 || +m[1]>12 || +m[2]<1 || +m[2]>31 || +m[4]<1 || +m[4]>12 || +m[5]>59) throw Error('Invalid Pacific report date');
  const wall=Date.UTC(+m[3],+m[1]-1,+m[2],+m[4]%12+(m[6].toUpperCase()==='PM'?12:0),+m[5]);
  if(new Date(wall).getUTCDate()!==+m[2]) throw Error('Invalid Pacific report date');
  const offset=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',timeZoneName:'shortOffset'}).formatToParts(new Date(wall+8*3600000)).find(p=>p.type==='timeZoneName').value;
  return new Date(wall+(offset.includes('-7')?7:8)*3600000).toISOString();
}

export function parseTahoeDonner(raw) {
  const json=raw.match(/<script\b[^>]*\bid=["']ng-state["'][^>]*>([\s\S]*?)<\/script>/i)?.[1];
  if(!json) throw Error('Nordic Pulse report data missing');
  const area=Object.values(JSON.parse(json)).find(v=>v.b?.clubId==='US-CA-TahoeDonner' && v.b?.reportLatest)?.b;
  const report=area?.reportLatest, text=textOnly(report?.content?.en || '');
  if(!text || !Number.isFinite(Date.parse(report.timestamp))) throw Error('Tahoe Donner dated report missing');
  const closed=/\b(?:all (?:ski )?trails|(?:cross country|ski) center|entire (?:trail )?system)\s+(?:is |are |will be )?closed\b|\bclosed for the season\b/i.test(text);
  const open=/\b(?:trails? (?:are |will be )?open|open\s+\d{1,2}:\d{2}|open and groomed)\b/i.test(text);
  const restricted=/\b(?:trail closure|trails? (?:are |will be )?closed|mountain (?:is |will be )?closed|limited (?:terrain|trails))\b/i.test(text);
  return {reportedAt:new Date(report.timestamp).toISOString(), reportedStatus:closed?'Closed':open?(restricted?'Partial':'Open'):'Unknown', summary:[text.slice(0,220)+(text.length>220?'…':''),...(text.match(/[^.!?]*\b(?:trail closure|Mountain will be closed|limited trails)[^.!?]*[.!?]/gi)||[])].join(' ').slice(0,650), reportLabel:'Nordic Pulse · official grooming report', reportUrl:'https://nordic-pulse.com/ski-areas/US/CA/Tahoe-Donner/trails', ...(Number.isFinite(Date.parse(report.updatedAt))?{editedAt:report.updatedAt}:{})};
}

export function parseRoyalGorge(raw) {
  // Ignore the navigation and webcam timestamp. The report starts at its heading.
  const start=raw.search(/Everything you need before you hit the trail/i);
  if(start<0) throw Error('Royal Gorge report heading missing');
  const t=textOnly(raw.slice(start)), date=t.match(/Last Updated:\s*(\d{1,2}\/\d{1,2}\/\d{4}\s+\d{1,2}:\d{2}\s*[AP]M)/i)?.[1];
  const narrative=t.match(/The Inside Track\s+(.+?)\s+Forecast\s+Today/i)?.[1];
  if(!date || !narrative) throw Error('Royal Gorge dated Nordic report missing');
  const counts=t.match(/Trails Open\s+(\d+)\s+of\s+(\d+)\s+trails/i);
  const closed=/\b(?:all (?:ski )?trails|royal gorge|(?:ski )?resort|entire (?:trail )?system)\s+(?:is |are |will be )?closed\b|\bclosed for the season\b/i.test(narrative);
  const open=/\b(?:trails? (?:are )?open|we(?:'re| are) open|we(?:'ve| have) got\s+\d+\s*km\s+(?:of grooming|groomed))\b/i.test(narrative);
  const restricted=/\b(?:delayed opening|modified operating plan|will not open|trails? (?:are )?closed)\b/i.test(narrative);
  const n=counts?Number(counts[1]):null,total=counts?Number(counts[2]):null;
  if(counts && (!total || n>total)) throw Error('Invalid Royal Gorge trail count');
  const status=closed?'Closed':n!==null?(n===0?'Closed':n<total||restricted?'Partial':'Open'):open?(restricted?'Partial':'Open'):'Unknown';
  const surface=t.match(/Surface Conditions\s+(.+?)\s+Road Conditions/i)?.[1];
  return {reportedAt:pacificDate(date),reportLabel:date,reportedStatus:status,summary:`${counts?`${n} of ${total} Nordic trails open. `:''}${surface?`Surface: ${surface}. `:''}${narrative.slice(0,240)}${narrative.length>240?'…':''}`};
}
