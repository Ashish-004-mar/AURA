import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Bot, User, Sparkles, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { cn } from '@/src/lib/utils';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: number;
}

const SongPlayer = ({ songName }: { songName: string }) => {
  const [videoId, setVideoId] = useState<string | null>(null);
  const [showPlayer, setShowPlayer] = useState(false);

  useEffect(() => {
    fetch(`/api/search-song?q=${encodeURIComponent(songName)}`)
      .then(res => res.json())
      .then(data => setVideoId(data.videoId || null))
      .catch(err => console.error(err));
  }, [songName]);

  if (!videoId) return <div className="text-xs text-white/50">Searching for {songName}...</div>;

  if (!showPlayer) {
    return (
      <div className="mt-4 flex min-w-0 max-w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/20 p-2 sm:p-4">
        <p className="min-w-0 flex-[1_1_9rem] text-sm">🎵 {songName}</p>
        <button 
          onClick={() => setShowPlayer(true)}
          className="min-h-11 shrink-0 bg-aura-blue text-white text-xs px-4 py-2 rounded-lg hover:bg-aura-blue/80 transition-colors"
        >
          Play
        </button>
      </div>
    );
  }

  return (
    <div className="mt-4 w-full min-w-0 max-w-full rounded-xl bg-black/20 p-2 space-y-2">
      <iframe 
        src={`https://www.youtube.com/embed/${videoId}?autoplay=1&origin=${window.location.origin}`}
        frameBorder="0" 
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" 
        allowFullScreen
        className="block aspect-video w-full max-w-full rounded-lg"
      ></iframe>
      <a 
        href={`https://www.youtube.com/watch?v=${videoId}`} 
        target="_blank" 
        rel="noopener noreferrer"
        className="flex min-h-11 items-center justify-center px-2 py-2 text-center text-xs text-aura-blue hover:text-aura-blue/80"
      >
        Video restricted? Click to listen on YouTube
      </a>
    </div>
  );
};

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const processChat = async (messagesToSend: Message[]) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: messagesToSend }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 403 || response.status === 400) {
          throw new Error("PERMISSION_DENIED: Please check your Gemini API key in the Settings > Secrets panel.");
        }
        throw new Error(data.error || 'Failed to connect to AURA');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          text: data.text,
          isUser: false,
          timestamp: data.timestamp,
        },
      ]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: input,
      isUser: true,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    await processChat([...messages, userMessage]);
  };

  const handleRegenerate = async () => {
    if (isLoading) return;
    const messagesWithoutLastAssistant = messages.slice(0, -1);
    setMessages(messagesWithoutLastAssistant);
    await processChat(messagesWithoutLastAssistant);
  };

  return (
    <div className="mx-auto flex h-dvh min-h-[18rem] w-full max-w-4xl flex-col px-3 py-2 sm:px-5 sm:py-4 md:px-6 lg:px-8 lg:py-6 xl:py-8">
      <header className="mb-2 flex shrink-0 flex-col items-center text-center sm:mb-4 lg:mb-6">
        <div className="mb-1 flex size-9 items-center justify-center rounded-2xl bg-aura-blue shadow-2xl shadow-aura-blue/40 sm:mb-3 sm:size-12">
          <Sparkles className="size-5 text-white sm:size-7" />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mb-1">AURA Chat</h1>
        <p className="text-[10px] text-white/40 uppercase tracking-[0.3em] font-medium">Neural Companion v3.1</p>
      </header>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div 
          ref={scrollRef}
          className="min-h-0 min-w-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto px-1 py-2 sm:space-y-6 sm:py-4 lg:space-y-8"
        >
          {messages.length === 0 && (
            <div className="flex min-h-full flex-col items-center justify-center gap-3 py-2 text-center opacity-30 sm:gap-6">
              <div className="flex size-14 shrink-0 items-center justify-center rounded-full border border-white/10 sm:size-20">
                <Bot className="size-7 sm:size-10" />
              </div>
              <div className="space-y-2">
                <p className="text-xl font-medium font-display uppercase tracking-widest">Aura Online</p>
                <p className="text-sm max-w-xs mx-auto">Ask me anything, or just chat. I mirror your vibe.</p>
              </div>
            </div>
          )}

          <AnimatePresence initial={false}>
            {messages.map((msg) => {
              const playSongMatch = msg.text.match(/\[PLAY_SONG: (.*?)\]/);
              const songName = playSongMatch ? playSongMatch[1] : null;
              const cleanText = msg.text.replace(/\[PLAY_SONG: (.*?)\]/, '');

              return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 20, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className={cn(
                  "flex min-w-0 flex-col",
                  msg.isUser ? "ml-auto max-w-[90%] items-end sm:max-w-[75%]" : "mr-auto items-start sm:max-w-[90%] lg:max-w-[85%]"
                )}
              >
                <div className={cn(
                  "min-w-0 max-w-full px-3 py-2.5 text-sm leading-relaxed wrap-anywhere shadow-xl sm:px-5 sm:py-4",
                  songName && !msg.isUser && "w-full",
                  msg.isUser 
                    ? "bg-aura-blue text-white rounded-2xl rounded-br-none" 
                    : "bg-aura-dark border border-white/5 text-white/90 rounded-2xl rounded-bl-none prose prose-invert prose-sm"
                )}>
                  {msg.isUser ? (
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  ) : (
                    <div className="chat-markdown min-w-0 max-w-full">
                      <ReactMarkdown 
                        remarkPlugins={[remarkGfm]}
                        components={{
                          p: ({ node, ...props }) => <div {...props} className="mb-2" />,
                          table: ({ node, ...props }) => (
                            <div className="my-4 w-full min-w-0 max-w-full overflow-x-auto">
                              <table {...props} className="w-full border-collapse" />
                            </div>
                          ),
                          pre: ({ children }) => {
                            if (!React.isValidElement<{ className?: string; children?: React.ReactNode }>(children)) {
                              return <pre className="max-w-full overflow-x-auto">{children}</pre>;
                            }

                            const match = /language-(\w+)/.exec(children.props.className || '');
                            return (
                              <div className="max-w-full overflow-x-auto">
                                <SyntaxHighlighter
                                  style={vscDarkPlus}
                                  language={match ? match[1] : ''}
                                  PreTag="div"
                                  customStyle={{ margin: 0, overflow: 'visible' }}
                                >
                                  {String(children.props.children).replace(/\n$/, '')}
                                </SyntaxHighlighter>
                              </div>
                            );
                          }
                        }}
                      >
                        {cleanText}
                      </ReactMarkdown>
                      {songName && <SongPlayer songName={songName} />}
                    </div>
                  )}
                </div>
                <span className="mt-1 flex min-w-0 max-w-full flex-wrap items-center gap-x-1 font-mono text-[10px] uppercase tracking-widest text-white/50">
                  {msg.isUser ? 'You' : 'AURA'} • {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  {!msg.isUser && messages[messages.length - 1].id === msg.id && !isLoading && (
                    <button 
                      onClick={handleRegenerate} 
                      className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-white/5 hover:text-aura-blue transition-colors"
                      title="Regenerate response"
                    >
                      <RefreshCw size={16} />
                    </button>
                  )}
                </span>
              </motion.div>
              );
            })}
          </AnimatePresence>

          {isLoading && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              className="flex gap-4 mr-auto"
            >
              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                <Bot size={16} />
              </div>
              <div className="bg-white/5 px-4 py-3 rounded-2xl rounded-tl-none flex items-center gap-2">
                <div className="flex gap-1">
                  <motion.div 
                    animate={{ scale: [1, 1.2, 1] }} 
                    transition={{ repeat: Infinity, duration: 1 }} 
                    className="w-1.5 h-1.5 rounded-full bg-white/30" 
                  />
                  <motion.div 
                    animate={{ scale: [1, 1.2, 1] }} 
                    transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} 
                    className="w-1.5 h-1.5 rounded-full bg-white/30" 
                  />
                  <motion.div 
                    animate={{ scale: [1, 1.2, 1] }} 
                    transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} 
                    className="w-1.5 h-1.5 rounded-full bg-white/30" 
                  />
                </div>
              </div>
            </motion.div>
          )}

          {error && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }} 
              animate={{ opacity: 1, y: 0 }} 
              className="flex items-start gap-2 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-200 text-xs"
            >
              <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
              <p className="min-w-0 wrap-anywhere">{error}</p>
            </motion.div>
          )}
        </div>

        <div className="shrink-0 px-1 pt-1 sm:pt-2">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <div className="group min-w-0 flex-1">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Talk to AURA..."
                className="min-h-11 w-full max-w-full bg-aura-dark/50 border border-white/5 rounded-2xl px-3 py-2 text-base sm:min-h-14 sm:px-5 focus:outline-none focus:ring-2 focus:ring-aura-blue/20 focus:border-aura-blue/40 transition-all placeholder:text-white/10 group-hover:border-white/10"
              />
            </div>
            <button
              onClick={handleSend}
              disabled={isLoading || !input.trim()}
              className={cn(
                "size-11 shrink-0 sm:size-14 rounded-2xl flex items-center justify-center transition-all duration-500",
                isLoading || !input.trim() 
                  ? "bg-white/5 text-white/10 cursor-not-allowed" 
                  : "bg-aura-blue text-white shadow-[0_0_20px_rgba(41,121,255,0.3)] hover:shadow-[0_0_30px_rgba(41,121,255,0.5)] hover:scale-105 active:scale-95"
              )}
            >
              {isLoading ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
            </button>
          </div>
        </div>
      </div>

      <footer className="mt-1 shrink-0 text-center sm:mt-2">
        <p className="text-[10px] text-white/30 uppercase tracking-[0.2em] font-mono">
          Powered by GROQ AI • NEXT-GEN AI COMPANION
        </p>
      </footer>
    </div>
  );
}
