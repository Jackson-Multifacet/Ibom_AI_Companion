
import React, { useState } from 'react';
import { geminiService } from '../services/geminiService';
import { Map, Calendar, Compass, MapPin, Clock, ArrowRight, RefreshCw, Loader2, Navigation, CheckCircle, ChevronDown } from 'lucide-react';

interface Activity {
  time: string;
  title: string;
  description: string;
  location: string;
}

interface DayPlan {
  day: number;
  theme: string;
  activities: Activity[];
}

interface Itinerary {
  title: string;
  description: string;
  days: DayPlan[];
}

const INTERESTS = [
  "Food & Cuisine", "History & Culture", "Nature & Relaxation", 
  "Nightlife", "Shopping", "Adventure", "Art & Museums"
];

const AKWA_IBOM_LGAS = [
  "Abak", "Eastern Obolo", "Eket", "Esit Eket", "Essien Udim", "Etim Ekpo", 
  "Etinan", "Ibeno", "Ibesikpo Asutan", "Ibiono Ibom", "Ika", "Ikono", 
  "Ikot Abasi", "Ikot Ekpene", "Ini", "Itu", "Mbo", "Mkpat Enin", "Nsit Atai", 
  "Nsit Ibom", "Nsit Ubium", "Obot Akara", "Okobo", "Onna", "Oron", "Oruk Anam", 
  "Udung Uko", "Ukanafun", "Uruan", "Urue-Offong/Oruko", "Uyo"
];

export const WakaPlanner: React.FC = () => {
  const [step, setStep] = useState<'input' | 'loading' | 'result'>('input');
  const [location, setLocation] = useState('Uyo');
  const [days, setDays] = useState(1);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [itinerary, setItinerary] = useState<Itinerary | null>(null);

  const toggleInterest = (interest: string) => {
    setSelectedInterests(prev => 
      prev.includes(interest) 
        ? prev.filter(i => i !== interest)
        : [...prev, interest]
    );
  };

  const handleGenerate = async () => {
    if (selectedInterests.length === 0) {
      alert("Please select at least one interest!");
      return;
    }
    setStep('loading');
    try {
      const data = await geminiService.generateItinerary(location, days, selectedInterests);
      setItinerary(data);
      setStep('result');
    } catch (error) {
      console.error(error);
      alert("Failed to generate plan. Please try again.");
      setStep('input');
    }
  };

  const reset = () => {
    setItinerary(null);
    setStep('input');
    setSelectedInterests([]);
  };

  return (
    <div className="flex flex-col h-full bg-dark-bg text-white relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1577908861058-f9b8723c347f?q=80&w=2000')] bg-cover bg-center opacity-10 pointer-events-none"></div>

      {/* Header */}
      <div className="p-6 flex items-center justify-between z-10 border-b border-white/5 bg-dark-surface/50 backdrop-blur-md">
        <div>
           <h1 className="text-2xl font-bold flex items-center gap-2 text-white">
              <Map className="text-akwa-orange" />
              Waka Planner
           </h1>
           <p className="text-gray-400 text-sm">Smart itineraries for all 31 LGAs</p>
        </div>
        {step === 'result' && (
           <button onClick={reset} className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors">
              <RefreshCw size={14} /> Start Over
           </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 md:p-8 z-10 scrollbar-hide">
        
        {/* STEP 1: INPUT FORM */}
        {step === 'input' && (
          <div className="max-w-2xl mx-auto space-y-8 animate-fade-in-up">
             
             {/* Location & Duration */}
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                   <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                      <MapPin size={16} /> Destination (LGA)
                   </label>
                   <div className="relative">
                       <select 
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          className="w-full appearance-none bg-black/40 border border-white/10 rounded-xl p-3 text-white focus:border-akwa-orange outline-none"
                       >
                           {AKWA_IBOM_LGAS.map(lga => (
                               <option key={lga} value={lga} className="bg-gray-900 text-white">{lga}</option>
                           ))}
                       </select>
                       <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-gray-500">
                           <ChevronDown size={16} />
                       </div>
                   </div>
                   <p className="text-[10px] text-gray-500">Exploring {location}</p>
                </div>

                <div className="space-y-3">
                   <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                      <Calendar size={16} /> Duration (Days)
                   </label>
                   <div className="flex gap-2">
                      {[1, 2, 3].map(d => (
                         <button
                            key={d}
                            onClick={() => setDays(d)}
                            className={`flex-1 p-3 rounded-xl border text-sm font-bold transition-all ${days === d ? 'bg-blue-600 border-blue-600 text-white' : 'bg-black/30 border-white/10 hover:border-white/30 text-gray-300'}`}
                         >
                            {d} Day{d > 1 ? 's' : ''}
                         </button>
                      ))}
                   </div>
                </div>
             </div>

             {/* Interests */}
             <div className="space-y-3">
                <label className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                   <Compass size={16} /> Interests
                </label>
                <div className="flex flex-wrap gap-3">
                   {INTERESTS.map(interest => {
                      const isSelected = selectedInterests.includes(interest);
                      return (
                         <button
                            key={interest}
                            onClick={() => toggleInterest(interest)}
                            className={`px-4 py-2 rounded-full border text-sm transition-all flex items-center gap-2 ${isSelected ? 'bg-green-600 border-green-600 text-white shadow-lg shadow-green-900/30' : 'bg-black/30 border-white/10 hover:border-white/30 text-gray-300'}`}
                         >
                            {isSelected && <CheckCircle size={14} />}
                            {interest}
                         </button>
                      );
                   })}
                </div>
             </div>

             {/* Action */}
             <div className="pt-4">
                <button
                   onClick={handleGenerate}
                   className="w-full py-4 bg-gradient-to-r from-akwa-orange to-orange-700 hover:from-orange-500 hover:to-orange-600 text-white font-bold rounded-xl shadow-lg shadow-orange-900/40 transform hover:-translate-y-1 transition-all flex items-center justify-center gap-2"
                >
                   <Map size={20} /> Plan My Waka
                </button>
             </div>

          </div>
        )}

        {/* STEP 2: LOADING */}
        {step === 'loading' && (
          <div className="flex flex-col items-center justify-center h-full animate-fade-in">
             <div className="relative">
                <div className="absolute inset-0 bg-akwa-orange/20 blur-xl rounded-full animate-pulse"></div>
                <Loader2 size={64} className="text-akwa-orange animate-spin relative z-10" />
             </div>
             <h2 className="mt-8 text-xl font-bold text-white">Curating your experience...</h2>
             <p className="text-gray-400 mt-2">Checking the best spots in {location}</p>
          </div>
        )}

        {/* STEP 3: RESULT */}
        {step === 'result' && itinerary && (
           <div className="max-w-4xl mx-auto animate-fade-in-up pb-10">
              <div className="mb-8 text-center">
                 <h2 className="text-3xl font-bold text-white mb-2">{itinerary.title}</h2>
                 <p className="text-gray-400 max-w-xl mx-auto">{itinerary.description}</p>
              </div>

              <div className="space-y-8 relative">
                 {/* Timeline Line */}
                 <div className="absolute left-4 md:left-1/2 top-0 bottom-0 w-0.5 bg-gradient-to-b from-akwa-orange via-blue-500 to-green-500 opacity-30 hidden md:block"></div>

                 {itinerary.days.map((dayPlan, idx) => (
                    <div key={idx} className="relative">
                       {/* Day Header */}
                       <div className="flex flex-col md:items-center mb-6">
                          <div className="inline-block bg-akwa-orange text-white font-bold px-4 py-1 rounded-full text-sm shadow-lg mb-2 z-10">
                             Day {dayPlan.day}
                          </div>
                          <h3 className="text-xl font-bold text-blue-300">{dayPlan.theme}</h3>
                       </div>

                       <div className="space-y-6">
                          {dayPlan.activities.map((act, actIdx) => (
                             <div key={actIdx} className={`flex flex-col md:flex-row gap-4 md:gap-0 ${actIdx % 2 === 0 ? 'md:flex-row-reverse' : ''}`}>
                                
                                {/* Timeline Dot (Desktop) */}
                                <div className="hidden md:flex absolute left-1/2 transform -translate-x-1/2 items-center justify-center w-4 h-4 rounded-full bg-dark-bg border-2 border-akwa-orange z-10 mt-6"></div>

                                {/* Content Side */}
                                <div className="md:w-1/2 p-2">
                                   <div className={`bg-dark-surface/80 border border-white/10 hover:border-akwa-orange/50 p-5 rounded-2xl shadow-lg transition-all hover:-translate-y-1 group ${actIdx % 2 === 0 ? 'md:ml-8' : 'md:mr-8'}`}>
                                      
                                      <div className="flex items-center justify-between mb-3">
                                         <div className="flex items-center gap-2 text-akwa-orange font-mono text-xs font-bold bg-orange-900/20 px-2 py-1 rounded-lg">
                                            <Clock size={12} /> {act.time}
                                         </div>
                                         <a 
                                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(act.location)}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="p-2 bg-white/5 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors"
                                            title="View on Map"
                                         >
                                            <Navigation size={14} />
                                         </a>
                                      </div>

                                      <h4 className="text-lg font-bold text-white mb-2">{act.title}</h4>
                                      <p className="text-sm text-gray-400 mb-3 leading-relaxed">{act.description}</p>
                                      
                                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                                         <MapPin size={12} />
                                         <span className="truncate">{act.location}</span>
                                      </div>

                                   </div>
                                </div>
                                
                                {/* Spacer Side */}
                                <div className="md:w-1/2"></div>
                             </div>
                          ))}
                       </div>
                    </div>
                 ))}
              </div>

              <div className="mt-12 text-center p-6 bg-white/5 rounded-2xl border border-white/5">
                 <p className="text-sm text-gray-400 mb-4">Want to save this plan?</p>
                 <button className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold transition-colors">
                    Export to PDF (Coming Soon)
                 </button>
              </div>
           </div>
        )}

      </div>
    </div>
  );
};
