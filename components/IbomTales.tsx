
import React, { useState, useRef, useEffect } from 'react';
import { geminiService } from '../services/geminiService';
import { Feather, BookOpen, Sparkles, ArrowRight, RefreshCw, Loader2, Image as ImageIcon, Moon, Shuffle } from 'lucide-react';

interface StorySegment {
    title?: string;
    content: string;
    choices: string[];
    visualPrompt: string;
    imageUrl?: string;
}

const ALL_STORY_STARTERS = [
    { title: "The Tortoise & The Shell", prompt: "Why the Tortoise (Ikut) has a cracked shell. A classic lesson on greed." },
    { title: "The Twin Palm Trees", prompt: "A legend about two palm trees that grew together in Uyo, symbolizing unity." },
    { title: "The Fisherman's Promise", prompt: "A fisherman in Ibeno who made a deal with the water spirit (Ndem)." },
    { title: "The Feast of Ekpe", prompt: "A mysterious story set during a masquerade festival." },
    { title: "The Wrestling Match", prompt: "A young wrestler from Ikot Ekpene who challenged a spirit to a match." },
    { title: "The Talking Drum of Oron", prompt: "A mysterious drum in Oron that warned villagers of danger." },
    { title: "The Forbidden Forest", prompt: "A brave hunter from Etim Ekpo enters the Evil Forest." },
    { title: "The River Goddess", prompt: "A tale of the beautiful Ndem in the Kwa Iboe River." },
    { title: "Why the Sun Lives in the Sky", prompt: "An Efik/Ibibio creation myth about the Sun, Moon, and Water." },
    { title: "The King's Lost Bead", prompt: "A quest through the hills of Itu to find a royal bead." },
    { title: "The New Yam Festival", prompt: "A story of gratitude and harvest in Mkpat Enin." },
    { title: "The Python's Secret", prompt: "A girl in Nsit Ubium who discovered she could talk to pythons." },
    { title: "The Market of Spirits", prompt: "A trader from Abak who accidentally entered a night market of spirits." },
    { title: "The Wise Elder of Onna", prompt: "How an old woman saved her village with a riddle." }
];

export const IbomTales: React.FC = () => {
    const [view, setView] = useState<'menu' | 'story'>('menu');
    const [history, setHistory] = useState<StorySegment[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [loadingImage, setLoadingImage] = useState(false);
    const [displayedStories, setDisplayedStories] = useState(ALL_STORY_STARTERS.slice(0, 4));
    const [isGeneratingTales, setIsGeneratingTales] = useState(false);
    
    // For auto-scrolling
    const bottomRef = useRef<HTMLDivElement>(null);

    // Initial random shuffle of static stories
    useEffect(() => {
        shuffleStaticStories();
    }, []);

    const shuffleStaticStories = () => {
        const shuffled = [...ALL_STORY_STARTERS].sort(() => 0.5 - Math.random());
        setDisplayedStories(shuffled.slice(0, 4));
    };

    const handleSummonFreshTales = async () => {
        setIsGeneratingTales(true);
        try {
            // Fetch dynamic new story ideas from AI
            const newTales = await geminiService.generateStoryStarters();
            if (newTales && newTales.length > 0) {
                setDisplayedStories(newTales);
            } else {
                // Fallback if API fails/returns empty
                shuffleStaticStories();
            }
        } catch (e) {
            console.error("Failed to generate tales", e);
            shuffleStaticStories(); // Fallback
        } finally {
            setIsGeneratingTales(false);
        }
    };

    const startStory = async (prompt: string) => {
        setIsLoading(true);
        setView('story');
        setHistory([]);
        try {
            const data = await geminiService.startStory(prompt);
            const segment: StorySegment = { ...data };
            setHistory([segment]);
            
            // Generate Image in background
            generateImageForSegment(0, data.visualPrompt);
        } catch (e) {
            console.error(e);
            alert("The storyteller is taking a break. Try again.");
            setView('menu');
        } finally {
            setIsLoading(false);
        }
    };

    const makeChoice = async (choice: string) => {
        setIsLoading(true);
        try {
            // Simplified context: just last segment content
            const context = history.map(h => h.content).join(" ");
            const data = await geminiService.continueStory([context], choice);
            
            const newSegment: StorySegment = { ...data };
            setHistory(prev => [...prev, newSegment]);
            
            // Generate Image
            generateImageForSegment(history.length, data.visualPrompt);
        } catch (e) {
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    const generateImageForSegment = async (index: number, prompt: string) => {
        setLoadingImage(true);
        try {
            const imgUrl = await geminiService.generateAkwaIbomImage(prompt + ", folklore style, warm lighting, storybook illustration");
            setHistory(prev => prev.map((seg, i) => i === index ? { ...seg, imageUrl: imgUrl } : seg));
        } catch (e) {
            console.error("Image gen failed", e);
        } finally {
            setLoadingImage(false);
        }
    };

    useEffect(() => {
        if (bottomRef.current) {
            bottomRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [history, isLoading]);

    return (
        <div className="flex flex-col h-full bg-[#0a0502] text-orange-50 relative overflow-hidden font-serif">
            {/* Ambient Background */}
            <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?q=80&w=2000')] bg-cover bg-center opacity-20 pointer-events-none"></div>
            <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-transparent to-black/90 pointer-events-none"></div>

            {/* Header */}
            <div className="p-6 flex items-center justify-between z-10 border-b border-white/5 bg-black/40 backdrop-blur-md">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-orange-900/30 rounded-full border border-orange-500/30">
                        <Feather className="text-akwa-orange" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-orange-100 tracking-wide">Ibom Tales</h1>
                        <p className="text-orange-400/60 text-xs uppercase tracking-widest font-sans">Folklore & Legends</p>
                    </div>
                </div>
                {view === 'story' && (
                     <button onClick={() => setView('menu')} className="text-sm text-orange-400 hover:text-white flex items-center gap-2 font-sans">
                         <BookOpen size={16} /> Library
                     </button>
                )}
            </div>

            <div className="flex-1 overflow-y-auto z-10 scrollbar-hide">
                {view === 'menu' ? (
                    <div className="p-6 md:p-12 max-w-5xl mx-auto">
                        <div className="text-center mb-12">
                            <h2 className="text-4xl md:text-5xl font-bold text-orange-100 mb-4 drop-shadow-lg">Gather by the Moonlight</h2>
                            <p className="text-lg text-orange-300/80 max-w-2xl mx-auto italic mb-6">
                                "In the village square, under the Udara tree, the elders speak. Choose a tale, or summon new legends from the spirits."
                            </p>
                            
                            <button 
                                onClick={handleSummonFreshTales}
                                disabled={isGeneratingTales}
                                className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-gradient-to-r from-akwa-orange to-orange-700 hover:from-orange-500 hover:to-orange-600 text-white shadow-lg shadow-orange-900/40 transition-all font-sans text-sm font-bold uppercase tracking-wider transform hover:-translate-y-1"
                            >
                                {isGeneratingTales ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        <span>Consulting Spirits...</span>
                                    </>
                                ) : (
                                    <>
                                        <Sparkles size={16} />
                                        <span>Summon New Tales</span>
                                    </>
                                )}
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in-up">
                            {displayedStories.map((story, i) => (
                                <button
                                    key={i}
                                    onClick={() => startStory(story.prompt)}
                                    className="group relative h-48 rounded-2xl overflow-hidden border border-orange-900/30 hover:border-orange-500/50 transition-all shadow-2xl"
                                >
                                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent z-10"></div>
                                    <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1442544213729-6a15f1611937?q=80&w=1000')] bg-cover bg-center opacity-40 group-hover:scale-110 transition-transform duration-700"></div>
                                    
                                    <div className="absolute bottom-0 left-0 p-6 z-20 w-full text-left">
                                        <h3 className="text-2xl font-bold text-orange-100 mb-2 group-hover:text-akwa-orange transition-colors">{story.title}</h3>
                                        <p className="text-sm text-gray-400 font-sans group-hover:text-gray-300 line-clamp-2">{story.prompt}</p>
                                    </div>
                                    <div className="absolute top-4 right-4 z-20 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <div className="p-2 bg-akwa-orange rounded-full text-white shadow-lg">
                                            <ArrowRight size={20} />
                                        </div>
                                    </div>
                                </button>
                            ))}
                            
                            {/* Custom Story Input */}
                            <div className="relative h-48 rounded-2xl overflow-hidden border border-dashed border-orange-500/30 hover:border-akwa-orange/60 transition-all bg-white/5 flex flex-col items-center justify-center p-6 text-center group cursor-pointer"
                                 onClick={() => {
                                     const custom = prompt("What legend shall we tell tonight?");
                                     if(custom) startStory(custom);
                                 }}
                            >
                                <Feather className="text-orange-400 mb-3 group-hover:animate-pulse" size={32} />
                                <h3 className="text-xl font-bold text-orange-200">Tell Your Own Tale</h3>
                                <p className="text-xs text-orange-500/60 font-sans mt-2">Enter any topic or character</p>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="max-w-3xl mx-auto p-4 md:p-8 pb-32">
                        {history.map((seg, i) => (
                            <div key={i} className="mb-12 animate-fade-in-up">
                                {seg.title && (
                                    <h2 className="text-4xl font-bold text-center text-akwa-orange mb-8 drop-shadow-md border-b border-orange-900/30 pb-4">{seg.title}</h2>
                                )}
                                
                                {/* Image Container */}
                                <div className="w-full aspect-video rounded-2xl overflow-hidden mb-6 bg-black/50 border border-orange-900/20 shadow-2xl relative group">
                                    {seg.imageUrl ? (
                                        <>
                                            <img src={seg.imageUrl} alt="Story scene" className="w-full h-full object-cover animate-fade-in" />
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-60"></div>
                                        </>
                                    ) : (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center text-orange-500/30">
                                            {loadingImage && i === history.length - 1 ? (
                                                <>
                                                    <Loader2 size={32} className="animate-spin mb-2" />
                                                    <span className="text-xs font-sans uppercase tracking-widest">Painting Scene...</span>
                                                </>
                                            ) : (
                                                <ImageIcon size={48} />
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div className="prose prose-invert prose-lg max-w-none text-orange-100/90 leading-relaxed drop-shadow-sm bg-black/20 p-6 rounded-xl border border-white/5">
                                    <p className="first-letter:text-5xl first-letter:font-bold first-letter:text-akwa-orange first-letter:float-left first-letter:mr-3 first-letter:mt-[-10px]">
                                        {seg.content}
                                    </p>
                                </div>
                            </div>
                        ))}

                        {/* Loading State */}
                        {isLoading && (
                            <div className="flex flex-col items-center justify-center py-12 animate-pulse">
                                <div className="p-4 bg-orange-900/20 rounded-full mb-4">
                                    <Moon className="text-orange-400 animate-pulse" size={32} />
                                </div>
                                <p className="text-orange-400/60 text-sm font-sans uppercase tracking-widest">The spirits are whispering...</p>
                            </div>
                        )}

                        {/* Choices */}
                        {!isLoading && history.length > 0 && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8" ref={bottomRef}>
                                {history[history.length - 1].choices && history[history.length - 1].choices.length > 0 ? (
                                    history[history.length - 1].choices.map((choice, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => makeChoice(choice)}
                                            className="p-6 text-left rounded-xl bg-gradient-to-br from-orange-900/20 to-black border border-orange-500/20 hover:border-akwa-orange/60 hover:bg-orange-900/30 transition-all group"
                                        >
                                            <span className="text-xs text-orange-500 font-bold uppercase tracking-wider mb-1 block group-hover:text-akwa-orange">Option {idx + 1}</span>
                                            <span className="text-lg text-orange-100 font-medium group-hover:text-white">{choice}</span>
                                        </button>
                                    ))
                                ) : (
                                    <div className="col-span-full text-center py-8">
                                        <p className="text-2xl text-akwa-orange font-bold mb-4">The End</p>
                                        <button 
                                            onClick={() => setView('menu')}
                                            className="px-8 py-3 bg-white/10 hover:bg-white/20 rounded-full text-white font-sans text-sm font-bold uppercase tracking-widest transition-colors"
                                        >
                                            Tell Another Tale
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};
