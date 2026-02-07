
import React, { useState, useEffect } from 'react';
import { geminiService } from '../services/geminiService';
import { Companion } from '../types';
import { BookOpen, Volume2, ArrowRight, ArrowLeft, RefreshCw, Loader2, Sparkles, GraduationCap } from 'lucide-react';

interface LanguageTutorProps {
    companion: Companion;
}

interface FlashCard {
    ibibio: string;
    english: string;
    phonetic: string;
    usage: string;
}

interface LessonData {
    title: string;
    cards: FlashCard[];
}

const LESSON_TOPICS = [
    "Common Greetings",
    "At the Market",
    "Romance & Love",
    "Family Relations",
    "Food & Dining",
    "Travel & Directions",
    "Proverbs"
];

export const LanguageTutor: React.FC<LanguageTutorProps> = ({ companion }) => {
    const [activeTopic, setActiveTopic] = useState<string | null>(null);
    const [lessonData, setLessonData] = useState<LessonData | null>(null);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);

    const loadLesson = async (topic: string) => {
        setIsLoading(true);
        setActiveTopic(topic);
        setLessonData(null);
        setCurrentIndex(0);
        setIsFlipped(false);
        try {
            const data = await geminiService.generateLanguageLesson(topic);
            setLessonData(data);
        } catch (error) {
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleNext = () => {
        if (!lessonData) return;
        setIsFlipped(false);
        setTimeout(() => {
            setCurrentIndex((prev) => (prev + 1) % lessonData.cards.length);
        }, 200);
    };

    const handlePrev = () => {
        if (!lessonData) return;
        setIsFlipped(false);
        setTimeout(() => {
            setCurrentIndex((prev) => (prev - 1 + lessonData.cards.length) % lessonData.cards.length);
        }, 200);
    };

    const handleSpeak = (text: string) => {
        if (isSpeaking) {
            window.speechSynthesis.cancel();
            setIsSpeaking(false);
            return;
        }
        const utterance = new SpeechSynthesisUtterance(text);
        // Try to find a Nigerian accent or generic English
        const voices = window.speechSynthesis.getVoices();
        const preferredVoice = voices.find(v => v.lang.includes('NG') || v.lang.includes('en-GB'));
        if (preferredVoice) utterance.voice = preferredVoice;
        utterance.rate = 0.9;
        
        utterance.onend = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
        setIsSpeaking(true);
    };

    return (
        <div className="flex flex-col h-full bg-dark-bg text-white relative overflow-hidden">
             <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1599940824399-b87987ced72a?q=80&w=2000')] bg-cover bg-center opacity-10 pointer-events-none"></div>

             {/* Header */}
             <div className="p-6 flex items-center justify-between z-10">
                 <div>
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <GraduationCap className="text-akwa-orange" />
                        Ibibio Tutor
                    </h1>
                    <p className="text-gray-400 text-sm">Learn the language of the people</p>
                 </div>
                 {activeTopic && (
                     <button onClick={() => setActiveTopic(null)} className="text-sm text-gray-400 hover:text-white underline">
                         Change Topic
                     </button>
                 )}
             </div>

             <div className="flex-1 flex flex-col items-center justify-center p-4 z-10">
                 {!activeTopic ? (
                     <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                         {LESSON_TOPICS.map((topic, i) => (
                             <button
                                key={topic}
                                onClick={() => loadLesson(topic)}
                                className="bg-dark-surface/80 border border-white/10 hover:border-akwa-orange p-6 rounded-2xl text-left transition-all hover:-translate-y-1 group relative overflow-hidden"
                             >
                                 <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                                     <BookOpen size={40} />
                                 </div>
                                 <h3 className="font-bold text-lg text-white mb-2">{topic}</h3>
                                 <p className="text-sm text-gray-500">Master essential phrases for {topic.toLowerCase()}.</p>
                             </button>
                         ))}
                     </div>
                 ) : isLoading ? (
                     <div className="flex flex-col items-center animate-pulse">
                         <div className="relative">
                             <div className="absolute inset-0 bg-akwa-orange blur-xl opacity-20 animate-pulse"></div>
                             <Loader2 size={64} className="text-akwa-orange animate-spin relative z-10" />
                         </div>
                         <p className="mt-6 text-gray-400 font-medium">Preparing your lesson...</p>
                     </div>
                 ) : lessonData ? (
                     <div className="w-full max-w-md perspective-1000">
                         {/* Progress */}
                         <div className="flex justify-between items-center mb-4 px-2">
                             <span className="text-sm font-bold text-gray-400 uppercase tracking-widest">{lessonData.title}</span>
                             <span className="text-sm font-mono text-akwa-orange">{currentIndex + 1} / {lessonData.cards.length}</span>
                         </div>

                         {/* FLIP CARD */}
                         <div 
                            className="relative w-full h-80 cursor-pointer group"
                            onClick={() => setIsFlipped(!isFlipped)}
                            style={{ perspective: '1000px' }}
                         >
                             <div 
                                className={`w-full h-full relative transition-all duration-500 transform-style-3d shadow-2xl rounded-3xl ${isFlipped ? 'rotate-y-180' : ''}`}
                                style={{ transformStyle: 'preserve-3d', transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
                             >
                                 {/* FRONT */}
                                 <div 
                                    className="absolute inset-0 backface-hidden bg-gradient-to-br from-dark-surface to-black border border-white/10 rounded-3xl flex flex-col items-center justify-center p-8 text-center"
                                    style={{ backfaceVisibility: 'hidden' }}
                                 >
                                     <span className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4">Ibibio</span>
                                     <h2 className="text-4xl font-black text-white mb-2">{lessonData.cards[currentIndex].ibibio}</h2>
                                     <p className="text-akwa-orange font-mono text-lg opacity-80">{lessonData.cards[currentIndex].phonetic}</p>
                                     <div className="absolute bottom-6 text-gray-500 text-xs flex items-center gap-2">
                                         <RefreshCw size={12} /> Tap to flip
                                     </div>
                                 </div>

                                 {/* BACK */}
                                 <div 
                                    className="absolute inset-0 backface-hidden bg-white text-black rounded-3xl flex flex-col items-center justify-center p-8 text-center rotate-y-180"
                                    style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                                 >
                                     <span className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">English</span>
                                     <h2 className="text-3xl font-bold text-gray-900 mb-6">{lessonData.cards[currentIndex].english}</h2>
                                     
                                     <div className="w-full bg-gray-100 p-4 rounded-xl">
                                         <p className="text-sm text-gray-600 italic">"{lessonData.cards[currentIndex].usage}"</p>
                                     </div>

                                     <button 
                                        onClick={(e) => { e.stopPropagation(); handleSpeak(lessonData.cards[currentIndex].ibibio); }}
                                        className="mt-6 p-3 rounded-full bg-akwa-orange text-white hover:bg-orange-600 shadow-lg transition-transform active:scale-95"
                                     >
                                         <Volume2 size={24} className={isSpeaking ? 'animate-pulse' : ''} />
                                     </button>
                                 </div>
                             </div>
                         </div>

                         {/* CONTROLS */}
                         <div className="flex justify-between items-center mt-8 px-4">
                             <button 
                                onClick={handlePrev} 
                                className="p-4 rounded-full bg-white/5 hover:bg-white/10 text-white transition-colors border border-white/5"
                             >
                                 <ArrowLeft size={24} />
                             </button>
                             <button 
                                onClick={handleNext} 
                                className="p-4 rounded-full bg-akwa-orange hover:bg-orange-600 text-white shadow-lg shadow-orange-900/40 transition-transform active:scale-95"
                             >
                                 <ArrowRight size={24} />
                             </button>
                         </div>

                     </div>
                 ) : null}
             </div>
        </div>
    );
};
