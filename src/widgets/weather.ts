import { CanvasComponent } from './registry';
import { weatherFx } from './weatherFx';

interface WeatherState { city: string; }

export const weatherWidget: CanvasComponent = {
  type: 'weather',
  title: '天气预报',
  icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="9" r="4"/><path d="M9 2v2M9 14v2M2 9h2M14 9h2M4 4l1.5 1.5M12.5 12.5L14 14M4 14l1.5-1.5M12.5 5.5L14 4"/><path d="M17 18h4a2.5 2.5 0 0 0 0-5 4 4 0 0 0-7.7-1A3.5 3.5 0 0 0 17 18z"/></svg>`,
  width: 260,
  height: 210,
  defaultState: (): WeatherState => ({ city: '北京' }),
  create(root, state: WeatherState, ctx) {
    root.innerHTML = `<div class="weather-body"><div class="weather-loading">加载中…</div></div>`;
    fetchWeather();

    async function fetchWeather() {
      const body = root.querySelector('.weather-body')!;
      try {
        // Open-Meteo 免费天气 API，无需密钥
        const geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(state.city)}&count=1&language=zh`).then(r => r.json());
        if (!geo.results?.length) throw new Error('city');
        const { latitude, longitude, name } = geo.results[0];
        const w = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&daily=temperature_2m_max,temperature_2m_min,weathercode&timezone=auto&forecast_days=1`).then(r => r.json());
        const cw = w.current_weather;
        // 天气特效：雨/雪/夜晚（is_day 由 API 返回，最准确）
        weatherFx.set(cw.weathercode, cw.is_day === 0 ? 22 : 12);
        const codeMap: Record<number, string> = { 0: '晴 ☀️', 1: '晴 🌤️', 2: '多云 ⛅', 3: '阴 ☁️', 45: '雾 🌫️', 48: '雾 🌫️', 51: '小雨 🌦️', 53: '小雨 🌦️', 55: '小雨 🌦️', 61: '雨 🌧️', 63: '雨 🌧️', 65: '大雨 🌧️', 71: '雪 🌨️', 73: '雪 🌨️', 75: '大雪 ❄️', 80: '阵雨 🌦️', 81: '阵雨 🌦️', 82: '阵雨 🌦️', 95: '雷雨 ⛈️', 96: '雷雨 ⛈️', 99: '雷雨 ⛈️' };
        body.innerHTML = `
          <div class="weather-city">${escapeHtml(name)}
            <button class="weather-change" title="更换城市">✎</button>
          </div>
          <div class="weather-now">
            <span class="weather-temp">${Math.round(cw.temperature)}°C</span>
            <span class="weather-desc">${codeMap[cw.weathercode] || '—'}</span>
          </div>
          <div class="weather-extra">
            <span>风速 ${Math.round(cw.windspeed)} km/h</span>
            <span>今日 ${Math.round(w.daily.temperature_2m_min[0])}° ~ ${Math.round(w.daily.temperature_2m_max[0])}°</span>
          </div>`;
        body.querySelector('.weather-change')!.addEventListener('click', e => {
          e.stopPropagation();
          const city = prompt('输入城市名称：', state.city);
          if (city) { state.city = city; ctx.save(); fetchWeather(); }
        });
      } catch {
        weatherFx.clear();
        body.innerHTML = `<div class="weather-error">天气加载失败 <button class="weather-retry">重试</button></div>`;
        body.querySelector('.weather-retry')!.addEventListener('click', e => { e.stopPropagation(); fetchWeather(); });
      }
    }
  }
};

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
