
import React, { useState } from 'react';
import { geminiService } from '../services/geminiService';
import { ShoppingBag, TrendingUp, ChefHat, Wallet, Users, ArrowRight, Loader2, RefreshCw, ShoppingCart, CheckCircle } from 'lucide-react';

interface Ingredient {
    item: string;
    quantity: string;
    price: number;
}

interface ShoppingList {
    meal: string;
    summary: string;
    ingredients: Ingredient[];
    totalEstimate: number;
    cookingTip: string;
}

const MARKET_COMMODITIES = [
    { name: "Garri (Paint Bucket)", price: "₦3,200", trend: "up", loc: "Itam Market (Uyo)" },
    { name: "Palm Oil (Bottle)", price: "₦1,100", trend: "stable", loc: "Ikot Abasi" },
    { name: "Crayfish (Big Cup)", price: "₦700", trend: "down", loc: "Oron Beach" },
    { name: "Goat Meat (Kilo)", price: "₦4,500", trend: "up", loc: "Abak Market" },
    { name: "Periwinkle (Cup)", price: "₦150", trend: "stable", loc: "Eket" },
    { name: "Raffia Wine (Bottle)", price: "₦800", trend: "up", loc: "Ikot Ekpene" },
];

export const IbomMarket: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'watch' | 'chef'>('watch');
    const [budget, setBudget] = useState<number>(3000);
    const [people, setPeople] = useState<number>(2);
    const [preference, setPreference] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState<ShoppingList | null>(null);

    const handleBudgetCalc = async () => {
        setIsLoading(true);
        try {
            const data = await geminiService.generateShoppingList(budget, people, preference);
            setResult(data);
        } catch (e) {
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-full bg-dark-bg text-white relative overflow-hidden">
             <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1573486379567-c1d09d324647?q=80&w=2000')] bg-cover bg-center opacity-10 pointer-events-none"></div>

             {/* Header */}
             <div className="p-6 flex items-center justify-between z-10 border-b border-white/5 bg-dark-surface/50 backdrop-blur-md">
                 <div>
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <ShoppingBag className="text-akwa-orange" />
                        Ibom Market
                    </h1>
                    <p className="text-gray-400 text-sm">Real-time prices & smart budgeting</p>
                 </div>
                 
                 <div className="flex bg-black/30 rounded-lg p-1">
                     <button 
                        onClick={() => setActiveTab('watch')}
                        className={`px-4 py-2 rounded-md text-xs font-bold uppercase tracking-wider transition-all ${activeTab === 'watch' ? 'bg-white/10 text-white shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}
                     >
                        Price Watch
                     </button>
                     <button 
                        onClick={() => setActiveTab('chef')}
                        className={`px-4 py-2 rounded-md text-xs font-bold uppercase tracking-wider transition-all ${activeTab === 'chef' ? 'bg-white/10 text-akwa-orange shadow-sm' : 'text-gray-500 hover:text-gray-300'}`}
                     >
                        Budget Chef
                     </button>
                 </div>
             </div>

             <div className="flex-1 overflow-y-auto p-4 md:p-8 z-10 scrollbar-hide">
                 
                 {/* TAB 1: MARKET WATCH */}
                 {activeTab === 'watch' && (
                     <div className="animate-fade-in-up">
                         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                             {MARKET_COMMODITIES.map((item, i) => (
                                 <div key={i} className="bg-dark-surface border border-white/5 p-5 rounded-2xl hover:border-akwa-orange/30 transition-all group">
                                     <div className="flex justify-between items-start mb-2">
                                         <h3 className="font-bold text-lg text-white">{item.name}</h3>
                                         <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold ${item.trend === 'up' ? 'bg-red-900/30 text-red-400' : item.trend === 'down' ? 'bg-green-900/30 text-green-400' : 'bg-gray-800 text-gray-400'}`}>
                                             {item.trend === 'up' ? 'Rising' : item.trend === 'down' ? 'Falling' : 'Stable'}
                                         </span>
                                     </div>
                                     <div className="flex items-end gap-2 mb-2">
                                         <span className="text-3xl font-black text-akwa-orange">{item.price}</span>
                                     </div>
                                     <div className="flex items-center gap-1 text-xs text-gray-500">
                                         <TrendingUp size={12} />
                                         <span>Best price at {item.loc}</span>
                                     </div>
                                 </div>
                             ))}
                         </div>
                         <div className="mt-8 p-6 bg-blue-900/10 border border-blue-900/30 rounded-2xl flex gap-4 items-start">
                             <div className="p-3 bg-blue-900/20 rounded-full text-blue-400">
                                 <TrendingUp size={24} />
                             </div>
                             <div>
                                 <h3 className="font-bold text-blue-200">Market Insight</h3>
                                 <p className="text-sm text-blue-300/70 mt-1">Prices of Garri are expected to drop slightly next week as new harvest arrives from rural areas like Ini and Ika. Now is a good time to stock up on Palm Oil from Ikot Abasi.</p>
                             </div>
                         </div>
                     </div>
                 )}

                 {/* TAB 2: BUDGET CHEF */}
                 {activeTab === 'chef' && (
                     <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 animate-fade-in-up">
                         
                         {/* Input Section */}
                         <div className="space-y-6">
                             <div className="bg-dark-surface border border-white/10 p-6 rounded-2xl">
                                 <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                                     <ChefHat className="text-akwa-orange" /> Cooking Parameters
                                 </h3>
                                 
                                 <div className="space-y-4">
                                     <div>
                                         <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5 flex items-center gap-2">
                                             <Wallet size={14} /> Total Budget (₦)
                                         </label>
                                         <input 
                                             type="number" 
                                             value={budget}
                                             onChange={(e) => setBudget(Number(e.target.value))}
                                             className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white text-lg font-mono focus:border-akwa-orange outline-none"
                                         />
                                     </div>

                                     <div>
                                         <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5 flex items-center gap-2">
                                             <Users size={14} /> People to Feed
                                         </label>
                                         <div className="flex gap-2">
                                             {[1, 2, 4, 6, 10].map(num => (
                                                 <button
                                                    key={num}
                                                    onClick={() => setPeople(num)}
                                                    className={`flex-1 py-2 rounded-lg border text-sm font-bold transition-all ${people === num ? 'bg-akwa-orange border-akwa-orange text-white' : 'bg-black/30 border-white/10 text-gray-400 hover:bg-white/5'}`}
                                                 >
                                                     {num}
                                                 </button>
                                             ))}
                                         </div>
                                     </div>

                                     <div>
                                         <label className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                                             Preference (Optional)
                                         </label>
                                         <input 
                                             type="text" 
                                             value={preference}
                                             onChange={(e) => setPreference(e.target.value)}
                                             placeholder="e.g. No fish, Vegetarian, Afang"
                                             className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-white text-sm focus:border-akwa-orange outline-none"
                                         />
                                     </div>

                                     <button 
                                         onClick={handleBudgetCalc}
                                         disabled={isLoading}
                                         className="w-full py-4 bg-gradient-to-r from-akwa-orange to-orange-700 hover:from-orange-500 hover:to-orange-600 text-white font-bold rounded-xl shadow-lg shadow-orange-900/40 transform hover:-translate-y-1 transition-all flex items-center justify-center gap-2 mt-4"
                                     >
                                         {isLoading ? <Loader2 className="animate-spin" /> : <><ShoppingCart size={18} /> Price My Soup</>}
                                     </button>
                                 </div>
                             </div>
                         </div>

                         {/* Result Section */}
                         <div className="relative">
                             {result ? (
                                 <div className="bg-dark-surface border border-white/10 rounded-2xl overflow-hidden animate-scale-up">
                                     <div className="bg-gradient-to-r from-green-900 to-green-800 p-6 text-white">
                                         <div className="flex justify-between items-start">
                                            <div>
                                                <h2 className="text-2xl font-black">{result.meal}</h2>
                                                <p className="text-green-200 text-sm mt-1">{result.summary}</p>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-xs text-green-300 uppercase font-bold">Est. Cost</div>
                                                <div className="text-3xl font-mono font-bold">₦{result.totalEstimate}</div>
                                            </div>
                                         </div>
                                     </div>
                                     
                                     <div className="p-6">
                                         <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-4">Shopping List</h4>
                                         <div className="space-y-3 mb-6">
                                             {result.ingredients.map((ing, i) => (
                                                 <div key={i} className="flex justify-between items-center py-2 border-b border-white/5">
                                                     <div className="flex items-center gap-3">
                                                         <div className="w-2 h-2 rounded-full bg-akwa-orange"></div>
                                                         <div>
                                                             <div className="font-bold text-white">{ing.item}</div>
                                                             <div className="text-xs text-gray-500">{ing.quantity}</div>
                                                         </div>
                                                     </div>
                                                     <div className="font-mono text-gray-300">₦{ing.price}</div>
                                                 </div>
                                             ))}
                                         </div>

                                         <div className="bg-orange-900/10 border border-orange-900/30 p-4 rounded-xl">
                                             <div className="flex items-center gap-2 text-akwa-orange text-xs font-bold uppercase mb-2">
                                                 <ChefHat size={14} /> Market Woman's Tip
                                             </div>
                                             <p className="text-sm text-gray-300 italic">"{result.cookingTip}"</p>
                                         </div>
                                     </div>
                                 </div>
                             ) : (
                                 <div className="h-full flex flex-col items-center justify-center p-8 text-center border-2 border-dashed border-white/5 rounded-2xl bg-white/5">
                                     <ShoppingBag size={48} className="text-gray-600 mb-4" />
                                     <h3 className="text-xl font-bold text-gray-400">Your basket is empty</h3>
                                     <p className="text-gray-500 mt-2 max-w-xs">Enter your budget and details to let Ima calculate the best market list for you.</p>
                                 </div>
                             )}
                         </div>

                     </div>
                 )}
             </div>
        </div>
    );
};
