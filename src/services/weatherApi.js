// weatherApi.js
// This app uses Open-Meteo (https://open-meteo.com) because it is free,
// requires NO API key/signup, and has generous rate limits — ideal for
// a student project that needs to "just work" after cloning.
//
// If you prefer OpenWeatherMap instead, see the README for a drop-in
// alternative implementation.

const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'

// WMO Weather interpretation codes -> human-readable condition + emoji icon
// https://open-meteo.com/en/docs#weathervariables
const WEATHER_CODE_MAP = {
  0: { condition: 'Clear sky', icon: '☀️' },
  1: { condition: 'Mainly clear', icon: '🌤️' },
  2: { condition: 'Partly cloudy', icon: '⛅' },
  3: { condition: 'Overcast', icon: '☁️' },
  45: { condition: 'Fog', icon: '🌫️' },
  48: { condition: 'Depositing rime fog', icon: '🌫️' },
  51: { condition: 'Light drizzle', icon: '🌦️' },
  53: { condition: 'Moderate drizzle', icon: '🌦️' },
  55: { condition: 'Dense drizzle', icon: '🌦️' },
  56: { condition: 'Light freezing drizzle', icon: '🌧️' },
  57: { condition: 'Dense freezing drizzle', icon: '🌧️' },
  61: { condition: 'Slight rain', icon: '🌧️' },
  63: { condition: 'Moderate rain', icon: '🌧️' },
  65: { condition: 'Heavy rain', icon: '🌧️' },
  66: { condition: 'Light freezing rain', icon: '🌧️' },
  67: { condition: 'Heavy freezing rain', icon: '🌧️' },
  71: { condition: 'Slight snow fall', icon: '🌨️' },
  73: { condition: 'Moderate snow fall', icon: '🌨️' },
  75: { condition: 'Heavy snow fall', icon: '❄️' },
  77: { condition: 'Snow grains', icon: '❄️' },
  80: { condition: 'Slight rain showers', icon: '🌦️' },
  81: { condition: 'Moderate rain showers', icon: '🌦️' },
  82: { condition: 'Violent rain showers', icon: '⛈️' },
  85: { condition: 'Slight snow showers', icon: '🌨️' },
  86: { condition: 'Heavy snow showers', icon: '🌨️' },
  95: { condition: 'Thunderstorm', icon: '⛈️' },
  96: { condition: 'Thunderstorm with slight hail', icon: '⛈️' },
  99: { condition: 'Thunderstorm with heavy hail', icon: '⛈️' },
}

export function describeWeatherCode(code) {
  return WEATHER_CODE_MAP[code] || { condition: 'Unknown', icon: '🌡️' }
}

/**
 * Custom error class so the UI layer can distinguish
 * "city not found" from generic network failures.
 */
export class WeatherApiError extends Error {
  constructor(message, type = 'generic') {
    super(message)
    this.name = 'WeatherApiError'
    this.type = type // 'not_found' | 'network' | 'generic'
  }
}

/**
 * Normalizes a string for comparison: lowercase, trimmed, diacritics stripped
 * (so "Sao Paulo" can be compared fairly against "São Paulo").
 */
function normalizeForCompare(str) {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

// How much of the matched place name the query must cover to be considered
// a real match, when it's only a prefix rather than an exact match.
// This stops the Open-Meteo geocoder's fuzzy prefix search from silently
// resolving a half-typed/incorrect word (e.g. "charchi") to an unrelated
// real place that merely starts with the same letters (e.g. "Charchigné").
const MIN_PREFIX_COVERAGE = 0.85

function isReasonableMatch(query, matchedName) {
  const q = normalizeForCompare(query)
  const m = normalizeForCompare(matchedName)

  if (q === m) return true
  if (m.startsWith(q)) {
    return q.length / m.length >= MIN_PREFIX_COVERAGE
  }
  return false
}

/**
 * Looks up a city name and returns its coordinates + display name.
 */
async function geocodeCity(cityName) {
  // Ask for a few candidates instead of just 1, so we can check whether
  // any of them is actually a reasonable match for what was typed.
  const url = `${GEOCODE_URL}?name=${encodeURIComponent(cityName)}&count=5&language=en&format=json`

  let response
  try {
    response = await fetch(url)
  } catch (err) {
    throw new WeatherApiError('Could not reach the weather service. Check your internet connection.', 'network')
  }

  if (!response.ok) {
    throw new WeatherApiError('Something went wrong while looking up that city.', 'generic')
  }

  const data = await response.json()
  const candidates = data.results || []

  const place = candidates.find((c) => isReasonableMatch(cityName, c.name))

  if (!place) {
    throw new WeatherApiError(`We couldn't find a city called "${cityName}". Check the spelling and try again.`, 'not_found')
  }

  return {
    name: place.name,
    country: place.country,
    admin1: place.admin1,
    latitude: place.latitude,
    longitude: place.longitude,
  }
}

/**
 * Fetches current weather for given coordinates.
 */
async function fetchCurrentWeather(latitude, longitude) {
  const url = `${FORECAST_URL}?latitude=${latitude}&longitude=${longitude}` +
    `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,apparent_temperature` +
    `&timezone=auto`

  let response
  try {
    response = await fetch(url)
  } catch (err) {
    throw new WeatherApiError('Could not reach the weather service. Check your internet connection.', 'network')
  }

  if (!response.ok) {
    throw new WeatherApiError('Something went wrong while fetching the weather.', 'generic')
  }

  const data = await response.json()

  if (!data.current) {
    throw new WeatherApiError('Weather data is unavailable for that location right now.', 'generic')
  }

  return data.current
}

/**
 * Public function used by the UI: given a city name, returns a
 * normalized weather object ready for display.
 */
export async function getWeatherByCity(cityName) {
  const trimmed = cityName.trim()
  if (!trimmed) {
    throw new WeatherApiError('Please enter a city name.', 'validation')
  }

  const place = await geocodeCity(trimmed)
  const current = await fetchCurrentWeather(place.latitude, place.longitude)
  const { condition, icon } = describeWeatherCode(current.weather_code)

  return {
    city: place.name,
    region: place.admin1,
    country: place.country,
    temperature: Math.round(current.temperature_2m),
    feelsLike: Math.round(current.apparent_temperature),
    condition,
    icon,
    humidity: Math.round(current.relative_humidity_2m),
    windSpeed: Math.round(current.wind_speed_10m),
  }
}
