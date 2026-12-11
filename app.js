const API = 'https://api.dharun.dev/v1/air-quality';
const $ = id => document.getElementById(id);
const cities = [
  {name:'Delhi',lat:28.6139,lon:77.2090}, {name:'Mumbai',lat:19.0760,lon:72.8777},
  {name:'Bengaluru',lat:12.9716,lon:77.5946}, {name:'Chennai',lat:13.0827,lon:80.2707},
  {name:'Hyderabad',lat:17.3850,lon:78.4867}, {name:'Kolkata',lat:22.5726,lon:88.3639},
  {name:'Pune',lat:18.5204,lon:73.8567}, {name:'Ahmedabad',lat:23.0225,lon:72.5714},
  {name:'Jaipur',lat:26.9124,lon:75.7873}, {name:'Surat',lat:21.1702,lon:72.8311},
  {name:'Bareilly',lat:28.3670,lon:79.4304,bareilly:true}
];
const bands = [
  {min:0,max:50,name:'Good',color:'#64ae70',advice:'Air is clean. Normal outdoor activity can continue.'},
  {min:51,max:100,name:'Satisfactory',color:'#a7c75f',advice:'Air is acceptable. Sensitive people may notice minor discomfort.'},
  {min:101,max:200,name:'Moderate',color:'#e0b64e',advice:'People with lung or heart conditions may feel discomfort.'},
  {min:201,max:300,name:'Poor',color:'#e79150',advice:'Reduce prolonged outdoor exertion, especially for sensitive groups.'},
  {min:301,max:400,name:'Very Poor',color:'#d97859',advice:'Limit outdoor activity. Sensitive groups should avoid strenuous exertion.'},
  {min:401,max:500,name:'Severe',color:'#805d87',advice:'Avoid strenuous outdoor activity and follow local health advisories.'}
];
const state = {data:[], selected:'Delhi', serial:0, meta:{}};
const cityKey = value => String(value||'').toLowerCase().replace(/[^a-z]/g,'');
const bandFor = value => bands.find(b=>value>=b.min&&value<=b.max)||bands[bands.length-1];
const validStation = station => Number.isFinite(Number(station.aqi)) && Number(station.aqi)>=0 && Number(station.aqi)<=500 && Number.isFinite(Number(station.latitude)) && Number.isFinite(Number(station.longitude)) && Number(station.latitude)>=6 && Number(station.latitude)<=38 && Number(station.longitude)>=67 && Number(station.longitude)<=98;
function stationCity(station){return station.city||station.district||station.station||'Unknown'}
function normalizedStations(payload){const raw=Array.isArray(payload?.data)?payload.data:Array.isArray(payload)?payload:payload?.data?[payload.data]:[];return raw.filter(validStation).map(s=>({...s,aqi:Number(s.aqi),latitude:Number(s.latitude),longitude:Number(s.longitude)}))}
function stationsForCity(name){const target=cityKey(name);return state.data.filter(s=>cityKey(stationCity(s))===target||cityKey(s.station).includes(target))}
function citySummary(city){const stations=stationsForCity(city.name);if(!stations.length)return {...city,stations:[],avg:null,count:0,peak:null};const sorted=stations.slice().sort((a,b)=>b.aqi-a.aqi);return {...city,stations,avg:Math.round(stations.reduce((sum,s)=>sum+s.aqi,0)/stations.length),count:stations.length,peak:sorted[0],low:Math.min(...stations.map(s=>s.aqi)),high:sorted[0].aqi}}
function timeLabel(value){if(!value)return 'time unavailable';const raw=String(value);const hasZone=/Z$|[+-]\d\d:?\d\d$/.test(raw);const d=new Date(raw.includes('T')?raw:raw.replace(' ','T')+(hasZone?'':'+05:30'));return Number.isNaN(d.getTime())?value:new Intl.DateTimeFormat('en-IN',{hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'}).format(d)}
function renderCityPicker(){ $('city-list').innerHTML=cities.map(c=>`<button class="city-chip${c.name===state.selected?' active':''}${c.bareilly?' bareilly':''}" type="button" data-city="${c.name}">${c.name}${c.bareilly?' <span>ADDED</span>':''}</button>`).join('');$('city-list').querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>selectCity(button.dataset.city))); }
function selectCity(name){state.selected=name;renderCityPicker();renderAll();const city=cities.find(c=>c.name===name);if(map&&city)map.flyTo([city.lat,city.lon],Math.max(map.getZoom(),5.5),{duration:.5})}
function renderAll(){renderSelected();renderComparison();renderMap()}
function renderSelected(){const summary=citySummary(cities.find(c=>c.name===state.selected)||cities[0]);const selected=summary.peak;if(!selected){$('selected-station').textContent=`${state.selected} · no current station reading`; $('aqi').textContent='—';$('gauge-number').textContent='—';$('category').textContent='Unavailable';$('advice').textContent='No reporting CPCB station found for this city in the latest feed.';$('updated').textContent='No station data';$('station-count').textContent='0 reporting stations';$('main-pollutant').textContent='Main pollutant —';paintPollutants(null);$('health-note').textContent='No live reading is available for this city. Check CPCB’s official dashboard for the latest station status.';return}
  const band=bandFor(selected.aqi);$('selected-station').textContent=selected.station||state.selected;$('aqi').textContent=selected.aqi;$('gauge-number').textContent=selected.aqi;$('category').textContent=band.name;$('category').style.color=band.color;$('advice').textContent=band.advice;$('updated').textContent=`Updated ${timeLabel(selected.updated)}`;$('station-count').textContent=`${summary.count} reporting station${summary.count===1?'':'s'} in ${state.selected}`;$('main-pollutant').textContent=`Main pollutant ${selected.main_pollutant||'—'}`;
  $('gauge').style.background=`conic-gradient(from 220deg,#73b37c 0deg,#c8d77b 65deg,#e8ae57 125deg,#d97859 185deg,#805d87 ${Math.min(selected.aqi/500*225,225)}deg,#edf1eb ${Math.min(selected.aqi/500*225,225)}deg)`;$('scale-marker').style.left=`${Math.min(99,selected.aqi/500*100)}%`;
  paintPollutants(selected);$('health-note').textContent=`${band.name} · ${selected.aqi} AQI at ${selected.station||state.selected}. ${band.advice} Children, older adults, and people with heart or lung conditions may be more sensitive.`;
}
function paintPollutants(station){const pollutants=station?.pollutants||{};const entries=[['pm25','PM2.5'],['pm10','PM10'],['ozone','OZONE'],['no2','NO2'],['so2','SO2'],['co','CO']];for(const [id,key] of entries){const item=pollutants[key]||pollutants[key.toLowerCase()]||{};const value=Number(item.avg);const valid=Number.isFinite(value);const band=valid?bandFor(value):null;$(id).textContent=valid?Math.round(value):'—';$(`${id}-state`).textContent=valid?`Avg sub-index · ${band.name}`:'Unavailable';$(`${id}-bar`).style.width=valid?`${Math.max(2,Math.min(100,value/500*100))}%`:'0%';$(`${id}-bar`).style.background=band?.color||'#aebbb0'} }
function renderComparison(){const summaries=cities.map(citySummary).sort((a,b)=>(b.avg??-1)-(a.avg??-1));const max=Math.max(500,...summaries.map(s=>s.avg||0));$('city-chart').innerHTML=summaries.map(s=>{const band=s.avg===null?null:bandFor(s.avg);const width=s.avg===null?0:s.avg/max*100;return `<button class="city-row" type="button" data-city="${s.name}" aria-label="${s.name}: ${s.avg===null?'no reading':`${s.avg} average AQI from ${s.count} stations`}"><span class="city-name">${s.name}${s.name==='Bareilly'?'<small>ADDED</small>':''}</span><span class="bar-track"><i class="bar-fill" style="width:${width}%;background:${band?.color||'#c8d0c8'}"></i></span><span class="city-value">${s.avg===null?'—':s.avg}<small>${s.count?`${s.count} station${s.count===1?'':'s'}`:'no reading'}</small></span></button>`}).join('');$('city-chart').querySelectorAll('.city-row').forEach(row=>row.addEventListener('click',()=>selectCity(row.dataset.city)));const available=summaries.filter(s=>s.avg!==null).length;$('comparison-note').textContent=`${available} of ${cities.length} cities currently reporting`; }
let map=null, indiaLayer=null, stationLayer=null, selectedCityLayer=null;
function initMap(){
  if(!window.L){$('map-loading').textContent='Map library unavailable';return}
  map=L.map('india-map',{scrollWheelZoom:false}).setView([22.5,82.5],4.5);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}).addTo(map);
  stationLayer=L.layerGroup().addTo(map);selectedCityLayer=L.layerGroup().addTo(map);
  fetch('india.geojson',{cache:'force-cache'}).then(response=>{if(!response.ok)throw new Error(`Outline returned ${response.status}`);return response.json()}).then(geojson=>{
    indiaLayer=L.geoJSON(geojson,{style:{color:'#347c58',weight:2,opacity:.95,fillColor:'#b7d5b5',fillOpacity:.12},interactive:false}).addTo(map);
    map.fitBounds(indiaLayer.getBounds(),{padding:[8,8]});$('map-loading').classList.add('hidden');renderMap();
  }).catch(error=>{$('map-loading').classList.add('hidden');$('map-updated').textContent='India outline unavailable';console.error(error)});
  setTimeout(()=>map.invalidateSize(),100);
}
function renderMap(){
  if(!map||!stationLayer)return;
  stationLayer.clearLayers();selectedCityLayer.clearLayers();
  const sorted=state.data.slice().sort((a,b)=>b.aqi-a.aqi);
  sorted.forEach(station=>{
    const band=bandFor(station.aqi);const marker=L.circleMarker([station.latitude,station.longitude],{radius:station.aqi>=400?5.5:station.aqi>=300?4.5:3.5,color:'#fff',weight:1,fillColor:band.color,fillOpacity:.9});
    const popup=document.createElement('div');const name=document.createElement('strong');name.textContent=station.station||stationCity(station);const reading=document.createElement('div');reading.textContent=`${station.aqi} AQI · ${band.name}`;popup.append(name,reading);marker.bindPopup(popup).addTo(stationLayer);
  });
  const selectedCity=cities.find(city=>city.name===state.selected);
  if(selectedCity){L.circleMarker([selectedCity.lat,selectedCity.lon],{radius:7,color:'#fff',weight:2,fillColor:'#203d2e',fillOpacity:1}).bindTooltip(selectedCity.name,{permanent:true,direction:'top',offset:[0,-5],className:'city-map-label'}).addTo(selectedCityLayer)}
  $('network-count').textContent=state.data.length;const hotspot=sorted[0];$('hotspot-name').textContent=hotspot?(hotspot.station||stationCity(hotspot)):'No hotspot';$('hotspot-aqi').textContent=hotspot?hotspot.aqi:'—';$('map-updated').textContent=state.meta.retrieved?`Feed ${timeLabel(state.meta.retrieved)}`:'Live station feed';$('last-refresh').textContent=state.meta.retrieved?`Updated ${timeLabel(state.meta.retrieved)} IST`:'Current feed';
}
async function loadData(){const serial=++state.serial;$('refresh').disabled=true;$('refresh').innerHTML='<span>↻</span> Updating';try{const response=await fetch(API,{headers:{Accept:'application/json'},cache:'no-store'});if(!response.ok)throw new Error(`Station feed returned ${response.status}`);const payload=await response.json();if(serial!==state.serial)return;const stations=normalizedStations(payload);if(!stations.length)throw new Error('No valid station readings in the response.');state.data=stations;state.meta=payload.meta||{};renderAll();}catch(error){$('map-loading').classList.add('hidden');$('map-updated').textContent='AQI feed unavailable';$('last-refresh').textContent='Feed unavailable';$('comparison-note').textContent='Live readings could not be loaded';$('city-chart').innerHTML='<div class="loading-row">Could not reach the station feed. Check your connection, then refresh.</div>';console.error(error)}finally{$('refresh').disabled=false;$('refresh').innerHTML='<span>↻</span> Refresh'}}
$('refresh').addEventListener('click',loadData);renderCityPicker();initMap();loadData();setInterval(loadData,5*60*1000);
