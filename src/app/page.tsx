'use client'
import { useState } from 'react'

// Define types for OpenWeatherMap current weather data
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

// Define types for forecast data
interface ForecastItem {
  dt: number;
  main: {
    temp: number;
    temp_min: number;
    temp_max: number;
    humidity: number;
  };
  weather: Array<{
    main: string;
    description: string;
    icon: string;
  }>;
  dt_txt: string;
}

interface ForecastData {
  list: ForecastItem[];
  city: {
    name: string;
    country: string;
  };
}

interface DailyForecast {
  date: string;
  temp_min: number;
  temp_max: number;
  weather: {
    main: string;
    description: string;
    icon: string;
  };
  humidity: number;
}

export default function Home() {
  const [cityName, setCityName] = useState('')
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null)
  const [forecastData, setForecastData] = useState<DailyForecast[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCityName(e.target.value)
  }

  // Function to process forecast data and get daily forecasts
  const processForecastData = (data: ForecastData): DailyForecast[] => {
    const dailyData: { [key: string]: ForecastItem[] } = {}
    
    // Group forecast items by date
    data.list.forEach((item) => {
      const date = item.dt_txt.split(' ')[0] // Get date part (YYYY-MM-DD)
      if (!dailyData[date]) {
        dailyData[date] = []
      }
      dailyData[date].push(item)
    })

    // Convert to daily forecasts (skip today, get next 3 days)
    const dates = Object.keys(dailyData).sort()
    const next3Days = dates.slice(1, 4) // Skip today, get next 3 days

    return next3Days.map((date) => {
      const dayItems = dailyData[date]
      const temps = dayItems.map(item => item.main.temp)
      const temp_min = Math.min(...dayItems.map(item => item.main.temp_min))
      const temp_max = Math.max(...dayItems.map(item => item.main.temp_max))
      
      // Get the weather condition from midday forecast (around 12:00)
      const middayItem = dayItems.find(item => item.dt_txt.includes('12:00')) || dayItems[0]
      
      return {
        date,
        temp_min,
        temp_max,
        weather: middayItem.weather[0],
        humidity: Math.round(dayItems.reduce((sum, item) => sum + item.main.humidity, 0) / dayItems.length)
      }
    })
  }

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString)
    const options: Intl.DateTimeFormatOptions = { 
      weekday: 'long', 
      month: 'short', 
      day: 'numeric' 
    }
    return date.toLocaleDateString('en-US', options)
  }

  const handleSearch = async () => {
    if (cityName.trim()) {
      console.log('Searching for:', cityName)
      
      setLoading(true)
      setError('')
      setWeatherData(null)
      setForecastData([])

      try {
        const API_KEY = process.env.NEXT_PUBLIC_WEATHER_API_KEY

        if (!API_KEY) {
          throw new Error('API key not found. Did you set NEXT_PUBLIC_WEATHER_API_KEY in .env.local?')
        }

        // Fetch current weather
        const currentWeatherResponse = await fetch(
          `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
            cityName.trim()
          )}&appid=${API_KEY}&units=metric`
        )

        if (!currentWeatherResponse.ok) {
          const errorData = await currentWeatherResponse.json()
          throw new Error(errorData.message || 'City not found')
        }

        const currentWeatherData = await currentWeatherResponse.json()
        setWeatherData(currentWeatherData)

        // Fetch 5-day forecast
        const forecastResponse = await fetch(
          `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(
            cityName.trim()
          )}&appid=${API_KEY}&units=metric`
        )

        if (!forecastResponse.ok) {
          const errorData = await forecastResponse.json()
          throw new Error(errorData.message || 'Failed to fetch forecast data')
        }

        const forecastResponseData = await forecastResponse.json()
        const processedForecast = processForecastData(forecastResponseData)
        setForecastData(processedForecast)
        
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

      {/* 3-Day Forecast */}
      {forecastData.length > 0 && (
        <div className="forecast-container">
          <h3 className="forecast-title">📅 3-Day Forecast</h3>
          <div className="forecast-grid">
            {forecastData.map((day, index) => (
              <div key={day.date} className="forecast-item">
                <div className="forecast-date">
                  {formatDate(day.date)}
                </div>
                <div className="forecast-icon">
                  <img 
                    src={`https://openweathermap.org/img/wn/${day.weather.icon}@2x.png`}
                    alt={day.weather.description}
                    style={{ width: '48px', height: '48px' }}
                  />
                </div>
                <div className="forecast-temps">
                  <span className="temp-high">{Math.round(day.temp_max)}°</span>
                  <span className="temp-low">{Math.round(day.temp_min)}°</span>
                </div>
                <div className="forecast-condition">
                  {day.weather.description}
                </div>
                <div className="forecast-humidity">
                  💧 {day.humidity}%
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}