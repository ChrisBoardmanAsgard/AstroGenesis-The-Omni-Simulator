export interface World {
  id: string;
  name: string;
  type: 'Earth-Like' | 'Oceanic' | 'Cyberpunk' | 'Wasteland' | 'Crystal';
  description: string;
  atmosphere: string;
  biomes: string[];
  dominantSpecies: Species;
  society: SocietyState;
  visualPrompt: string;
}

export interface Species {
  name: string;
  traits: string[];
  genetics: {
    strength: number;
    intelligence: number;
    adaptability: number;
    aggression: number;
  };
  appearance: string;
  evolutionStage: number;
}

export interface FactionRelationship {
  target: string;
  value: number; // -100 to 100
  status: 'War' | 'Hostile' | 'Neutral' | 'Alliance' | 'Trade';
}

export interface Faction {
  name: string;
  ideology: string;
  power: number;
  goals: string[];
  relationships: FactionRelationship[];
}

export interface SocietyState {
  stability: number; // 0-100
  technologyLevel: string;
  politicalStructure: string;
  population: string;
  currentEra: string;
  factions: Faction[];
}

export interface GameEvent {
  year: number;
  title: string;
  description: string;
  type: 'evolution' | 'politics' | 'discovery' | 'disaster' | 'diplomacy';
  consequences: string[];
  updatedSociety?: SocietyState;
  updatedSpecies?: Species;
}

export interface NPC {
  id: string;
  name: string;
  role: string;
  factionId?: string;
  personality: string;
  appearance: string;
  dialogueHistory: ChatMessage[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export enum GamePhase {
  MENU,
  WORLD_GENERATION,
  SIMULATION,
}
