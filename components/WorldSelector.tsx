import React from 'react';
import { Globe, Droplets, Zap, Mountain, Cpu } from 'lucide-react';

interface WorldSelectorProps {
  onSelect: (archetype: string) => void;
}

const archetypes = [
  { id: 'Earth-Like', icon: Globe, desc: 'Balanced biosphere, carbon-based life.' },
  { id: 'Oceanic', icon: Droplets, desc: 'Deep oceans, aquatic mega-fauna.' },
  { id: 'Wasteland', icon: Mountain, desc: 'Harsh environment, scavenger societies.' },
  { id: 'Cyberpunk', icon: Zap, desc: 'High tech, low life, neon dystopian.' },
  { id: 'Silicon-Based', icon: Cpu, desc: 'Crystalline lifeforms, hive minds.' },
];

export const WorldSelector: React.FC<WorldSelectorProps> = ({ onSelect }) => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8 relative z-10">
      <div className="text-center mb-12">
        <h1 className="text-6xl font-header font-bold text-cyan-400 mb-4 tracking-wider drop-shadow-[0_0_15px_rgba(34,211,238,0.5)]">
          ASTRO GENESIS
        </h1>
        <p className="text-xl text-gray-400 max-w-2xl mx-auto">
          Initialize simulation parameters. Select a planetary archetype to begin genetic and sociopolitical seeding.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 w-full max-w-6xl">
        {archetypes.map((arch) => (
          <button
            key={arch.id}
            onClick={() => onSelect(arch.id)}
            className="group relative bg-gray-900/80 border border-gray-700 hover:border-cyan-400 rounded-xl p-6 flex flex-col items-center transition-all duration-300 hover:scale-105 hover:shadow-[0_0_20px_rgba(34,211,238,0.2)]"
          >
            <div className="w-16 h-16 rounded-full bg-gray-800 flex items-center justify-center mb-4 group-hover:bg-cyan-900/30 transition-colors">
              <arch.icon className="w-8 h-8 text-cyan-400" />
            </div>
            <h3 className="text-xl font-header font-semibold text-white mb-2">{arch.id}</h3>
            <p className="text-sm text-gray-400 text-center">{arch.desc}</p>
            
            {/* Decorative corners */}
            <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-gray-500 group-hover:border-cyan-400 transition-colors" />
            <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-gray-500 group-hover:border-cyan-400 transition-colors" />
            <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-gray-500 group-hover:border-cyan-400 transition-colors" />
            <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-gray-500 group-hover:border-cyan-400 transition-colors" />
          </button>
        ))}
      </div>
    </div>
  );
};
