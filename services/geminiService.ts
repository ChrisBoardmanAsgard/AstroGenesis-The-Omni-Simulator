import { GoogleGenAI, Type, Schema } from "@google/genai";
import { World, GameEvent, NPC, Species, SocietyState } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- Shared Schemas ---

const factionSchema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    ideology: { type: Type.STRING },
    power: { type: Type.NUMBER },
    goals: { type: Type.ARRAY, items: { type: Type.STRING } },
    relationships: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          target: { type: Type.STRING },
          value: { type: Type.NUMBER },
          status: { type: Type.STRING, enum: ['War', 'Hostile', 'Neutral', 'Alliance', 'Trade'] }
        }
      }
    }
  },
};

const speciesSchema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    traits: { type: Type.ARRAY, items: { type: Type.STRING } },
    genetics: {
      type: Type.OBJECT,
      properties: {
        strength: { type: Type.NUMBER },
        intelligence: { type: Type.NUMBER },
        adaptability: { type: Type.NUMBER },
        aggression: { type: Type.NUMBER },
      },
    },
    appearance: { type: Type.STRING },
    evolutionStage: { type: Type.NUMBER },
  },
};

const societySchema = {
  type: Type.OBJECT,
  properties: {
    stability: { type: Type.NUMBER },
    technologyLevel: { type: Type.STRING },
    politicalStructure: { type: Type.STRING },
    population: { type: Type.STRING },
    currentEra: { type: Type.STRING },
    factions: {
      type: Type.ARRAY,
      items: factionSchema,
    },
  },
};

const worldSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    description: { type: Type.STRING },
    atmosphere: { type: Type.STRING },
    biomes: { type: Type.ARRAY, items: { type: Type.STRING } },
    visualPrompt: { type: Type.STRING, description: "A detailed prompt to generate an image of this world." },
    dominantSpecies: speciesSchema,
    society: societySchema,
  },
  required: ["name", "description", "atmosphere", "biomes", "dominantSpecies", "society", "visualPrompt"],
};

const eventSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    description: { type: Type.STRING },
    type: { type: Type.STRING, enum: ['evolution', 'politics', 'discovery', 'disaster', 'diplomacy'] },
    consequences: { type: Type.ARRAY, items: { type: Type.STRING } },
    updatedSociety: societySchema,
    updatedSpecies: speciesSchema,
  },
  required: ["title", "description", "type", "consequences", "updatedSociety"],
};

// --- Functions ---

export const generateWorldData = async (archetype: string): Promise<World> => {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `Generate a unique, scientifically detailed alien world based on the archetype: ${archetype}. 
    Include complex society with at least 3 distinct factions that have relationships with each other.
    Include a dominant species with specific genetic traits.
    Include 3-5 diverse biomes.
    Ensure the Visual Prompt is descriptive enough for an image generator (scenery focused).`,
    config: {
      responseMimeType: "application/json",
      responseSchema: worldSchema,
      temperature: 0.8,
    },
  });

  if (!response.text) throw new Error("Failed to generate world data");
  const data = JSON.parse(response.text);
  // Ensure ID and type are set, and handle potential missing optional fields from AI
  return { ...data, id: crypto.randomUUID(), type: archetype };
};

export const generateImage = async (prompt: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        // responseMimeType is not supported for nano banana models
      }
    });

    const candidates = response.candidates;
    if (candidates && candidates[0]?.content?.parts) {
        for (const part of candidates[0].content.parts) {
            if (part.inlineData && part.inlineData.data) {
                return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            }
        }
    }
    return ""; 
  } catch (e) {
    console.error("Image generation failed", e);
    return "https://picsum.photos/800/800"; // Fallback
  }
};

export const advanceSimulation = async (world: World, action: string): Promise<{ event: Omit<GameEvent, 'year'>, visualPrompt: string }> => {
  const prompt = `
    Current World State: ${JSON.stringify(world.society)}
    Dominant Species: ${JSON.stringify(world.dominantSpecies)}
    User Action/Influence: "${action}"

    Advance the timeline by 5-50 years. 
    If the action targets diplomacy, update faction relationships significantly.
    If the action targets evolution, update species traits and genetics.
    Generate a significant event based on this.
    Also provide a short visual prompt to describe the scene of this event.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
            event: eventSchema,
            visualPrompt: { type: Type.STRING }
        }
      },
    },
  });

  if (!response.text) throw new Error("Failed to simulate");
  return JSON.parse(response.text);
};

export const evolveSpecies = async (world: World, mutationRequest: string): Promise<{ event: Omit<GameEvent, 'year'>, visualPrompt: string }> => {
  const prompt = `
    Current Species: ${JSON.stringify(world.dominantSpecies)}
    Environment: ${world.atmosphere}, ${world.biomes.join(', ')}
    Mutation Request: "${mutationRequest}"

    The user is attempting to genetically modify the species.
    1. Apply the mutation if viable, or generate unforeseen side effects.
    2. Update genetics (Stats) and Traits. Increment evolutionStage.
    3. Describe the evolutionary leap or failed experiment in the event.
    `;

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
                event: eventSchema,
                visualPrompt: { type: Type.STRING }
            }
          },
        },
      });
    
      if (!response.text) throw new Error("Failed to evolve");
      return JSON.parse(response.text);
}

export const createNPC = async (world: World): Promise<NPC> => {
    const prompt = `Create a unique key figure (NPC) for this world: ${world.name}. 
    They should belong to one of these factions: ${world.society.factions.map(f => f.name).join(', ')}.
    Return JSON.`;
    
    const npcSchema: Schema = {
        type: Type.OBJECT,
        properties: {
            name: { type: Type.STRING },
            role: { type: Type.STRING },
            factionId: { type: Type.STRING },
            personality: { type: Type.STRING },
            appearance: { type: Type.STRING }
        }
    };

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: npcSchema
        }
    });

    const data = JSON.parse(response.text || "{}");
    return {
        ...data,
        id: crypto.randomUUID(),
        dialogueHistory: []
    };
}

export const chatWithNPC = async (npc: NPC, world: World, userMessage: string): Promise<string> => {
    const history = npc.dialogueHistory.map(h => ({ role: h.role, parts: [{ text: h.text }] }));
    
    const systemContext = `
    You are ${npc.name}, a ${npc.role} in the world of ${world.name}.
    Your personality is: ${npc.personality}.
    Your faction is: ${npc.factionId}.
    The world state is: ${world.society.politicalStructure}, Tech: ${world.society.technologyLevel}.
    
    Respond to the user who is an 'Observer' (a mysterious higher being).
    Keep responses concise (under 50 words) and in character.
    `;

    const chat = ai.chats.create({
        model: "gemini-2.5-flash",
        config: {
            systemInstruction: systemContext
        },
        history: history
    });

    const result = await chat.sendMessage({ message: userMessage });
    return result.text || "...";
};
