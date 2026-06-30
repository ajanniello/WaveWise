'use client';

import { useEffect, useRef, useState } from 'react';
import type { ChatMessage, ConditionsBundle, SkillLevel } from '@/types';
import ConditionsCard from './ConditionsCard';
import SkillSelector from './SkillSelector';

const SUGGESTED_PROMPTS = [
  'Is it safe to swim at Malibu Beach right now?',
  'When is the best time to surf in Santa Cruz this week?',
  'What skill level do I need for Ocean Beach San Francisco today?',
  'Are there rip currents at Miami Beach?',
];

function MessageBubble({ message, isStreaming }: { message: ChatMessage; isStreaming?: boolean }) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      <div className="max-w-[80%] space-y-2">
        {!isUser && (
          <div className="flex items-center gap-2 mb-1">
            <div className="w-6 h-6 rounded-full bg-sky-500 flex items-center justify-center text-xs font-bold text-white">W</div>
            <span className="text-sky-400 text-xs font-medium">WaveWise</span>
          </div>
        )}
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
            isUser
              ? 'bg-sky-500 text-white rounded-tr-sm'
              : 'bg-white/10 text-sky-50 rounded-tl-sm'
          }`}
        >
          <p className="whitespace-pre-wrap">
            {message.content}
            {isStreaming && (
              <span className="inline-block w-0.5 h-3.5 bg-sky-400 ml-0.5 align-middle animate-pulse" />
            )}
          </p>
        </div>
        {message.conditions && (
          <ConditionsCard conditions={message.conditions as ConditionsBundle} />
        )}
      </div>
    </div>
  );
}

interface Props {
  onConditions?: (bundle: ConditionsBundle) => void;
}

export default function ChatInterface({ onConditions }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        "Hi! I'm WaveWise, your AI beach and surf safety assistant. Ask me about conditions at any beach — I'll pull real-time data on waves, wind, tides, and rip currents to give you a personalized report.\n\nSet your skill level below, then ask away!",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('intermediate');
  const [statusText, setStatusText] = useState<string | null>(null);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const loading = streamingId !== null || statusText !== null;
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, statusText]);

  async function sendMessage(text?: string) {
    const content = text ?? input.trim();
    if (!content || loading) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');

    try {
      const history = messages
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...history, { role: 'user', content }],
          skillLevel,
        }),
      });

      if (!res.ok || !res.body) throw new Error('Failed to get response');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      const assistantId = crypto.randomUUID();

      // Add an empty assistant message to fill in as tokens arrive
      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: 'assistant', content: '', timestamp: new Date() },
      ]);
      setStreamingId(assistantId);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const event = JSON.parse(line.slice(6)) as {
              type: string;
              text?: string;
              conditions?: ConditionsBundle;
            };

            if (event.type === 'status') {
              setStatusText(event.text ?? null);
            } else if (event.type === 'text') {
              setStatusText(null);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: m.content + (event.text ?? '') } : m
                )
              );
            } else if (event.type === 'done') {
              setStreamingId(null);
              setStatusText(null);
              if (event.conditions) {
                onConditions?.(event.conditions);
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId ? { ...m, conditions: event.conditions } : m
                  )
                );
              }
            } else if (event.type === 'error') {
              setStreamingId(null);
              setStatusText(null);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: 'Sorry, an error occurred. Please try again.' }
                    : m
                )
              );
            }
          } catch {
            // malformed SSE line — skip
          }
        }
      }
    } catch {
      setStreamingId(null);
      setStatusText(null);
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: 'Sorry, I encountered an error. Please try again.',
          timestamp: new Date(),
        },
      ]);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} isStreaming={msg.id === streamingId} />
        ))}

        {/* Status shown while fetching external data, before text starts */}
        {statusText && (
          <div className="flex justify-start mb-4">
            <div className="flex items-center gap-2 bg-white/10 rounded-2xl rounded-tl-sm px-4 py-3">
              <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce [animation-delay:0ms]" />
              <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce [animation-delay:150ms]" />
              <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce [animation-delay:300ms]" />
              <span className="text-sky-300 text-xs ml-1">{statusText}</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Suggested prompts — shown only at start */}
      {messages.length <= 1 && (
        <div className="px-4 pb-2 flex flex-wrap gap-2">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              onClick={() => sendMessage(prompt)}
              className="text-xs px-3 py-1.5 rounded-full bg-white/10 text-sky-200 hover:bg-white/20 transition-colors text-left"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Skill selector + input */}
      <div className="border-t border-white/10 p-4 space-y-3">
        <SkillSelector value={skillLevel} onChange={setSkillLevel} />
        <div className="flex gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about any beach..."
            rows={1}
            className="flex-1 bg-white/10 border border-white/20 rounded-xl px-4 py-2.5 text-sm text-white placeholder-sky-300/50 resize-none focus:outline-none focus:ring-1 focus:ring-sky-400 focus:border-sky-400"
          />
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            className="px-4 py-2.5 bg-sky-500 hover:bg-sky-400 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl transition-colors font-medium text-sm"
          >
            Send
          </button>
        </div>
        <p className="text-sky-400/40 text-xs text-center">
          Data: Open-Meteo · OpenWeatherMap · NOAA · For informational use only. Always check with local lifeguards.
        </p>
      </div>
    </div>
  );
}
