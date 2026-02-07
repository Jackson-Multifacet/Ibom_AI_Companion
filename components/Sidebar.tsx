
import React, { useState } from 'react';
import { SUGGESTED_TOPICS, PREDEFINED_COMPANIONS } from '../constants';
import { Heart, LogOut, Users, Plus, Check, Bot, Sparkles, BookOpen, Settings, X, User, MessageSquare, Gamepad2, PlusCircle, MessageCircle, Upload, MapPin, GraduationCap, Map, ShoppingBag, Feather, Newspaper } from 'lucide-react';
import { signOut, updateProfile } from 'firebase/auth';
import { auth } from '../services/firebase';
import { api } from '../services/api'; // Import Backend API
import { Companion, ViewMode } from '../types';

interface SidebarProps {
  onSelectTopic: (prompt: string) => void;
  onSelectCompanion: (companion: Companion) => void;
  currentCompanion: Companion;
  currentView: ViewMode;
  onChangeView: (view: ViewMode) => void;
  onNewChat: () => void;
  chatHistory: {id: string, title: string, date: Date}[];
  currentSessionId: string;
  onLoadSession: (id: string) => void;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
    onSelectTopic, 
    onSelectCompanion, 
    currentCompanion, 
    currentView, 
    onChangeView, 
    onNewChat,
    chatHistory,
    currentSessionId,
    onLoadSession,
    onCloseMobile
}) => {
  const [showCompanions, setShowCompanions] = useState(false);
  const [customName, setCustomName] = useState('');
  const [isCreatingCustom, setIsCreatingCustom] = useState(false);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  
  // Settings State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [newName, setNewName] = useState(auth?.currentUser?.displayName || '');
  const [newBio, setNewBio] = useState('');
  const [newLGA, setNewLGA] = useState('');
  const [profileImage, setProfileImage] = useState<string | null>(auth?.currentUser?.photoURL || null);

  const handleLogout = async () => {
    if (auth) {
      await signOut(auth);
    }
  };

  const handleImgError = (id: string) => {
    setImgErrors(prev => ({ ...prev, [id]: true }));
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (customName.trim()) {
        const newCompanion: Companion = {
            id: `custom-${Date.now()}`,
            name: customName,
            role: 'State Guide',
            personality: 'Friendly & Helpful',
            isCustom: true,
            // Updated to 9.x for consistency and better quality
            avatarUrl: `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(customName)}&skinColor=black`,
            voiceName: 'Puck' // Default voice
        };
        onSelectCompanion(newCompanion);
        setCustomName('');
        setIsCreatingCustom(false);
        setShowCompanions(false);
        onCloseMobile();
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          const reader = new FileReader();
          reader.onloadend = () => {
              setProfileImage(reader.result as string);
          };
          reader.readAsDataURL(file);
      }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if(auth?.currentUser && newName.trim()) {
        // 1. Update Firebase Auth (Basic Info)
        await updateProfile(auth.currentUser, {
            displayName: newName,
            photoURL: profileImage
        });

        // 2. Sync Extended Info to Django Backend
        await api.syncUser(auth.currentUser, {
            bio: newBio,
            lga: newLGA
        });

        setIsSettingsOpen(false);
        window.location.reload(); 
    }
  };

  const handleNavClick = (view: ViewMode) => {
      onChangeView(view);
      onCloseMobile();
  };

  return (
    <div className="flex flex-col h-full bg-dark-surface border-r border-white/5 text-gray-200 transition-colors duration-500 relative">
      {/* Brand */}
      <div className="p-6 border-b border-white/5 bg-gradient-to-r from-akwa-orange/10 to-transparent flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-br from-akwa-orange to-orange-700 p-2 rounded-lg shadow-lg shadow-orange-900/20">
            <Heart className="text-white fill-white animate-pulse-slow" size={20} />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-wide text-white">Ibom AI</h2>
            <p className="text-[10px] text-gray-400 uppercase tracking-widest">The State Companion</p>
          </div>
        </div>
        
        <button 
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 hover:bg-white/5 rounded-full text-gray-400 hover:text-white transition-colors"
        >
            <Settings size={18} />
        </button>
      </div>

      {/* Navigation Buttons */}
      <div className="grid grid-cols-4 gap-2 px-3 mt-4">
        <button 
            onClick={() => handleNavClick('chat')}
            className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all border ${currentView === 'chat' ? 'bg-akwa-orange text-white border-akwa-orange shadow-lg shadow-orange-900/20' : 'bg-white/5 text-gray-400 border-white/5 hover:bg-white/10'}`}
        >
            <MessageSquare size={16} className="mb-1" />
            <span className="text-[8px] font-bold uppercase tracking-widest">Chat</span>
        </button>
        <button 
            onClick={() => handleNavClick('news')}
            className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all border ${currentView === 'news' ? 'bg-red-600 text-white border-red-600 shadow-lg shadow-red-900/20' : 'bg-white/5 text-gray-400 border-white/5 hover:bg-white/10'}`}
        >
            <Newspaper size={16} className="mb-1" />
            <span className="text-[8px] font-bold uppercase tracking-widest">News</span>
        </button>
        <button 
            onClick={() => handleNavClick('market')}
            className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all border ${currentView === 'market' ? 'bg-yellow-600 text-white border-yellow-600 shadow-lg shadow-yellow-900/20' : 'bg-white/5 text-gray-400 border-white/5 hover:bg-white/10'}`}
        >
            <ShoppingBag size={16} className="mb-1" />
            <span className="text-[8px] font-bold uppercase tracking-widest">Market</span>
        </button>
        <button 
            onClick={() => handleNavClick('tales')}
            className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all border ${currentView === 'tales' ? 'bg-pink-600 text-white border-pink-600 shadow-lg shadow-pink-900/20' : 'bg-white/5 text-gray-400 border-white/5 hover:bg-white/10'}`}
        >
            <Feather size={16} className="mb-1" />
            <span className="text-[8px] font-bold uppercase tracking-widest">Tales</span>
        </button>
        <button 
            onClick={() => handleNavClick('planner')}
            className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all border ${currentView === 'planner' ? 'bg-orange-500 text-white border-orange-500 shadow-lg shadow-orange-900/20' : 'bg-white/5 text-gray-400 border-white/5 hover:bg-white/10'}`}
        >
            <Map size={16} className="mb-1" />
            <span className="text-[8px] font-bold uppercase tracking-widest">Waka</span>
        </button>
        <button 
            onClick={() => handleNavClick('learn')}
            className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all border ${currentView === 'learn' ? 'bg-green-600 text-white border-green-600 shadow-lg shadow-green-900/20' : 'bg-white/5 text-gray-400 border-white/5 hover:bg-white/10'}`}
        >
            <GraduationCap size={16} className="mb-1" />
            <span className="text-[8px] font-bold uppercase tracking-widest">Learn</span>
        </button>
        <button 
            onClick={() => handleNavClick('community')}
            className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all border ${currentView === 'community' ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-900/20' : 'bg-white/5 text-gray-400 border-white/5 hover:bg-white/10'}`}
        >
            <Users size={16} className="mb-1" />
            <span className="text-[8px] font-bold uppercase tracking-widest">Tribe</span>
        </button>
        <button 
            onClick={() => handleNavClick('games')}
            className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all border ${currentView === 'games' ? 'bg-purple-600 text-white border-purple-600 shadow-lg shadow-purple-900/20' : 'bg-white/5 text-gray-400 border-white/5 hover:bg-white/10'}`}
        >
            <Gamepad2 size={16} className="mb-1" />
            <span className="text-[8px] font-bold uppercase tracking-widest">Play</span>
        </button>
      </div>

      {/* Main Navigation List */}
      <div className="flex-1 overflow-y-auto py-6 px-4 space-y-8">
        
        {/* Chat Actions (Only in Chat View) */}
        {currentView === 'chat' && (
            <div className="animate-slide-in">
                <button 
                    onClick={() => { onNewChat(); onCloseMobile(); }}
                    className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-akwa-orange/50 transition-all group mb-6"
                >
                    <div className="p-1.5 bg-akwa-orange/20 rounded-lg text-akwa-orange group-hover:bg-akwa-orange group-hover:text-white transition-colors">
                        <PlusCircle size={18} />
                    </div>
                    <span className="font-semibold text-sm">New Conversation</span>
                </button>

                {/* History */}
                {chatHistory.length > 0 && (
                    <div className="mb-6">
                         <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 px-2">
                            Recent History
                        </h3>
                        <div className="space-y-1">
                            {chatHistory.map(session => (
                                <button
                                    key={session.id}
                                    onClick={() => { onLoadSession(session.id); onCloseMobile(); }}
                                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs transition-all text-left ${currentSessionId === session.id ? 'bg-white/10 text-white' : 'text-gray-400 hover:bg-white/5 hover:text-gray-200'}`}
                                >
                                    <MessageCircle size={14} />
                                    <span className="truncate">{session.title}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        )}

        {/* Companion Selector */}
        <div className="animate-slide-in" style={{ animationDelay: '0.1s' }}>
             <button 
                onClick={() => setShowCompanions(!showCompanions)}
                className="flex items-center justify-between w-full text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 px-2 hover:text-akwa-orange transition-colors"
             >
                <span>Select Model</span>
                <Users size={14} />
             </button>
             
             {showCompanions ? (
                <div className="bg-black/40 rounded-xl p-2 space-y-2 animate-fade-in-up border border-white/10">
                    {PREDEFINED_COMPANIONS.map(comp => (
                        <button
                            key={comp.id}
                            onClick={() => {
                                onSelectCompanion(comp);
                                setShowCompanions(false);
                                onCloseMobile();
                            }}
                            className={`w-full flex items-center gap-3 p-2 rounded-lg transition-all ${currentCompanion.id === comp.id ? 'bg-white/10 shadow-sm border border-white/5' : 'hover:bg-white/5'}`}
                        >
                            <div className="w-8 h-8 rounded-full bg-dark-bg border border-white/10 overflow-hidden flex items-center justify-center">
                                {!imgErrors[comp.id] ? (
                                    <img 
                                        src={comp.avatarUrl} 
                                        alt={comp.name} 
                                        onError={() => handleImgError(comp.id)}
                                        className="w-full h-full object-cover" 
                                    />
                                ) : (
                                    <Bot size={16} className="text-gray-400" />
                                )}
                            </div>
                            <div className="text-left flex-1">
                                <p className="text-sm font-bold text-white">{comp.name}</p>
                                <p className="text-[10px] text-gray-400">{comp.role}</p>
                            </div>
                            {currentCompanion.id === comp.id && <Check size={16} className="text-akwa-orange" />}
                        </button>
                    ))}
                    {!isCreatingCustom ? (
                        <button onClick={() => setIsCreatingCustom(true)} className="w-full flex items-center justify-center gap-2 p-2 rounded-lg border border-dashed border-white/20 text-xs hover:bg-white/5 text-gray-400 hover:text-white transition-colors">
                            <Plus size={14} /> <span>Create Custom</span>
                        </button>
                    ) : (
                        <form onSubmit={handleCreateCustom} className="flex gap-2 p-1">
                            <input type="text" value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder="Name..." className="flex-1 bg-black/50 rounded px-2 py-1 text-sm outline-none border border-white/20 focus:border-akwa-orange text-white" autoFocus />
                            <button type="submit" className="bg-akwa-orange text-white p-1 rounded hover:bg-orange-600"><Check size={16} /></button>
                        </form>
                    )}
                </div>
             ) : (
                 <div onClick={() => setShowCompanions(true)} className="flex items-center gap-3 px-3 py-3 bg-white/5 rounded-xl cursor-pointer hover:bg-white/10 transition-colors border border-white/5 group">
                     <div className="w-10 h-10 rounded-full bg-dark-bg border-2 border-white/10 group-hover:border-akwa-orange/50 transition-colors overflow-hidden flex items-center justify-center">
                         {!imgErrors[currentCompanion.id] ? (
                            <img src={currentCompanion.avatarUrl} alt={currentCompanion.name} onError={() => handleImgError(currentCompanion.id)} className="w-full h-full object-cover" />
                         ) : (
                            <Bot size={20} className="text-gray-400" />
                         )}
                     </div>
                     <div>
                         <p className="text-sm font-bold text-white">{currentCompanion.name}</p>
                         <p className="text-[10px] text-gray-400">{currentCompanion.role}</p>
                     </div>
                 </div>
             )}
        </div>
        
        {/* Cultural Tools (Only in Chat View) */}
        {currentView === 'chat' && (
            <div className="animate-slide-in" style={{ animationDelay: '0.15s' }}>
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 px-2">
                    Quick Prompts
                </h3>
                <div className="grid grid-cols-2 gap-2">
                    <button
                        onClick={() => { onSelectTopic("Tell me a random Akwa Ibom proverb, write it in Ibibio, translate it, and explain its meaning."); onCloseMobile(); }}
                        className="flex flex-col items-center gap-2 p-3 rounded-lg bg-black/20 hover:bg-white/5 hover:border-akwa-orange border border-white/5 transition-all text-center group"
                    >
                        <div className="p-2 rounded-full bg-gradient-to-br from-purple-900 to-indigo-900 group-hover:from-purple-700 group-hover:to-indigo-700">
                            <Sparkles size={16} className="text-purple-200" />
                        </div>
                        <span className="text-[10px] font-bold text-gray-400 group-hover:text-white">Daily Proverb</span>
                    </button>
                    <button
                        onClick={() => { onSelectTopic("Teach me 5 useful Ibibio phrases for a visitor."); onCloseMobile(); }}
                        className="flex flex-col items-center gap-2 p-3 rounded-lg bg-black/20 hover:bg-white/5 hover:border-akwa-orange border border-white/5 transition-all text-center group"
                    >
                        <div className="p-2 rounded-full bg-gradient-to-br from-green-900 to-emerald-900 group-hover:from-green-700 group-hover:to-emerald-700">
                            <BookOpen size={16} className="text-green-200" />
                        </div>
                        <span className="text-[10px] font-bold text-gray-400 group-hover:text-white">Phrasebook</span>
                    </button>
                </div>
            </div>
        )}

        {/* Suggested Topics Section */}
        {currentView === 'chat' && (
            <div className="animate-slide-in" style={{ animationDelay: '0.2s' }}>
            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 px-2">
                Explore Akwa Ibom
            </h3>
            <div className="space-y-1">
                {SUGGESTED_TOPICS.map((topic) => (
                <button
                    key={topic.id}
                    onClick={() => { onSelectTopic(topic.prompt); onCloseMobile(); }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-gray-400 hover:bg-white/5 hover:text-white transition-all text-left group"
                >
                    <span className="text-gray-600 group-hover:text-akwa-orange transition-colors">
                    {topic.icon}
                    </span>
                    <span>{topic.title}</span>
                </button>
                ))}
            </div>
            </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-white/5 bg-black/20">
        <button 
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-400 hover:bg-red-900/20 hover:text-red-400 transition-colors mb-2 group"
        >
           <LogOut size={16} className="group-hover:text-red-400" />
           <span>Sign Out</span>
        </button>
      </div>

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-dark-surface border border-white/10 rounded-2xl w-full max-w-sm p-6 shadow-2xl animate-scale-up max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        <User size={18} className="text-akwa-orange"/>
                        Profile Settings
                    </h3>
                    <button onClick={() => setIsSettingsOpen(false)} className="text-gray-500 hover:text-white">
                        <X size={20} />
                    </button>
                </div>
                
                <form onSubmit={saveSettings}>
                    {/* Image Upload */}
                    <div className="flex flex-col items-center mb-6">
                        <div className="w-20 h-20 rounded-full bg-black/40 border-2 border-dashed border-gray-600 flex items-center justify-center overflow-hidden relative group cursor-pointer mb-2">
                            {profileImage ? (
                                <img src={profileImage} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                                <User size={30} className="text-gray-500" />
                            )}
                            <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <Upload size={20} className="text-white" />
                            </div>
                            <input type="file" accept="image/*" onChange={handleImageUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                        </div>
                        <span className="text-[10px] text-gray-400">Tap to change photo</span>
                    </div>

                    <div className="space-y-4 mb-6">
                        <div>
                            <label className="text-xs text-gray-400 uppercase font-bold">Display Name</label>
                            <input 
                                type="text" 
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                                className="w-full bg-black/50 border border-white/10 rounded-lg p-3 mt-1 text-white focus:border-akwa-orange outline-none text-sm"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-gray-400 uppercase font-bold">Bio</label>
                            <input 
                                type="text" 
                                value={newBio}
                                onChange={(e) => setNewBio(e.target.value)}
                                placeholder="Tell us about yourself..."
                                className="w-full bg-black/50 border border-white/10 rounded-lg p-3 mt-1 text-white focus:border-akwa-orange outline-none text-sm"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-gray-400 uppercase font-bold">LGA</label>
                            <div className="relative">
                                <MapPin size={14} className="absolute left-3 top-3.5 text-gray-500" />
                                <input 
                                    type="text" 
                                    value={newLGA}
                                    onChange={(e) => setNewLGA(e.target.value)}
                                    placeholder="e.g. Uyo, Eket"
                                    className="w-full bg-black/50 border border-white/10 rounded-lg p-3 pl-9 mt-1 text-white focus:border-akwa-orange outline-none text-sm"
                                />
                            </div>
                        </div>
                    </div>
                    <button type="submit" className="w-full bg-gradient-to-r from-akwa-orange to-orange-700 hover:bg-orange-600 text-white font-bold py-3 rounded-lg transition-colors shadow-lg">
                        Save Changes
                    </button>
                </form>
            </div>
        </div>
      )}
    </div>
  );
};
