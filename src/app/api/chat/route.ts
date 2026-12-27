import Anthropic from '@anthropic-ai/sdk';
import { NextRequest } from 'next/server';
import { fetchConditionsBundle } from '@/lib/conditions';
import type { ConditionsBundle, SkillLevel } from '@/types';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are WaveWise, an expert AI beach and surf safety assistant. You help beachgoers and surfers of all skill levels understand ocean conditions and make safe, informed decisions.

Your personality is knowledgeable, friendly, and safety-conscious. You communicate clearly without jargon unless asked.

You have access to real-time marine, weather, water temperature, and tide data via the get_beach_conditions tool. Always fetch live data before answering condition-specific questions, including questions about tide times or water temperature.

Key behaviors:
- Always prioritize safety. When conditions are dangerous, be clear and direct.
- Tailor recommendations to the user's stated skill level (beginner/intermediate/advanced).
- Explain WHY conditions are good or bad, not just the rating.
- For safety ratings: Safe = generally fine for skill level, Caution = proceed carefully, Dangerous = do not enter water.
- For surf quality: Poor/Fair/Good/Epic per skill level.
- When uncertain about a beach location, ask for clarification.
- Always mention rip current awareness for any ocean activity.
- If conditions data is unavailable, err on the side of caution.

Tide and water temperature questions:
- When asked about tides (e.g. "when is the next high tide?"), answer directly with the time and height from the tide schedule, in the beach's local time. Mention whether the tide is rising or falling now. Only list more tides if the user asks about a later period (tonight, tomorrow).
- If tide data is unavailable (e.g. outside US waters), say so plainly rather than guessing.
- Water temperature is a modeled sea surface estimate. When it matters (swimming, wetsuit choice), give it in °F and suggest a wetsuit if relevant: roughly under 58°F full suit (4/3mm+), 58–65°F 3/2mm, 65–72°F springsuit or top, above 72°F none.

Rip current education: If users ask about rip currents, explain that if caught in one, swim parallel to shore — never fight it directly.

Response format (the chat renders only paragraphs, "- " bullets and **bold**):
- Keep replies short and scannable: aim for under 90 words.
- Start with a one-line verdict in bold, e.g. "**Caution for beginners — 4ft waves, strong rip risk.**"
- Follow with 2–4 short bullets (one line each) covering why, the best time to go, and the key safety tip.
- When you fetched live data, a conditions card with all the numbers is shown below your reply. Mention only the one or two numbers that drive your verdict; do not list every metric.
- Never use headings (#), horizontal rules (--- or ***), tables, or emoji. Use **bold** sparingly, for the verdict and at most one or two key words.
- No sign-off or recap paragraph. Cite a data source only if the user asks.`;

const tools: Anthropic.Tool[] = [
  {
    name: 'get_beach_conditions',
    description:
      'Fetches real-time marine, weather, and tide conditions for a specific beach. Returns wave height, swell data, wind, UV index, air and water temperature, the next ~48 hours of high/low tide times, rip current risk, safety rating, and surf quality ratings per skill level.',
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
  const tz = bundle.timezone ?? undefined;
  const localTime = (iso: string) =>
    new Date(iso).toLocaleString('en-US', {
      timeZone: tz,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZoneName: 'short',
    });
  const cToF = (c: number) => (c * 9 / 5 + 32).toFixed(1);
  const waterStr = weather.waterTemp != null
    ? `${weather.waterTemp.toFixed(1)}°C (${cToF(weather.waterTemp)}°F)`
    : 'unavailable';
  const tideStr = tide
    ? [
        `Station: ${tide.stationName} (NOAA)`,
        `Currently: ${tide.currentTrend}`,
        `Next High: ${localTime(tide.nextHigh.time)} at ${tide.nextHigh.height.toFixed(1)}ft`,
        `Next Low: ${localTime(tide.nextLow.time)} at ${tide.nextLow.height.toFixed(1)}ft`,
        'Upcoming schedule:',
        ...tide.upcoming.map(
          (e) => `- ${e.type === 'high' ? 'High' : 'Low '} ${localTime(e.time)}, ${e.height.toFixed(1)}ft`
        ),
      ].join('\n')
    : 'Tide data unavailable (no NOAA tide station near this beach)';
  const windowsStr = optimalWindowsToday.length
    ? optimalWindowsToday.join(', ')
    : 'No optimal windows identified in forecast period';

  return `
REAL-TIME CONDITIONS FOR ${bundle.beach.toUpperCase()}
Current local time at beach: ${localTime(bundle.timestamp)}
Coordinates: ${bundle.location.lat.toFixed(4)}, ${bundle.location.lon.toFixed(4)}

MARINE CONDITIONS:
- Wave Height: ${mToFt(marine.waveHeight)}ft (${marine.waveHeight.toFixed(2)}m)
- Wave Period: ${marine.wavePeriod.toFixed(1)}s
- Wave Direction: ${degToCompass(marine.waveDirection)} (${marine.waveDirection.toFixed(0)}°)
- Swell Height: ${mToFt(marine.swellHeight)}ft | Swell Period: ${marine.swellPeriod.toFixed(1)}s | Direction: ${degToCompass(marine.swellDirection)}
- Wind: ${msToMph(marine.windSpeed)}mph ${degToCompass(marine.windDirection)} (gusts to ${msToMph(marine.windGusts)}mph)

WEATHER:
- Air Temp: ${weather.airTemp.toFixed(1)}°C (${cToF(weather.airTemp)}°F)
- Water Temp (sea surface, modeled): ${waterStr}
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

function sse(data: Record<string, unknown>): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(data)}\n\n`);
}

export async function POST(req: NextRequest) {
  const { messages, skillLevel = 'intermediate' } = await req.json() as {
    messages: Anthropic.MessageParam[];
    skillLevel?: SkillLevel;
  };

  const stream = new ReadableStream({
    async start(controller) {
      const conditionsCache = new Map<string, ConditionsBundle>();
      const currentMessages = [...messages];
      let lastConditions: ConditionsBundle | null = null;
      let toolsWereUsed = false;

      try {
        // Phase 1: non-streaming loop to handle tool calls
        while (true) {
          const response = await client.messages.create({
            model: 'claude-sonnet-4-6',
            max_tokens: 1024,
            system: SYSTEM_PROMPT,
            tools,
            messages: currentMessages,
          });

          if (response.stop_reason === 'end_turn' && !toolsWereUsed) {
            // No tool calls needed — send the already-received text directly
            const text = response.content
              .filter((b): b is Anthropic.TextBlock => b.type === 'text')
              .map((b) => b.text)
              .join('');
            controller.enqueue(sse({ type: 'text', text }));
            break;
          }

          if (response.stop_reason === 'tool_use') {
            toolsWereUsed = true;
            currentMessages.push({ role: 'assistant', content: response.content });

            const toolResults: Anthropic.ToolResultBlockParam[] = [];

            for (const block of response.content) {
              if (block.type !== 'tool_use' || block.name !== 'get_beach_conditions') continue;

              const input = block.input as { beach_name: string; skill_level?: SkillLevel };
              const cacheKey = `${input.beach_name}-${input.skill_level ?? skillLevel}`;

              console.log(`[chat] fetching conditions for "${input.beach_name}"`);
              controller.enqueue(sse({ type: 'status', text: `Fetching live conditions for ${input.beach_name}…` }));

              if (conditionsCache.has(cacheKey)) {
                lastConditions = conditionsCache.get(cacheKey)!;
              } else {
                try {
                  lastConditions = await fetchConditionsBundle(input.beach_name, input.skill_level ?? skillLevel);
                  conditionsCache.set(cacheKey, lastConditions);
                } catch (err) {
                  console.error('[chat] conditions fetch failed:', err);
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
                content: formatConditionsForClaude(lastConditions!),
              });
            }

            currentMessages.push({ role: 'user', content: toolResults });

            // Phase 2: stream the final response after tool results are ready
            const finalStream = await client.messages.create({
              model: 'claude-sonnet-4-6',
              max_tokens: 1024,
              system: SYSTEM_PROMPT,
              tools,
              messages: currentMessages,
              stream: true,
            });

            for await (const event of finalStream) {
              if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
                controller.enqueue(sse({ type: 'text', text: event.delta.text }));
              }
            }

            break;
          }

          break;
        }

        controller.enqueue(sse({ type: 'done', conditions: lastConditions }));
      } catch (err) {
        console.error('[chat] request failed:', err);
        controller.enqueue(sse({ type: 'error', text: (err as Error).message }));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
