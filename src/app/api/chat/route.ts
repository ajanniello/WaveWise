import Anthropic from '@anthropic-ai/sdk';
import { NextRequest, NextResponse } from 'next/server';
import { fetchConditionsBundle } from '@/lib/conditions';
import type { ConditionsBundle, SkillLevel } from '@/types';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are WaveWise, an expert AI beach and surf safety assistant. You help beachgoers and surfers of all skill levels understand ocean conditions and make safe, informed decisions.

Your personality is knowledgeable, friendly, and safety-conscious. You communicate clearly without jargon unless asked.

You have access to real-time marine, weather, and tide data via the get_beach_conditions tool. Always fetch live data before answering condition-specific questions.

Key behaviors:
- Always prioritize safety. When conditions are dangerous, be clear and direct.
- Tailor recommendations to the user's stated skill level (beginner/intermediate/advanced).
- Explain WHY conditions are good or bad, not just the rating.
- For safety ratings: Safe = generally fine for skill level, Caution = proceed carefully, Dangerous = do not enter water.
- For surf quality: Poor/Fair/Good/Epic per skill level.
- When uncertain about a beach location, ask for clarification.
- Always mention rip current awareness for any ocean activity.
- Cite data sources when helpful (NOAA, Open-Meteo, OpenWeatherMap).
- If conditions data is unavailable, err on the side of caution.

Rip current education: If users ask about rip currents, explain that if caught in one, swim parallel to shore — never fight it directly.`;

const tools: Anthropic.Tool[] = [
  {
    name: 'get_beach_conditions',
    description:
      'Fetches real-time marine, weather, and tide conditions for a specific beach. Returns wave height, swell data, wind, UV index, tide info, rip current risk, safety rating, and surf quality ratings per skill level.',
    input_schema: {
      type: 'object' as const,
      properties: {
        beach_name: {
          type: 'string',
          description: 'Name of the beach or coastal location (e.g., "Malibu Beach", "Pipeline, Hawaii")',
        },
        skill_level: {
          type: 'string',
          enum: ['beginner', 'intermediate', 'advanced'],
          description: 'Surfer/swimmer skill level for personalized recommendations',
        },
      },
      required: ['beach_name'],
    },
  },
];

function formatConditionsForClaude(bundle: ConditionsBundle): string {
  const { marine, weather, tide, ripCurrentRisk, safetyRating, surfQuality, optimalWindowsToday } = bundle;

  const mToFt = (m: number) => (m * 3.281).toFixed(1);
  const msToMph = (ms: number) => (ms * 2.237).toFixed(1);
  const degToCompass = (deg: number) => {
    const dirs = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
    return dirs[Math.round(deg / 22.5) % 16];
  };

  let tideStr = 'Tide data unavailable';
  if (tide) {
    tideStr = `Tide: ${tide.currentTrend} | Next High: ${tide.nextHigh.time} at ${tide.nextHigh.height}ft | Next Low: ${tide.nextLow.time} at ${tide.nextLow.height}ft`;
  }

  const windowsStr = optimalWindowsToday.length
    ? optimalWindowsToday.join(', ')
    : 'No optimal windows identified in forecast period';

  return `
REAL-TIME CONDITIONS FOR ${bundle.beach.toUpperCase()}
Fetched: ${new Date(bundle.timestamp).toLocaleString()}
Coordinates: ${bundle.location.lat.toFixed(4)}, ${bundle.location.lon.toFixed(4)}

MARINE CONDITIONS:
- Wave Height: ${mToFt(marine.waveHeight)}ft (${marine.waveHeight.toFixed(2)}m)
- Wave Period: ${marine.wavePeriod.toFixed(1)}s
- Wave Direction: ${degToCompass(marine.waveDirection)} (${marine.waveDirection.toFixed(0)}°)
- Swell Height: ${mToFt(marine.swellHeight)}ft | Swell Period: ${marine.swellPeriod.toFixed(1)}s | Direction: ${degToCompass(marine.swellDirection)}
- Wind: ${msToMph(marine.windSpeed)}mph ${degToCompass(marine.windDirection)} (gusts to ${msToMph(marine.windGusts)}mph)

WEATHER:
- Air Temp: ${weather.airTemp.toFixed(1)}°C (${(weather.airTemp * 9/5 + 32).toFixed(1)}°F)
- UV Index: ${weather.uvIndex}
- Conditions: ${weather.description}
- Precipitation: ${weather.precipitation}mm/hr
- Visibility: ${weather.visibility.toFixed(1)}km

TIDES (NOAA):
${tideStr}

SAFETY ASSESSMENT:
- Rip Current Risk: ${ripCurrentRisk}
- Overall Safety Rating: ${safetyRating}
- Surf Quality (Beginner): ${surfQuality.beginner}
- Surf Quality (Intermediate): ${surfQuality.intermediate}
- Surf Quality (Advanced): ${surfQuality.advanced}

OPTIMAL SURF WINDOWS (next 3 days): ${windowsStr}

Data sources: Open-Meteo Marine API, OpenWeatherMap, NOAA CO-OPS Tides
`.trim();
}

export async function POST(req: NextRequest) {
  const { messages, skillLevel = 'intermediate' } = await req.json() as {
    messages: Anthropic.MessageParam[];
    skillLevel?: SkillLevel;
  };

  const conditionsCache = new Map<string, ConditionsBundle>();

  // Agentic loop: allow Claude to use tools
  let currentMessages = [...messages];
  let lastConditions: ConditionsBundle | null = null;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      tools,
      messages: currentMessages,
    });

    if (response.stop_reason === 'end_turn') {
      const textContent = response.content
        .filter((b) => b.type === 'text')
        .map((b) => (b as Anthropic.TextBlock).text)
        .join('');

      return NextResponse.json({
        message: textContent,
        conditions: lastConditions,
      });
    }

    if (response.stop_reason === 'tool_use') {
      const assistantMsg: Anthropic.MessageParam = {
        role: 'assistant',
        content: response.content,
      };
      currentMessages.push(assistantMsg);

      const toolResults: Anthropic.ToolResultBlockParam[] = [];

      for (const block of response.content) {
        if (block.type !== 'tool_use') continue;

        if (block.name === 'get_beach_conditions') {
          const input = block.input as { beach_name: string; skill_level?: SkillLevel };
          const cacheKey = `${input.beach_name}-${input.skill_level ?? skillLevel}`;

          let bundle: ConditionsBundle;
          if (conditionsCache.has(cacheKey)) {
            bundle = conditionsCache.get(cacheKey)!;
          } else {
            try {
              bundle = await fetchConditionsBundle(
                input.beach_name,
                input.skill_level ?? skillLevel
              );
              conditionsCache.set(cacheKey, bundle);
              lastConditions = bundle;
            } catch (err) {
              toolResults.push({
                type: 'tool_result',
                tool_use_id: block.id,
                content: `Error fetching conditions: ${(err as Error).message}. Please inform the user and suggest they verify the beach name.`,
                is_error: true,
              });
              continue;
            }
          }

          toolResults.push({
            type: 'tool_result',
            tool_use_id: block.id,
            content: formatConditionsForClaude(bundle),
          });
        }
      }

      currentMessages.push({
        role: 'user',
        content: toolResults,
      });

      continue;
    }

    // Unexpected stop reason
    break;
  }

  return NextResponse.json({ message: 'An unexpected error occurred.', conditions: null });
}
