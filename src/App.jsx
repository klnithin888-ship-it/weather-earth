import React, { useState, useRef, useEffect } from 'react';
import { Viewer, Entity, CameraFlyTo } from 'resium';
import { Cartesian3, Color, Ion, createWorldTerrainAsync } from 'cesium';
import axios from 'axios';
import { Search, Thermometer, Droplets, Cloud } from 'lucide-react';

// Your Working Cesium Token
Ion.defaultAccessToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiI0ODhmNDdhYS1kY2U3LTQyNWUtYjViMy1hMzkyNjllYjY2YmUiLCJpZCI6NDE5NTg0LCJpYXQiOjE3NzY0MzcwNzJ9.hXrdSG8WfaNm0Hq24bMsG2T8MF5CpT1-SuKE_YJGXfk";

function App() {
  const [city, setCity] = useState('');
  const [weather, setWeather] = useState(null);
  const [coords, setCoords] = useState(null);
  const [isRotating, setIsRotating] = useState(true);
  const viewerRef = useRef(null);

  // --- 1. AUTO-ROTATION LOGIC ---
  useEffect(() => {
    if (viewerRef.current && viewerRef.current.cesiumElement) {
      const viewer = viewerRef.current.cesiumElement;
      const onTick = () => {
        if (isRotating) {
          viewer.scene.camera.rotate(Cartesian3.UNIT_Z, 0.001);
        }
      };
      viewer.clock.onTick.addEventListener(onTick);
      return () => viewer.clock.onTick.removeEventListener(onTick);
    }
  }, [isRotating]);

  // --- 2. FETCH WEATHER & ZOOM LOGIC ---
  const fetchWeather = async () => {
    const weatherKey = "0636f1c4198e7ab48e6f37d04eb14094";
    setIsRotating(false); // Stop rotation when searching

    try {
      // Get Coordinates
      const geo = await axios.get(`https://api.openweathermap.org/geo/1.0/direct?q=${city}&limit=1&appid=${weatherKey}`);
      if (geo.data.length === 0) return alert("City not found!");
      
      const { lat, lon } = geo.data[0];

      // Get Weather
      const res = await axios.get(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${weatherKey}`);
      
      setWeather(res.data);
      // timestamp: Date.now() forces the CameraFlyTo to trigger every time
      setCoords({ lat, lon, timestamp: Date.now() }); 
    } catch (err) {
      alert("Error fetching data. OpenWeather key might still be activating.");
    }
  };

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', background: 'black' }}>
      
      <Viewer 
        full 
        ref={viewerRef} 
        timeline={false} 
        animation={false}
        geocoder={false} // Removes the top-right search bar
        baseLayerPicker={true}
      >
        {coords && (
          <>
            {/* The key={coords.timestamp} is what makes it zoom every time */}
            <CameraFlyTo 
              key={coords.timestamp}
              destination={Cartesian3.fromDegrees(coords.lon, coords.lat, 25000)} 
              duration={3} 
            />
            <Entity 
              position={Cartesian3.fromDegrees(coords.lon, coords.lat)} 
              point={{ pixelSize: 12, color: Color.RED }} 
            />
          </>
        )}
      </Viewer>

      {/* --- SEARCH UI --- */}
      <div style={{ position: 'absolute', top: '20px', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '10px', background: 'rgba(255,255,255,0.2)', padding: '10px', borderRadius: '15px', backdropFilter: 'blur(10px)', zIndex: 1000 }}>
        <input 
          type="text" 
          placeholder="Enter city (e.g. Bangalore)..." 
          value={city} 
          onChange={(e) => setCity(e.target.value)}
          style={{ padding: '10px', borderRadius: '8px', border: 'none', width: '250px', outline: 'none' }}
        />
        <button onClick={fetchWeather} style={{ background: '#007AFF', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer' }}>
          <Search size={20} />
        </button>
      </div>

      {/* --- WEATHER CARD --- */}
      {weather && (
        <div style={{ position: 'absolute', bottom: '40px', left: '40px', background: 'rgba(0,0,0,0.7)', color: 'white', padding: '20px', borderRadius: '20px', backdropFilter: 'blur(15px)', zIndex: 1000, border: '1px solid rgba(255,255,255,0.1)' }}>
          <h2 style={{ margin: '0 0 10px 0' }}>{weather.name}</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <p style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: 0, fontSize: '1.2rem' }}>
              <Thermometer size={20} color="#ff4500" /> {Math.round(weather.main.temp)}°C
            </p>
            <p style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
              <Droplets size={20} color="#00bfff" /> {weather.main.humidity}% Humidity
            </p>
            <p style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
              <Cloud size={20} color="#ccc" /> {weather.weather[0].description}
            </p>
          </div>
          <button 
            onClick={() => setIsRotating(true)} 
            style={{ marginTop: '15px', background: 'transparent', color: '#aaa', border: '1px solid #555', padding: '5px 10px', borderRadius: '5px', cursor: 'pointer', fontSize: '0.8rem' }}
          >
            Resume Rotation
          </button>
        </div>
      )}
    </div>
  );
}

export default App;