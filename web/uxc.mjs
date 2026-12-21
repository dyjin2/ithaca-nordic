import { textOnly, reportDate } from './core.mjs';

export function parseTugHill(raw) {
  // The conditions page contains a daily archive. Read the first dated entry only.
  const paragraphs=[...raw.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map(m=>textOnly(m[1]));
  const dated=/^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})\b/;
  const start=paragraphs.findIndex(p=>dated.test(p));
  if(start<0) throw Error('Tug Hill daily report missing');
  const parts=paragraphs[start].match(dated), month=Number(parts[1]),day=Number(parts[2]),year=parts[3].length===2?2000+Number(parts[3]):Number(parts[3]);
  const reportDay=`${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
  if(month<1 || month>12 || day<1 || day>31 || new Date(reportDay).toISOString().slice(0,10)!==reportDay) throw Error('Invalid Tug Hill report date');
  let end=paragraphs.findIndex((p,i)=>i>start && dated.test(p));
  if(end<0) end=paragraphs.length;
  const text=paragraphs.slice(start,end).join(' ').replace(dated,'').trim();
  const closed=/\b(?:all (?:ski )?trails (?:are )?closed|we (?:are|remain) closed|closed for (?:skiing|the season)|not (?:yet )?open for skiing)\b/i.test(text);
  const open=/\b(?:(?:we are|we're) open for skiing|(?:ski )?trails (?:are )?open|open for skiing)\b/i.test(text);
  const stationDepth=text.match(/\b(\d+(?:\.\d+)?)\s*["″]\s+snow depth\b/i)?.[1];
  const grooming=(/\broller only\b/i.test(text)?' Roller only.':'')+(/\bdo not allow[^.]*\bfull groom\b/i.test(text)?' No full groom today.':'');
  const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
  return {reportedAt:reportDate(`${months[month-1]} ${day}, ${year} 12:00am`),reportDay,dateOnly:true,reportLabel:parts[0],reportedStatus:closed?'Closed':open?'Open':'Unknown',...(stationDepth!=null?{stationSnowDepthInches:Number(stationDepth)}:{}),summary:`${stationDepth!=null?`On-site station snow depth: ${stationDepth} in. `:''}${text.slice(0,240)}${text.length>240?'…':''}${grooming}`};
}
