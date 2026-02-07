
import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { Companion } from '../types';
import { Mic, MicOff, PhoneOff, Loader2, Radio } from 'lucide-react';
import { getSystemInstruction } from '../constants';

interface LiveSessionProps {
  companion: Companion;
  onClose: () => void;
}

// --- Audio Helpers (PCM Encoding/Decoding) ---

function createBlob(data: Float32Array): { data: string; mimeType: string } {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = Math.max(-1, Math.min(1, data[i])) * 32767;
  }
  
  // Custom btoa for raw bytes
  let binary = '';
  const bytes = new Uint8Array(int16.buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);

  return {
    data: base64,
    mimeType: 'audio/pcm;rate=16000',
  };
}

function decodeAudioChunk(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export const LiveSession: React.FC<LiveSessionProps> = ({ companion, onClose }) => {
  const [isConnecting, setIsConnecting] = useState(true);
  const [isMicOn, setIsMicOn] = useState(true);
  const [volumeLevel, setVolumeLevel] = useState(0); // For visualizer
  const [statusText, setStatusText] = useState("Connecting...");

  // Refs for audio state
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionRef = useRef<any>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);

  useEffect(() => {
    let isMounted = true;

    const startSession = async () => {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        // 1. Audio Setup
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;

        const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        
        inputAudioContextRef.current = inputCtx;
        outputAudioContextRef.current = outputCtx;

        // 2. Connect to Live API
        // Use a session promise wrapper to avoid closure staleness issues with the send function
        const sessionPromise = ai.live.connect({
          model: 'gemini-2.5-flash-native-audio-preview-12-2025',
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: companion.voiceName || 'Kore' } },
            },
            systemInstruction: getSystemInstruction(companion) + "\n\nCRITICAL: Keep responses extremely concise and conversational, like a phone call.",
          },
          callbacks: {
            onopen: () => {
              if (isMounted) {
                setIsConnecting(false);
                setStatusText("Listening...");
              }
              
              // Start Input Processing
              const source = inputCtx.createMediaStreamSource(stream);
              const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
              processorRef.current = scriptProcessor;

              scriptProcessor.onaudioprocess = (e) => {
                 if (!isMicOn) return; 

                 const inputData = e.inputBuffer.getChannelData(0);
                 
                 // Visualizer Logic (Input)
                 let sum = 0;
                 for(let i = 0; i < inputData.length; i++) sum += inputData[i] * inputData[i];
                 const rms = Math.sqrt(sum / inputData.length);
                 setVolumeLevel(v => Math.max(v * 0.9, rms * 5)); // Smooth decay

                 const pcmBlob = createBlob(inputData);
                 
                 sessionPromise.then((session) => {
                     session.sendRealtimeInput({ media: pcmBlob });
                 });
              };
              
              source.connect(scriptProcessor);
              scriptProcessor.connect(inputCtx.destination);
            },
            onmessage: async (msg: LiveServerMessage) => {
               // Audio Output Handling
               const base64Audio = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
               
               if (base64Audio) {
                 if (isMounted) setStatusText("Speaking...");
                 
                 const audioBuffer = await decodeAudioData(
                    decodeAudioChunk(base64Audio),
                    outputCtx,
                    24000,
                    1
                 );

                 // Schedule Playback
                 const currentTime = outputCtx.currentTime;
                 if (nextStartTimeRef.current < currentTime) {
                     nextStartTimeRef.current = currentTime;
                 }

                 const source = outputCtx.createBufferSource();
                 source.buffer = audioBuffer;
                 source.connect(outputCtx.destination);
                 
                 source.start(nextStartTimeRef.current);
                 nextStartTimeRef.current += audioBuffer.duration;
                 
                 sourcesRef.current.add(source);
                 source.onended = () => {
                     sourcesRef.current.delete(source);
                     if (sourcesRef.current.size === 0 && isMounted) {
                         setStatusText("Listening...");
                     }
                 };

                 // Visualizer Logic (Output) - Artificial pulse for incoming audio
                 setVolumeLevel(0.8);
               }

               // Interruption Handling
               if (msg.serverContent?.interrupted) {
                   sourcesRef.current.forEach(s => s.stop());
                   sourcesRef.current.clear();
                   nextStartTimeRef.current = 0;
               }
            },
            onclose: () => {
               if(isMounted) setStatusText("Disconnected");
            },
            onerror: (e) => {
               console.error("Live API Error:", e);
               if(isMounted) setStatusText("Connection Error");
            }
          }
        });

        sessionRef.current = sessionPromise;

      } catch (e) {
        console.error("Setup Error", e);
        setStatusText("Failed to connect");
      }
    };

    startSession();

    return () => {
        isMounted = false;
        // Cleanup
        if (processorRef.current) processorRef.current.disconnect();
        if (inputAudioContextRef.current) inputAudioContextRef.current.close();
        if (outputAudioContextRef.current) outputAudioContextRef.current.close();
        if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
        
        sessionRef.current?.then((session: any) => session.close());
    };
  }, [companion, isMicOn]); 

  // Toggle Mic (Mute logic handled in onaudioprocess)
  const toggleMic = () => setIsMicOn(!isMicOn);

  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-dark-bg text-white animate-fade-in">
        {/* Background Blur */}
        <div className="absolute inset-0 z-0">
            <img 
                src={companion.avatarUrl} 
                alt="bg" 
                className="w-full h-full object-cover opacity-20 blur-2xl scale-125"
            />
            <div className="absolute inset-0 bg-black/60"></div>
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col items-center w-full max-w-md px-6">
            
            {/* Header */}
            <div className="absolute top-8 left-0 right-0 flex justify-center items-center gap-2 text-gray-400 text-sm tracking-widest uppercase">
                <Radio className={`w-4 h-4 ${!isConnecting ? 'text-red-500 animate-pulse' : ''}`} />
                <span>Ibom Live</span>
            </div>

            {/* Avatar / Visualizer */}
            <div className="relative mb-12">
                {/* Pulse Rings */}
                <div 
                    className="absolute inset-0 rounded-full bg-akwa-orange/20 blur-xl transition-all duration-100 ease-out"
                    style={{ transform: `scale(${1 + volumeLevel})`, opacity: volumeLevel }}
                ></div>
                <div 
                    className="absolute inset-0 rounded-full bg-akwa-orange/10 blur-3xl transition-all duration-200 ease-out"
                    style={{ transform: `scale(${1 + volumeLevel * 1.5})`, opacity: volumeLevel * 0.8 }}
                ></div>

                <div className="w-40 h-40 rounded-full border-4 border-white/10 overflow-hidden relative shadow-2xl">
                    <img 
                        src={companion.avatarUrl} 
                        alt={companion.name} 
                        className="w-full h-full object-cover"
                    />
                    {isConnecting && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center backdrop-blur-sm">
                            <Loader2 className="w-10 h-10 animate-spin text-white" />
                        </div>
                    )}
                </div>
            </div>

            {/* Status */}
            <div className="text-center mb-16">
                <h2 className="text-3xl font-bold mb-2">{companion.name}</h2>
                <p className={`text-lg font-medium transition-colors duration-300 ${statusText === 'Speaking...' ? 'text-akwa-orange' : 'text-gray-400'}`}>
                    {statusText}
                </p>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-8">
                <button 
                    onClick={toggleMic}
                    className={`p-6 rounded-full transition-all transform active:scale-95 shadow-lg ${isMicOn ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-white text-black'}`}
                >
                    {isMicOn ? <Mic size={32} /> : <MicOff size={32} />}
                </button>
                
                <button 
                    onClick={onClose}
                    className="p-6 rounded-full bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-900/50 transform active:scale-95 transition-all"
                >
                    <PhoneOff size={32} />
                </button>
            </div>
             
            <p className="mt-8 text-xs text-gray-500">Live API Preview • Low Latency</p>
        </div>
    </div>
  );
};
