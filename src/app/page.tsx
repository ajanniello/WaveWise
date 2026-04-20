import ChatInterface from '@/components/ChatInterface';

export default function Home() {
  return (
    <main className="flex flex-col h-screen bg-gradient-to-b from-slate-900 via-sky-950 to-slate-900">
      {/* Header */}
      <header className="flex-shrink-0 px-6 py-4 border-b border-white/10">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-500 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-sky-500/30">
            W
          </div>
          <div>
            <h1 className="text-white font-bold text-lg leading-none">WaveWise</h1>
            <p className="text-sky-400/70 text-xs">AI Beach &amp; Surf Safety Assistant</p>
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-emerald-400 text-xs">Live data</span>
          </div>
        </div>
      </header>

      {/* Chat */}
      <div className="flex-1 overflow-hidden max-w-2xl w-full mx-auto">
        <ChatInterface />
      </div>
    </main>
  );
}
