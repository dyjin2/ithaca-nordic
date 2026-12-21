import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { regions, parseHighland, parseGreek, parseOsceola, parseBristol, parseHammondPws, pwsSource } from '../web/core.mjs';
import { parseTahoeDonner, parseRoyalGorge } from '../web/tahoe.mjs';
import { parseTugHill } from '../web/uxc.mjs';
import { sourceSnapshot } from './snapshot.mjs';
const id=process.argv[2] || 'ithaca', region=regions[id];
if(!region) throw Error('Choose ithaca or tahoe');
const target=new URL(id==='ithaca'?'../data/conditions.json':'../data/tahoe.json',import.meta.url);
let previous={};
try {previous=JSON.parse(await readFile(target,'utf8'));} catch(e) {if(e.code!=='ENOENT') throw e;}
const now=new Date().toISOString();
const data={schema:1,region:id,attemptedAt:now,reports:{},weather:{},stations:{}};
async function fetchText(url) {
  const r=await fetch(url,{headers:{'User-Agent':'NordicDJ/1.0 (personal non-commercial conditions dashboard)',Accept:'application/json,text/html'},signal:AbortSignal.timeout(25000)});
  if(!r.ok) throw Error(`HTTP ${r.status}`);
  return r.text();
}
async function collect(group,id,url,parse) {
  const result=await sourceSnapshot(previous[group]?.[id],()=>fetchText(url),parse,now);
  data[group][id]=result;
  console.log(`${group}/${id}: ${result.fetchError ? result.fetchError+'; retaining last success' : 'refreshed'}`);
}
const parsers={'osceola-tug-hill':parseTugHill,highland:parseHighland,greek:parseGreek,osceola:parseOsceola,bristol:parseBristol,'tahoe-donner':parseTahoeDonner,'royal-gorge':parseRoyalGorge};
await Promise.all([
  ...region.places.filter(p=>parsers[p.id]).map(p=>collect('reports',p.id,p.reportFeed || p.source+(p.id==='highland'?'?ajax=1':''),parsers[p.id])),
  ...(id==='ithaca'?[collect('stations','KNYCAROL6',pwsSource,parseHammondPws)]:[]),
  ...[region.center,...region.places].map(p=>{
    const url=new URL('https://api.open-meteo.com/v1/forecast');
    url.search=new URLSearchParams({latitude:p.lat,longitude:p.lon,current:'temperature_2m,weather_code,wind_speed_10m',hourly:'temperature_2m,snowfall,rain,snow_depth',daily:'temperature_2m_max,temperature_2m_min,snowfall_sum,rain_sum,weather_code',timezone:region.timezone,timeformat:'unixtime',forecast_days:'4'});
    return collect('weather',p.id,url,raw=>{
      const d=JSON.parse(raw);
      if(!d.hourly?.time || !d.daily?.time || d.hourly_units?.snow_depth!=='m' || d.hourly_units?.snowfall!=='cm' || d.hourly_units?.rain!=='mm') throw Error('Unexpected forecast units/schema');
      return {current:d.current,daily:d.daily,hourly:d.hourly,units:d.hourly_units,modelLat:d.latitude,modelLon:d.longitude};
    });
  }),
  ...Object.keys(region.stations).map(id=>collect('stations',id,`https://api.weather.gov/stations/${id}/observations/latest`,raw=>{
    const d=JSON.parse(raw);
    if(!d.properties?.timestamp) throw Error('Missing observation time');
    return {observedAt:d.properties.timestamp,temperature:d.properties.temperature?.value ?? null,description:d.properties.textDescription,coords:d.geometry?.coordinates,source:`https://api.weather.gov/stations/${id}/observations/latest`};
  })),
]);
await mkdir(new URL('../data/',import.meta.url),{recursive:true});
await writeFile(target,JSON.stringify(data,null,2)+'\n');
