'use client'
import { useState } from 'react'

// Define types for OpenWeatherMap data
interface WeatherData {
  name: string;
  sys: {
    country: string;
  };
  main: {
    temp: number;
    feels_like: number;
    humidity: number;
    pressure: number;
  };
  weather: Array<{
    main: string;
    description: string;
    icon: string;
  }>;
  wind: {
    speed: number;
    deg: number;
  };
}

export default function Home() {
  const [cityName, setCityName] = useState('')
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCityName(e.target.value)
  }

  const handleSearch = async () => {
  if (cityName.trim()) {
    console.log('Searching for:', cityName)
    
    setLoading(true)
    setError('')
    setWeatherData(null)

    try {
      // Pull from env variable (client safe since prefixed with NEXT_PUBLIC_)
      const API_KEY = process.env.NEXT_PUBLIC_WEATHER_API_KEY

      if (!API_KEY) {
        throw new Error('API key not found. Did you set NEXT_PUBLIC_WEATHER_API_KEY in .env.local?')
      }

      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
          cityName.trim()
        )}&appid=${API_KEY}&units=metric`
      )

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'City not found')
      }

      const data = await response.json()
      setWeatherData(data)
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch weather data')
    } finally {
      setLoading(false)
    }
  }
}


  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  return (
    <div style={{ padding: '2rem', textAlign: 'center' }}>
      <h1 style={{
        fontSize: '3rem',
        fontWeight: 'bold',
        color: 'yellow',
        marginBottom: '1rem'
      }}>
        WeatherLens🌦️
      </h1>
      <p style={{ fontSize: '1.2rem', color: '#16ce16ff' }}>
        Your personal weather dashboard ☀️
      </p>
      
      <br />
      <p style={{ fontSize: '1rem', color: 'white'}}>
        WeatherLens provides you with precise weather forecasts, real-time atmospheric 
        conditions, and comprehensive meteorological data for locations around the globe.
      </p>
      
      <input
        type="text"
        value={cityName}
        onChange={handleInputChange}
        onKeyPress={handleKeyPress}
        placeholder="Enter city name..."
        className="city-input"
      />
      
      <button 
        onClick={handleSearch}
        className={`search-button ${loading ? 'loading' : ''}`}
        disabled={!cityName.trim() || loading}
      >
        {loading ? '' : '🔍 Search'}
      </button>

      {/* Weather Data Display */}
      {error && (
        <div className="weather-error">
          <p>❌ {error}</p>
          <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>
            Please check the city name and try again.
          </p>
        </div>
      )}

      {weatherData && (
        <div className="weather-container">
          <div className="weather-header">
            <h2>📍 {weatherData.name}, {weatherData.sys.country}</h2>
          </div>
          
          <div className="weather-main">
            <div className="temperature">
              <span className="temp-value">{Math.round(weatherData.main.temp)}°C</span>
              <span className="temp-fahrenheit">({Math.round(weatherData.main.temp * 9/5 + 32)}°F)</span>
            </div>
            <div className="condition">
              <img 
                src={`https://openweathermap.org/img/wn/${weatherData.weather[0].icon}@2x.png`}
                alt={weatherData.weather[0].description}
                style={{ width: '64px', height: '64px' }}
              />
              <p>{weatherData.weather[0].description}</p>
            </div>
          </div>

          <div className="weather-details">
            <div className="detail-item">
              <span className="detail-label">Feels like:</span>
              <span className="detail-value">
                {Math.round(weatherData.main.feels_like)}°C ({Math.round(weatherData.main.feels_like * 9/5 + 32)}°F)
              </span>
            </div>
            
            <div className="detail-item">
              <span className="detail-label">Humidity:</span>
              <span className="detail-value">{weatherData.main.humidity}%</span>
            </div>
            
            <div className="detail-item">
              <span className="detail-label">Wind:</span>
              <span className="detail-value">
                {Math.round(weatherData.wind.speed * 3.6)} km/h
              </span>
            </div>
            
            <div className="detail-item">
              <span className="detail-label">Pressure:</span>
              <span className="detail-value">{weatherData.main.pressure} hPa</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}