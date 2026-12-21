import { regions, pwsSource, reportState, trend, describeWeather, isVisitPhoto, visitPhotos, visitPlaceName } from './core.mjs';
const region=regions[document.body.dataset.region || 'ithaca'], {places,webcams}=region;
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const time = value => { const d=new Date(typeof value==='number'?value*1000:value); return Number.isFinite(d.getTime()) ? new Intl.DateTimeFormat('en-US',{timeZone:region.timezone,year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(d) : 'Not available'; };
const number = (v,suffix='') => Number.isFinite(v) ? `${Math.round(v)}${suffix}` : '—';
const icon = code => code==null?'◌':code===0?'☀':code<=3?'☁':code<=48?'≋':(code>=71&&code<=77)||(code>=85&&code<=86)?'❄':'☂';
const old = v => !v || !Number.isFinite(Date.parse(v)) || Date.now()-Date.parse(v)>6*3600000 || Date.parse(v)>Date.now()+3600000;
const reportTime = r => r?.dateOnly ? `${new Intl.DateTimeFormat('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:region.timezone}).format(new Date(r.reportedAt))} · date only` : time(r?.reportedAt);
function localObservation(place) {
  if (!place.stationId) return '';
  const s=data.stations?.[place.stationId];
  const valid=s?.observedAt, stale=old(s?.observedAt)||s?.fetchError||s?.sensorStatus!=='connected';
  return `<div class="local-observation"><strong>${number(s?.temperature,'°C')} <span class="badge">${stale?'Last known PWS':'Local PWS'}</span></strong><small>${esc(place.stationId)} · Canaan Institute<br>${valid?'Observed '+time(s.observedAt):'Observation unavailable'}${s?.fetchError?'<br>Update unavailable.':''}${s?.sensorStatus&&s.sensorStatus!=='connected'?'<br>Station reports '+esc(s.sensorStatus)+'.':''}</small><a href="${pwsSource}" target="_blank" rel="noopener">View mountain weather station</a></div>`;
}
function cameraLinks(place) {
  const cams=webcams.filter(c=>c.place===place.id);
  return cams.length?`<div class="camera-links"><h4>Webcams</h4>${cams.map(c=>`<a href="${c.url}" target="_blank" rel="noopener">${esc(c.name)}</a>`).join('')}</div>`:'';
}
let data={}, selected=places[0].id, map, markers={};
function render() {
  const w=data.weather?.[region.center.id], c=w?.current, observation=data.stations?.[region.primaryStation];
  $('current').innerHTML = c ? `<p class="location">${esc(region.weatherLabel)} <span class="badge">${old(w.fetchedAt)?'Old model data':'Current model'}</span></p><div><span class="temp">${number(c.temperature_2m,'°')}</span><span class="weather-icon" aria-hidden="true">${icon(c.weather_code)}</span></div><p class="desc">${esc(describeWeather(c.weather_code))}</p><p class="small muted">°C · Wind ${number(c.wind_speed_10m,' km/h')}${w.fetchError?'<br>Update unavailable; last known data shown.':''}</p>` : `<p class="location">${esc(region.weatherLabel)}</p><p class="desc">Weather unavailable</p><p class="small muted">No weather data available.</p>`;
  if (observation?.observedAt && Number.isFinite(observation.temperature)) $('current').innerHTML = `<p class="location">${esc(region.weatherLabel)} <span class="badge">${old(observation.observedAt)?'Old observation':'Station observation'}</span></p><div><span class="temp">${number(observation.temperature,'°')}</span></div>${observation.description?.trim()?`<p class="desc">${esc(observation.description)}</p>`:''}<p class="small muted">°C · NWS station ${region.primaryStation}<br>Observed ${time(observation.observedAt)}${observation.fetchError?'<br>Update unavailable; last known observation shown.':''}</p>`;
  $('forecast').innerHTML=w?.daily?.time?.map((t,i)=>`<article class="day"><p class="day-name">${new Date(t*1000).toLocaleDateString('en-CA',{timeZone:region.timezone})===new Date().toLocaleDateString('en-CA',{timeZone:region.timezone})?'Today':new Intl.DateTimeFormat('en-US',{timeZone:region.timezone,weekday:'short',month:'short',day:'numeric'}).format(new Date(t*1000))}</p><div class="day-main"><span class="day-temp">${number(w.daily.temperature_2m_max[i],'°')} <span>/ ${number(w.daily.temperature_2m_min[i],'°')}</span></span><span class="day-icon" aria-hidden="true">${icon(w.daily.weather_code[i])}</span></div><p>${esc(describeWeather(w.daily.weather_code[i]))}<br>${Number.isFinite(w.daily.snowfall_sum[i])?w.daily.snowfall_sum[i].toFixed(1)+' cm snow':'Snow unavailable'} · ${Number.isFinite(w.daily.rain_sum[i])?w.daily.rain_sum[i].toFixed(1)+' mm rain':'Rain unavailable'}</p></article>`).join('') || '<p class="error">Forecast unavailable. Official source links remain available below.</p>';
  const trends=places.map(p=>trend(data.weather?.[p.id]));
  const improving=trends.filter(t=>t.label==='Improving').length, worsening=trends.filter(t=>t.label==='Worsening').length;
  $('regional').textContent=worsening?'Rain or mild temperatures may reduce snow cover over the next 48 hours.':improving?'New snow may improve cover over the next 48 hours.':'Conditions vary by place and elevation.';
  $('updated').textContent='Updates at 8 AM & 8 PM '+region.timeShort;
  $('condition-rows').innerHTML=places.map(p=>{
    const r=data.reports?.[p.id], valid=r?.reportedAt, s=reportState(valid?r:null), t=trend(data.weather?.[p.id]);
    return `<tr id="row-${p.id}" class="${selected===p.id?'selected':''}"><td><button class="place-button" data-place="${p.id}">${esc(p.name)}</button><small>${esc(p.area)}${Number.isFinite(p.distanceKm)?' · '+Math.round(p.distanceKm)+' km':''}<br>${esc(p.kind)}</small></td><td><span class="badge ${s.status.toLowerCase().replace(/\s+/g,'-')}">${esc(s.status)}</span><small>${esc(r?.fetchError?'Update unavailable · last known report':s.label)}</small></td><td>${valid?esc(r.summary):'No official daily ski report connected.'}${valid&&r.rentals?`<small>${esc(r.rentals)}</small>`:''}${localObservation(p)}</td><td>${valid?reportTime(r):'Not available'}${r?.timestampScope==='page'?'<small>Page timestamp; no separate Nordic update time.</small>':''}${s.stale&&valid?'<small><span class="badge outdated">Older report</span></small>':''}</td><td><span class="trend ${t.label.toLowerCase()}">${esc(t.label)}</span><small>${esc(t.reason)}</small></td><td><a href="${p.source}" target="_blank" rel="noopener">${valid?'Official report':'Place website'}</a>${p.webcamPage?`<small><a href="${p.webcamPage}" target="_blank" rel="noopener">Webcams</a></small>`:''}</td></tr>`;
  }).join('');
  document.querySelectorAll('[data-place]').forEach(b=>b.onclick=()=>selectPlace(b.dataset.place,true));
  const names=region.stations;
  $('stations').innerHTML=Object.entries(names).map(([id,name])=>{const s=data.stations?.[id];return `<article class="station"><p>${name} · ${id}</p><strong>${number(s?.temperature,'°C')}</strong><p>${esc(s?.description||'Observation unavailable')}</p><p>Observed ${time(s?.observedAt)}${old(s?.observedAt)?' · Old observation':''}${s?.fetchError?'<br>Update unavailable; last known observation shown.':''}</p><a href="https://api.weather.gov/stations/${id}/observations/latest" target="_blank" rel="noopener">NWS observation</a></article>`;}).join('');
  const pws=data.stations?.KNYCAROL6;
  if(region.id==='ithaca') $('stations').innerHTML+=`<article class="station"><p>Hammond Hill · KNYCAROL6</p><strong>${number(pws?.temperature,'°C')}</strong><p>Canaan Institute · personal weather station</p><p>Wind ${number(pws?.windSpeed,' km/h')} · Humidity ${number(pws?.humidity,'%')}<br>Precipitation today ${Number.isFinite(pws?.precipitationToday)?pws.precipitationToday.toFixed(1)+' mm':'—'} (liquid)</p><p>Observed ${time(pws?.observedAt)}${old(pws?.observedAt)?' · Old observation':''}${pws?.fetchError?'<br>Update unavailable; last known data shown.':''}${pws?.sensorStatus&&pws.sensorStatus!=='connected'?'<br>Station reports '+esc(pws.sensorStatus)+'.':''}</p><a href="${pwsSource}" target="_blank" rel="noopener">Weather Underground station</a></article>`;
  $('webcams').innerHTML=webcams.map(c=>`<article class="camera-card"><p class="eyebrow">${esc(places.find(p=>p.id===c.place).name)}</p><h3>${esc(c.name)}</h3><p>${esc(c.scope)}</p><a href="${c.url}" target="_blank" rel="noopener">Open webcam</a></article>`).join('');
  selectPlace(selected);
}
function selectPlace(id,pan=false){
  selected=id;const p=places.find(p=>p.id===id),r=data.reports?.[id],s=reportState(r?.reportedAt?r:null);
  $('place-detail').innerHTML=`<p class="eyebrow">${esc(p.area)}</p><h3>${esc(p.name)}</h3><p>${esc(p.kind)}${Number.isFinite(p.distanceKm)?' · '+Math.round(p.distanceKm)+' km from '+esc(region.name):''}</p><p>${esc(p.detail)}</p>${localObservation(p)}<span class="badge ${s.status.toLowerCase().replace(/\s+/g,'-')}">Nordic: ${esc(s.status.toLowerCase())}</span><a href="${p.source}" target="_blank" rel="noopener">Visit official website</a>${p.info?`<a href="${p.info}" target="_blank" rel="noopener">Trail information</a>`:''}${p.weatherStationPage?`<a href="${esc(p.weatherStationPage)}" target="_blank" rel="noopener">On-site weather station</a>`:''}<a href="https://www.google.com/maps/search/?api=1&amp;query=${p.lat}%2C${p.lon}" target="_blank" rel="noopener">View location</a>${cameraLinks(p)}`;
  document.querySelectorAll('tbody tr').forEach(row=>row.classList.toggle('selected',row.id==='row-'+id));
  if(map){Object.entries(markers).forEach(([key,m])=>m.setIcon(markerIcon(key,key===id)));if(pan){map.panTo([p.lat,p.lon]);markers[id].openPopup();}}
}
function markerIcon(id,active){const n=places.findIndex(p=>p.id===id)+1;return window.L.divIcon({html:`<span class="marker-label ${active?'marker-selected':''}">${n}</span>`,className:'nordic-marker',iconSize:[30,30],iconAnchor:[15,15]});}
function initMap(){
  if(!window.L){$('map').innerHTML='<p class="map-loading">Map could not load. Select a place in the table; its location link still works.</p>';return;}
  $('map').innerHTML='';map=window.L.map('map',{scrollWheelZoom:false}).setView([region.center.lat,region.center.lon],9);
  map.attributionControl.setPrefix(false);
  window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:16,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
  places.forEach(p=>{markers[p.id]=window.L.marker([p.lat,p.lon],{icon:markerIcon(p.id,p.id===selected),title:p.name,alt:p.name}).addTo(map).bindPopup(esc(p.name)).on('click',()=>selectPlace(p.id));});
  window.L.circleMarker([region.center.lat,region.center.lon],{radius:5,color:'#183c36',fillColor:'white',fillOpacity:1}).addTo(map).bindTooltip(region.weatherName);
  map.fitBounds(places.map(p=>[p.lat,p.lon]).concat([[region.center.lat,region.center.lon]]),{padding:[38,38]});
  // Place details can change the map's height when local observations or cameras are shown.
  new ResizeObserver(()=>map.invalidateSize({pan:false})).observe($('map'));
}
async function load(){
  $('refresh').disabled=true;
  try{const r=await fetch('./data/conditions.json',{cache:'no-store'});if(!r.ok)throw Error('Snapshot unavailable');data=await r.json();render();}
  catch{if(!data.attemptedAt){data={};render();}$('updated').textContent='Could not update the view. Last known data and source links remain visible.';}
  finally{$('refresh').disabled=false;}
}
let publishedVisits=[], currentVisitPhotos=[], currentPhoto=0, noteOpener=null;
async function loadVisits() {
  try {
    const r=await fetch('./data/visits.json',{cache:'no-store'});
    if(!r.ok)throw Error();
    publishedVisits=await r.json();
    if(publishedVisits.length)$('visits').innerHTML=publishedVisits.map((v,i)=>{
      const photos=visitPhotos(v).filter(isVisitPhoto), name=visitPlaceName(v);
      return `<article class="visit" data-note="${i}">${photos.length?`<button class="visit-cover" type="button" aria-label="View photos from ${esc(name)}"><img src="${esc(photos[0])}" alt="${esc(name)} on ${esc(v.date)}" loading="lazy">${photos.length>1?`<span class="photo-count">${photos.length} photos</span>`:''}</button>`:''}<div class="visit-body"><small>${esc(v.date)}</small><h3><button type="button" class="visit-title">${esc(name)}</button></h3><p class="visit-excerpt">${esc(v.text)}</p><button type="button" class="visit-read">Read note</button>${v.author?`<small>By <a href="https://github.com/${esc(v.author)}" target="_blank" rel="noopener">@${esc(v.author)}</a></small>`:''}</div></article>`;
    }).join('');
  } catch { $('visits').innerHTML='<p class="error">Published notes could not be loaded. Please try again later.</p>'; }
}
function showVisit(index) {
  const v=publishedVisits[index];if(!v)return;
  noteOpener=document.activeElement;
  $('visit-dialog-title').textContent=visitPlaceName(v);
  $('visit-meta').innerHTML=`${esc(v.date)}${v.author?` · By <a href="https://github.com/${esc(v.author)}" target="_blank" rel="noopener">@${esc(v.author)}</a>`:''}`;
  $('visit-text').textContent=v.text;
  currentVisitPhotos=visitPhotos(v).filter(isVisitPhoto);currentPhoto=0;
  $('visit-photos').hidden=!currentVisitPhotos.length;
  showVisitPhoto();$('visit-dialog').showModal();
}
function showVisitPhoto() {
  if(!currentVisitPhotos.length)return;
  const src=currentVisitPhotos[currentPhoto];
  $('visit-photo').hidden=false;$('visit-photo-error').hidden=true;
  $('visit-photo').src=src;
  $('visit-photo').alt=`${$('visit-dialog-title').textContent} · photo ${currentPhoto+1} of ${currentVisitPhotos.length}`;
  $('visit-photo-original').href=src;
  $('visit-photo-counter').textContent=`${currentPhoto+1} / ${currentVisitPhotos.length}`;
  $('visit-photo-controls').hidden=currentVisitPhotos.length<2;
  $('visit-photo-prev').disabled=currentPhoto===0;
  $('visit-photo-next').disabled=currentPhoto===currentVisitPhotos.length-1;
}
function changeVisitPhoto(step) {
  currentPhoto=Math.max(0,Math.min(currentVisitPhotos.length-1,currentPhoto+step));showVisitPhoto();
}
$('visits').onclick=e=>{if(e.target.closest('a'))return;const card=e.target.closest('[data-note]');if(card)showVisit(Number(card.dataset.note));};
$('visit-close').onclick=()=>$('visit-dialog').close();
$('visit-dialog').addEventListener('close',()=>noteOpener?.focus());
$('visit-dialog').addEventListener('click',e=>{if(e.target!==$('visit-dialog'))return;const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();});
$('visit-dialog').addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();changeVisitPhoto(1);}if(e.key==='ArrowLeft'){e.preventDefault();changeVisitPhoto(-1);}});
$('visit-photo-prev').onclick=()=>changeVisitPhoto(-1);
$('visit-photo-next').onclick=()=>changeVisitPhoto(1);
$('visit-photo').onerror=()=>{$('visit-photo').hidden=true;$('visit-photo-error').hidden=false;};
$('refresh').onclick=load;
await Promise.all([load(),loadVisits()]);
if(document.readyState==='complete')initMap();else window.addEventListener('load',initMap,{once:true});
setInterval(()=>{if(data.attemptedAt)render();},60000);
