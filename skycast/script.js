// ---- Stars ----
(function() {
  const s = document.getElementById('stars');
  for (let i = 0; i < 120; i++) {
    const el = document.createElement('div');
    const size = Math.random() * 2.5 + 0.5;
    el.className = 'star';
    el.style.cssText = `width:${size}px;height:${size}px;top:${Math.random()*100}%;left:${Math.random()*100}%;
      --dur:${Math.random()*4+2}s;--delay:${Math.random()*5}s;
      --min-op:${Math.random()*0.2+0.05};--max-op:${Math.random()*0.5+0.3}`;
    s.appendChild(el);
  }
  const c = document.getElementById('clouds');
  [[10,'600px','300px',20],[40,'800px','400px',10],[70,'500px','250px',30]].forEach(([top,w,h,left])=>{
    const el = document.createElement('div');
    el.className = 'cloud';
    el.style.cssText = `top:${top}%;width:${w};height:${h};left:${left}%`;
    c.appendChild(el);
  });
})();

// ---- State ----
let unit = 'C';
let weatherData = null;
let selectedDayIdx = 0;

const WMO = {
  0:'Clear sky',1:'Mainly clear',2:'Partly cloudy',3:'Overcast',
  45:'Foggy',48:'Depositing rime fog',
  51:'Light drizzle',53:'Moderate drizzle',55:'Dense drizzle',
  61:'Slight rain',63:'Moderate rain',65:'Heavy rain',
  71:'Slight snow',73:'Moderate snow',75:'Heavy snow',77:'Snow grains',
  80:'Slight showers',81:'Moderate showers',82:'Violent showers',
  85:'Slight snow showers',86:'Heavy snow showers',
  95:'Thunderstorm',96:'Thunderstorm with hail',99:'Thunderstorm heavy hail'
};

const WMO_ICON = {
  0:'☀️',1:'🌤️',2:'⛅',3:'☁️',
  45:'🌫️',48:'🌫️',
  51:'🌦️',53:'🌦️',55:'🌧️',
  61:'🌧️',63:'🌧️',65:'🌧️',
  71:'❄️',73:'❄️',75:'❄️',77:'🌨️',
  80:'🌦️',81:'🌦️',82:'⛈️',
  85:'🌨️',86:'🌨️',
  95:'⛈️',96:'⛈️',99:'⛈️'
};

function getIcon(code) { return WMO_ICON[code] || '🌤️'; }
function getDesc(code) { return WMO[code] || 'Unknown'; }

function toF(c) { return Math.round(c * 9/5 + 32); }
function dispTemp(c) {
  const v = unit === 'C' ? Math.round(c) : toF(c);
  return `${v}°${unit}`;
}
function dispWind(kmh) {
  return unit === 'C' ? `${Math.round(kmh)} km/h` : `${Math.round(kmh * 0.621)} mph`;
}

function setUnit(u) {
  unit = u;
  document.getElementById('btnC').classList.toggle('active', u==='C');
  document.getElementById('btnF').classList.toggle('active', u==='F');
  if (weatherData) renderAll();
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric', year:'numeric' });
}
function getDayName(dateStr, i) {
  if (i === 0) return 'Today';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { weekday:'short' });
}
function getFullDayName(dateStr, i) {
  if (i === 0) return 'Today';
  return new Date(dateStr).toLocaleDateString('en-US', { weekday:'long', month:'short', day:'numeric' });
}

document.getElementById('cityInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') searchCity();
});

function loadCity(city) {
  document.getElementById('cityInput').value = city;
  searchCity();
}

async function searchCity() {
  const city = document.getElementById('cityInput').value.trim();
  if (!city) return;
  showStatus('loading', `Finding ${city}…`);
  hideResults();

  try {
    const geoRes = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(city)}&format=json&limit=1&addressdetails=1`);
    const geoData = await geoRes.json();
    if (!geoData.length) { showStatus('error', `City "${city}" not found. Try a different name.`); return; }

    const place = geoData[0];
    const lat = parseFloat(place.lat);
    const lon = parseFloat(place.lon);
    const cityName = place.address.city || place.address.town || place.address.village || place.name;
    const country = place.address.country || '';
    const countryCode = place.address.country_code?.toUpperCase() || '';

    const wRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure,visibility,precipitation` +
      `&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m,apparent_temperature` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max,precipitation_sum,wind_speed_10m_max,wind_gusts_10m_max,et0_fao_evapotranspiration` +
      `&forecast_days=7&timezone=auto`
    );
    const wData = await wRes.json();

    weatherData = { wData, cityName, country, countryCode, lat, lon };
    hideStatus();
    renderAll();

  } catch(err) {
    showStatus('error', 'Failed to fetch weather. Check your connection and try again.');
  }
}

function renderAll() {
  const { wData, cityName, country, countryCode } = weatherData;
  const cur = wData.current;
  const daily = wData.daily;
  const today = new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});

  // Hero
  document.getElementById('heroCity').textContent = cityName;
  document.getElementById('heroCountry').textContent = `${countryCode} · ${country}`;
  document.getElementById('heroDate').textContent = today;
  document.getElementById('heroTemp').textContent = dispTemp(cur.temperature_2m);
  document.getElementById('heroDesc').textContent = getDesc(cur.weather_code);
  document.getElementById('heroIcon').textContent = getIcon(cur.weather_code);
  document.getElementById('hFeels').textContent = dispTemp(cur.apparent_temperature);
  document.getElementById('hHumid').textContent = `${cur.relative_humidity_2m}%`;
  document.getElementById('hWind').textContent = dispWind(cur.wind_speed_10m);
  document.getElementById('hPressure').textContent = `${Math.round(cur.surface_pressure)} hPa`;
  document.getElementById('hVis').textContent = `${Math.round((cur.visibility||10000)/1000)} km`;
  document.getElementById('currentHero').style.display = 'block';

  // Condition bars
  const rain0 = daily.precipitation_probability_max[0] || 0;
  const uv0 = daily.uv_index_max[0] || 0;
  const nowHour = new Date().getHours();
  const cc = 50; // approximate
  document.getElementById('uvVal').textContent = `${uv0.toFixed(1)}`;
  document.getElementById('uvBar').style.width = `${Math.min(uv0/11*100,100)}%`;
  document.getElementById('rainVal').textContent = `${rain0}%`;
  document.getElementById('rainBar').style.width = `${rain0}%`;
  document.getElementById('cloudVal').textContent = `${cc}%`;
  document.getElementById('cloudBar').style.width = `${cc}%`;
  document.getElementById('condBars').style.display = 'grid';

  // Sunrise/sunset
  function fmt12(iso) {
    const d = new Date(iso);
    let h = d.getHours(), m = d.getMinutes(), ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${String(m).padStart(2,'0')} ${ap}`;
  }
  document.getElementById('sunriseVal').textContent = fmt12(daily.sunrise[0]);
  document.getElementById('sunsetVal').textContent = fmt12(daily.sunset[0]);
  document.getElementById('sunBar').style.display = 'flex';

  // Extras
  document.getElementById('eDew').textContent = dispTemp(cur.temperature_2m - (100 - cur.relative_humidity_2m)/5);
  document.getElementById('eGusts').textContent = dispWind(daily.wind_gusts_10m_max[0] || 0);
  document.getElementById('ePressure').textContent = `${Math.round(cur.surface_pressure)} hPa`;
  document.getElementById('eApparent').textContent = dispTemp(cur.apparent_temperature);
  document.getElementById('ePrecip').textContent = `${(daily.precipitation_sum[0]||0).toFixed(1)} mm`;
  document.getElementById('eCloud').textContent = `${cc}%`;
  document.getElementById('extrasGrid').style.display = 'grid';

  // Forecast grid
  renderForecastGrid();
  document.getElementById('forecastSection').style.display = 'block';

  // Show detail for today
  renderDetailPanel(0);
}

function renderForecastGrid() {
  const { wData } = weatherData;
  const daily = wData.daily;
  const grid = document.getElementById('forecastGrid');
  grid.innerHTML = '';

  daily.time.forEach((dateStr, i) => {
    const card = document.createElement('div');
    card.className = 'day-card' + (i === selectedDayIdx ? ' selected' : '');
    card.onclick = () => { selectedDayIdx = i; renderForecastGrid(); renderDetailPanel(i); };
    const rain = daily.precipitation_probability_max[i] || 0;
    card.innerHTML = `
      <div class="day-name">${getDayName(dateStr, i)}</div>
      <div class="day-icon">${getIcon(daily.weather_code[i])}</div>
      <div class="day-high">${dispTemp(daily.temperature_2m_max[i])}</div>
      <div class="day-low">${dispTemp(daily.temperature_2m_min[i])}</div>
      ${rain > 10 ? `<div class="day-rain">💧 ${rain}%</div>` : ''}
    `;
    grid.appendChild(card);
  });
}

function renderDetailPanel(dayIdx) {
  const { wData } = weatherData;
  const daily = wData.daily;
  const hourly = wData.hourly;
  const panel = document.getElementById('detailPanel');
  const dateStr = daily.time[dayIdx];

  // Find hourly indices for this day
  const dayPrefix = dateStr;
  const hIdxs = hourly.time.reduce((acc, t, i) => { if (t.startsWith(dayPrefix)) acc.push(i); return acc; }, []);
  const hTemps = hIdxs.map(i => hourly.temperature_2m[i]);
  const hRain = hIdxs.map(i => hourly.precipitation_probability[i] || 0);
  const hWind = hIdxs.map(i => hourly.wind_speed_10m[i] || 0);
  const hCodes = hIdxs.map(i => hourly.weather_code[i]);
  const hLabels = hIdxs.map((i, j) => {
    const h = j * (24 / hIdxs.length);
    const hr = Math.floor(h);
    return hr === 0 ? '12am' : hr === 12 ? '12pm' : hr > 12 ? `${hr-12}pm` : `${hr}am`;
  });

  panel.style.display = 'block';
  if (!hTemps.length) { panel.innerHTML = '<p style="color:var(--text-muted);font-size:0.9rem">No hourly data available.</p>'; return; }

  const minT = Math.min(...hTemps);
  const maxT = Math.max(...hTemps);
  const svgW = 700, svgH = 160, padL = 32, padR = 20, padT = 24, padB = 36;
  const W = svgW - padL - padR, H = svgH - padT - padB;
  const xStep = W / (hTemps.length - 1);

  function xp(i) { return padL + i * xStep; }
  function yp(v) { return padT + H - ((v - minT) / (maxT - minT || 1)) * H; }
  function rainH(v) { return (v / 100) * H; }

  // Build SVG path
  const linePts = hTemps.map((t, i) => `${i===0?'M':'L'}${xp(i).toFixed(1)},${yp(t).toFixed(1)}`).join(' ');
  const areaClose = ` L${xp(hTemps.length-1).toFixed(1)},${(padT+H).toFixed(1)} L${padL},${(padT+H).toFixed(1)} Z`;

  const labels = hLabels.filter((_, i) => i % Math.max(1, Math.floor(hLabels.length/8)) === 0);
  const labelIdxs = hLabels.reduce((acc, _, i) => { if (i % Math.max(1, Math.floor(hLabels.length/8)) === 0) acc.push(i); return acc; }, []);

  const rainBars = hRain.map((r, i) => {
    const bh = rainH(r);
    const bx = xp(i) - xStep * 0.35;
    const bw = xStep * 0.7;
    return `<rect x="${bx.toFixed(1)}" y="${(padT+H-bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="rgba(79,195,247,0.15)" rx="2"/>`;
  }).join('');

  const dots = hTemps.map((t, i) =>
    `<circle cx="${xp(i).toFixed(1)}" cy="${yp(t).toFixed(1)}" r="3" fill="var(--accent)" opacity="0.7"/>`
  ).join('');

  const tempLabels = hTemps.map((t, i) => {
    if (!labelIdxs.includes(i)) return '';
    return `<text x="${xp(i).toFixed(1)}" y="${(yp(t)-8).toFixed(1)}" text-anchor="middle" fill="#7fb8d8" font-size="11">${dispTemp(t)}</text>`;
  }).join('');

  const xLabels = labelIdxs.map((i, j) =>
    `<text x="${xp(i).toFixed(1)}" y="${(padT+H+20).toFixed(1)}" text-anchor="middle" fill="#4a7a9b" font-size="10">${hLabels[i]}</text>`
  ).join('');

  const svgChart = `<svg viewBox="0 0 ${svgW} ${svgH}" xmlns="http://www.w3.org/2000/svg" style="overflow:visible">
    <defs>
      <linearGradient id="tg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#4fc3f7" stop-opacity="0.25"/>
        <stop offset="100%" stop-color="#4fc3f7" stop-opacity="0.02"/>
      </linearGradient>
    </defs>
    ${rainBars}
    <path d="${linePts}${areaClose}" fill="url(#tg)" stroke="none"/>
    <path d="${linePts}" fill="none" stroke="#4fc3f7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    ${dots}
    ${tempLabels}
    ${xLabels}
  </svg>`;

  panel.innerHTML = `
    <div class="detail-header">
      <div class="detail-day-name">${getFullDayName(dateStr, dayIdx)} ${getIcon(daily.weather_code[dayIdx])}</div>
      <div class="detail-summary">
        <div class="dsum"><div class="dsum-val">${dispTemp(daily.temperature_2m_max[dayIdx])}</div><div class="dsum-label">High</div></div>
        <div class="dsum"><div class="dsum-val">${dispTemp(daily.temperature_2m_min[dayIdx])}</div><div class="dsum-label">Low</div></div>
        <div class="dsum"><div class="dsum-val">${daily.precipitation_probability_max[dayIdx]||0}%</div><div class="dsum-label">Rain</div></div>
        <div class="dsum"><div class="dsum-val">${(daily.precipitation_sum[dayIdx]||0).toFixed(1)}mm</div><div class="dsum-label">Precip</div></div>
        <div class="dsum"><div class="dsum-val">${(daily.uv_index_max[dayIdx]||0).toFixed(1)}</div><div class="dsum-label">UV</div></div>
      </div>
    </div>
    <div style="font-size:0.72rem;color:var(--text-dim);margin-bottom:8px;text-transform:uppercase;letter-spacing:0.07em">Hourly Temperature · Rain Probability</div>
    <div class="chart-wrap">${svgChart}</div>
  `;
}

function showStatus(type, msg) {
  const s = document.getElementById('status');
  s.style.display = 'block';
  s.className = 'status' + (type === 'error' ? ' error' : '');
  s.innerHTML = type === 'loading'
    ? `<div class="spinner"></div>${msg}`
    : msg;
}

function hideStatus() { document.getElementById('status').style.display = 'none'; }

function hideResults() {
  document.getElementById('currentHero').style.display = 'none';
  document.getElementById('condBars').style.display = 'none';
  document.getElementById('sunBar').style.display = 'none';
  document.getElementById('forecastSection').style.display = 'none';
  document.getElementById('extrasGrid').style.display = 'none';
}

// Auto-load Bengaluru on start
loadCity('Bengaluru');
