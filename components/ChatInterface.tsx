
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Send, Loader2, RefreshCw, Mic, MicOff, Sparkles, Paperclip, X as XIcon, Image as ImageIcon, Palette, MapPin, Headphones } from 'lucide-react';
import { Message, Sender, Companion } from '../types';
import { MessageBubble } from './MessageBubble';
import { geminiService } from '../services/geminiService';
import { SUGGESTED_TOPICS, getSystemInstruction } from '../constants';
import { User } from 'firebase/auth';
import { api } from '../services/api'; 
import { isConfigured } from '../services/firebase';
import { LiveSession } from './LiveSession';

const BACKGROUND_IMAGES = [
  "https://images.unsplash.com/photo-1534234828563-0259b3520df9?q=80&w=2000&auto=format&fit=crop", 
  "https://images.unsplash.com/photo-1556609894-32e69b596954?q=80&w=2000&auto=format&fit=crop", 
  "https://images.unsplash.com/photo-1487466365202-1afdb86c764e?q=80&w=2000&auto=format&fit=crop", 
  "https://images.unsplash.com/photo-1545558014-8692077e9b5c?q=80&w=2000&auto=format&fit=crop"  
];

interface ChatInterfaceProps {
  initialPrompt: string | null;
  onPromptConsumed: () => void;
  user: User;
  companion: Companion;
  sessionId: string;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ initialPrompt, onPromptConsumed, user, companion, sessionId }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isImageGenMode, setIsImageGenMode] = useState(false);
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [bgIndex, setBgIndex] = useState(0);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setBgIndex((prev) => (prev + 1) % BACKGROUND_IMAGES.length);
    }, 10000); 
    return () => clearInterval(interval);
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, imagePreview]);

  useEffect(() => {
    const instruction = getSystemInstruction(companion);
    geminiService.initializeChat(instruction);
  }, [companion]);

  // Load History from Firestore
  useEffect(() => {
    const loadHistory = async () => {
        if (!sessionId) return;
        
        try {
            const history = await api.getChatHistory(sessionId);
            if (history && history.length > 0) {
                const formattedMessages = history.map((msg: any) => ({
                    ...msg,
                    timestamp: msg.timestamp instanceof Date ? msg.timestamp : new Date(msg.timestamp)
                }));
                setMessages(formattedMessages);
            } else {
                 setMessages([{
                    id: 'welcome',
                    text: `Soso! I am ${companion.name}, ${companion.role.toLowerCase()}. How can I help you today?`,
                    sender: Sender.BOT,
                    timestamp: new Date(),
                }]);
            }
        } catch (e) {
             console.error("Failed to load history", e);
        }
    };
    loadHistory();
  }, [sessionId, companion]);

  useEffect(() => {
    if (initialPrompt) {
      handleSendMessage(initialPrompt);
      onPromptConsumed();
    }
  }, [initialPrompt]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [input]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice input is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-NG'; 

    const baseInput = input; 

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((result: any) => result[0].transcript)
        .join('');
      
      const separator = baseInput.trim() && !baseInput.endsWith(' ') ? ' ' : '';
      setInput(baseInput + separator + transcript);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error", event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [input, isListening]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.type.startsWith('image/')) {
        alert("Only image files are allowed.");
        return;
      }
      if (file.size > 5 * 1024 * 1024) { 
        alert("Image size should be less than 5MB");
        return;
      }
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      setIsImageGenMode(false);
    }
  };

  const clearImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSendMessage = useCallback(async (text: string) => {
    if ((!text.trim() && !selectedImage) || isTyping) return;

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }

    const modeImageGen = isImageGenMode;
    const currentInput = text;
    const currentImage = selectedImage;
    const currentImagePreview = imagePreview;

    // Construct User Message
    const newUserMsg: Message = {
        id: Date.now().toString(),
        text: currentImage ? (text || "Describe this image") : text,
        sender: Sender.USER,
        timestamp: new Date(),
        sessionId: sessionId,
        uploadedImage: currentImagePreview || undefined
    };
    
    setMessages(prev => [...prev, newUserMsg]);
    api.saveMessage(sessionId, newUserMsg); // Save to Firestore
    
    setInput('');
    clearImage();
    setIsTyping(true);

    try {
      if (modeImageGen) {
          // IMAGE GENERATION MODE
          const imageUrl = await geminiService.generateAkwaIbomImage(currentInput);
          const newBotMsg: Message = {
            id: (Date.now() + 1).toString(),
            text: `Here is a visualization of "${currentInput}" in our cultural style.`,
            sender: Sender.BOT,
            timestamp: new Date(),
            generatedImageUrl: imageUrl,
            sessionId: sessionId
          };
          setMessages(prev => [...prev, newBotMsg]);
          api.saveMessage(sessionId, newBotMsg);

      } else {
          // STANDARD CHAT MODE
          const instruction = getSystemInstruction(companion);
          
          const botMsgId = (Date.now() + 1).toString();
          // Placeholder message
          const placeholderMsg = {
              id: botMsgId,
              text: "",
              sender: Sender.BOT,
              timestamp: new Date(),
              sessionId: sessionId
          };
          setMessages(prev => [...prev, placeholderMsg]);

          let fullText = "";
          let apiMessage: string | Array<any> = currentInput;
          let finalMetadata = undefined;

          if (currentImage && currentImagePreview) {
             const base64Data = currentImagePreview.split(',')[1];
             apiMessage = [
                { text: currentInput || "What can you tell me about this?" },
                { 
                  inlineData: { 
                    mimeType: currentImage.type, 
                    data: base64Data 
                  } 
                }
             ];
          }

          try {
              const { stream } = await geminiService.sendMessageStream(apiMessage, instruction);
              
              for await (const chunk of stream) {
                  if (chunk.text) {
                      fullText += chunk.text;
                  }
                  const groundingMetadata = chunk.candidates?.[0]?.groundingMetadata;
                  if (groundingMetadata) finalMetadata = groundingMetadata;
                  
                  setMessages(prev => prev.map(m => 
                      m.id === botMsgId ? { 
                          ...m, 
                          text: fullText,
                          groundingMetadata: finalMetadata || m.groundingMetadata 
                      } : m
                  ));
              }

              // Save complete bot message to Firestore
              api.saveMessage(sessionId, {
                  id: botMsgId,
                  text: fullText,
                  sender: Sender.BOT,
                  timestamp: new Date(),
                  sessionId: sessionId,
                  groundingMetadata: finalMetadata
              });

          } catch (clientError: any) {
              console.error(clientError);
              const errorText = "I'm sorry, I encountered an issue connecting to the spirits.";
              setMessages(prev => prev.map(m => 
                  m.id === botMsgId ? { ...m, text: errorText, isError: true } : m
              ));
          }
      }

    } catch (error: any) {
      console.error(error);
      const errorMsg: Message = {
             id: Date.now().toString(),
             text: error.message || "Error",
             sender: Sender.BOT,
             timestamp: new Date(),
             isError: true,
             sessionId: sessionId
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
      setIsImageGenMode(false);
    }
  }, [isTyping, user, companion, isListening, selectedImage, imagePreview, isImageGenMode, sessionId, messages]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(input);
    }
  };

  const handleReset = () => {
    setMessages([{
      id: Date.now().toString(),
      text: `I'm ${companion.name}, ready to discuss something new!`,
      sender: Sender.BOT,
      timestamp: new Date(),
      sessionId: sessionId
    }]);
  };

  return (
    <div className="flex flex-col h-full bg-dark-bg relative overflow-hidden">
      
      {isLiveMode && (
          <LiveSession 
             companion={companion} 
             onClose={() => setIsLiveMode(false)} 
          />
      )}

      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
         {BACKGROUND_IMAGES.map((img, index) => (
            <img 
              key={index}
              src={img}
              alt="Background"
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-[3000ms] ease-in-out ${index === bgIndex ? 'opacity-20 scale-105' : 'opacity-0 scale-100'}`}
            />
         ))}
         <div className="absolute inset-0 bg-gradient-to-b from-dark-bg via-dark-bg/80 to-dark-bg"></div>
         <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle, #333 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 md:p-6 scrollbar-hide z-10">
        <div className="max-w-3xl mx-auto space-y-6">
          {messages.map(msg => (
            <MessageBubble key={msg.id} message={msg} companion={companion} />
          ))}
          
          {isTyping && (
             <div className="flex items-center gap-2 text-gray-500 text-sm ml-12 animate-fade-in-up mb-4">
               <div className="p-2 bg-dark-surface rounded-full shadow-sm border border-white/5">
                 <Loader2 size={16} className="animate-spin text-akwa-orange" /> 
               </div>
               <span className="animate-pulse font-medium text-akwa-orange">
                 {isImageGenMode ? "Painting your vision..." : "Consulting the spirits..."}
               </span>
             </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
      </div>

      {messages.length < 2 && !isTyping && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl px-4 pointer-events-none md:pointer-events-auto z-20">
           <div className="flex flex-col items-center mb-8">
              <div className="bg-akwa-orange/10 p-4 rounded-full mb-4 animate-pulse-slow">
                 <Sparkles className="text-akwa-orange" size={32} />
              </div>
              <h3 className="text-xl font-bold text-gray-200">Welcome to Ibom AI</h3>
              <p className="text-sm text-gray-500">Ask about culture, food, or history</p>
           </div>
           <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-fade-in-up">
              {SUGGESTED_TOPICS.slice(0, 4).map((topic, i) => (
                <button
                  key={topic.id}
                  onClick={() => handleSendMessage(topic.prompt)}
                  className="bg-dark-surface/80 backdrop-blur-md border border-white/10 p-4 rounded-xl shadow-lg hover:border-akwa-orange transition-all text-left group pointer-events-auto transform hover:-translate-y-1"
                  style={{ animationDelay: `${i * 100}ms` }}
                >
                  <div className="flex items-center gap-3 text-akwa-green group-hover:text-akwa-orange mb-1 transition-colors">
                    {topic.icon}
                    <span className="font-semibold text-sm text-gray-200">{topic.title}</span>
                  </div>
                  <p className="text-xs text-gray-500 truncate">{topic.prompt}</p>
                </button>
              ))}
           </div>
        </div>
      )}

      {imagePreview && (
        <div className="absolute bottom-24 left-1/2 transform -translate-x-1/2 z-40 bg-dark-surface p-2 rounded-xl border border-white/10 shadow-2xl animate-fade-in-up">
          <div className="relative">
            <img src={imagePreview} alt="Upload preview" className="h-24 md:h-32 rounded-lg object-cover" />
            <button 
              onClick={clearImage}
              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md hover:bg-red-600 transition-colors"
            >
              <XIcon size={14} />
            </button>
          </div>
        </div>
      )}

      <div className="border-t border-white/5 bg-dark-surface/95 backdrop-blur-xl p-4 z-30">
        <div className="max-w-3xl mx-auto flex gap-3 items-end">
          <button 
             onClick={handleReset}
             title="Reset Conversation"
             className="p-3 text-gray-500 hover:text-akwa-orange hover:bg-white/5 rounded-full transition-all mb-[2px] transform hover:rotate-180 duration-500"
          >
            <RefreshCw size={20} />
          </button>
          
          <div className={`flex-1 rounded-3xl border transition-all flex items-end overflow-hidden relative ${isImageGenMode ? 'bg-purple-900/20 border-purple-500/50' : 'bg-black/40 border-white/10 focus-within:border-akwa-orange'}`}>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isListening ? "Listening..." : 
                isImageGenMode ? "Describe the image to generate..." :
                selectedImage ? "Ask about this image..." : 
                `Ask ${companion.name}...`
              }
              className={`w-full bg-transparent border-none focus:ring-0 resize-none max-h-32 min-h-[48px] py-3 pl-12 pr-24 text-gray-200 placeholder-gray-600 ${isListening ? 'animate-pulse' : ''}`}
              rows={1}
            />
            
            <div className="absolute left-2 bottom-2 flex gap-1">
                <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleFileSelect}/>
                <button
                    onClick={() => fileInputRef.current?.click()}
                    className={`p-2 rounded-full transition-all duration-200 ${selectedImage ? 'text-akwa-orange bg-white/5' : 'text-gray-500 hover:text-akwa-orange hover:bg-white/5'}`}
                    title="Upload Image (Vision)"
                >
                    {selectedImage ? <ImageIcon size={20} /> : <Paperclip size={20} />}
                </button>
            </div>

            <div className="absolute right-2 bottom-2 flex gap-1">
                 <button
                    onClick={() => setIsLiveMode(true)}
                    className="p-2 rounded-full text-gray-500 hover:text-green-400 hover:bg-white/5 transition-all duration-200"
                    title="Start Voice Call (Gemini Live)"
                >
                    <Headphones size={20} />
                </button>

                 <button
                    onClick={() => {
                        setIsImageGenMode(!isImageGenMode);
                        if (!isImageGenMode) clearImage(); 
                    }}
                    className={`p-2 rounded-full transition-all duration-200 ${isImageGenMode ? 'text-purple-400 bg-purple-900/30' : 'text-gray-500 hover:text-purple-400 hover:bg-white/5'}`}
                    title="Generate Image"
                >
                    <Palette size={20} />
                </button>

                <button
                onClick={toggleListening}
                className={`p-2 rounded-full transition-all duration-200 ${
                    isListening 
                    ? 'bg-red-600 text-white animate-pulse shadow-lg shadow-red-900/50' 
                    : 'text-gray-500 hover:text-akwa-orange hover:bg-white/5'
                }`}
                >
                {isListening ? <MicOff size={20} /> : <Mic size={20} />}
                </button>
            </div>
          </div>

          <button
            onClick={() => handleSendMessage(input)}
            disabled={(!input.trim() && !selectedImage) || isTyping}
            className={`
              p-3 rounded-full flex items-center justify-center transition-all mb-[2px] shadow-lg
              ${(!input.trim() && !selectedImage) || isTyping 
                ? 'bg-white/5 text-gray-600 cursor-not-allowed' 
                : isImageGenMode
                    ? 'bg-purple-600 hover:bg-purple-500 text-white transform hover:scale-105 active:scale-95 shadow-purple-900/20'
                    : 'bg-akwa-orange hover:bg-orange-600 text-white transform hover:scale-105 active:scale-95 shadow-orange-900/20'}
            `}
          >
            {isTyping ? <Loader2 size={20} className="animate-spin" /> : isImageGenMode ? <Sparkles size={20} /> : <Send size={20} className="ml-0.5" />}
          </button>
        </div>
      </div>
    </div>
  );
};
