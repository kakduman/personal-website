// How each category's values are shown to players.

const MIN = 60, H = 3600, D = 86400, Y = 31557600;
const LIGHT_YEAR_KM = 9.4607e12;

const WORDS = [[1e30, 'nonillion'], [1e27, 'octillion'], [1e24, 'septillion'], [1e21, 'sextillion'], [1e18, 'quintillion'],
  [1e15, 'quadrillion'], [1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']];

// 3 significant figures, big numbers in words ("4.39 billion"), commas for thousands.
function num(v) {
  const a = Math.abs(v);
  for (const [n, w] of WORDS) if (a >= n) return `${+(v / n).toPrecision(3)} ${w}`;
  if (a >= 1000) return Math.round(v).toLocaleString('en-US');
  if (a >= 100) return String(Math.round(v));
  if (a === 0) return '0';
  return String(+v.toPrecision(3));
}
const plural = (v, one, many) => `${num(v)} ${Math.abs(v) === 1 ? one : many}`;

function metres(v) {
  if (v < 1e-9) return `${num(v * 1e15)} femtometres`;
  if (v < 1e-6) return `${num(v * 1e9)} nm`;
  if (v < 1e-3) return `${num(v * 1e6)} µm`;
  if (v < 0.01) return `${num(v * 1000)} mm`;
  if (v < 1) return `${num(v * 100)} cm`;
  if (v < 10000) return `${num(v)} m`;
  if (v < LIGHT_YEAR_KM * 1000) return `${num(v / 1000)} km`;
  return lightYears(v / 1000 / LIGHT_YEAR_KM);
}
function lightYears(ly) { return ly < 1 ? `${num(ly * 365.25)} light-days` : plural(ly, 'light-year', 'light-years'); }

export function formatValue(fmt, v) {
  const [kind, unit] = fmt.split(':');
  switch (kind) {
    case 'kg':
      if (v < 0.001) return `${num(v * 1e6)} mg`;
      if (v < 1) return `${num(v * 1000)} g`;
      if (v < 1000) return `${num(v)} kg`;
      return `${num(v / 1000)} tonnes`;
    case 'm': return metres(v);
    case 'km': return v < 1 ? `${num(v * 1000)} m` : `${num(v)} km`;
    case 'kmspace': return v < LIGHT_YEAR_KM ? `${num(v)} km` : lightYears(v / LIGHT_YEAR_KM);
    case 'kmh': return v < 1 ? `${num(v * 1000)} m/h` : `${num(v)} km/h`;
    case 'years':
      if (v < 0.05) return plural(Math.round(v * 365), 'day', 'days');
      if (v < 1) return `${num(v * 52)} weeks`;
      return `${num(v)} years`;
    case 'age': return `age ${v}`;
    case 'count': {
      const [one, many] = { people: ['person', 'people'], pieces: ['piece', 'pieces'], words: ['word', 'words'],
        episodes: ['episode', 'episodes'], seats: ['seat', 'seats'] }[unit] ?? ['', ''];
      return unit ? plural(v, one, many) : num(v);
    }
    case 'year': return v < 0 ? `${-v} BC` : String(v);
    case 'seconds':
      if (v < 0.1) return `${num(v * 1000)} ms`;
      if (v < 100) return `${num(v)} s`;
      if (v < 2 * H) return `${num(v / MIN)} min`;
      if (v < 2 * D) return `${num(v / H)} hours`;
      if (v < Y) return `${num(v / D)} days`;
      return `${num(v / Y)} years`;
    case 'minutes': return `${v} min`;
    case 'celsius': return `${num(v)} °C`;
    case 'km2': return v < 0.1 ? `${num(v * 1e6)} m²` : `${num(v)} km²`;
    case 'deg': return `${Math.abs(v).toFixed(1)}° ${v >= 0 ? 'N' : 'S'}`;
    case 'masl': return v < 0 ? `${num(-v)} m below sea level` : `${num(v)} m`;
    case 'kcal': return plural(v, 'calorie', 'calories');
    case 'mg': return `${num(v)} mg`;
    case 'g': return `${num(v)} g`;
    case 'gcm3': return `${num(v)} g/cm³`;
    case 'litres':
      if (v < 1) return `${num(v * 1000)} ml`;
      return plural(v, 'litre', 'litres');
    case 'usd':
      if (v < 1000 && !Number.isInteger(v)) return `$${v.toFixed(2)}`;
      return `$${num(v)}`;
  }
  return String(v);
}
