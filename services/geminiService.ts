import { GoogleGenAI, Chat, Type } from "@google/genai";

class GeminiService {
  private ai: GoogleGenAI;
  private chatSession: Chat | null = null;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  public initializeChat(systemInstruction: string) {
    // Switching to gemini-2.5-flash as Maps grounding is only supported in 2.5 series
    this.chatSession = this.ai.chats.create({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction: systemInstruction,
        // Enable both Google Maps and Google Search for comprehensive live links
        tools: [{ googleMaps: {}, googleSearch: {} }],
      },
    });
  }

  private handleError(error: any): never {
    console.error("Gemini API Error details:", error);
    const msg = error?.message || JSON.stringify(error);
    const status = error?.status;
    
    // Handle Quota Limits (429)
    if (status === 429 || msg.includes("429") || msg.includes("quota") || msg.includes("RESOURCE_EXHAUSTED")) {
        throw new Error("I have spoken too much for now (Quota Exceeded). Please wait a minute before asking again.");
    }
    
    // Handle Server Overload (503)
    if (status === 503 || msg.includes("overloaded")) {
         throw new Error("The spirits are busy (Server Overloaded). Please try again.");
    }
    
    // Handle Safety
    if (msg.includes("SAFETY")) {
         throw new Error("I cannot answer that due to safety guidelines.");
    }

    // Handle Tool/JSON conflict (400) - though we fix it in code, good to have a catch
    if (status === 400 && msg.includes("response mime type")) {
        throw new Error("I am having trouble formatting the news (System Error).");
    }

    throw new Error("I encountered an issue connecting to the spirit world. Please check your connection and try again.");
  }

  public async sendMessageStream(message: string | Array<any>, systemInstruction?: string): Promise<{ stream: AsyncIterable<any> }> {
    if (!this.chatSession) {
        if (!systemInstruction) {
             throw new Error("Chat not initialized and no system instruction provided.");
        }
        this.initializeChat(systemInstruction);
    }

    try {
      const result = await this.chatSession!.sendMessageStream({ message });
      
      return {
        stream: {
          async *[Symbol.asyncIterator]() {
            try {
                for await (const chunk of result) {
                    yield chunk; // Yield full chunk to access candidates & grounding metadata
                }
            } catch (e) {
                 // If error occurs during streaming
                 console.error("Stream error", e);
                 throw e;
            }
          }
        },
      };

    } catch (error) {
      this.handleError(error);
    }
  }

  // Non-streaming send to easily get grounding metadata (Maps & Search)
  public async sendMessage(message: string | Array<any>): Promise<{ text: string, groundingMetadata: any }> {
    if (!this.chatSession) throw new Error("Chat not started");
    
    try {
        const response = await this.chatSession.sendMessage({ message });
        return {
            text: response.text || "",
            groundingMetadata: response.candidates?.[0]?.groundingMetadata
        };
    } catch (error) {
        this.handleError(error);
    }
  }
  
  public async generateAkwaIbomImage(prompt: string): Promise<string> {
      try {
          // STRICTLY enforce Akwa Ibom culture
          const culturalPrompt = `Generate a high-quality, realistic or artistic image depicted in the setting of Akwa Ibom State, Nigeria. 
          Context: ${prompt}. 
          Ensure details match local traditions, attire (like George wrapper), environment (tropical, palm trees, red earth), or architecture where applicable.`;

          // Using gemini-2.5-flash-image which is generally available and robust for images
          const response = await this.ai.models.generateContent({
              model: 'gemini-2.5-flash-image',
              contents: {
                  parts: [{ text: culturalPrompt }]
              },
              config: {
                  imageConfig: {
                      aspectRatio: '1:1',
                  }
              }
          });

          const parts = response.candidates?.[0]?.content?.parts;
          if (parts) {
              for (const part of parts) {
                  // Check for inlineData (which contains the image)
                  if (part.inlineData && part.inlineData.data) {
                      const mimeType = part.inlineData.mimeType || 'image/png';
                      return `data:${mimeType};base64,${part.inlineData.data}`;
                  }
              }
          }
          
          throw new Error("No image generated in the response");
      } catch (error) {
           this.handleError(error);
      }
  }

  // --- GAME GENERATORS (Moved from Backend) ---

  public async generateTrivia(): Promise<any> {
      try {
          const prompt = `Generate 1 multiple-choice trivia question about Akwa Ibom State (History, Culture, Geography, Politics, Food).
          Format as JSON: {"text": "Question?", "options": ["A", "B", "C", "D"], "answer": "B"}`;
          
          const response = await this.ai.models.generateContent({
              model: 'gemini-2.5-flash',
              contents: prompt,
              config: { responseMimeType: 'application/json' }
          });
          return JSON.parse(response.text || "{}");
      } catch (e) {
          throw new Error("Failed to generate trivia");
      }
  }

  public async generateScramble(): Promise<any> {
      try {
          const prompt = "Generate 1 Ibibio word, scramble it, and provide a hint. JSON: {\"original\": \"WORD\", \"scrambled\": \"DROW\", \"hint\": \"Meaning\"}";
          const response = await this.ai.models.generateContent({
              model: 'gemini-2.5-flash',
              contents: prompt,
              config: { responseMimeType: 'application/json' }
          });
          return JSON.parse(response.text || "{}");
      } catch (e) {
          throw new Error("Failed to generate scramble");
      }
  }

  public async generateRiddle(): Promise<any> {
      try {
          const prompt = "Generate 1 short riddle about an Akwa Ibom cultural item or place. JSON: {\"question\": \"Riddle\", \"answer\": \"Answer\"}";
          const response = await this.ai.models.generateContent({
              model: 'gemini-2.5-flash',
              contents: prompt,
              config: { responseMimeType: 'application/json' }
          });
          return JSON.parse(response.text || "{}");
      } catch (e) {
           throw new Error("Failed to generate riddle");
      }
  }

  // --- EXISTING GENERATORS ---

  public async generateLanguageLesson(topic: string): Promise<any> {
    try {
        const prompt = `You are an expert Ibibio language teacher.
        Generate a lesson on the topic: "${topic}".
        Return valid JSON only.
        Structure:
        {
          "title": "Lesson Title",
          "cards": [
            {
              "ibibio": "Phrase in Ibibio",
              "english": "English Translation",
              "phonetic": "Phonetic pronunciation guide",
              "usage": "Example usage sentence"
            }
          ]
        }
        Provide 5 distinct, useful phrases. Ensure authentic Akwa Ibom dialect.`;

        const response = await this.ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: { responseMimeType: 'application/json' }
        });
        
        return JSON.parse(response.text || "{}");
    } catch (error) {
        this.handleError(error);
    }
  }

  public async generateItinerary(location: string, days: number, interests: string[]): Promise<any> {
    try {
      const prompt = `Create a detailed ${days}-day travel itinerary for ${location}, Akwa Ibom State.
      Interests: ${interests.join(', ')}.
      Return valid JSON only. Structure: {"title": "Title", "description": "desc", "days": [{"day": 1, "theme": "theme", "activities": [{"time": "9am", "title": "act", "description": "desc", "location": "loc"}]}]}
      Ensure locations are real places specifically within or near ${location}.`;

      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json' }
      });

      return JSON.parse(response.text || "{}");
    } catch (error) {
      this.handleError(error);
    }
  }

  public async generateShoppingList(budget: number, people: number, preference: string): Promise<any> {
    try {
        const prompt = `You are a savvy Akwa Ibom market woman.
        Create a practical shopping list for a meal based on: Budget: ₦${budget}, People: ${people}, Preference: ${preference || "Any local soup"}.
        Market prices: Garri ~300/cup, Waterleaf ~200/bundle, Afang ~300, Palm Oil ~800.
        Return JSON: {"meal": "Name", "summary": "Comment", "ingredients": [{"item": "Name", "quantity": "Qty", "price": 100}], "totalEstimate": 500, "cookingTip": "Tip"}`;

        const response = await this.ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: { responseMimeType: 'application/json' }
        });

        return JSON.parse(response.text || "{}");
    } catch (error) {
        this.handleError(error);
    }
  }

  public async generateStoryStarters(): Promise<any[]> {
    try {
        const prompt = `Generate 4 unique, creative, and intriguing short story ideas based on Akwa Ibom folklore. JSON Array: [{"title": "Title", "prompt": "Premise"}]`;
        const response = await this.ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: { responseMimeType: 'application/json' }
        });
        return JSON.parse(response.text || "[]");
    } catch (error) {
        return [];
    }
  }

  public async startStory(theme: string): Promise<any> {
      try {
          const prompt = `Start a short interactive folklore story about: "${theme}". Style: Akwa Ibom traditional. JSON: {"title": "Title", "content": "Text", "choices": ["A", "B"], "visualPrompt": "Scene desc"}`;
          const response = await this.ai.models.generateContent({
              model: 'gemini-2.5-flash',
              contents: prompt,
              config: { responseMimeType: 'application/json' }
          });
          return JSON.parse(response.text || "{}");
      } catch (error) {
          this.handleError(error);
      }
  }

  public async continueStory(history: any[], choice: string): Promise<any> {
      try {
          const prompt = `Continue story. Context: ${JSON.stringify(history)}. Choice: ${choice}. JSON: {"content": "Text", "choices": ["A", "B"], "visualPrompt": "Scene desc"}`;
          const response = await this.ai.models.generateContent({
              model: 'gemini-2.5-flash',
              contents: prompt,
              config: { responseMimeType: 'application/json' }
          });
          return JSON.parse(response.text || "{}");
      } catch (error) {
          this.handleError(error);
      }
  }

  public async fetchNews(category: string): Promise<any> {
    try {
        const prompt = `Search for latest news in Akwa Ibom State regarding "${category}". Return JSON: {"items": [{"headline": "", "summary": "", "source": "", "time": ""}]}`;
        const response = await this.ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: { tools: [{ googleSearch: {} }] }
        });

        let text = response.text;
        if (!text) throw new Error("No news found");
        text = text.replace(/^```json\s*/, '').replace(/\s*```$/, '').replace(/^```\s*/, '');
        return JSON.parse(text);
    } catch (error) {
        this.handleError(error);
    }
  }

  public resetChat(systemInstruction: string) {
    this.initializeChat(systemInstruction);
  }
}

export const geminiService = new GeminiService();