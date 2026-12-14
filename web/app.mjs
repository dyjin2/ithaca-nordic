import { ithaca, places, webcams, pwsSource, reportState, trend, describeWeather } from './core.mjs';
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const time = value => { const d=new Date(typeof value==='number'?value*1000:value); return Number.isFinite(d.getTime()) ? new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(d) : 'Not available'; };
const number = (v,suffix='') => Number.isFinite(v) ? `${Math.round(v)}${suffix}` : '—';
const icon = code => code==null?'◌':code===0?'☀':code<=3?'☁':code<=48?'≋':(code>=71&&code<=77)||(code>=85&&code<=86)?'❄':'☂';
const old = v => !v || !Number.isFinite(Date.parse(v)) || Date.now()-Date.parse(v)>6*3600000 || Date.parse(v)>Date.now()+3600000;
const reportTime = r => r?.dateOnly ? `${new Intl.DateTimeFormat('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'America/New_York'}).format(new Date(r.reportedAt))} · date only` : time(r?.reportedAt);
function localObservation(place) {
  if (!place.stationId) return '';
  const s=data.stations?.[place.stationId];
  const valid=s?.observedAt, stale=old(s?.observedAt)||s?.fetchError||s?.sensorStatus!=='connected';
  return `<div class="local-observation"><strong>${number(s?.temperature,'°C')} <span class="badge">${stale?'Last known PWS':'Local PWS'}</span></strong><small>${esc(place.stationId)} · Canaan Institute<br>${valid?'Observed '+time(s.observedAt):'Observation unavailable'}<br>${s?.fetchedAt?'Fetched '+time(s.fetchedAt):'Not yet fetched'}${s?.fetchError?'<br>Latest fetch failed.':''}${s?.sensorStatus&&s.sensorStatus!=='connected'?'<br>Station reports '+esc(s.sensorStatus)+'.':''}</small><a href="${pwsSource}" target="_blank" rel="noopener">View mountain weather station</a><small>Local weather observation; no trail snow measurement. The 48-hour outlook still uses a forecast.</small></div>`;
}
function cameraLinks(place) {
  const cams=webcams.filter(c=>c.place===place.id);
  return cams.length?`<div class="camera-links"><h4>Webcams</h4>${cams.map(c=>`<a href="${c.url}" target="_blank" rel="noopener">${esc(c.name)}</a>`).join('')}<p>Check the provider's image time. Cameras do not establish Nordic opening.</p></div>`:'';
}
let data={}, selected=places[0].id, map, markers={}, photo=null;
function render() {
  const w=data.weather?.ithaca, c=w?.current, observation=data.stations?.KITH;
  $('current').innerHTML = c ? `<p class="location">ITHACA, NY <span class="badge">${old(w.fetchedAt)?'Old model data':'Current model'}</span></p><div><span class="temp">${number(c.temperature_2m,'°')}</span><span class="weather-icon" aria-hidden="true">${icon(c.weather_code)}</span></div><p class="desc">${esc(describeWeather(c.weather_code))}</p><p class="small muted">°C · Wind ${number(c.wind_speed_10m,' km/h')}<br>Model time ${time(c.time)}<br>Fetched ${time(w.fetchedAt)}${w.fetchError?'<br>Latest fetch failed; last successful data shown.':''}</p>` : '<p class="location">ITHACA, NY</p><p class="desc">Weather unavailable</p><p class="small muted">No successful forecast snapshot yet.</p>';
  if (observation?.observedAt && Number.isFinite(observation.temperature)) $('current').innerHTML = `<p class="location">ITHACA, NY <span class="badge">${old(observation.observedAt)?'Old observation':'Station observation'}</span></p><div><span class="temp">${number(observation.temperature,'°')}</span></div><p class="desc">${esc(observation.description||'Description unavailable')}</p><p class="small muted">°C · NWS station KITH<br>Observed ${time(observation.observedAt)}<br>Fetched ${time(observation.fetchedAt)}${observation.fetchError?'<br>Latest fetch failed; last successful observation shown.':''}</p>`;
  $('forecast').innerHTML=w?.daily?.time?.map((t,i)=>`<article class="day"><p class="day-name">${new Date(t*1000).toLocaleDateString('en-CA',{timeZone:'America/New_York'})===new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'})?'Today':new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',weekday:'short',month:'short',day:'numeric'}).format(new Date(t*1000))}</p><div class="day-main"><span class="day-temp">${number(w.daily.temperature_2m_max[i],'°')} <span>/ ${number(w.daily.temperature_2m_min[i],'°')}</span></span><span class="day-icon" aria-hidden="true">${icon(w.daily.weather_code[i])}</span></div><p>${esc(describeWeather(w.daily.weather_code[i]))}<br>${Number.isFinite(w.daily.snowfall_sum[i])?w.daily.snowfall_sum[i].toFixed(1)+' cm snow':'Snow unavailable'} · ${Number.isFinite(w.daily.rain_sum[i])?w.daily.rain_sum[i].toFixed(1)+' mm rain':'Rain unavailable'}</p></article>`).join('') || '<p class="error">Forecast unavailable. Official source links remain available below.</p>';
  const trends=places.map(p=>trend(data.weather?.[p.id]));
  const improving=trends.filter(t=>t.label==='Improving').length, worsening=trends.filter(t=>t.label==='Worsening').length;
  $('regional').textContent=worsening?`Rain or warmth may weaken cover at ${worsening} of ${places.length} places. Check each trail report before leaving.`:improving?`New snow may help cover at ${improving} of ${places.length} places. A skiable base still needs confirmation.`:'Conditions vary by place and elevation. Weather alone cannot confirm trail opening or skiable cover.';
  $('updated').innerHTML=`Snapshot attempted ${time(data.attemptedAt)}<br>Updates at 8 AM &amp; 8 PM ET · times shown in ET`;
  $('condition-rows').innerHTML=places.map(p=>{
    const r=data.reports?.[p.id], valid=r?.reportedAt, s=reportState(valid?r:null), t=trend(data.weather?.[p.id]);
    return `<tr id="row-${p.id}" class="${selected===p.id?'selected':''}"><td><button class="place-button" data-place="${p.id}">${esc(p.name)}</button><small>${esc(p.area)} · ${Math.round(p.distanceKm)} km<br>${esc(p.kind)}</small></td><td><span class="badge ${s.status.toLowerCase()}">${s.status==='Unknown'?'Unknown today':s.status}</span><small>${esc(r?.fetchError?'Fetch failed · last known report':s.label)}</small></td><td>${valid?esc(r.summary):'No official daily ski report connected.'}${valid&&s.stale&&r.reportedStatus!=='Unknown'?`<small>Past report said: ${esc(r.reportedStatus)}. This does not confirm today's status.</small>`:''}${valid&&r.rentals?`<small>${'Reported rentals: '+esc(r.rentals)}</small>`:''}${localObservation(p)}</td><td>${valid?reportTime(r):'Not available'}${r?.timestampScope==='page'?'<small>Page timestamp; no separate Nordic update time.</small>':''}${s.stale&&valid?'<small><span class="badge outdated">Outdated</span></small>':''}<small>${r?.fetchedAt?'Fetched '+time(r.fetchedAt):'No report fetched'}${r?.fetchError?'<br>Last attempt '+time(r.attemptedAt):''}</small></td><td><span class="trend ${t.label.toLowerCase()}">${esc(t.label)}</span><small>${esc(t.reason)}</small><small>${data.weather?.[p.id]?.fetchedAt?'Forecast fetched '+time(data.weather[p.id].fetchedAt):'Forecast unavailable'}</small></td><td><a href="${p.source}" target="_blank" rel="noopener">${valid?'Official report':'Place website'}</a>${p.webcamPage?`<small><a href="${p.webcamPage}" target="_blank" rel="noopener">Webcams</a></small>`:''}</td></tr>`;
  }).join('');
  document.querySelectorAll('[data-place]').forEach(b=>b.onclick=()=>selectPlace(b.dataset.place,true));
  const names={KITH:'Ithaca',KSYR:'Syracuse',KBGM:'Binghamton'};
  $('stations').innerHTML=Object.entries(names).map(([id,name])=>{const s=data.stations?.[id];return `<article class="station"><p>${name} · ${id}</p><strong>${number(s?.temperature,'°C')}</strong><p>${esc(s?.description||'Observation unavailable')}</p><p>Observed ${time(s?.observedAt)}${old(s?.observedAt)?' · Old observation':''}<br>Fetched ${time(s?.fetchedAt)}${s?.fetchError?'<br>Fetch failed; last successful observation shown.':''}</p><a href="https://api.weather.gov/stations/${id}/observations/latest" target="_blank" rel="noopener">NWS observation</a></article>`;}).join('');
  const pws=data.stations?.KNYCAROL6;
  $('stations').innerHTML+=`<article class="station"><p>Hammond Hill · KNYCAROL6</p><strong>${number(pws?.temperature,'°C')}</strong><p>Canaan Institute · personal weather station</p><p>Wind ${number(pws?.windSpeed,' km/h')} · Humidity ${number(pws?.humidity,'%')}<br>Precipitation today ${Number.isFinite(pws?.precipitationToday)?pws.precipitationToday.toFixed(1)+' mm':'—'} (not snowfall)</p><p>Observed ${time(pws?.observedAt)}${old(pws?.observedAt)?' · Old observation':''}<br>Fetched ${time(pws?.fetchedAt)}${pws?.fetchError?'<br>Latest fetch failed; last known data shown.':''}${pws?.sensorStatus&&pws.sensorStatus!=='connected'?'<br>Station reports '+esc(pws.sensorStatus)+'.':''}</p><a href="${pwsSource}" target="_blank" rel="noopener">Weather Underground station</a></article>`;
  $('webcams').innerHTML=webcams.map(c=>`<article class="camera-card"><p class="eyebrow">${esc(places.find(p=>p.id===c.place).name)}</p><h3>${esc(c.name)}</h3><p>${esc(c.scope)}</p><a href="${c.url}" target="_blank" rel="noopener">Open webcam</a></article>`).join('');
  selectPlace(selected);
}
function selectPlace(id,pan=false){
  selected=id;const p=places.find(p=>p.id===id),r=data.reports?.[id],s=reportState(r?.reportedAt?r:null);
  $('place-detail').innerHTML=`<p class="eyebrow">${esc(p.area)}</p><h3>${esc(p.name)}</h3><p>${esc(p.kind)} · ${Math.round(p.distanceKm)} km from Ithaca</p><p>${esc(p.detail)}</p>${localObservation(p)}<span class="badge ${s.status.toLowerCase()}">Nordic: ${s.status==='Unknown'?'unknown today':s.status.toLowerCase()}</span><a href="${p.source}" target="_blank" rel="noopener">Visit official website</a>${p.info?`<a href="${p.info}" target="_blank" rel="noopener">Nordic center information</a>`:''}<a href="https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=14/${p.lat}/${p.lon}" target="_blank" rel="noopener">View location</a>${cameraLinks(p)}`;
  document.querySelectorAll('tbody tr').forEach(row=>row.classList.toggle('selected',row.id==='row-'+id));
  if(map){Object.entries(markers).forEach(([key,m])=>m.setIcon(markerIcon(key,key===id)));if(pan){map.panTo([p.lat,p.lon]);markers[id].openPopup();}}
}
function markerIcon(id,active){const n=places.findIndex(p=>p.id===id)+1;return window.L.divIcon({html:`<span class="marker-label ${active?'marker-selected':''}">${n}</span>`,className:'nordic-marker',iconSize:[30,30],iconAnchor:[15,15]});}
function initMap(){
  if(!window.L){$('map').innerHTML='<p class="map-loading">Map could not load. Select a place in the table; its location link still works.</p>';return;}
  $('map').innerHTML='';map=window.L.map('map',{scrollWheelZoom:false}).setView([42.61,-76.23],9);
  map.attributionControl.setPrefix(false);
  window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:16,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
  places.forEach(p=>{markers[p.id]=window.L.marker([p.lat,p.lon],{icon:markerIcon(p.id,p.id===selected),title:p.name,alt:p.name}).addTo(map).bindPopup(esc(p.name)).on('click',()=>selectPlace(p.id));});
  window.L.circleMarker([ithaca.lat,ithaca.lon],{radius:5,color:'#183c36',fillColor:'white',fillOpacity:1}).addTo(map).bindTooltip('Ithaca');
  map.fitBounds(places.map(p=>[p.lat,p.lon]).concat([[42.443,-76.501]]),{padding:[38,38]});
  // Place details can change the map's height when local observations or cameras are shown.
  new ResizeObserver(()=>map.invalidateSize({pan:false})).observe($('map'));
}
async function load(){
  $('refresh').disabled=true;
  try{const r=await fetch('./data/conditions.json',{cache:'no-store'});if(!r.ok)throw Error('Snapshot unavailable');data=await r.json();render();}
  catch{if(!data.attemptedAt){data={};render();}$('updated').textContent='Could not reload the snapshot. Last loaded data and source links remain visible.';}
  finally{$('refresh').disabled=false;}
}
async function loadVisits(){try{const r=await fetch('./data/visits.json',{cache:'no-store'});if(!r.ok)throw Error();const visits=await r.json();if(visits.length)$('visits').innerHTML=visits.map(v=>`<article class="visit">${v.photo&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v.photo)?`<img src="${v.photo}" alt="${esc(v.place)} on ${esc(v.date)}" loading="lazy">`:''}<div class="visit-body"><small>${esc(v.date)}</small><h3>${esc(places.find(p=>p.id===v.place)?.name||v.place)}</h3><p>${esc(v.text)}</p></div></article>`).join('');}catch{$('visits').innerHTML='<p class="error">Published notes could not be loaded. Please try again later.</p>';}}
$('refresh').onclick=load;
$('compose').onclick=()=>$('note-dialog').showModal();
$('close-dialog').onclick=()=>$('note-dialog').close();
$('note-place').innerHTML=places.map(p=>`<option value="${p.id}">${p.name}</option>`).join('');
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
$('note-form').elements.date.value=today;
$('note-form').elements.date.max=today;
$('photo').onchange=async()=>{
  photo=null;$('photo-preview').hidden=true;$('note-error').textContent='';const f=$('photo').files[0];if(!f)return;
  if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>5*1024*1024){$('note-error').textContent='Choose a JPEG, PNG or WebP photo under 5 MB.';$('photo').value='';return;}
  try{const bitmap=await createImageBitmap(f);const canvas=document.createElement('canvas');const ratio=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));canvas.width=Math.round(bitmap.width*ratio);canvas.height=Math.round(bitmap.height*ratio);canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);photo=canvas.toDataURL('image/jpeg',.85);bitmap.close();$('photo-preview').src=photo;$('photo-preview').hidden=false;}catch{$('note-error').textContent='This image could not be read. Please choose another photo.';$('photo').value='';}
};
$('note-form').onsubmit=e=>{e.preventDefault();if($('photo').files.length&&!photo){$('note-error').textContent='Wait for the photo preview or choose another photo.';return;}const f=new FormData(e.target),entry={id:crypto.randomUUID(),place:f.get('place'),date:f.get('date'),text:f.get('text').trim(),photo};if(!entry.text)return;const blob=new Blob([JSON.stringify(entry,null,2)+'\n'],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`${entry.date}-${entry.place}-${entry.id.slice(0,8)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('note-error').textContent='Visit exported. Add the JSON file to content/visits/ in the repository to publish it. It is not online yet.';};
await Promise.all([load(),loadVisits()]);
if(document.readyState==='complete')initMap();else window.addEventListener('load',initMap,{once:true});
setInterval(()=>{if(data.attemptedAt)render();},60000);
