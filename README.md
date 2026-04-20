# WaveWise

AI Chatbot for ocean conditions, surf details, and safety data.

An AI-powered beach and surf safety assistant built with Next.js and Claude. Ask natural language questions about any beach — WaveWise pulls real-time wave, wind, tide, and weather data to give you personalized safety and surf quality recommendations.

## Setup

1. Copy `.env.local.example` to `.env.local` and add your API keys:
   ```
   ANTHROPIC_API_KEY=your_key
   OPENWEATHERMAP_API_KEY=your_key
   ```

2. Install dependencies and run:
   ```bash
   npm install
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) to use the app.

## Data Sources

- **Open-Meteo Marine API** — wave height, swell, period (free, no key required)
- **OpenWeatherMap** — wind, UV index, air temperature
- **NOAA CO-OPS** — tide predictions
- **Nominatim** — beach geocoding

## Tech Stack

- Next.js 16 + TypeScript + Tailwind CSS
- Anthropic Claude claude-sonnet-4-6 with tool use
- Rule-based safety classification (USLA/NWS standards)
