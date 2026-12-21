export const ithaca = { id: 'ithaca', lat: 42.443, lon: -76.501 };
function distanceFromIthaca(place) {
  const radians = degrees => degrees * Math.PI / 180;
  const lat = radians(place.lat - ithaca.lat), lon = radians(place.lon - ithaca.lon);
  const a = Math.sin(lat / 2) ** 2 + Math.cos(radians(ithaca.lat)) * Math.cos(radians(place.lat)) * Math.sin(lon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
export const places = [
  { id: 'signal-tower', name: 'Signal Tower Road', area: 'Dryden · Yellow Barn', lat: 42.469571, lon: -76.333342, kind: 'Natural-snow forest trails', source: 'https://dec.ny.gov/places/yellow-barn-state-forest', info: 'https://hiiker.app/hikes/new-york/tompkins-county/signal-tower-road-trail', detail: 'Signal Tower Road route in Yellow Barn State Forest. Natural snow; no official daily ski report connected. Marker: northern trail access near Tehan Road. Follow posted parking restrictions.' },
  { id: 'bear-swamp', name: 'Bear Swamp State Forest', area: 'Sempronius · Cayuga County', lat: 42.749104, lon: -76.318144, kind: 'Natural-snow forest trails', source: 'https://dec.ny.gov/places/bear-swamp-state-forest', detail: 'Multiple-use forest trails with red, yellow and blue loops. Natural snow; no official daily ski report connected. Marker: west entrance near Route 41A and Hartnett Road. Some sections are shared with snowmobiles.' },
  { id: 'highland', name: 'Highland Forest', area: 'Fabius', lat: 42.837201, lon: -75.923225, kind: 'Groomed & natural trails', source: 'https://onondagacountyparks.com/parks/highland-forest/', detail: 'County park Nordic trails. Check the ski report for grooming and rentals.' },
  { id: 'greek', name: 'Greek Peak Nordic', area: 'Virgil · Hope Lake', lat: 42.51232, lon: -76.14759, kind: 'Groomed & natural trails', source: 'https://www.greekpeak.net/cross-country-skiing-snowshoeing/', webcamPage: 'https://www.greekpeak.net/ski-ride/webcams/', detail: 'Nordic trails behind Hope Lake Lodge and in Hope Lake Park.' },
  { id: 'hammond', name: 'Hammond Hill', area: 'Dryden', lat: 42.441586, lon: -76.289185, kind: 'Ungroomed forest trails', stationId: 'KNYCAROL6', source: 'https://dec.ny.gov/places/hammond-hill-state-forest', detail: 'Natural snow; no official daily ski report connected. Local weather: Canaan Institute PWS KNYCAROL6. Marker: Canaan Road access.' },
  { id: 'osceola', name: 'Osceola Ski & Sport', area: 'Osceola · Tug Hill', lat: 43.50516, lon: -75.70026, kind: 'Groomed Nordic trails', source: 'https://skiosceola.com/trail-conditions/', webcamPage: 'https://www.northernchateau.com/w/webcam103.html', detail: 'Osceola Ski & Sport Resort, 1573 Osceola Road. The trail camera is linked from the official conditions page. This is distinct from Osceola Tug Hill XC Center.' },
  { id:'osceola-tug-hill', name:'Osceola Tug Hill XC Ski Center', area:'Osceola · Tug Hill', lat:43.498229, lon:-75.710146, kind:'Groomed Nordic trails', source:'https://www.uxcski.com/trail-conditions/', webcamPage:'https://www.northernchateau.com/w/webcam20.html', weatherStationPage:'https://www2.nysmesonet.org/weather/local#network=nysm&stid=osce', detail:'1486 Osceola Road. Daily trail reports, a trail camera and the on-site NYS Mesonet OSCE weather station. Separate from Osceola Ski & Sport at 1573 Osceola Road.' },
  { id: 'bristol', name: 'Bristol Mountain Nordic', area: 'Canandaigua · summit', lat: 42.743526, lon: -77.420191, kind: 'Groomed Nordic trails', source: 'https://www.bristolmountain.com/conditions/', info: 'https://www.bristolmountain.com/nordic-center/', webcamPage: 'https://www.bristolmountain.com/webcam/', detail: 'Summit Nordic Center, 5589 South Hill Road. Nordic trails: Aries and Gemini.' },
].map(place => ({ ...place, distanceKm: distanceFromIthaca(place) })).sort((a, b) => (a.id === 'hammond' ? -1 : b.id === 'hammond' ? 1 : a.distanceKm - b.distanceKm));
export const pwsSource = 'https://www.wunderground.com/dashboard/pws/KNYCAROL6';
// Links are published by the resort or linked directly from its official report.
// A webcam is visual context only; no live-frame or freshness claim is made here.
export const webcams = [
  { place: 'greek', name: 'Hope Lake Lodge', url: 'https://www.youtube.com/watch?v=WK5nRpqGkd8', scope: 'Lodge view toward the resort.' },
  { place: 'greek', name: 'Base', url: 'https://www.youtube.com/watch?v=JWugDNXhOoA', scope: 'Alpine base.' },
  { place: 'greek', name: 'Pow-Meter', url: 'https://www.youtube.com/watch?v=Cm0NAIS5z9o', scope: 'Resort snow stake.' },
  { place: 'osceola', name: 'Trail camera', url: 'https://www.northernchateau.com/w/webcam103.html', scope: 'Nordic trail view · Northern Chateau.' },
  { place:'osceola-tug-hill', name:'Trail camera', url:'https://www.northernchateau.com/w/webcam20.html', scope:'Osceola Tug Hill XC Ski Center · Northern Chateau.' },
  { place: 'bristol', name: 'Morning Star', url: 'https://www.bristolmountain.com/webcam/', scope: 'Alpine slope view.' },
  { place: 'bristol', name: 'Launching Pad', url: 'https://live6.brownrice.com/embed/bristolmountain2', scope: 'Alpine area live feed.' },
  { place: 'bristol', name: 'Rocket', url: 'https://live6.brownrice.com/embed/bristolmountain1', scope: 'Alpine area live feed.' },
].sort((a, b) => places.findIndex(p => p.id === a.place) - places.findIndex(p => p.id === b.place));
// Tahoe coordinates identify Nordic trail areas, never Sugar Bowl alpine terrain.
export const tahoePlaces = [
  { id:'tahoe-donner', name:'Tahoe Donner Cross Country', area:'Truckee · Alder Creek', lat:39.363915, lon:-120.252738, kind:'Groomed Nordic trails', source:'https://www.tahoedonner.com/amenities/amenities/cross-country/trails-conditions/grooming-report/', reportFeed:'https://nordic-pulse.com/ski-areas/US/CA/Tahoe-Donner/trails?embed=true&footer=false&header=false', webcamPage:'https://www.tahoedonner.com/community/webcams/', info:'https://www.tahoedonner.com/amenities/amenities/cross-country/lessons/', detail:'Cross Country Ski Center at Alder Creek Adventure Center, 15275 Alder Creek Road. Official grooming reports are published through Nordic Pulse. Marker: Nordic trail system.' },
  { id:'royal-gorge', name:'Royal Gorge', area:'Soda Springs · Donner Summit', lat:39.313378, lon:-120.389172, kind:'Groomed Nordic trails', source:'https://www.sugarbowl.com/royalgorge/conditions', webcamPage:'https://www.sugarbowl.com/royalgorge', detail:'Royal Gorge Cross Country, 9411 Pahatsi Road. Nordic conditions and grooming are separate from Sugar Bowl alpine operations. Marker: Summit Station.' },
  { id:'camp-richardson', name:'Camp Richardson', area:'South Lake Tahoe', lat:38.934933, lon:-120.05275, kind:'Natural-snow Nordic trails', source:'https://camprichardsonresort.com/rentals/', detail:'Winter cross-country ski and snowshoe rentals. 1900 Jameson Beach Road. No dated daily Nordic trail report connected.' },
];
export const tahoeWebcams = [
  {place:'tahoe-donner',name:'Cross Country Ski Center',url:'https://www.youtube.com/embed/H88v9HduSdo',scope:'Nordic trails · linked from the official grooming report.'},
  {place:'royal-gorge',name:'Royal Gorge meadow',url:'https://www.sugarbowl.com/royalgorge',scope:'Nordic meadow · webcam on the Royal Gorge page.'},
];
export const allPlaces = [...places, ...tahoePlaces];
export const regions = {
  ithaca:{ id:'ithaca', name:'Ithaca', area:'Ithaca & Central New York', timezone:'America/New_York', timeLabel:'Eastern Time', timeShort:'ET', center:ithaca, weatherName:'Ithaca', weatherLabel:'ITHACA, NY', primaryStation:'KITH', stations:{KITH:'Ithaca',KSYR:'Syracuse',KBGM:'Binghamton'}, places, webcams, directory:'https://www.cayuganordicski.org/resources/places-to-ski', directoryName:'Cayuga Nordic Ski Club' },
  tahoe:{ id:'tahoe', name:'Tahoe', area:'Lake Tahoe & Donner Summit', timezone:'America/Los_Angeles', timeLabel:'Pacific Time', timeShort:'PT', center:{id:'truckee',lat:39.327,lon:-120.183}, weatherName:'Truckee', weatherLabel:'TRUCKEE, CA', primaryStation:'KTRK', stations:{KTRK:'Truckee',KTVL:'South Lake Tahoe'}, places:tahoePlaces, webcams:tahoeWebcams },
};
export function visitRegion(v) {
  return v.region || (tahoePlaces.some(p=>p.id===v.place) ? 'tahoe' : 'ithaca');
}
export function textOnly(html) {
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '').replace(/<[^>]*>/g, ' ').replace(/&(?:nbsp|#160);/g, ' ').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/\s+/g, ' ').trim();
}
// The publisher's dates are New York local time. Offset is explicit, never the runner timezone.
export function reportDate(raw) {
  if (!raw) return null;
  const months = {Jan:'January',Feb:'February',Mar:'March',Apr:'April',Jun:'June',Jul:'July',Aug:'August',Sep:'September',Oct:'October',Nov:'November',Dec:'December'};
  const s = raw.replace(/\b(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b\.?/g,m=>months[m.replace('.','')]).replace(/(\d)(st|nd|rd|th)\b/gi, '$1').replace(/@/g, '').replace(/(\d{1,2})(\d{2})(am|pm)/i, '$1:$2$3').replace(/(\d)(am|pm)/i, '$1 $2');
  const m = s.match(/(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(\d{4})(?:\s+(\d{1,2}):(\d{2})\s*(am|pm))?/i);
  if (!m) return null;
  const month = ['january','february','march','april','may','june','july','august','september','october','november','december'].indexOf(m[1].toLowerCase());
  let hour = m[4] ? Number(m[4]) % 12 + (m[6]?.toLowerCase() === 'pm' ? 12 : 0) : 12;
  const wall = Date.UTC(+m[3], month, +m[2], hour, +(m[5] || 0));
  const probe = new Date(wall + 5 * 3600000);
  const zone = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', timeZoneName: 'shortOffset' }).formatToParts(probe).find(p => p.type === 'timeZoneName').value;
  return new Date(wall + (zone.includes('-4') ? 4 : 5) * 3600000).toISOString();
}
export function parseHighland(raw) {
  const html = JSON.parse(raw).MainContent;
  if (typeof html !== 'string') throw new Error('Missing park content');
  const part = html.slice(html.indexOf('id="SkiInfoContent"'));
  const t = textOnly(part);
  const date = t.match(/Last updated:\s*(.+?(?:am|pm))/i)?.[1];
  const conditions = t.match(/Conditions\s+(.+?)(?:Additional Information|Last updated:)/i)?.[1]?.trim();
  const rentals = t.match(/Rentals\s+(.+?)\s+Snowfall/i)?.[1]?.trim();
  const snowfall = t.match(/Snowfall\s+(.+?)\s+Conditions/i)?.[1]?.trim();
  if (!date || !conditions || !reportDate(date)) throw new Error('Ski report format changed');
  // Park hours, rental availability and base depth do not establish Nordic trail opening.
  const status = /(?:ski|nordic) trails?\s+(?:are\s+)?closed/i.test(t) ? 'Closed' : /(?:ski|nordic) trails?\s+(?:are\s+)?open/i.test(t) ? 'Open' : 'Unknown';
  return { reportedAt: reportDate(date), reportLabel: date, reportedStatus: status, summary: conditions.slice(0, 240), snowfall: snowfall?.slice(0, 160), rentals: rentals?.slice(0, 160) };
}
export function parseGreek(raw) {
  const t = textOnly(raw);
  const date = t.match(/Last Update\s*:\s*(.+?)\s*Base Depth:/i)?.[1];
  const base = t.match(/Base Depth:\s*(.+?)\s*New Snow/i)?.[1];
  const surface = t.match(/Surface Conditions:\s*(.+?)\s*Air Temperature/i)?.[1];
  if (!date || !base || !surface || !reportDate(date)) throw new Error('Nordic report format changed');
  const status = /ALL TRAILS CLOSED/i.test(t) ? 'Closed' : /ALL TRAILS OPEN/i.test(t) ? 'Open' : 'Unknown';
  return { reportedAt: reportDate(date), reportLabel: date, reportedStatus: status, summary: `Base ${base.trim()}; surface ${surface.trim()}.`, rentals: 'See the Nordic page for current rental hours.' };
}
export function parseOsceola(raw) {
  const text = textOnly(raw), date = text.match(/Current Date:\s*(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})\b/i);
  if (!date) throw new Error('Osceola report date missing');
  const year = date[3].length === 2 ? 2000 + Number(date[3]) : Number(date[3]);
  const month = Number(date[1]), day = Number(date[2]);
  const reportDay = `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
  if (month<1 || month>12 || day<1 || day>31 || new Date(reportDay).toISOString().slice(0,10)!==reportDay) throw new Error('Invalid Osceola date');
  const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const reportedAt = reportDate(`${months[month-1]} ${day}, ${year} 12:00am`);
  const trails = text.slice(date.index).match(/Trails:\s*(.+?)(?:Daytime high:|New Snow:|Looking forward|Contact:)/i)?.[1]?.trim();
  const table = raw.slice(raw.indexOf('Current Date')).match(/<table\b[^>]*>[\s\S]*?<\/table>/i)?.[0];
  const rows = [...(table || '').matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(m=>[...m[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(c=>textOnly(c[1])));
  const surface=rows.find(r=>/^Surface:/i.test(r[0]))?.[1];
  const numeric=value=>typeof value==='string' && /^\d+(?:\.\d+)?$/.test(value.trim())?Number(value.trim()):null;
  const averageDepth=numeric(rows.find(r=>/^Average Depth:/i.test(r[0]))?.[1]);
  const distance=label=>numeric(rows.flat().find(c=>c.startsWith(label))?.slice(label.length));
  const groomedKm=distance('KM XC Groomed:'), tracksetKm=distance('KM Trackset:'), skateKm=distance('KM Skate Lanes:');
  if (!trails) throw new Error('Osceola trail report missing');
  const status=/^(?:all\s+)?trails?\s+(?:are\s+)?closed\b|^closed\b/i.test(trails)?'Closed':/^(?:all\s+)?trails?\s+(?:are\s+)?open\b|^open\b/i.test(trails)?'Open':'Unknown';
  return { reportedAt, reportDay, dateOnly:true, reportLabel:date[0], reportedStatus:status, averageDepth, groomedKm, tracksetKm, skateKm, summary:`${averageDepth!==null?`Average depth: ${averageDepth}; `:''}${trails.slice(0,160)}${surface?`; surface ${surface.slice(0,70)}`:''}${groomedKm!==null?`; groomed ${groomedKm} km`:''}${tracksetKm!==null?`; trackset ${tracksetKm} km`:''}${skateKm!==null?`; skate lanes ${skateKm} km`:''}.` };
}
export function parseBristol(raw) {
  const text=textOnly(raw), date=text.match(/Last Updated:\s*(.+?(?:am|pm))/i)?.[1];
  const heading=raw.search(/Nordic\s*\/\s*Cross-Country/i);
  if (heading<0 || !date || !reportDate(date)) throw new Error('Bristol Nordic heading or page timestamp missing');
  const table=raw.slice(heading).match(/<table\b[^>]*>[\s\S]*?<\/table>/i)?.[0];
  const trails=[...(table||'').matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(m=>[...m[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(c=>textOnly(c[1]))).filter(c=>/^(Aries|Gemini)$/i.test(c[0])).map(c=>({name:c[0],status:c[1].toUpperCase(),surface:c[2]||null}));
  if (trails.length!==2 || trails.some(t=>!['OPEN','CLOSED'].includes(t.status))) throw new Error('Bristol Nordic rows missing or changed');
  const opened=trails.filter(t=>t.status==='OPEN').length;
  return { reportedAt:reportDate(date), timestampScope:'page', reportLabel:date, reportedStatus:opened===2?'Open':opened===0?'Closed':'Partial', summary:trails.map(t=>`${t.name}: ${t.status.toLowerCase()}${t.surface?' ('+t.surface+')':''}`).join('; ')+'.', trails };
}
function tagAttributes(html,tag) {
  const opening=html.match(new RegExp('<'+tag+'\\b[^>]*>','i'))?.[0] || '';
  return Object.fromEntries([...opening.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/g)].map(m=>[m[1],m[3]]));
}
export function parseHammondPws(raw) {
  const status=tagAttributes(raw,'pws-status'), temp=tagAttributes(raw,'temp-widget-view');
  const wind=tagAttributes(raw,'wind-widget-view'), rain=tagAttributes(raw,'rain-widget-view'), humidity=tagAttributes(raw,'humidity-widget-view');
  if (status['data-pws-id']!=='KNYCAROL6' || temp['data-pws-id']!=='KNYCAROL6') throw new Error('Unexpected PWS station');
  const timestamp=Date.parse(status['data-obs-time-utc']);
  if (!Number.isFinite(timestamp)) throw new Error('PWS observation time missing');
  if (!['e','m'].includes(temp['data-unit'])) throw new Error('PWS temperature unit missing');
  const value=s=>s!=null && s.trim()!=='' && Number.isFinite(Number(s))?Number(s):null;
  const temperature=value(temp['data-temp']);
  const speed=value(wind['data-wind-speed']), precip=value(rain['data-precip-total']);
  const coords=tagAttributes(raw,'wundermap-view');
  return { observedAt:new Date(timestamp).toISOString(), temperature:temperature==null?null:temp['data-unit']==='e'?(temperature-32)*5/9:temperature, windSpeed:speed==null?null:wind['data-unit']==='e'?speed*1.609344:wind['data-unit']==='m'?speed:null, precipitationToday:precip==null?null:rain['data-unit']==='e'?precip*25.4:rain['data-unit']==='m'?precip:null, humidity:value(humidity['data-humidity']), sensorStatus:status['data-status']||'unknown', description:'Hammond Hill · Canaan Institute personal weather station', source:pwsSource, coords:[value(coords['data-longitude']),value(coords['data-latitude'])] };
}
export function reportState(report, now = Date.now()) {
  if (!report) return { status: 'No report', stale: false, label: 'No daily report' };
  const age = now - Date.parse(report.reportedAt);
  if (!Number.isFinite(age) || age < -3600000) return { status:'Unknown', stale:true, label:'Report date unavailable' };
  const stale = age > 72 * 3600000;
  // This is the latest reported state, with its original date shown separately.
  if (['Open','Closed','Partial'].includes(report.reportedStatus)) return { status:report.reportedStatus==='Partial'?'Open':report.reportedStatus, stale, label:report.fetchError?'Last known report':'Latest official report' };
  const summary = report.summary || '';
  const zeroBase = /\b(?:base(?:\s+depth)?\s*[:=]?\s*0(?:\.0+)?(?![\d.])|0(?:\.0+)?\s*["″]?\s*(?:inch(?:es)?\s+)?base\b)/i.test(summary);
  const bare = /\bsurface\s*[:=]?\s*(?:bare|leaves)(?=\s*(?:[.;,]|$))|\b(?:bare ground|no snow(?: cover)?|insufficient snow|not enough snow)\b/i.test(summary);
  if (report.averageDepth===0 || zeroBase || bare) return { status:'Not ready', stale, label:report.averageDepth===0?'Zero snow depth reported':zeroBase?'Zero base reported':'Bare ground reported' };
  return { status:'Unknown', stale, label:report.fetchError?'Last known report':'No clear ski status' };
}
export function trend(weather, now = Date.now()) {
  const insufficient = { label: 'Not enough information', reason: 'A recent, complete point forecast is needed.' };
  if (!weather || !Number.isFinite(Date.parse(weather.fetchedAt)) || now - Date.parse(weather.fetchedAt) > 14 * 3600000 || weather.fetchError) return insufficient;
  const h = weather.hourly;
  const rows = h?.time?.map((t, i) => ({ time: t * 1000, temp: h.temperature_2m?.[i], snow: h.snowfall?.[i], rain: h.rain?.[i], depth: h.snow_depth?.[i] })).filter(r => r.time >= now && r.time < now + 48 * 3600000);
  if (!rows || rows.length < 44 || rows.some(r => [r.temp,r.snow,r.rain,r.depth].some(v => !Number.isFinite(v)))) return insufficient;
  const snow = rows.reduce((s,r) => s+r.snow,0), rain = rows.reduce((s,r) => s+r.rain,0), warm = rows.filter(r => r.temp > 2).length;
  const freeze = rows.some((r,i) => r.temp < -1 && rows.slice(0,i).some(p => p.temp > 1));
  const metrics = `${snow.toFixed(1)} cm snow · ${rain.toFixed(1)} mm rain`;
  if (rain >= 2 || warm >= 8) return { label: 'Worsening', reason: `${metrics}. Rain or prolonged warmth may reduce cover.${freeze ? ' Refreezing may leave an icy surface.' : ''}` };
  if (snow >= 3 && rows.at(-1).depth >= rows[0].depth && warm < 4) return { label: 'Improving', reason: `${metrics}. New snow and cold favor cover.` };
  if (rows[0].depth < 0.02 && snow < 3) return { label: 'Limited snow', reason: `${metrics}. Little modeled snow cover.` };
  return { label: 'Steady', reason: `${metrics}. No major weather-driven change.${freeze ? ' A thaw followed by freezing may create crust.' : ''}` };
}
export function describeWeather(code) {
  if (code == null) return 'Unavailable';
  if (code === 0) return 'Clear'; if (code <= 3) return 'Partly cloudy'; if (code <= 48) return 'Fog'; if (code <= 57) return 'Drizzle'; if (code <= 67) return 'Rain'; if (code <= 77) return 'Snow'; if (code <= 82) return 'Rain showers'; if (code <= 86) return 'Snow showers'; return 'Thunderstorms';
}
export function isGitHubPhoto(value) {
  if (typeof value !== 'string' || value.length > 2048) return false;
  try {
    const u = new URL(value);
    if (u.protocol !== 'https:' || u.username || u.password || u.port || u.search || u.hash) return false;
    return (u.hostname === 'github.com' && /^\/user-attachments\/assets\/[a-f0-9-]{36}$/i.test(u.pathname)) ||
      (u.hostname === 'user-images.githubusercontent.com' && /^\/\d+\/[\w.-]+\.(?:png|jpe?g|webp|gif)$/i.test(u.pathname));
  } catch { return false; }
}
export function isVisitPhoto(value) {
  return isGitHubPhoto(value) || (typeof value === 'string' && value.length <= 6*1024*1024 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value));
}
export const maxVisitPhotos = 10;
export function visitPhotos(v) {
  return Array.isArray(v.photos) ? v.photos : v.photo ? [v.photo] : [];
}
export function visitPlaceName(v) {
  return v.place === 'other' ? v.placeName || 'Other trail' : allPlaces.find(p => p.id === v.place)?.name || 'Other trail';
}
export function validateVisit(v, now = Date.now()) {
  const region = regions[visitRegion(v || {})];
  if (!region) throw Error('Choose Ithaca or Tahoe.');
  const today = new Intl.DateTimeFormat('en-CA', {timeZone:region.timezone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now));
  if (!v || typeof v.id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/.test(v.id)) throw Error('Invalid visit ID.');
  if (typeof v.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v.date) || !Number.isFinite(Date.parse(v.date)) || new Date(v.date).toISOString().slice(0,10) !== v.date || v.date > today) throw Error('Use a valid visit date in YYYY-MM-DD format, no later than today in local time.');
  if (v.place !== 'other' && !region.places.some(p => p.id === v.place)) throw Error('Choose a place from the list.');
  if (typeof v.text !== 'string' || !v.text.trim() || v.text.length > 6000) throw Error('Enter a note between 1 and 6,000 characters.');
  if (v.photo && !isVisitPhoto(v.photo)) throw Error('Use photos uploaded to GitHub.');
  if (v.photos != null && (!Array.isArray(v.photos) || v.photos.length > maxVisitPhotos || v.photos.some(p => !isVisitPhoto(p)))) throw Error('Use up to '+maxVisitPhotos+' photos uploaded to GitHub.');
  if (v.placeName != null && (typeof v.placeName !== 'string' || !v.placeName.trim() || v.placeName.length > 120)) throw Error('Use a trail name of 1 to 120 characters.');
  if (v.author != null && (typeof v.author !== 'string' || !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(v.author))) throw Error('Invalid GitHub author.');
  if (v.source != null && (typeof v.source !== 'string' || !/^https:\/\/github\.com\/dyjin2\/(?:ithaca-nordic|nordic-dj)\/issues\/[1-9]\d*$/.test(v.source))) throw Error('Invalid submission source.');
  return v;
}
