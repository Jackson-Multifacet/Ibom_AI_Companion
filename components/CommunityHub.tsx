
import React, { useState, useEffect, useRef } from 'react';
import { User } from 'firebase/auth';
import { api } from '../services/api'; // Use Backend API
import { Companion, Message, Sender, UserProfile, BuddyStatus, BuddyRequest } from '../types';
import { Users, Search, MessageCircle, MoreVertical, Plus, Send, ArrowLeft, Bot, MapPin, Shield, UserPlus, Check, X, Clock, UserCheck, Loader2 } from 'lucide-react';
import { geminiService } from '../services/geminiService';

interface CommunityHubProps {
    user: User;
    companion: Companion;
}

interface Group {
    id: string;
    name: string;
    description: string;
    members: number;
    avatarBg: string;
}

export const CommunityHub: React.FC<CommunityHubProps> = ({ user, companion }) => {
    // Navigation State
    const [activeTab, setActiveTab] = useState<'tribes' | 'buddies' | 'requests'>('tribes');
    const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
    const [tribes, setTribes] = useState<Group[]>([]); // Loaded from backend
    const [isLoading, setIsLoading] = useState(false);
    
    // Create Tribe State
    const [isCreatingTribe, setIsCreatingTribe] = useState(false);
    const [newTribeName, setNewTribeName] = useState('');
    const [newTribeDesc, setNewTribeDesc] = useState('');

    // Chat State
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Social State
    const [buddies, setBuddies] = useState<UserProfile[]>([]);
    const [requests, setRequests] = useState<BuddyRequest[]>([]);
    const [sentRequests, setSentRequests] = useState<string[]>([]);
    
    // Search State
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    
    // Profile Modal State
    const [viewingProfile, setViewingProfile] = useState<UserProfile | null>(null);

    // --- LOAD DATA FROM BACKEND ---
    const loadTribes = async () => {
        setIsLoading(true);
        try {
            const data = await api.getTribes();
            if (data && data.length > 0) setTribes(data);
        } catch (error) {
            console.error("Failed to load tribes", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadTribes();
    }, []);

    useEffect(() => {
        const loadRequests = async () => {
            if (user) {
                const data = await api.getBuddyRequests(user.uid);
                if (data) setRequests(data);
            }
        };
        if (activeTab === 'requests') loadRequests();
    }, [activeTab, user]);

    // Initial Chat Load
    useEffect(() => {
        if (selectedGroup) {
            setMessages([
                {
                    id: '1',
                    text: `Welcome to ${selectedGroup.name}! Assume positive intent.`,
                    sender: Sender.MEMBER,
                    senderName: 'System',
                    timestamp: new Date(Date.now() - 100000)
                },
            ]);
        }
    }, [selectedGroup]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // --- Search Users ---
    useEffect(() => {
        const delayDebounceFn = setTimeout(async () => {
            if (searchQuery.length > 1) {
                setIsSearching(true);
                const results = await api.searchUsers(searchQuery, user.uid);
                setSearchResults(results);
                setIsSearching(false);
            } else {
                setSearchResults([]);
            }
        }, 500);

        return () => clearTimeout(delayDebounceFn);
    }, [searchQuery, user.uid]);

    // --- Actions ---

    const handleCreateTribe = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTribeName.trim()) return;
        
        const tribe = await api.createTribe(newTribeName, newTribeDesc);
        if (tribe && !tribe.error) {
            setTribes(prev => [...prev, tribe]);
            setIsCreatingTribe(false);
            setNewTribeName('');
            setNewTribeDesc('');
        }
    };

    const handleSendMessage = async () => {
        if (!input.trim()) return;

        const newUserMsg: Message = {
            id: Date.now().toString(),
            text: input,
            sender: Sender.USER,
            timestamp: new Date()
        };

        setMessages(prev => [...prev, newUserMsg]);
        const currentInput = input;
        setInput('');

        // Simulate Response
        if (currentInput.toLowerCase().includes('@ima')) {
             try {
                const cleanPrompt = currentInput.replace('@ima', '').trim();
                const response = await geminiService.sendMessage(`Context: Group chat for ${selectedGroup?.name}. User asked: "${cleanPrompt}". Answer briefly.`);
                
                setTimeout(() => {
                    const botMsg: Message = {
                        id: (Date.now() + 1).toString(),
                        text: response.text,
                        sender: Sender.BOT,
                        timestamp: new Date()
                    };
                    setMessages(prev => [...prev, botMsg]);
                }, 1000);
             } catch (e) { console.error(e); }
        }
    };

    const getBuddyStatus = (targetId: string): BuddyStatus => {
        if (buddies.some(b => b.id === targetId)) return 'buddies';
        if (sentRequests.includes(targetId)) return 'pending_sent';
        if (requests.some(r => r.fromUser.id === targetId)) return 'pending_received';
        return 'none';
    };

    const handleSendRequest = async (targetId: string) => {
        setSentRequests(prev => [...prev, targetId]);
        await api.sendBuddyRequest(user.uid, targetId);
    };

    const handleAcceptRequest = (req: BuddyRequest) => {
        setBuddies(prev => [...prev, req.fromUser]);
        setRequests(prev => prev.filter(r => r.id !== req.id));
        if (viewingProfile?.id === req.fromUser.id) {
            setViewingProfile({...req.fromUser});
        }
    };

    const handleRejectRequest = (reqId: string) => {
        setRequests(prev => prev.filter(r => r.id !== reqId));
    };

    const handleUnfriend = (targetId: string) => {
        setBuddies(prev => prev.filter(b => b.id !== targetId));
    };

    // --- Renderers ---

    const renderCreateTribeModal = () => {
        if (!isCreatingTribe) return null;
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
                <div className="bg-dark-surface border border-white/10 rounded-2xl w-full max-w-sm shadow-2xl p-6 animate-scale-up">
                    <h3 className="text-xl font-bold text-white mb-4">Create New Tribe</h3>
                    <form onSubmit={handleCreateTribe} className="space-y-4">
                        <div>
                            <label className="text-xs text-gray-400 font-bold uppercase">Tribe Name</label>
                            <input 
                                value={newTribeName}
                                onChange={(e) => setNewTribeName(e.target.value)}
                                className="w-full bg-black/50 border border-white/10 rounded-lg p-3 mt-1 text-white focus:border-akwa-orange outline-none"
                                placeholder="e.g. Uyo Gamers"
                                required
                            />
                        </div>
                        <div>
                            <label className="text-xs text-gray-400 font-bold uppercase">Description</label>
                            <textarea 
                                value={newTribeDesc}
                                onChange={(e) => setNewTribeDesc(e.target.value)}
                                className="w-full bg-black/50 border border-white/10 rounded-lg p-3 mt-1 text-white focus:border-akwa-orange outline-none resize-none h-24"
                                placeholder="What is this tribe about?"
                            />
                        </div>
                        <div className="flex gap-2 pt-2">
                             <button type="button" onClick={() => setIsCreatingTribe(false)} className="flex-1 py-3 text-gray-400 hover:text-white transition-colors">Cancel</button>
                             <button type="submit" className="flex-1 bg-akwa-orange hover:bg-orange-600 text-white font-bold py-3 rounded-xl transition-colors">Create Tribe</button>
                        </div>
                    </form>
                </div>
            </div>
        );
    }

    const renderProfileModal = () => {
        if (!viewingProfile) return null;
        
        const status = getBuddyStatus(viewingProfile.id);

        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
                <div className="bg-dark-surface border border-white/10 rounded-2xl w-full max-w-sm shadow-2xl relative overflow-hidden animate-scale-up">
                    {/* Header Background */}
                    <div className="h-24 bg-gradient-to-r from-akwa-orange to-orange-800"></div>
                    
                    {/* Close Button */}
                    <button 
                        onClick={() => setViewingProfile(null)}
                        className="absolute top-2 right-2 p-2 bg-black/40 rounded-full text-white hover:bg-black/60 transition-colors"
                    >
                        <X size={16} />
                    </button>

                    <div className="px-6 pb-6 -mt-10">
                        {/* Avatar */}
                        <div className="w-20 h-20 rounded-full border-4 border-dark-surface bg-gray-800 overflow-hidden shadow-lg">
                            <img src={viewingProfile.avatar} alt={viewingProfile.name} className="w-full h-full object-cover" />
                        </div>
                        
                        <div className="mt-3">
                            <h3 className="text-xl font-bold text-white flex items-center gap-2">
                                {viewingProfile.name}
                                {viewingProfile.isOnline && <span className="w-2 h-2 rounded-full bg-green-500"></span>}
                            </h3>
                            <p className="text-gray-400 text-sm">{viewingProfile.role}</p>
                            
                            <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
                                <MapPin size={12} />
                                <span>{viewingProfile.lga || 'Akwa Ibom'}</span>
                            </div>

                            <p className="mt-4 text-sm text-gray-300 leading-relaxed bg-white/5 p-3 rounded-lg border border-white/5">
                                {viewingProfile.bio || "No bio yet."}
                            </p>
                        </div>

                        {/* Actions */}
                        <div className="mt-6 flex gap-3">
                            {status === 'none' && (
                                <button 
                                    onClick={() => handleSendRequest(viewingProfile.id)}
                                    className="flex-1 bg-akwa-orange hover:bg-orange-600 text-white py-2 rounded-lg font-bold text-sm transition-colors flex items-center justify-center gap-2"
                                >
                                    <UserPlus size={16} /> Connect
                                </button>
                            )}
                            
                            {status === 'pending_sent' && (
                                <button disabled className="flex-1 bg-gray-700 text-gray-400 py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-2 cursor-not-allowed">
                                    <Clock size={16} /> Sent
                                </button>
                            )}
                            
                            {status === 'buddies' && (
                                <button 
                                    onClick={() => handleUnfriend(viewingProfile.id)}
                                    className="flex-1 bg-red-900/30 hover:bg-red-900/50 text-red-400 border border-red-900/50 py-2 rounded-lg font-bold text-sm transition-colors"
                                >
                                    Unfriend
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="flex flex-col h-full bg-dark-bg text-gray-100 relative overflow-hidden">
            {renderProfileModal()}
            {renderCreateTribeModal()}

            {/* Top Navigation */}
            <div className="flex items-center justify-between p-4 border-b border-white/10 bg-dark-surface/50 backdrop-blur-md">
                {selectedGroup ? (
                    <div className="flex items-center gap-3">
                        <button onClick={() => setSelectedGroup(null)} className="p-2 hover:bg-white/10 rounded-full text-gray-400">
                            <ArrowLeft size={20} />
                        </button>
                        <div className={`w-10 h-10 rounded-full ${selectedGroup.avatarBg} flex items-center justify-center text-white font-bold`}>
                            {selectedGroup.name[0]}
                        </div>
                        <div>
                            <h2 className="font-bold text-white">{selectedGroup.name}</h2>
                            <p className="text-xs text-gray-400">{selectedGroup.members} members</p>
                        </div>
                    </div>
                ) : (
                    <div className="flex gap-2 bg-black/20 p-1 rounded-xl w-full max-w-md mx-auto">
                        <button 
                            onClick={() => setActiveTab('tribes')}
                            className={`flex-1 py-2 px-4 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${activeTab === 'tribes' ? 'bg-white/10 text-white shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}
                        >
                            Tribes
                        </button>
                        <button 
                            onClick={() => setActiveTab('buddies')}
                            className={`flex-1 py-2 px-4 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${activeTab === 'buddies' ? 'bg-white/10 text-white shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}
                        >
                            Buddies
                        </button>
                        <button 
                            onClick={() => setActiveTab('requests')}
                            className={`flex-1 py-2 px-4 rounded-lg text-xs font-bold uppercase tracking-wider transition-all relative ${activeTab === 'requests' ? 'bg-white/10 text-white shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}
                        >
                            Requests
                            {requests.length > 0 && <span className="absolute top-1 right-2 w-2 h-2 bg-akwa-orange rounded-full"></span>}
                        </button>
                    </div>
                )}
            </div>

            {/* Main Content Area */}
            <div className="flex-1 overflow-hidden relative">
                {selectedGroup ? (
                    // GROUP CHAT VIEW
                    <div className="flex flex-col h-full">
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {messages.map((msg) => (
                                <div key={msg.id} className={`flex ${msg.sender === Sender.USER ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[80%] rounded-2xl p-3 ${
                                        msg.sender === Sender.USER 
                                            ? 'bg-blue-600 text-white rounded-tr-none' 
                                            : 'bg-white/10 text-gray-200 rounded-tl-none'
                                    }`}>
                                        {msg.sender !== Sender.USER && (
                                            <p className="text-[10px] text-gray-400 font-bold mb-1">{msg.senderName || 'Member'}</p>
                                        )}
                                        <p className="text-sm">{msg.text}</p>
                                        <p className="text-[9px] opacity-50 text-right mt-1">{msg.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                                    </div>
                                </div>
                            ))}
                            <div ref={messagesEndRef} />
                        </div>
                        
                        <div className="p-4 bg-dark-surface border-t border-white/10 flex gap-2">
                            <input 
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                placeholder={`Message ${selectedGroup.name}...`}
                                className="flex-1 bg-black/50 border border-white/10 rounded-full px-4 py-3 text-sm text-white focus:border-blue-500 outline-none"
                            />
                            <button 
                                onClick={handleSendMessage}
                                disabled={!input.trim()}
                                className="bg-blue-600 text-white p-3 rounded-full hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <Send size={18} />
                            </button>
                        </div>
                    </div>
                ) : (
                    // TABS VIEW
                    <div className="h-full overflow-y-auto p-4">
                        {isLoading && (
                            <div className="flex justify-center p-8">
                                <Loader2 className="animate-spin text-gray-500" />
                            </div>
                        )}

                        {/* TRIBES LIST */}
                        {!isLoading && activeTab === 'tribes' && (
                            <>
                                <button 
                                    onClick={() => setIsCreatingTribe(true)}
                                    className="w-full mb-6 py-4 rounded-2xl bg-gradient-to-r from-akwa-orange/10 to-transparent border border-akwa-orange/30 text-akwa-orange font-bold flex items-center justify-center gap-2 hover:bg-akwa-orange/20 transition-all"
                                >
                                    <Plus size={20} /> Create New Tribe
                                </button>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {tribes.map(tribe => (
                                        <button 
                                            key={tribe.id}
                                            onClick={() => setSelectedGroup(tribe)}
                                            className="bg-dark-surface border border-white/5 hover:border-white/20 p-5 rounded-2xl text-left transition-all group hover:-translate-y-1"
                                        >
                                            <div className="flex items-start justify-between mb-4">
                                                <div className={`w-12 h-12 rounded-xl ${tribe.avatarBg} flex items-center justify-center shadow-lg`}>
                                                    <Users className="text-white" size={24} />
                                                </div>
                                                <span className="bg-white/5 text-gray-400 text-xs px-2 py-1 rounded-lg">
                                                    {tribe.members} Members
                                                </span>
                                            </div>
                                            <h3 className="text-lg font-bold text-white mb-1 group-hover:text-blue-400 transition-colors">{tribe.name}</h3>
                                            <p className="text-sm text-gray-500 line-clamp-2">{tribe.description}</p>
                                        </button>
                                    ))}
                                    {tribes.length === 0 && (
                                        <div className="col-span-full text-center py-10 text-gray-500">
                                            No tribes found. Be the first to create one!
                                        </div>
                                    )}
                                </div>
                            </>
                        )}

                        {/* BUDDIES LIST & SEARCH */}
                        {activeTab === 'buddies' && (
                            <div className="space-y-6 max-w-2xl mx-auto">
                                {/* Search Bar */}
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-gray-500">
                                        <Search size={18} />
                                    </div>
                                    <input 
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Search people by name, LGA, or email..."
                                        className="w-full bg-black/40 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white focus:border-akwa-orange outline-none placeholder-gray-600 transition-all"
                                    />
                                    {isSearching && <Loader2 size={16} className="absolute inset-y-0 right-3 my-auto animate-spin text-gray-500" />}
                                </div>

                                {/* Search Results */}
                                {searchQuery && (
                                    <div className="space-y-2">
                                        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest">Search Results</h4>
                                        {searchResults.length > 0 ? searchResults.map(person => (
                                            <div key={person.id} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5 animate-fade-in-up">
                                                 <div className="flex items-center gap-3" onClick={() => setViewingProfile(person)}>
                                                    <div className="w-10 h-10 rounded-full bg-gray-700 overflow-hidden cursor-pointer">
                                                        <img src={person.avatar} alt={person.name} className="w-full h-full object-cover" />
                                                    </div>
                                                    <div>
                                                        <h4 className="font-bold text-white text-sm cursor-pointer hover:underline">{person.name}</h4>
                                                        <p className="text-xs text-gray-500">{person.lga || 'No LGA'}</p>
                                                    </div>
                                                </div>
                                                {getBuddyStatus(person.id) === 'none' && (
                                                     <button 
                                                        onClick={() => handleSendRequest(person.id)}
                                                        className="p-2 bg-akwa-orange/10 text-akwa-orange hover:bg-akwa-orange/20 rounded-full"
                                                        title="Add Friend"
                                                    >
                                                        <UserPlus size={18} />
                                                    </button>
                                                )}
                                                {getBuddyStatus(person.id) === 'pending_sent' && <Clock size={18} className="text-gray-500" />}
                                                {getBuddyStatus(person.id) === 'buddies' && <Check size={18} className="text-green-500" />}
                                            </div>
                                        )) : (
                                            <div className="text-center py-4 text-gray-600 text-sm">No users found matching "{searchQuery}"</div>
                                        )}
                                    </div>
                                )}

                                {/* Existing Buddies */}
                                {!searchQuery && (
                                    <>
                                        <div className="bg-blue-900/20 border border-blue-900/50 p-4 rounded-xl flex items-center gap-3 mb-6">
                                            <UserCheck className="text-blue-400" />
                                            <div>
                                                <h4 className="text-sm font-bold text-blue-200">Your Circle</h4>
                                                <p className="text-xs text-blue-300/70">People you have connected with.</p>
                                            </div>
                                        </div>
                                        
                                        {buddies.length > 0 ? buddies.map(buddy => (
                                            <div key={buddy.id} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
                                                <div className="flex items-center gap-3" onClick={() => setViewingProfile(buddy)}>
                                                    <div className="w-10 h-10 rounded-full bg-gray-700 overflow-hidden cursor-pointer">
                                                        <img src={buddy.avatar} alt={buddy.name} className="w-full h-full object-cover" />
                                                    </div>
                                                    <div>
                                                        <h4 className="font-bold text-white text-sm cursor-pointer hover:underline">{buddy.name}</h4>
                                                        <p className="text-xs text-gray-500">{buddy.role}</p>
                                                    </div>
                                                </div>
                                                <button className="p-2 hover:bg-white/10 rounded-full text-gray-400">
                                                    <MessageCircle size={18} />
                                                </button>
                                            </div>
                                        )) : (
                                            <div className="text-center py-12 text-gray-500">
                                                <Users size={48} className="mx-auto mb-4 opacity-20" />
                                                <p>You haven't connected with anyone yet.</p>
                                                <p className="text-xs mt-2">Use the search bar above to find friends!</p>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        )}

                        {/* REQUESTS LIST */}
                        {activeTab === 'requests' && (
                             <div className="space-y-3 max-w-2xl mx-auto">
                                {requests.length > 0 ? requests.map(req => (
                                    <div key={req.id} className="flex items-center justify-between p-4 bg-dark-surface border border-white/10 rounded-xl animate-fade-in-up">
                                        <div className="flex items-center gap-3" onClick={() => setViewingProfile(req.fromUser)}>
                                            <div className="w-12 h-12 rounded-full bg-gray-700 overflow-hidden cursor-pointer">
                                                <img src={req.fromUser.avatar} alt={req.fromUser.name} className="w-full h-full object-cover" />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-white cursor-pointer hover:underline">{req.fromUser.name}</h4>
                                                <p className="text-xs text-gray-500">{req.fromUser.lga}</p>
                                                <p className="text-[10px] text-gray-600 mt-1">Sent a connection request</p>
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            <button 
                                                onClick={() => handleAcceptRequest(req)}
                                                className="p-2 bg-green-900/30 text-green-400 hover:bg-green-900/50 rounded-lg border border-green-900/50"
                                                title="Accept"
                                            >
                                                <Check size={18} />
                                            </button>
                                            <button 
                                                onClick={() => handleRejectRequest(req.id)}
                                                className="p-2 bg-red-900/30 text-red-400 hover:bg-red-900/50 rounded-lg border border-red-900/50"
                                                title="Reject"
                                            >
                                                <X size={18} />
                                            </button>
                                        </div>
                                    </div>
                                )) : (
                                    <div className="text-center py-12 text-gray-500">
                                        <p>No pending requests.</p>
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
