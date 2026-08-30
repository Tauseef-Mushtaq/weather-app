import { useState, useCallback } from 'react'
import SearchBar from './components/SearchBar.jsx'
import WeatherCard from './components/WeatherCard.jsx'
import Loader from './components/Loader.jsx'
import ErrorMessage from './components/ErrorMessage.jsx'
import { getWeatherByCity, WeatherApiError } from './services/weatherApi.js'

export default function App() {
  // weather: normalized weather object | null (nothing searched yet)
  const [weather, setWeather] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [lastQuery, setLastQuery] = useState('')

  const handleSearch = useCallback(async (city) => {
    setIsLoading(true)
    setError(null)
    setLastQuery(city)

    try {
      const result = await getWeatherByCity(city)
      setWeather(result)
    } catch (err) {
      setWeather(null)
      if (err instanceof WeatherApiError) {
        setError(err.message)
      } else {
        setError('Something unexpected went wrong. Please try again.')
      }
    } finally {
      setIsLoading(false)
    }
  }, [])

  return (
    <div className="app">
      <div className="app__container">
        <header className="app__header">
          <h1>🌦️ Weather App</h1>
          <p>Search any city for real-time weather conditions</p>
        </header>

        <SearchBar onSearch={handleSearch} isLoading={isLoading} />

        <main className="app__content">
          {isLoading && <Loader />}
          {!isLoading && error && <ErrorMessage message={error} />}
          {!isLoading && !error && weather && <WeatherCard weather={weather} />}
          {!isLoading && !error && !weather && (
            <p className="app__hint">Try searching for a city like "London" or "New York" to get started.</p>
          )}
        </main>

        <footer className="app__footer">
          <p>Data from Open-Meteo{lastQuery && !isLoading ? '' : ''}</p>
        </footer>
      </div>
    </div>
  )
}
