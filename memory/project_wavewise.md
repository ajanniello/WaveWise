---
name: WaveWise Project
description: AI-powered beach and surf safety assistant — Next.js web app built for INFO 693 Human-AI Interaction course
type: project
---

WaveWise is a Next.js 16 + TypeScript + Tailwind web app for beach/surf safety.

**Why:** Built for INFO 693 Human-AI Interaction course (Spring 2025). Based on a design proposal using Claude as the LLM instead of GPT-4.

**Stack:**
- Claude claude-sonnet-4-6 via Anthropic SDK with tool use (`/api/chat`)
- Open-Meteo Marine API (free, no key) for wave/swell data
- OpenWeatherMap API (keyed) for UV, wind, weather
- NOAA CO-OPS API (free) for tide predictions
- Nominatim (OpenStreetMap) for geocoding beach names

**Key files:**
- `src/app/api/chat/route.ts` — Claude agentic loop with `get_beach_conditions` tool
- `src/lib/conditions.ts` — orchestrates all data fetching
- `src/lib/safety.ts` — rule-based USLA/NWS classification (safety + surf quality ratings)
- `src/components/ChatInterface.tsx` — main chat UI
- `src/components/ConditionsCard.tsx` — conditions display widget
- `.env.local` — needs ANTHROPIC_API_KEY and OPENWEATHERMAP_API_KEY

**How to apply:** When working on this project, understand it's an academic demo that also needs to be functionally correct for real beach safety.
