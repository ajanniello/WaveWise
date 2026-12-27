'use client';

import { useEffect, useRef, useState } from 'react';
import type { ChatMessage, ConditionsBundle, SkillLevel } from '@/types';
import ConditionsCard from './ConditionsCard';
import MessageContent from './MessageContent';
import SkillSelector from './SkillSelector';
import WaveIcon from './WaveIcon';

const SUGGESTED_PROMPTS = [
  'Is it safe to swim at Malibu Beach right now?',
  'When is the best time to surf in Santa Cruz this week?',
  'What skill level do I need for Ocean Beach San Francisco today?',
  'Are there rip currents at Miami Beach?',
  'When is the next high tide at Huntington Beach?',
];

function MessageBubble({ message, isStreaming }: { message: ChatMessage; isStreaming?: boolean }) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-5`}>
      <div className="max-w-[80%] space-y-2.5">
        {!isUser && (
          <div className="flex items-center gap-2 mb-1">
            <WaveIcon className="w-6 h-6" />
            <span className="text-xs font-bold tracking-[0.08em] uppercase">WaveWise</span>
          </div>
        )}
        <div
          className={`border-2 border-cream px-4 py-3 text-sm leading-relaxed ${
            isUser
              ? 'bg-coral text-ink font-medium rounded-[16px_4px_16px_16px] shadow-[3px_3px_0_var(--color-cream)]'
              : 'bg-panel text-cream rounded-[4px_16px_16px_16px]'
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <MessageContent
              text={message.content}
              cursor={
                isStreaming && (
                  <span className="inline-block w-0.5 h-3.5 bg-coral ml-0.5 align-middle animate-pulse motion-reduce:animate-none" />
                )
              }
            />
          )}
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
        "Hi! I'm WaveWise, your AI beach and surf safety assistant. Ask me about conditions at any beach — I'll pull real-time data on waves, wind, water temperature, tide times, and rip currents to give you a personalized report.\n\nSet your skill level below, then ask away!",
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
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} isStreaming={msg.id === streamingId} />
        ))}

        {/* Status shown while fetching external data, before text starts */}
        {statusText && (
          <div className="flex justify-start mb-4">
            <div className="flex items-center gap-2 bg-panel border-2 border-cream rounded-[4px_16px_16px_16px] px-4 py-3">
              <span className="w-1.5 h-1.5 bg-coral rounded-full animate-bounce motion-reduce:animate-none [animation-delay:0ms]" />
              <span className="w-1.5 h-1.5 bg-coral rounded-full animate-bounce motion-reduce:animate-none [animation-delay:150ms]" />
              <span className="w-1.5 h-1.5 bg-coral rounded-full animate-bounce motion-reduce:animate-none [animation-delay:300ms]" />
              <span className="text-muted text-xs ml-1">{statusText}</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Suggested prompts — shown only at start */}
      {messages.length <= 1 && (
        <div className="px-6 pb-3 flex flex-wrap gap-2">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              onClick={() => sendMessage(prompt)}
              className="text-xs font-medium px-3 py-2 rounded-full border-2 border-line text-cream hover:border-cream transition-colors text-left"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Skill selector + input */}
      <div className="border-t-2 border-cream px-6 py-4 space-y-3">
        <SkillSelector value={skillLevel} onChange={setSkillLevel} />
        <div className="flex gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about any beach..."
            rows={1}
            aria-label="Ask about a beach"
            className="flex-1 min-h-12 bg-panel border-2 border-cream rounded-[10px] px-4 py-3 text-sm text-cream placeholder-muted resize-none focus:outline-none focus:ring-2 focus:ring-coral"
          />
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            className="px-6 min-h-12 bg-coral text-ink border-2 border-cream rounded-[10px] font-display text-lg tracking-[0.06em] uppercase shadow-[3px_3px_0_var(--color-cream)] hover:translate-x-px hover:translate-y-px hover:shadow-[2px_2px_0_var(--color-cream)] disabled:bg-panel-2 disabled:text-muted disabled:border-line disabled:shadow-none disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0 transition-[transform,box-shadow]"
          >
            Send
          </button>
        </div>
        <p className="text-muted text-[11px] text-center">
          Data: Open-Meteo · OpenWeatherMap · NOAA · For informational use only. Always check with local lifeguards.
        </p>
      </div>
    </div>
  );
}
