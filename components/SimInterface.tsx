import React, { useState, useEffect, useRef } from 'react';
import { World, GameEvent, NPC } from '../types';
import { advanceSimulation, createNPC, chatWithNPC, generateImage, evolveSpecies } from '../services/geminiService';
import { Activity, Dna, Shield, Users, MessageSquare, ChevronRight, Atom, Skull, Handshake, Swords, TrendingUp, Zap } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';

interface SimInterfaceProps {
  world: World;
  initialImage: string;
}

export const SimInterface: React.FC<SimInterfaceProps> = ({ world: initialWorld, initialImage }) => {
  const [world, setWorld] = useState<World>(initialWorld);
  const [currentImage, setCurrentImage] = useState<string>(initialImage);
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [inputAction, setInputAction] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'factions' | 'genetics' | 'chat'>('overview');
  const [currentNPC, setCurrentNPC] = useState<NPC | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);

  // Stats history for chart
  const [stabilityHistory, setStabilityHistory] = useState([{ year: 0, value: initialWorld.society.stability }]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events]);

  const handleSimulationAdvance = async () => {
    if (!inputAction.trim()) return;
    setIsProcessing(true);
    try {
      let result;
      
      // Check if we are in genetics tab to route to specific evolution function
      if (activeTab === 'genetics') {
          result = await evolveSpecies(world, inputAction);
      } else {
          result = await advanceSimulation(world, inputAction);
      }

      const { event, visualPrompt } = result;
      
      // Update World State
      const newYear = (events.length + 1) * 10;
      
      const updatedWorld = {
          ...world,
          // Update society if provided, otherwise keep current
          society: event.updatedSociety || world.society,
          // Update species if provided (evolution events)
          dominantSpecies: event.updatedSpecies || world.dominantSpecies
      };
      
      setWorld(updatedWorld);
      setEvents(prev => [...prev, { ...event, year: newYear }]);
      
      if (event.updatedSociety) {
        setStabilityHistory(prev => [...prev, { year: newYear, value: event.updatedSociety!.stability }]);
      }
      
      setInputAction('');

      // Generate new visual
      const newImg = await generateImage(`Cinematic shot, ${world.type} planet. ${visualPrompt}. Highly detailed, 8k resolution.`);
      if (newImg) setCurrentImage(newImg);

    } catch (error) {
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSummonNPC = async () => {
      setIsProcessing(true);
      try {
          const npc = await createNPC(world);
          setCurrentNPC(npc);
          setActiveTab('chat');
      } catch (e) {
          console.error(e);
      } finally {
          setIsProcessing(false);
      }
  }

  const handleChatSend = async () => {
      if (!currentNPC || !chatInput.trim()) return;
      const message = chatInput;
      setChatInput('');
      setIsChatting(true);
      
      const updatedNPC = { ...currentNPC };
      updatedNPC.dialogueHistory.push({ role: 'user', text: message });
      setCurrentNPC(updatedNPC); 

      try {
          const response = await chatWithNPC(updatedNPC, world, message);
          updatedNPC.dialogueHistory.push({ role: 'model', text: response });
          setCurrentNPC({ ...updatedNPC });
      } catch (e) {
          console.error(e);
      } finally {
          setIsChatting(false);
      }
  };

  // Genetics Chart Data
  const geneticsData = [
      { subject: 'Strength', A: world.dominantSpecies.genetics.strength, fullMark: 100 },
      { subject: 'Intelligence', A: world.dominantSpecies.genetics.intelligence, fullMark: 100 },
      { subject: 'Adaptability', A: world.dominantSpecies.genetics.adaptability, fullMark: 100 },
      { subject: 'Aggression', A: world.dominantSpecies.genetics.aggression, fullMark: 100 },
      { subject: 'Evolution Stage', A: (world.dominantSpecies.evolutionStage || 1) * 10, fullMark: 100 },
  ];

  return (
    <div className="h-screen w-full flex flex-col md:flex-row overflow-hidden bg-black text-cyan-100">
      
      {/* LEFT PANEL: VISUAL & CONTEXT */}
      <div className="w-full md:w-1/3 lg:w-1/4 border-r border-gray-800 flex flex-col bg-gray-950">
        <div className="h-64 md:h-80 w-full relative overflow-hidden border-b border-cyan-900/30 group">
            <div className="absolute inset-0 bg-cyan-500/10 z-10 pointer-events-none animate-pulse-slow"></div>
            <img 
                src={currentImage} 
                alt="Simulation View" 
                className="w-full h-full object-cover transition-transform duration-1000 hover:scale-110"
            />
            <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black to-transparent p-4 z-20">
                <h2 className="text-2xl font-header font-bold text-white drop-shadow-md">{world.name}</h2>
                <span className="text-xs text-cyan-400 uppercase tracking-widest flex items-center gap-2">
                    {world.type} <span className="w-1 h-1 rounded-full bg-gray-500"></span> Era: {world.society.currentEra}
                </span>
            </div>
        </div>

        <div className="p-6 flex-1 overflow-y-auto custom-scrollbar">
            <div className="mb-6">
                 <h3 className="text-xs font-bold text-gray-500 uppercase mb-2">Biomes</h3>
                 <div className="flex flex-wrap gap-2">
                     {world.biomes && world.biomes.map((b, i) => (
                         <span key={i} className="text-xs bg-gray-900 text-gray-400 border border-gray-800 px-2 py-1 rounded-full">{b}</span>
                     ))}
                 </div>
            </div>

            <h3 className="text-sm font-bold text-gray-500 uppercase mb-4 flex items-center gap-2">
                <Dna className="w-4 h-4" /> Dominant Species
            </h3>
            <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-800 mb-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-2 opacity-20">
                    <Dna className="w-12 h-12" />
                </div>
                <div className="text-lg font-bold text-white mb-1">{world.dominantSpecies.name}</div>
                <p className="text-sm text-gray-400 mb-3">{world.dominantSpecies.appearance}</p>
                <div className="space-y-2">
                    <StatBar label="STR" value={world.dominantSpecies.genetics.strength} />
                    <StatBar label="INT" value={world.dominantSpecies.genetics.intelligence} />
                    <StatBar label="ADP" value={world.dominantSpecies.genetics.adaptability} />
                </div>
            </div>

            <h3 className="text-sm font-bold text-gray-500 uppercase mb-4 flex items-center gap-2">
                <Activity className="w-4 h-4" /> Societal Metrics
            </h3>
            <div className="space-y-4 bg-gray-900/30 p-4 rounded-lg">
                <div className="flex justify-between items-center border-b border-gray-800 pb-2">
                    <span className="text-gray-400 text-sm">Population</span>
                    <span className="text-cyan-300 font-mono">{world.society.population}</span>
                </div>
                <div className="flex justify-between items-center border-b border-gray-800 pb-2">
                    <span className="text-gray-400 text-sm">Tech Level</span>
                    <span className="text-cyan-300 font-mono text-right text-xs">{world.society.technologyLevel}</span>
                </div>
                <div className="flex justify-between items-center">
                    <span className="text-gray-400 text-sm">Stability</span>
                    <span className={`font-mono ${world.society.stability < 40 ? 'text-red-500' : 'text-green-500'}`}>
                        {world.society.stability}%
                    </span>
                </div>
            </div>
        </div>
      </div>

      {/* CENTER PANEL: MAIN FEED */}
      <div className="flex-1 flex flex-col bg-black relative">
        <div className="absolute inset-0 hologram z-0 opacity-20 pointer-events-none"></div>
        
        {/* Header */}
        <div className="h-16 border-b border-gray-800 flex items-center px-6 justify-between bg-gray-900/50 z-10 backdrop-blur-sm">
            <div className="flex space-x-4 overflow-x-auto no-scrollbar">
                <TabButton active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} label="Logs" icon={<Atom className="w-4 h-4" />} />
                <TabButton active={activeTab === 'factions'} onClick={() => setActiveTab('factions')} label="Diplomacy" icon={<Shield className="w-4 h-4" />} />
                <TabButton active={activeTab === 'genetics'} onClick={() => setActiveTab('genetics')} label="Genetics" icon={<Dna className="w-4 h-4" />} />
                <TabButton active={activeTab === 'chat'} onClick={() => activeTab === 'chat' ? null : handleSummonNPC()} label={currentNPC ? `Avatar: ${currentNPC.name}` : "Summon"} icon={<MessageSquare className="w-4 h-4" />} />
            </div>
            <div className="text-xs text-gray-500 font-mono hidden md:block">
                SIM_CYCLE: {(events.length * 10) + 2400}
            </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 relative z-10" ref={scrollRef}>
            {activeTab === 'overview' && (
                <div className="max-w-3xl mx-auto space-y-6">
                    {/* Initial State */}
                    <div className="bg-gray-900/40 border-l-2 border-cyan-500 p-4 rounded-r-lg">
                        <span className="text-xs text-cyan-500 font-mono mb-1 block">ORIGIN POINT</span>
                        <p className="text-gray-300">{world.description}</p>
                        <p className="text-gray-400 text-sm mt-2 italic">{world.atmosphere}</p>
                    </div>

                    {events.map((ev, idx) => (
                        <div key={idx} className={`bg-gray-900/40 border-l-2 p-4 rounded-r-lg animate-fadeIn ${
                            ev.type === 'disaster' ? 'border-red-500' : 
                            ev.type === 'discovery' ? 'border-yellow-500' : 
                            ev.type === 'diplomacy' ? 'border-purple-500' : 
                            ev.type === 'evolution' ? 'border-green-500' : 'border-gray-600'
                        }`}>
                            <div className="flex justify-between mb-2">
                                <span className="text-xs font-mono opacity-50">YEAR +{ev.year}</span>
                                <span className={`text-xs uppercase px-2 py-0.5 rounded bg-black/50 ${
                                    ev.type === 'disaster' ? 'text-red-400' : 
                                    ev.type === 'evolution' ? 'text-green-400' :
                                    ev.type === 'diplomacy' ? 'text-purple-400' : 'text-cyan-400'
                                }`}>{ev.type}</span>
                            </div>
                            <h4 className="text-lg font-bold text-white mb-2">{ev.title}</h4>
                            <p className="text-gray-300 mb-3">{ev.description}</p>
                            <div className="flex flex-wrap gap-2">
                                {ev.consequences.map((c, i) => (
                                    <span key={i} className="text-xs bg-gray-800 text-gray-400 px-2 py-1 rounded border border-gray-700">
                                        {c}
                                    </span>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {activeTab === 'factions' && (
                <div className="grid grid-cols-1 gap-6 max-w-5xl mx-auto">
                    <div className="h-48 bg-gray-900/50 rounded border border-gray-800 p-4 relative">
                        <h3 className="text-sm font-bold text-gray-400 mb-2">Global Stability Trend</h3>
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={stabilityHistory}>
                                <defs>
                                    <linearGradient id="colorStability" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                                        <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                                <XAxis dataKey="year" stroke="#444" tick={{fontSize: 10}} />
                                <YAxis stroke="#444" tick={{fontSize: 10}} domain={[0, 100]} />
                                <Tooltip contentStyle={{ backgroundColor: '#111', border: '1px solid #333' }} />
                                <Area type="monotone" dataKey="value" stroke="#06b6d4" fillOpacity={1} fill="url(#colorStability)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
                        {world.society.factions.map((f, i) => (
                            <div key={i} className="bg-gray-900/60 border border-gray-700 p-5 rounded hover:border-cyan-500 transition-colors group">
                                <div className="flex justify-between items-start mb-2">
                                    <h3 className="text-xl font-bold text-white">{f.name}</h3>
                                    <span className="text-xs bg-gray-800 px-2 py-1 rounded font-mono text-cyan-400">{f.power}% PWR</span>
                                </div>
                                <p className="text-gray-400 text-sm mb-4 italic">"{f.ideology}"</p>
                                
                                <div className="mb-4 space-y-1">
                                    <div className="text-xs text-gray-500 uppercase font-bold">Goals</div>
                                    {f.goals?.map((g, idx) => (
                                        <div key={idx} className="text-xs text-gray-300 flex items-center gap-2">
                                            <TrendingUp className="w-3 h-3 text-cyan-600" /> {g}
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-4 pt-4 border-t border-gray-800">
                                    <div className="text-xs text-gray-500 uppercase font-bold mb-2">Diplomatic Relations</div>
                                    <div className="space-y-2">
                                        {f.relationships?.map((r, rIdx) => (
                                            <div key={rIdx} className="flex justify-between items-center text-xs">
                                                <span className="text-gray-400">{r.target}</span>
                                                <span className={`px-2 py-0.5 rounded font-medium flex items-center gap-1 ${
                                                    r.status === 'War' ? 'bg-red-900/30 text-red-400' :
                                                    r.status === 'Alliance' ? 'bg-green-900/30 text-green-400' :
                                                    r.status === 'Hostile' ? 'text-orange-400' : 'text-gray-400'
                                                }`}>
                                                    {r.status === 'War' && <Swords className="w-3 h-3" />}
                                                    {r.status === 'Alliance' && <Handshake className="w-3 h-3" />}
                                                    {r.status} ({r.value})
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'genetics' && (
                <div className="max-w-4xl mx-auto">
                    <div className="flex flex-col md:flex-row gap-8 mb-8">
                        <div className="w-full md:w-1/2 h-64 bg-gray-900/40 rounded border border-gray-800 flex items-center justify-center">
                             <ResponsiveContainer width="100%" height="100%">
                                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={geneticsData}>
                                    <PolarGrid stroke="#333" />
                                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#9ca3af', fontSize: 12 }} />
                                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                                    <Radar name="Species Stats" dataKey="A" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.5} />
                                    <Tooltip contentStyle={{ backgroundColor: '#111', border: '1px solid #333', color: '#fff' }}/>
                                </RadarChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="w-full md:w-1/2">
                             <h3 className="text-xl font-bold text-white mb-1">{world.dominantSpecies.name}</h3>
                             <div className="text-xs text-green-400 mb-4 uppercase tracking-wider">Evolution Stage: {world.dominantSpecies.evolutionStage || 1}</div>
                             
                             <div className="space-y-2">
                                {world.dominantSpecies.traits.map((trait, i) => (
                                    <div key={i} className="bg-gray-900/60 border border-gray-700 p-3 rounded flex items-center gap-3">
                                        <Dna className="w-4 h-4 text-purple-400" />
                                        <span className="text-sm text-gray-200">{trait}</span>
                                    </div>
                                ))}
                             </div>
                        </div>
                    </div>
                    
                    <div className="bg-green-900/10 border border-green-900/50 p-6 rounded-lg">
                        <h4 className="text-green-400 font-bold mb-2 flex items-center gap-2">
                            <Zap className="w-4 h-4" /> Environmental Stressors & Mutation
                        </h4>
                        <p className="text-gray-400 text-sm mb-4">
                            Directly intervene in the genetic code. Introduce a stressor or force a mutation. 
                            Warning: Evolution is unpredictable.
                        </p>
                        {/* Input area will be handled by the main input bar at bottom when this tab is active */}
                        <div className="text-xs text-gray-500 italic">
                            Use the command console below to execute genetic engineering protocols...
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'chat' && (
                <div className="max-w-3xl mx-auto flex flex-col h-full">
                    {!currentNPC ? (
                        <div className="flex flex-col items-center justify-center h-full text-gray-500">
                            <Users className="w-16 h-16 mb-4 opacity-20" />
                            <p>Summoning a key figure from the simulation...</p>
                        </div>
                    ) : (
                        <div className="flex flex-col h-full">
                            <div className="bg-gray-900/80 p-4 border-b border-gray-800 flex items-center gap-4">
                                <div className="w-12 h-12 rounded-full bg-cyan-900/30 border border-cyan-500/50 flex items-center justify-center text-xl font-bold text-cyan-400">
                                    {currentNPC.name.charAt(0)}
                                </div>
                                <div>
                                    <h3 className="font-bold text-white">{currentNPC.name}</h3>
                                    <p className="text-xs text-cyan-400">{currentNPC.role} • {currentNPC.factionId || 'Independent'}</p>
                                </div>
                            </div>
                            <div className="flex-1 overflow-y-auto py-4 space-y-4 custom-scrollbar">
                                {currentNPC.dialogueHistory.map((msg, i) => (
                                    <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                        <div className={`max-w-[80%] p-4 rounded-lg text-sm ${
                                            msg.role === 'user' 
                                            ? 'bg-cyan-900/30 border border-cyan-800 text-cyan-100' 
                                            : 'bg-gray-800 border border-gray-700 text-gray-300'
                                        }`}>
                                            {msg.text}
                                        </div>
                                    </div>
                                ))}
                                {isChatting && <div className="text-xs text-gray-500 animate-pulse p-2">Decoding transmission...</div>}
                            </div>
                            <div className="pt-4 border-t border-gray-800">
                                <div className="flex gap-2">
                                    <input 
                                        type="text" 
                                        value={chatInput}
                                        onChange={(e) => setChatInput(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleChatSend()}
                                        placeholder="Speak to the entity..."
                                        className="flex-1 bg-gray-900 border border-gray-700 rounded p-3 text-white focus:border-cyan-500 focus:outline-none"
                                        disabled={isChatting}
                                    />
                                    <button 
                                        onClick={handleChatSend}
                                        disabled={isChatting || !chatInput.trim()}
                                        className="bg-cyan-600 hover:bg-cyan-500 text-black font-bold px-6 rounded transition-colors disabled:opacity-50"
                                    >
                                        SEND
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>

        {/* Input Area (Visible on relevant tabs) */}
        {activeTab !== 'chat' && (
            <div className="p-6 border-t border-gray-800 bg-gray-950 z-20">
                <div className="max-w-3xl mx-auto">
                    <label className="text-xs text-cyan-500 uppercase font-bold mb-2 block flex justify-between">
                        <span>
                           {activeTab === 'genetics' ? 'CRISPR / Mutagen Injector' : 
                            activeTab === 'factions' ? 'Diplomatic Cable / Sabotage Order' : 
                            'Divine Intervention / Simulation Injector'}
                        </span>
                        <span className="text-gray-600">CMD_READY</span>
                    </label>
                    <div className="flex gap-4">
                        <input 
                            type="text" 
                            value={inputAction}
                            onChange={(e) => setInputAction(e.target.value)}
                            placeholder={
                                activeTab === 'genetics' ? "Ex: 'Increase cold resistance', 'Grow wings', 'Make them more aggressive'..." :
                                activeTab === 'factions' ? "Ex: 'Force peace treaty', 'Assassinate leader', 'Fund rebels'..." :
                                "Ex: 'Trigger ice age', 'Grant advanced tech', 'Spread a virus'..."
                            }
                            className={`flex-1 bg-black border rounded-lg p-4 text-white focus:ring-1 outline-none transition-all ${
                                activeTab === 'genetics' ? 'border-green-900 focus:border-green-500 focus:ring-green-500' :
                                activeTab === 'factions' ? 'border-purple-900 focus:border-purple-500 focus:ring-purple-500' :
                                'border-gray-700 focus:border-cyan-500 focus:ring-cyan-500'
                            }`}
                            onKeyDown={(e) => e.key === 'Enter' && !isProcessing && handleSimulationAdvance()}
                        />
                        <button 
                            onClick={handleSimulationAdvance}
                            disabled={isProcessing || !inputAction.trim()}
                            className={`px-8 rounded-lg font-header font-bold tracking-wider transition-all flex items-center gap-2 ${
                                isProcessing 
                                ? 'bg-gray-800 text-gray-500 cursor-not-allowed' 
                                : activeTab === 'genetics' ? 'bg-green-600 hover:bg-green-500 text-black'
                                : activeTab === 'factions' ? 'bg-purple-600 hover:bg-purple-500 text-white'
                                : 'bg-cyan-500 hover:bg-cyan-400 text-black hover:shadow-[0_0_15px_rgba(34,211,238,0.4)]'
                            }`}
                        >
                            {isProcessing ? 'COMPUTING...' : <>EXECUTE <ChevronRight className="w-4 h-4" /></>}
                        </button>
                    </div>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

// Helpers

const TabButton = ({ active, onClick, label, icon }: { active: boolean, onClick: () => void, label: string, icon: React.ReactNode }) => (
    <button 
        onClick={onClick}
        className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
            active 
            ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/50' 
            : 'text-gray-500 hover:text-gray-300'
        }`}
    >
        {icon}
        {label}
    </button>
);

const StatBar = ({ label, value }: { label: string, value: number }) => (
    <div className="flex items-center gap-3">
        <span className="text-xs font-mono w-8 text-gray-500">{label}</span>
        <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden">
            <div 
                className="h-full bg-cyan-600" 
                style={{ width: `${Math.min(Math.max(value, 0), 100)}%` }}
            />
        </div>
        <span className="text-xs font-mono w-6 text-right text-gray-400">{value}</span>
    </div>
);
