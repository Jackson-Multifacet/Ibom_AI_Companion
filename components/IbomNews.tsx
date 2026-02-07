
import React, { useState, useEffect } from 'react';
import { geminiService } from '../services/geminiService';
import { Newspaper, TrendingUp, Mic, Calendar, ExternalLink, Loader2, RefreshCw } from 'lucide-react';

interface NewsItem {
    headline: string;
    summary: string;
    source: string;
    time: string;
}

const CATEGORIES = [
    { id: 'General', label: 'Village Square' },
    { id: 'Politics', label: 'Govt House' },
    { id: 'Sports', label: 'Nest of Champions' },
    { id: 'Entertainment', label: 'Etop\'s Corner' }
];

export const IbomNews: React.FC = () => {
    const [activeCategory, setActiveCategory] = useState('General');
    const [news, setNews] = useState<NewsItem[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);

    const loadNews = async (category: string) => {
        setIsLoading(true);
        setNews([]);
        try {
            const data = await geminiService.fetchNews(category);
            if (data && data.items) {
                setNews(data.items);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadNews(activeCategory);
    }, [activeCategory]);

    const handleReadAloud = () => {
        if (isSpeaking) {
            window.speechSynthesis.cancel();
            setIsSpeaking(false);
            return;
        }

        const textToRead = news.map(n => `${n.headline}. ${n.summary}`).join(" Next story. ");
        const utterance = new SpeechSynthesisUtterance(textToRead);
        const voices = window.speechSynthesis.getVoices();
        const preferredVoice = voices.find(v => v.lang.includes('NG')) || voices.find(v => v.lang.includes('en'));
        if (preferredVoice) utterance.voice = preferredVoice;
        
        utterance.onend = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
        setIsSpeaking(true);
    };

    return (
        <div className="flex flex-col h-full bg-dark-bg text-gray-100 relative overflow-hidden">
            {/* Background Texture */}
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5 pointer-events-none"></div>

            {/* Header */}
            <div className="p-6 flex items-center justify-between z-10 border-b border-white/5 bg-dark-surface/50 backdrop-blur-md">
                <div>
                    <h1 className="text-2xl font-bold flex items-center gap-2 text-white">
                        <Newspaper className="text-akwa-orange" />
                        Ibom News
                    </h1>
                    <p className="text-gray-400 text-sm">The Town Crier's Daily Brief</p>
                </div>
                <button 
                    onClick={() => loadNews(activeCategory)}
                    className="p-2 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors"
                    title="Refresh News"
                >
                    <RefreshCw size={20} className={isLoading ? 'animate-spin' : ''} />
                </button>
            </div>

            {/* Category Tabs */}
            <div className="flex gap-2 p-4 overflow-x-auto scrollbar-hide border-b border-white/5 bg-black/20">
                {CATEGORIES.map(cat => (
                    <button
                        key={cat.id}
                        onClick={() => setActiveCategory(cat.id)}
                        className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all ${activeCategory === cat.id ? 'bg-akwa-orange text-white shadow-lg shadow-orange-900/40' : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'}`}
                    >
                        {cat.label}
                    </button>
                ))}
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-4 md:p-8 z-10">
                
                {/* Audio Reader Control */}
                {news.length > 0 && !isLoading && (
                    <div className="flex justify-end mb-6">
                        <button 
                            onClick={handleReadAloud}
                            className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-all border ${isSpeaking ? 'bg-red-900/30 text-red-400 border-red-500 animate-pulse' : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10'}`}
                        >
                            <Mic size={16} />
                            {isSpeaking ? "Stop Reading" : "Read Briefing"}
                        </button>
                    </div>
                )}

                {isLoading ? (
                    <div className="flex flex-col items-center justify-center h-64">
                        <Loader2 size={48} className="text-akwa-orange animate-spin mb-4" />
                        <p className="text-gray-500 animate-pulse">Gathering news from Uyo...</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {news.map((item, idx) => (
                            <div key={idx} className="bg-dark-surface border border-white/10 p-6 rounded-2xl hover:border-akwa-orange/30 transition-all group animate-fade-in-up" style={{ animationDelay: `${idx * 100}ms` }}>
                                <div className="flex justify-between items-start mb-3">
                                    <span className="px-2 py-1 bg-white/5 rounded text-[10px] text-gray-400 font-bold uppercase tracking-wider flex items-center gap-1">
                                        <TrendingUp size={10} /> {activeCategory}
                                    </span>
                                    <span className="text-[10px] text-gray-500 flex items-center gap-1">
                                        <Calendar size={10} /> {item.time}
                                    </span>
                                </div>
                                <h3 className="text-xl font-bold text-white mb-3 group-hover:text-blue-300 transition-colors leading-tight">
                                    {item.headline}
                                </h3>
                                <p className="text-sm text-gray-400 leading-relaxed mb-4">
                                    {item.summary}
                                </p>
                                <div className="flex items-center justify-between border-t border-white/5 pt-4">
                                    <span className="text-xs text-gray-500 font-mono">Source: {item.source}</span>
                                    <a 
                                        href={`https://www.google.com/search?q=${encodeURIComponent(item.headline + " Akwa Ibom")}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-akwa-orange hover:text-white transition-colors"
                                    >
                                        <ExternalLink size={16} />
                                    </a>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {!isLoading && news.length === 0 && (
                    <div className="text-center py-20 text-gray-500">
                        <Newspaper size={48} className="mx-auto mb-4 opacity-20" />
                        <p>No news found for this category right now.</p>
                    </div>
                )}
            </div>
        </div>
    );
};
