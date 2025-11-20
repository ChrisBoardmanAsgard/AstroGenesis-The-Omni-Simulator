import React, { useState } from 'react';
import { WorldSelector } from './components/WorldSelector';
import { SimInterface } from './components/SimInterface';
import { generateWorldData, generateImage } from './services/geminiService';
import { World, GamePhase } from './types';
import { Loader2 } from 'lucide-react';

export default function App() {
  const [phase, setPhase] = useState<GamePhase>(GamePhase.MENU);
  const [currentWorld, setCurrentWorld] = useState<World | null>(null);
  const [startImage, setStartImage] = useState<string>('');
  const [loadingText, setLoadingText] = useState('');

  const handleWorldSelect = async (archetype: string) => {
    setPhase(GamePhase.WORLD_GENERATION);
    
    try {
      setLoadingText('Initializing Planetary Core...');
      const worldData = await generateWorldData(archetype);
      
      setLoadingText('Rendering Atmospheric Conditions...');
      const image = await generateImage(
        `Wide cinematic shot of a ${worldData.type} planet surface. ${worldData.visualPrompt}. 
        High detail, sci-fi style, atmospheric lighting, 8k resolution.`
      );
      
      setCurrentWorld(worldData);
      setStartImage(image);
      setPhase(GamePhase.SIMULATION);
    } catch (error) {
      console.error("Initialization failed:", error);
      setPhase(GamePhase.MENU); // Reset on failure
      alert("Simulation initialization failed. Please check API keys and try again.");
    }
  };

  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-cyan-500 selection:text-black">
      {/* Background Grid Effect */}
      <div 
        className="fixed inset-0 z-0 opacity-10 pointer-events-none"
        style={{
            backgroundImage: `linear-gradient(#333 1px, transparent 1px), linear-gradient(90deg, #333 1px, transparent 1px)`,
            backgroundSize: '40px 40px'
        }}
      ></div>

      {phase === GamePhase.MENU && (
        <WorldSelector onSelect={handleWorldSelect} />
      )}

      {phase === GamePhase.WORLD_GENERATION && (
        <div className="h-screen flex flex-col items-center justify-center z-20 relative">
            <div className="relative">
                <div className="absolute inset-0 bg-cyan-500 blur-xl opacity-20 animate-pulse"></div>
                <Loader2 className="w-16 h-16 text-cyan-400 animate-spin relative z-10" />
            </div>
            <h2 className="mt-8 text-2xl font-header tracking-widest text-cyan-100">{loadingText}</h2>
            <p className="mt-2 text-gray-500 font-mono text-sm animate-pulse">ACCESSING QUANTUM DATA...</p>
        </div>
      )}

      {phase === GamePhase.SIMULATION && currentWorld && (
        <SimInterface world={currentWorld} initialImage={startImage} />
      )}
    </div>
  );
}
