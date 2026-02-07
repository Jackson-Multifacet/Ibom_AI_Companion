
import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Message, Sender, Companion } from '../types';
import { User, Bot, Volume2, Copy, Check, MapPin, ExternalLink, Globe, Search, Navigation } from 'lucide-react';

interface MessageBubbleProps {
  message: Message;
  companion: Companion;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message, companion }) => {
  const isUser = message.sender === Sender.USER;
  const [imgError, setImgError] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const handleSpeak = () => {
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(message.text);
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(v => v.lang.includes('NG')) || voices.find(v => v.lang.includes('en'));
    
    if (preferredVoice) utterance.voice = preferredVoice;
    utterance.rate = 1;
    utterance.pitch = 1;

    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.text);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text', err);
    }
  };

  // Grounding Logic (Maps & Web)
  const mapChunks = message.groundingMetadata?.groundingChunks?.filter(c => c.maps) || [];
  const webChunks = message.groundingMetadata?.groundingChunks?.filter(c => c.web) || [];
  const hasLiveLinks = mapChunks.length > 0 || webChunks.length > 0;

  return (
    <div className={`flex w-full mb-6 animate-fade-in-up ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[90%] md:max-w-[80%] gap-3 group ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        
        {/* Avatar */}
        <div className={`
          w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm overflow-hidden transition-transform duration-300 group-hover:scale-110
          ${isUser 
            ? 'bg-orange-100 dark:bg-gray-700 text-akwa-orange dark:text-gray-300' 
            : 'bg-white border-2 border-akwa-orange'}
        `}>
          {isUser ? (
            <User size={18} />
          ) : (
            <>
              {!imgError ? (
                <img 
                  src={companion.avatarUrl} 
                  alt={companion.name} 
                  className="w-full h-full object-cover" 
                  onError={() => setImgError(true)}
                />
              ) : (
                <Bot size={18} className="text-akwa-orange" />
              )}
            </>
          )}
        </div>

        {/* Bubble Content */}
        <div className={`
          flex flex-col 
          ${isUser ? 'items-end' : 'items-start'}
          w-full
        `}>
          <div className={`
            px-5 py-3.5 rounded-2xl shadow-sm text-sm md:text-base leading-relaxed transition-all duration-300 hover:shadow-md relative w-full
            ${isUser 
              ? 'bg-gradient-to-br from-akwa-orange to-orange-600 text-white rounded-tr-none transform hover:-translate-y-0.5 hover:to-orange-700 w-auto' 
              : 'bg-white/80 dark:bg-dark-surface/90 backdrop-blur-sm text-gray-800 dark:text-gray-100 border border-gray-100 dark:border-gray-700 rounded-tl-none'}
            ${message.isError ? 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border-red-200 dark:border-red-800' : ''}
          `}>
            {message.isError ? (
              <span>{message.text}</span>
            ) : (
              <div className={`markdown-content ${isUser ? 'text-white' : 'text-gray-800 dark:text-gray-100'}`}>
                
                {/* Uploaded Image (Visual Question) */}
                {message.uploadedImage && (
                    <div className="mb-3 rounded-xl overflow-hidden shadow-lg border border-white/10 max-w-sm">
                        <img src={message.uploadedImage} alt="Uploaded" className="w-full h-auto object-cover" />
                        <div className="bg-black/40 p-1 text-[10px] text-white text-center backdrop-blur-md">
                            Analyzed by Ibom AI
                        </div>
                    </div>
                )}

                {/* Generated Image (Visual Response) */}
                {message.generatedImageUrl && (
                    <div className="mb-3 rounded-xl overflow-hidden shadow-lg border border-white/10">
                        <img src={message.generatedImageUrl} alt="Generated" className="w-full h-auto object-cover" />
                        <div className="bg-black/50 p-1 text-[10px] text-white text-center backdrop-blur-md">
                            Generated by Ibom AI
                        </div>
                    </div>
                )}

                <ReactMarkdown
                  components={{
                    ul: ({node, ...props}) => <ul className="list-disc ml-4 my-2" {...props} />,
                    ol: ({node, ...props}) => <ol className="list-decimal ml-4 my-2" {...props} />,
                    li: ({node, ...props}) => <li className="my-1" {...props} />,
                    p: ({node, ...props}) => <p className="mb-2 last:mb-0" {...props} />,
                    strong: ({node, ...props}) => <strong className="font-bold" {...props} />,
                    h1: ({node, ...props}) => <h1 className="text-xl font-bold my-2 border-b border-orange-200 dark:border-gray-700 pb-1" {...props} />,
                    h2: ({node, ...props}) => <h2 className="text-lg font-bold my-2" {...props} />,
                    h3: ({node, ...props}) => <h3 className="text-md font-bold my-1" {...props} />,
                    blockquote: ({node, ...props}) => <blockquote className="border-l-4 border-akwa-orange pl-3 italic my-2 bg-orange-50 dark:bg-gray-800/50 p-2 rounded-r" {...props} />,
                    code: ({node, ...props}) => <code className="bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded text-xs font-mono text-pink-600" {...props} />,
                    a: ({node, ...props}) => <a className="text-akwa-orange underline hover:text-orange-400" {...props} />
                  }}
                >
                  {message.text}
                </ReactMarkdown>

                {/* IN-APP MAP EMBED */}
                {mapChunks.length > 0 && (
                  <div className="mt-4 grid gap-3 grid-cols-1">
                      {mapChunks.map((chunk, i) => {
                          const title = chunk.maps?.sourceConfig?.title;
                          if (!title) return null;
                          return (
                              <div key={`map-embed-${i}`} className="rounded-xl overflow-hidden border border-white/10 shadow-lg bg-dark-card group">
                                  <div className="h-48 w-full relative bg-gray-900">
                                      <iframe
                                          width="100%"
                                          height="100%"
                                          frameBorder="0"
                                          title={`Map of ${title}`}
                                          src={`https://maps.google.com/maps?q=${encodeURIComponent(title)}&output=embed`}
                                          className="filter grayscale-[20%] group-hover:grayscale-0 transition-all duration-500 opacity-90 group-hover:opacity-100"
                                      />
                                      <div className="absolute top-2 right-2">
                                          <a 
                                            href={chunk.maps?.sourceConfig?.uri} 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            className="bg-black/70 text-white text-[10px] px-3 py-1.5 rounded-full backdrop-blur-md flex items-center gap-1.5 hover:bg-akwa-orange transition-colors shadow-lg"
                                          >
                                              <Navigation size={12} /> 
                                              <span>Directions</span>
                                          </a>
                                      </div>
                                  </div>
                                  <div className="p-3 bg-white/5 border-t border-white/5 flex justify-between items-center">
                                      <h4 className="font-bold text-sm text-gray-200 flex items-center gap-2 truncate">
                                          <MapPin size={14} className="text-akwa-orange shrink-0" />
                                          <span className="truncate">{title}</span>
                                      </h4>
                                      <span className="text-[10px] text-gray-500 uppercase tracking-wider">Live Map</span>
                                  </div>
                              </div>
                          )
                      })}
                  </div>
                )}

                {/* Web Citations */}
                {webChunks.length > 0 && (
                   <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-700/50">
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2 flex items-center gap-1">
                        <Search size={10} />
                        Sources
                      </p>
                      <div className="flex flex-wrap gap-2">
                          {webChunks.map((chunk, i) => {
                              const uri = chunk.web?.uri;
                              const title = chunk.web?.title || "Source Link";
                              if (!uri) return null;
                              return (
                                  <a 
                                    key={`web-${i}`} 
                                    href={uri} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-green-500/10 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-lg text-xs font-semibold hover:bg-green-500/20 dark:hover:bg-green-900/50 transition-all border border-green-500/20"
                                  >
                                      <Globe size={14} />
                                      <span className="truncate max-w-[150px]">{title}</span>
                                      <ExternalLink size={10} />
                                  </a>
                              );
                          })}
                      </div>
                   </div>
                )}
              </div>
            )}
          </div>
          
          {/* Metadata & Actions */}
          <div className="flex items-center gap-2 mt-1 px-1">
             <span className="text-[10px] text-gray-400 dark:text-gray-500 flex gap-1 items-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                {!isUser && <span className="font-semibold text-akwa-orange">{companion.name}</span>}
                {isUser && <span>You</span>}
                <span>•</span>
                {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
             </span>

             {/* Actions (Only for Bot) */}
             {!isUser && !message.isError && (
               <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ml-2">
                 <button 
                   onClick={handleSpeak}
                   className={`p-1 rounded-full hover:bg-white/10 ${isSpeaking ? 'text-akwa-orange animate-pulse' : 'text-gray-500'}`}
                   title="Read aloud"
                 >
                   <Volume2 size={12} />
                 </button>
                 <button 
                   onClick={handleCopy}
                   className="p-1 rounded-full hover:bg-white/10 text-gray-500"
                   title="Copy text"
                 >
                   {isCopied ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
                 </button>
               </div>
             )}
          </div>
        </div>
      </div>
    </div>
  );
};
