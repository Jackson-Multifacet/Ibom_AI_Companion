
import React, { useState, useEffect } from 'react';
import { geminiService } from '../services/geminiService'; // Changed from api
import { Companion } from '../types';
import { BrainCircuit, Trophy, Loader2, CheckCircle, XCircle, Gamepad2, AlignLeft, HelpCircle, ArrowLeft } from 'lucide-react';

interface GameHouseProps {
    companion: Companion;
}

interface Question {
    text: string;
    options: string[];
    answer: string;
}

interface UserStats {
    totalScore: number;
    highScoreTrivia: number;
    highScoreScramble: number;
    highScoreRiddle: number;
    level: string;
}

type GameType = 'menu' | 'trivia' | 'scramble' | 'riddle';

export const GameHouse: React.FC<GameHouseProps> = ({ companion }) => {
    const [activeGame, setActiveGame] = useState<GameType>('menu');
    const [stats, setStats] = useState<UserStats>({
        totalScore: 0,
        highScoreTrivia: 0,
        highScoreScramble: 0,
        highScoreRiddle: 0,
        level: 'Novice'
    });

    // Game Logic State
    const [gameState, setGameState] = useState<'start' | 'loading' | 'playing' | 'result'>('start');
    const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
    const [scrambleWord, setScrambleWord] = useState<{scrambled: string, original: string, hint: string} | null>(null);
    const [riddle, setRiddle] = useState<{question: string, answer: string} | null>(null);
    const [userAnswer, setUserAnswer] = useState('');
    const [score, setScore] = useState(0);
    const [streak, setStreak] = useState(0);
    const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);

    // Load Stats on Mount
    useEffect(() => {
        const savedStats = localStorage.getItem('ibom_game_stats');
        if (savedStats) {
            setStats(JSON.parse(savedStats));
        }
    }, []);

    // Update Level based on score
    useEffect(() => {
        let newLevel = 'Novice';
        if (stats.totalScore > 100) newLevel = 'Apprentice';
        if (stats.totalScore > 500) newLevel = 'Warrior';
        if (stats.totalScore > 1000) newLevel = 'Chief';
        if (stats.totalScore > 2500) newLevel = 'Elder';
        if (stats.totalScore > 5000) newLevel = 'Legend';

        if (newLevel !== stats.level) {
            updateStats({ level: newLevel });
        }
    }, [stats.totalScore]);

    const updateStats = (newStats: Partial<UserStats>) => {
        const updated = { ...stats, ...newStats };
        setStats(updated);
        localStorage.setItem('ibom_game_stats', JSON.stringify(updated));
    };

    const returnToMenu = () => {
        setActiveGame('menu');
        setGameState('start');
        setScore(0);
        setStreak(0);
    };

    // --- GAME 1: TRIVIA LOGIC ---
    const generateTrivia = async () => {
        setGameState('loading');
        setFeedback(null);
        try {
            // Direct Gemini Call (Client Side)
            const question = await geminiService.generateTrivia();
            setCurrentQuestion(question);
            setGameState('playing');
        } catch (e: any) {
            console.error("Gen Error", e);
            // Fallback
            setCurrentQuestion({ 
                text: "What is the capital of Akwa Ibom?", 
                options: ["Uyo", "Eket", "Oron", "Ikot Ekpene"], 
                answer: "Uyo" 
            });
            setGameState('playing');
        }
    };

    const handleTriviaAnswer = (option: string) => {
        if (!currentQuestion) return;
        if (option === currentQuestion.answer) {
            const points = 10 + (streak * 2);
            setScore(s => s + points);
            setStreak(s => s + 1);
            setFeedback('correct');
            updateStats({ 
                totalScore: stats.totalScore + points,
                highScoreTrivia: Math.max(stats.highScoreTrivia, score + points)
            });
        } else {
            setStreak(0);
            setFeedback('wrong');
        }
        setTimeout(() => { setFeedback(null); generateTrivia(); }, 1500);
    };

    // --- GAME 2: SCRAMBLE LOGIC ---
    const generateScramble = async () => {
        setGameState('loading');
        setFeedback(null);
        setUserAnswer('');
        try {
            const word = await geminiService.generateScramble();
            setScrambleWord(word);
            setGameState('playing');
        } catch (e) {
            setScrambleWord({ original: "ABASI", scrambled: "SAIBA", hint: "God" });
            setGameState('playing');
        }
    };

    const checkScramble = () => {
        if (!scrambleWord) return;
        if (userAnswer.trim().toUpperCase() === scrambleWord.original.toUpperCase()) {
            const points = 15;
            setScore(s => s + points);
            setFeedback('correct');
            updateStats({ 
                totalScore: stats.totalScore + points,
                highScoreScramble: Math.max(stats.highScoreScramble, score + points)
            });
            setTimeout(() => { setFeedback(null); generateScramble(); }, 1500);
        } else {
            setFeedback('wrong');
            setTimeout(() => setFeedback(null), 1000);
        }
    };

    // --- GAME 3: RIDDLE LOGIC ---
    const generateRiddle = async () => {
        setGameState('loading');
        setFeedback(null);
        setUserAnswer('');
        try {
            const data = await geminiService.generateRiddle();
            setRiddle(data);
            setGameState('playing');
        } catch (e) {
            setRiddle({ question: "I am green and white, leafy and loved. What am I?", answer: "Afang" });
            setGameState('playing');
        }
    };

    const checkRiddle = () => {
        if (!riddle) return;
        if (userAnswer.toLowerCase().includes(riddle.answer.toLowerCase()) || riddle.answer.toLowerCase().includes(userAnswer.toLowerCase())) {
             const points = 20;
            setScore(s => s + points);
            setFeedback('correct');
            updateStats({ 
                totalScore: stats.totalScore + points,
                highScoreRiddle: Math.max(stats.highScoreRiddle, score + points)
            });
            setTimeout(() => { setFeedback(null); generateRiddle(); }, 1500);
        } else {
            setFeedback('wrong');
             setTimeout(() => setFeedback(null), 1000);
        }
    };

    return (
        <div className="flex flex-col h-full bg-dark-bg text-white relative overflow-hidden">
            <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1545558014-8692077e9b5c?q=80&w=2000')] bg-cover bg-center opacity-10 pointer-events-none"></div>

            {activeGame === 'menu' ? (
                <div className="flex-1 overflow-y-auto p-6 z-10 relative">
                    {/* Header Stats */}
                    <div className="flex justify-between items-center mb-8 bg-white/5 p-6 rounded-2xl border border-white/10 backdrop-blur-md shadow-xl">
                        <div className="flex items-center gap-4">
                            <div className="bg-gradient-to-br from-yellow-500 to-orange-600 w-16 h-16 rounded-full flex items-center justify-center shadow-lg">
                                <Trophy size={32} className="text-white" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold">{stats.level}</h2>
                                <p className="text-gray-400 text-sm">Total Score: <span className="text-akwa-orange font-mono">{stats.totalScore}</span></p>
                            </div>
                        </div>
                    </div>

                    <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
                        <Gamepad2 className="text-purple-500" />
                        Select a Game
                    </h1>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Game Card 1 */}
                        <button onClick={() => { setActiveGame('trivia'); generateTrivia(); }} className="bg-dark-surface border border-white/10 p-6 rounded-2xl hover:border-purple-500 hover:scale-105 transition-all text-left group relative overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            <BrainCircuit size={40} className="text-purple-400 mb-4" />
                            <h3 className="text-xl font-bold mb-1">Ibom Trivia</h3>
                            <p className="text-sm text-gray-500 mb-4">Test your knowledge of history & culture.</p>
                            <div className="text-xs font-mono text-gray-400">High Score: {stats.highScoreTrivia}</div>
                        </button>

                        {/* Game Card 2 */}
                        <button onClick={() => { setActiveGame('scramble'); generateScramble(); }} className="bg-dark-surface border border-white/10 p-6 rounded-2xl hover:border-blue-500 hover:scale-105 transition-all text-left group relative overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            <AlignLeft size={40} className="text-blue-400 mb-4" />
                            <h3 className="text-xl font-bold mb-1">Ibibio Scramble</h3>
                            <p className="text-sm text-gray-500 mb-4">Unscramble words from the mother tongue.</p>
                            <div className="text-xs font-mono text-gray-400">High Score: {stats.highScoreScramble}</div>
                        </button>

                        {/* Game Card 3 */}
                        <button onClick={() => { setActiveGame('riddle'); generateRiddle(); }} className="bg-dark-surface border border-white/10 p-6 rounded-2xl hover:border-green-500 hover:scale-105 transition-all text-left group relative overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-br from-green-900/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            <HelpCircle size={40} className="text-green-400 mb-4" />
                            <h3 className="text-xl font-bold mb-1">Riddle Master</h3>
                            <p className="text-sm text-gray-500 mb-4">Solve riddles given by the Elders.</p>
                            <div className="text-xs font-mono text-gray-400">High Score: {stats.highScoreRiddle}</div>
                        </button>
                    </div>
                </div>
            ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-6 relative z-10 w-full max-w-2xl mx-auto">
                    {/* Game Header */}
                    <div className="w-full flex justify-between items-center mb-8">
                        <button onClick={returnToMenu} className="flex items-center gap-2 text-gray-400 hover:text-white">
                            <ArrowLeft size={20} /> Exit
                        </button>
                        <div className="flex gap-2">
                            <div className="bg-white/10 px-4 py-2 rounded-full font-mono font-bold text-akwa-orange">
                                Score: {score}
                            </div>
                        </div>
                    </div>

                    {/* Game Content */}
                    {gameState === 'loading' ? (
                        <div className="flex flex-col items-center animate-pulse">
                            <Loader2 size={48} className="text-white animate-spin mb-4" />
                            <p className="text-gray-400">{companion.name} is preparing the challenge...</p>
                        </div>
                    ) : (
                        <div className="w-full bg-dark-surface border border-white/10 p-8 rounded-3xl shadow-2xl relative">
                            {/* Feedback Overlay */}
                            {feedback && (
                                <div className={`absolute inset-0 backdrop-blur-md flex items-center justify-center z-20 rounded-3xl ${feedback === 'correct' ? 'bg-green-900/60' : 'bg-red-900/60'}`}>
                                    {feedback === 'correct' ? <CheckCircle size={64} className="text-green-400" /> : <XCircle size={64} className="text-red-400" />}
                                </div>
                            )}

                            {activeGame === 'trivia' && currentQuestion && (
                                <>
                                    <h3 className="text-xl font-bold text-center mb-6">{currentQuestion.text}</h3>
                                    <div className="grid gap-3">
                                        {currentQuestion.options.map((opt, i) => (
                                            <button key={i} onClick={() => handleTriviaAnswer(opt)} className="p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-purple-500 transition-all text-left">
                                                {opt}
                                            </button>
                                        ))}
                                    </div>
                                </>
                            )}

                            {activeGame === 'scramble' && scrambleWord && (
                                <div className="text-center">
                                    <h3 className="text-sm text-gray-400 mb-2 uppercase tracking-widest">Unscramble this word</h3>
                                    <h2 className="text-5xl font-black text-blue-400 mb-4 tracking-widest">{scrambleWord.scrambled}</h2>
                                    <p className="text-sm text-gray-400 italic mb-6">Hint: {scrambleWord.hint}</p>
                                    <div className="flex gap-2">
                                        <input 
                                            type="text" 
                                            value={userAnswer}
                                            onChange={(e) => setUserAnswer(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && checkScramble()}
                                            className="flex-1 bg-black/50 border border-white/20 rounded-lg p-3 text-white text-center uppercase font-bold"
                                            placeholder="Type answer..."
                                        />
                                        <button onClick={checkScramble} className="bg-blue-600 p-3 rounded-lg"><CheckCircle size={24} /></button>
                                    </div>
                                </div>
                            )}

                            {activeGame === 'riddle' && riddle && (
                                <div className="text-center">
                                    <h3 className="text-lg font-medium text-gray-200 mb-6 italic">"{riddle.question}"</h3>
                                    <div className="flex gap-2">
                                        <input 
                                            type="text" 
                                            value={userAnswer}
                                            onChange={(e) => setUserAnswer(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && checkRiddle()}
                                            className="flex-1 bg-black/50 border border-white/20 rounded-lg p-3 text-white text-center font-bold"
                                            placeholder="Who/What am I?"
                                        />
                                        <button onClick={checkRiddle} className="bg-green-600 p-3 rounded-lg"><CheckCircle size={24} /></button>
                                    </div>
                                    <button onClick={() => { setFeedback('wrong'); setTimeout(() => {setFeedback(null); generateRiddle();}, 1500) }} className="mt-4 text-xs text-gray-500 underline">I give up</button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
