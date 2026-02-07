
import React, { useState, useEffect } from 'react';
import { ChatInterface } from './components/ChatInterface';
import { Sidebar } from './components/Sidebar';
import { GameHouse } from './components/GameHouse';
import { CommunityHub } from './components/CommunityHub';
import { LanguageTutor } from './components/LanguageTutor'; 
import { WakaPlanner } from './components/WakaPlanner'; 
import { IbomMarket } from './components/IbomMarket'; 
import { IbomTales } from './components/IbomTales'; 
import { IbomNews } from './components/IbomNews'; // New Import
import { AuthPage } from './components/AuthPage';
import { Menu, X, Loader2, Gamepad2, MessageSquare, Users, GraduationCap, Map, ShoppingBag, Feather, Newspaper } from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, isConfigured } from './services/firebase';
import { api } from './services/api'; 
import { PREDEFINED_COMPANIONS } from './constants';
import { Companion, ViewMode } from './types';

const App: React.FC = () => {
  const [user, setUser] = useState<User | any | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [currentCompanion, setCurrentCompanion] = useState<Companion>(PREDEFINED_COMPANIONS[0]);
  const [currentView, setCurrentView] = useState<ViewMode>('chat');
  const [sessionId, setSessionId] = useState<string>(`session-${Date.now()}`);
  const [chatHistory, setChatHistory] = useState<{id: string, title: string, date: Date}[]>([]);

  // Force Dark Mode
  useEffect(() => {
    document.documentElement.classList.add('dark');
    const saved = localStorage.getItem('ibom_chat_history');
    if (saved) {
        try {
            setChatHistory(JSON.parse(saved));
        } catch(e) {}
    }
  }, []);

  // Auth Listener & Backend Sync
  useEffect(() => {
    // If not configured, we still let it load but it will stay on AuthPage with error
    if (!isConfigured) {
      setLoading(false);
      return;
    }

    if (auth) {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
          setUser(currentUser);
          if (currentUser) {
              // Sync to Firestore
              await api.syncUser(currentUser);
          }
          setLoading(false);
        });
        return () => unsubscribe();
    }
  }, []);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  const handleTopicSelect = (topic: string) => {
    setSelectedTopic(topic);
    setCurrentView('chat'); 
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  const handleNewChat = () => {
      const newId = `session-${Date.now()}`;
      setChatHistory(prev => {
          const updated = [{ id: sessionId, title: `Chat ${new Date().toLocaleTimeString()}`, date: new Date() }, ...prev].slice(0, 10);
          localStorage.setItem('ibom_chat_history', JSON.stringify(updated));
          return updated;
      });
      setSessionId(newId);
      setCurrentView('chat');
      if (window.innerWidth < 768) setIsSidebarOpen(false);
  };

  const handleLoadSession = (id: string) => {
      setSessionId(id);
      setCurrentView('chat');
      if (window.innerWidth < 768) setIsSidebarOpen(false);
  };

  const getHeaderTitle = () => {
    switch(currentView) {
      case 'games': return 'Game House';
      case 'community': return 'Community Hub';
      case 'learn': return 'Language Tutor';
      case 'planner': return 'Waka Planner';
      case 'market': return 'Ibom Market';
      case 'tales': return 'Ibom Tales';
      case 'news': return 'Ibom News';
      default: return 'Chat';
    }
  };

  const getHeaderSubtitle = () => {
    switch(currentView) {
      case 'games': return 'Play, Learn & Compete';
      case 'community': return 'Connect with Akwa Ibomites';
      case 'learn': return 'Master Ibibio/Annang';
      case 'planner': return 'Smart Travel Itineraries';
      case 'market': return 'Smart Shopping & Cooking';
      case 'tales': return 'Interactive Folklore';
      case 'news': return 'The Town Crier';
      default: return `Talking to ${currentCompanion.name}`;
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-dark-bg text-akwa-orange">
        <Loader2 size={40} className="animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <AuthPage onLogin={() => {}} />; // Empty handler as demo login is removed
  }

  return (
    <div className="flex h-screen bg-dark-bg overflow-hidden relative">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-20 md:hidden transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed md:static inset-y-0 left-0 z-30 w-64 transform transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0
        shadow-2xl md:shadow-none border-r border-white/5
      `}>
        <Sidebar 
            onSelectTopic={handleTopicSelect} 
            onSelectCompanion={setCurrentCompanion}
            currentCompanion={currentCompanion}
            currentView={currentView}
            onChangeView={setCurrentView}
            onNewChat={handleNewChat}
            chatHistory={chatHistory}
            currentSessionId={sessionId}
            onLoadSession={handleLoadSession}
            onCloseMobile={() => setIsSidebarOpen(false)}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col w-full h-full relative">
        {/* Header */}
        <header className="bg-dark-surface/80 backdrop-blur-md shadow-sm border-b border-white/5 p-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <button 
              onClick={toggleSidebar}
              className="md:hidden p-2 hover:bg-white/10 rounded-lg text-akwa-orange transition-colors"
            >
              {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
            <div className="flex items-center gap-2">
              <img src={currentCompanion.avatarUrl} alt="Avatar" className="w-8 h-8 rounded-full border border-orange-500/30 hidden sm:block" />
              <div>
                <h1 className="text-xl font-bold text-akwa-orange tracking-tight flex items-center gap-2">
                  Ibom AI
                  <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded-full text-gray-400 font-normal border border-white/5 uppercase tracking-wide">
                    {getHeaderTitle()}
                  </span>
                </h1>
                <p className="text-[10px] text-gray-400 hidden sm:block uppercase tracking-wide">
                    {getHeaderSubtitle()}
                </p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-3 sm:gap-4">
            {/* View Toggle (Desktop) */}
            <div className="hidden md:flex bg-black/30 rounded-lg p-1 border border-white/10">
                <button 
                    onClick={() => setCurrentView('chat')}
                    className={`p-2 rounded-md transition-all ${currentView === 'chat' ? 'bg-white/10 text-akwa-orange shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}
                    title="Chat"
                >
                    <MessageSquare size={18} />
                </button>
                <button 
                    onClick={() => setCurrentView('news')}
                    className={`p-2 rounded-md transition-all ${currentView === 'news' ? 'bg-white/10 text-red-400 shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}
                    title="Ibom News"
                >
                    <Newspaper size={18} />
                </button>
                <button 
                    onClick={() => setCurrentView('planner')}
                    className={`p-2 rounded-md transition-all ${currentView === 'planner' ? 'bg-white/10 text-orange-400 shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}
                    title="Waka Planner"
                >
                    <Map size={18} />
                </button>
                <button 
                    onClick={() => setCurrentView('market')}
                    className={`p-2 rounded-md transition-all ${currentView === 'market' ? 'bg-white/10 text-yellow-500 shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}
                    title="Ibom Market"
                >
                    <ShoppingBag size={18} />
                </button>
                <button 
                    onClick={() => setCurrentView('tales')}
                    className={`p-2 rounded-md transition-all ${currentView === 'tales' ? 'bg-white/10 text-pink-400 shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}
                    title="Ibom Tales"
                >
                    <Feather size={18} />
                </button>
                <button 
                    onClick={() => setCurrentView('learn')}
                    className={`p-2 rounded-md transition-all ${currentView === 'learn' ? 'bg-white/10 text-green-400 shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}
                    title="Learn"
                >
                    <GraduationCap size={18} />
                </button>
                <button 
                    onClick={() => setCurrentView('community')}
                    className={`p-2 rounded-md transition-all ${currentView === 'community' ? 'bg-white/10 text-blue-400 shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}
                    title="Community"
                >
                    <Users size={18} />
                </button>
                <button 
                    onClick={() => setCurrentView('games')}
                    className={`p-2 rounded-md transition-all ${currentView === 'games' ? 'bg-white/10 text-purple-400 shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}
                    title="Game House"
                >
                    <Gamepad2 size={18} />
                </button>
            </div>

            <div className="flex items-center gap-1.5 bg-green-900/20 px-2 py-1 rounded-full border border-green-900/50">
              <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse"></span>
              <span className="text-xs font-medium text-green-400">Online</span>
            </div>
          </div>
        </header>

        {/* Main Area */}
        <main className="flex-1 overflow-hidden relative bg-dark-bg">
          {currentView === 'chat' ? (
              <ChatInterface 
                user={user}
                initialPrompt={selectedTopic} 
                onPromptConsumed={() => setSelectedTopic(null)} 
                companion={currentCompanion}
                sessionId={sessionId}
              />
          ) : currentView === 'games' ? (
              <GameHouse 
                companion={currentCompanion}
              />
          ) : currentView === 'learn' ? (
              <LanguageTutor 
                companion={currentCompanion}
              />
          ) : currentView === 'planner' ? (
              <WakaPlanner />
          ) : currentView === 'market' ? (
              <IbomMarket />
          ) : currentView === 'tales' ? (
              <IbomTales />
          ) : currentView === 'news' ? (
              <IbomNews />
          ) : (
              <CommunityHub 
                user={user}
                companion={currentCompanion}
              />
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
