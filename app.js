const API = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const GEO = 'https://geocoding-api.open-meteo.com/v1/search';
const $ = (id) => document.getElementById(id);
const state = { place: {name:'Delhi', country:'India', latitude:28.6139, longitude:77.2090}, serial:0 };
const cities = [
  {name:'Delhi',latitude:28.6139,longitude:77.2090},
  {name:'Mumbai',latitude:19.0760,longitude:72.8777},
  {name:'Bengaluru',latitude:12.9716,longitude:77.5946},
  {name:'Chennai',latitude:13.0827,longitude:80.2707},
  {name:'Hyderabad',latitude:17.3850,longitude:78.4867},
  {name:'Kolkata',latitude:22.5726,longitude:88.3639},
  {name:'Pune',latitude:18.5204,longitude:73.8567},
  {name:'Ahmedabad',latitude:23.0225,longitude:72.5714},
  {name:'Jaipur',latitude:26.9124,longitude:75.7873},
  {name:'Surat',latitude:21.1702,longitude:72.8311},
  {name:'Bareilly',latitude:28.3670,longitude:79.4304,bareilly:true}
];
const bands = [
  {max:50,name:'Good',copy:'Air quality is satisfactory. It’s a good day to be outside.',color:'#418c60'},
  {max:100,name:'Moderate',copy:'Air quality is acceptable. Sensitive people may want to take it easy.',color:'#8ba84f'},
  {max:150,name:'Sensitive groups',copy:'Sensitive groups may notice effects. Consider reducing prolonged outdoor exertion.',color:'#db9d42'},
  {max:200,name:'Unhealthy',copy:'Everyone may begin to feel effects. Take breaks from outdoor activity.',color:'#d7794e'},
  {max:300,name:'Very unhealthy',copy:'Health alert: reduce time outdoors and keep strenuous activity light.',color:'#bd5e66'},
  {max:500,name:'Hazardous',copy:'Health warning: avoid outdoor exertion and keep windows closed.',color:'#835c91'}
];
function bandFor(value){return bands.find(b=>value<=b.max)||bands[bands.length-1]}
function formatTime(iso){return new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'}).format(new Date(iso))}
function setError(message){$('search-status').textContent=message;$('search-status').classList.add('error')}
function clearError(){$('search-status').classList.remove('error')}
async function searchCity(name){
  $('search-status').textContent='Finding that place…';clearError();
  const url=`${GEO}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;
  const response=await fetch(url);if(!response.ok)throw new Error('Place search is unavailable right now.');
  const result=await response.json();if(!result.results?.length)throw new Error(`No match for “${name}”. Try another city name.`);
  const place=result.results[0];state.place={name:place.name,country:place.country||place.country_code||'',latitude:place.latitude,longitude:place.longitude};
  await loadAir();
}
async function loadAir(){
  const serial=++state.serial;const p=state.place;
  $('search-status').textContent=`Fetching air conditions for ${p.name}…`;clearError();
  const params=new URLSearchParams({latitude:p.latitude,longitude:p.longitude,current:'us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,us_aqi_pm2_5,us_aqi_pm10,us_aqi_ozone,us_aqi_nitrogen_dioxide,us_aqi_sulphur_dioxide,us_aqi_carbon_monoxide',hourly:'us_aqi',forecast_hours:'24',timezone:'auto'});
  try{
    const response=await fetch(`${API}?${params}`);if(!response.ok)throw new Error('The air quality service could not respond. Try again in a moment.');
    const data=await response.json();if(serial!==state.serial)return;
    if(!data.current)throw new Error('No current air estimate is available for this place.');
    render(data,p);
  }catch(error){if(serial===state.serial){setError(error.message||'Could not load air quality data.');$('updated').textContent='Data unavailable';$('chart').innerHTML='<div class="chart-loading">Hourly outlook unavailable.</div>'}}
}
function render(data,p){
  const current=data.current;const value=Math.round(current.us_aqi);const band=bandFor(value);
  $('aqi').textContent=value;$('gauge-number').textContent=value;$('category').textContent=band.name;$('category').style.color=band.color;$('advice').textContent=band.copy;
  $('updated').textContent=`${p.name}${p.country?`, ${p.country}`:''} · ${formatTime(current.time)}`;
  $('search-status').textContent=`Air conditions for ${p.name}${p.country?`, ${p.country}`:''}`;
  const marker=Math.min(98,Math.max(0,value/500*100));$('scale-marker').style.left=`${marker}%`;
  $('gauge').style.background=`conic-gradient(from 220deg,#65ad78 0deg,#c2d977 90deg,#edb85e 165deg,#dd7359 ${Math.min(value/500*225,225)}deg,#edf1eb ${Math.min(value/500*225,225)}deg)`;
  const pollutantItems=[['pm25','pm25-state','pm25-bar',current.pm2_5,current.us_aqi_pm2_5,75],['pm10','pm10-state','pm10-bar',current.pm10,current.us_aqi_pm10,150],['ozone','ozone-state','ozone-bar',current.ozone,current.us_aqi_ozone,120],['no2','no2-state','no2-bar',current.nitrogen_dioxide,current.us_aqi_nitrogen_dioxide,100],['so2','so2-state','so2-bar',current.sulphur_dioxide,current.us_aqi_sulphur_dioxide,100],['co','co-state','co-bar',current.carbon_monoxide,current.us_aqi_carbon_monoxide,5000]];
  for(const [valId,stateId,barId,raw,subAqi,cap] of pollutantItems){const n=Number(raw);const sub=Number(subAqi);$(valId).textContent=Number.isFinite(n)?n.toFixed(1):'—';const impact=Number.isFinite(sub)?bandFor(sub).name:(Number.isFinite(n)?'Estimate unavailable':'Unavailable');$(stateId).textContent=impact;$(barId).style.width=Number.isFinite(n)?`${Math.min(100,Math.max(5,n/cap*100))}%`:'0%';$(barId).style.background=Number.isFinite(sub)?bandFor(sub).color:'#aebbb0'}
  renderHealth(value);
  const forecast=(data.hourly?.us_aqi||[]).filter(Number.isFinite).slice(0,24);
  if(forecast.length){const peak=Math.round(Math.max(...forecast));const low=Math.round(Math.min(...forecast));$('forecast-summary').textContent=`Next 24 hours · expected range ${low}–${peak} AQI${peak>value?` · peak around ${formatTime(data.hourly.time[forecast.indexOf(Math.max(...forecast))])}`:''}`}
  else $('forecast-summary').textContent='24‑hour outlook unavailable for this location.';
  drawChart(data.hourly);
}
function renderHealth(value){
  const guide=value<=50?['Outdoor plans look fine','Air quality is considered good for the general population.']:value<=100?['Enjoy outdoors as usual','Unusually sensitive people may choose lighter activity if they notice symptoms.']:value<=150?['Sensitive groups: ease up','Children, older adults, and people with asthma or heart or lung conditions may want to shorten strenuous outdoor activity.']:value<=200?['Reduce prolonged exertion','Sensitive groups should consider moving strenuous activity indoors or rescheduling it.']:value<=300?['Limit outdoor activity','Everyone may experience effects. Reduce strenuous activity and spend less time outside.']:['Health alert: stay cautious','Avoid outdoor exertion. Keep windows closed when practical and follow local health advisories.'];
  $('health-title').textContent=guide[0];$('health-detail').textContent=guide[1];$('sensitive-detail').textContent='If you have asthma or another respiratory condition, keep your usual care plan handy and follow advice from your clinician or local health authority.';
}
function drawChart(hourly){
  if(!hourly?.us_aqi?.length){$('chart').innerHTML='<div class="chart-loading">Hourly outlook unavailable.</div>';return}
  const now=Date.now();let points=hourly.time.map((time,i)=>({time,value:hourly.us_aqi[i]})).filter(p=>new Date(p.time).getTime()>=now-3600000&&Number.isFinite(p.value)).slice(0,24);
  if(points.length<2)points=hourly.time.map((time,i)=>({time,value:hourly.us_aqi[i]})).filter(p=>Number.isFinite(p.value)).slice(0,18);
  const W=600,H=160,pad={l:10,r:8,t:16,b:12};const vals=points.map(p=>p.value);const min=Math.max(0,Math.floor(Math.min(...vals)/25)*25-10);const max=Math.max(min+50,Math.ceil(Math.max(...vals)/25)*25+10);
  const x=i=>pad.l+i*(W-pad.l-pad.r)/(points.length-1);const y=v=>pad.t+(max-v)*(H-pad.t-pad.b)/(max-min);
  const path=points.map((p,i)=>`${i?'L':'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');const area=`${path} L${x(points.length-1)},${H-pad.b} L${x(0)},${H-pad.b} Z`;
  const grid=[0,.5,1].map(f=>{const yy=pad.t+f*(H-pad.t-pad.b);const label=Math.round(max-f*(max-min));return `<line x1="${pad.l}" y1="${yy}" x2="${W-pad.r}" y2="${yy}" stroke="#e8ede7" stroke-dasharray="3 5"/><text x="${pad.l}" y="${yy-4}" fill="#9aa69d" font-size="9">${label}</text>`}).join('');
  const step=Math.max(1,Math.floor(points.length/5));const ticks=points.map((p,i)=>i%step===0?`<text x="${x(i)}" y="${H-1}" text-anchor="middle" fill="#929d94" font-size="8">${new Intl.DateTimeFormat(undefined,{hour:'numeric'}).format(new Date(p.time))}</text>`:'').join('');
  const first=points[0];const last=points[points.length-1];$('chart').innerHTML=`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Hourly US AQI forecast from ${Math.round(first.value)} to ${Math.round(last.value)}"><defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#78b57a" stop-opacity=".24"/><stop offset="1" stop-color="#78b57a" stop-opacity="0"/></linearGradient></defs>${grid}<path d="${area}" fill="url(#fill)"/><path d="${path}" fill="none" stroke="#54916a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><circle cx="${x(0)}" cy="${y(first.value)}" r="4" fill="#fff" stroke="#43865e" stroke-width="2" vector-effect="non-scaling-stroke"/>${ticks}</svg>`;
}
$('search-form').addEventListener('submit',async e=>{e.preventDefault();const name=$('city').value.trim();if(!name)return;try{await searchCity(name)}catch(error){setError(error.message)}});
$('locate').addEventListener('click',()=>{clearError();if(!navigator.geolocation){setError('Location services are not available in this browser.');return}$('search-status').textContent='Getting your location…';navigator.geolocation.getCurrentPosition(async position=>{state.place={name:'Your location',country:'',latitude:position.coords.latitude,longitude:position.coords.longitude};$('city').value='';await loadAir()},()=>setError('Location access was unavailable. Search for a city instead.'),{enableHighAccuracy:false,timeout:10000,maximumAge:300000})});
function renderCities(){
  $('city-list').innerHTML=cities.map(city=>`<button type="button" class="city-chip${city.bareilly?' bareilly':''}${city.name===state.place.name?' active':''}" data-city="${city.name}">${city.name}${city.bareilly?' <span>ADDED</span>':''}</button>`).join('');
  $('city-list').querySelectorAll('.city-chip').forEach(button=>button.addEventListener('click',()=>{const city=cities.find(item=>item.name===button.dataset.city);state.place={...city,country:'India'};$('city').value=city.name;renderCities();loadAir()}));
}
renderCities();
searchCity('Delhi').catch(error=>setError(error.message));
