/**
 * Pure presentational component. Renders whatever weather
 * object it's given — no fetching, no state, fully reusable/testable.
 */
export default function WeatherCard({ weather }) {
  const { city, region, country, temperature, feelsLike, condition, icon, humidity, windSpeed } = weather

  return (
    <div className="weather-card">
      <div className="weather-card__header">
        <div>
          <h2>{city}</h2>
          <p className="weather-card__location">
            {[region, country].filter(Boolean).join(', ')}
          </p>
        </div>
        <span className="weather-card__icon" role="img" aria-label={condition}>
          {icon}
        </span>
      </div>

      <div className="weather-card__temp">
        <span className="weather-card__temp-value">{temperature}°C</span>
        <span className="weather-card__condition">{condition}</span>
      </div>
      <p className="weather-card__feels-like">Feels like {feelsLike}°C</p>

      <div className="weather-card__stats">
        <div className="stat">
          <span className="stat__label">Humidity</span>
          <span className="stat__value">{humidity}%</span>
        </div>
        <div className="stat">
          <span className="stat__label">Wind Speed</span>
          <span className="stat__value">{windSpeed} km/h</span>
        </div>
      </div>
    </div>
  )
}
