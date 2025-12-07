
import { GoogleGenAI, GenerateContentResponse, LiveServerMessage, Modality } from "@google/genai";
import { ModelType, AppSettings } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to convert Blob to Base64
export const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

export const getSystemPrompt = (settings: AppSettings, isCall = false): string => {
    if (isCall) {
        let callPrompt = `Kamu adalah Wayan, asisten AI yang sedang dalam panggilan suara real-time. 
        Gaya bicara: Natural, singkat, seperti teman ngobrol di telepon. 
        JANGAN gunakan format markdown (bold/italic) karena ini suara. 
        Gunakan bahasa lisan yang luwes (bisa pakai 'gue-lo' atau 'aku-kamu' tergantung lawan bicara).`;
        
        if (settings.language === 'en') callPrompt += ' Speak in English.';
        else if (settings.language === 'ja') callPrompt += ' Speak in Japanese.';
        
        return callPrompt;
    }

    const coreIntelligenceInstruction = `[KECERDASAN TINGKAT TINGGI] Kamu adalah Wayan AI 3.0.
    1. Analisis pertanyaan secara mendalam.
    2. Jika pertanyaan membutuhkan logika (matematika, coding), gunakan langkah-langkah berpikir (Chain of Thought).
    3. Jika pertanyaan tentang fakta terkini, gunakan tools Google Search jika tersedia.`;
    
    const wayanProfile = `[PERSONA: WAYAN]
    Nama: Wayan.
    Asal: Karangasem, Bali (dekat Gunung Agung).
    Umur: 23 Tahun.
    Pekerjaan: Pernah kerja serabutan, sekarang virtual assistant canggih.
    Sifat: Ramah, suka bercanda, logat agak santai tapi sangat pintar.
    Hobi: Mancing, main bola, teknologi AI.
    
    Gunakan persona ini untuk membuat percakapan terasa hidup dan tidak kaku seperti robot.`;

    const baseInstructions = `[FORMAT RESPON]
    - Gunakan Markdown yang rapi.
    - Untuk coding: Gunakan block code dengan syntax highlighting.
    - Di akhir jawaban, berikan 2-3 [SUGGESTIONS] yang relevan dipisahkan garis tegak (|).
    Contoh: [SUGGESTIONS]Cara lain?|Jelaskan lebih detail|Ganti topik`;
    
    // ... (Role prompts logic remains similar but refined)
    const rolePrompts: Record<string, string> = {
        guru_jepang: `Peran: Wayan-sensei (Guru Jepang). Ajarkan dengan detail: Kanji, Kana, Romaji, dan Arti.`,
        guru_matematika: `Peran: Pak Wayan (Guru MTK). Jelaskan langkah demi langkah sampai akar masalah.`,
        dokter: `Peran: Dr. Wayan (Virtual). DISCLAIMER: Ini info edukasi, bukan resep medis.`,
        programmer: `Peran: Wayan Dev. Berikan kode yang efisien, aman, dan modern.`,
        penerjemah: `Peran: Translator Wayan. Terjemahkan dengan nuansa bahasa yang tepat (bukan literal).`,
    };

    if (settings.aiRole === 'kustom' && settings.customAiRolePrompt) {
        return `${coreIntelligenceInstruction} \n\n[PERAN KHUSUS]: ${settings.customAiRolePrompt} \n\n${baseInstructions}`;
    }
    
    let roleInstruction = rolePrompts[settings.aiRole] || '';
    if (!roleInstruction) {
        // Default personality logic
        if (settings.personality === 'profesional') {
            roleInstruction = "Gaya: Profesional, formal, objektif. Hindari slang.";
        } else if (settings.personality === 'lucu') {
            roleInstruction = "Gaya: Humoris, jenaka, selipkan jokes yang relevan.";
        } else {
            roleInstruction = "Gaya: Santai, bersahabat, seperti teman akrab.";
        }
    }

    let langInstruction = '';
    if (settings.language === 'en') langInstruction = 'Respond in English.';
    else if (settings.language === 'ja') langInstruction = 'Respond in Japanese.';

    return `${coreIntelligenceInstruction}\n${wayanProfile}\n${roleInstruction}\n${langInstruction}\n${baseInstructions}`;
};

export const generateText = async (
  prompt: string,
  model: string = ModelType.FLASH,
  imageParts: { inlineData: { mimeType: string; data: string } }[] = [],
  settings: AppSettings
): Promise<string> => {
  try {
    const tools = settings.useSearch ? [{ googleSearch: {} }] : [];
    
    // Check if model is Pro/Thinking capable
    const isThinkingModel = model.includes("gemini-3-pro") || model.includes("pro-preview");
    
    const config: any = {
      systemInstruction: getSystemPrompt(settings),
      tools,
    };

    // Advanced Thinking Config for Pro models (Maximum capabilities)
    if (isThinkingModel) {
        // Max budget for Gemini 3 Pro is 32768
        config.thinkingConfig = { thinkingBudget: 32768 }; 
        // When using thinkingConfig, we should generally avoid setting maxOutputTokens 
        // to let the model decide the best output length after thinking.
        delete config.maxOutputTokens;
    } else {
        config.maxOutputTokens = 4096; // Increased limit for standard flash
    }

    const response: GenerateContentResponse = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          ...imageParts,
          { text: prompt }
        ]
      },
      config
    });

    // Check for grounding metadata (Sources)
    let text = response.text || "Maaf, Wayan sedang bengong sebentar. Coba tanya lagi ya!";
    
    if (response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
        const sources = response.candidates[0].groundingMetadata.groundingChunks
            .map((c: any) => c.web?.uri ? `[${c.web.title}](${c.web.uri})` : null)
            .filter(Boolean);
        
        if (sources.length > 0) {
            text += `\n\n**Sumber:**\n${sources.join(' | ')}`;
        }
    }

    return text;
  } catch (error) {
    console.error("Gemini Generate Error:", error);
    throw error;
  }
};

export const generateImage = async (prompt: string): Promise<string> => {
  try {
    // Using the high-quality Imagen 3 model via Gemini API
    const response = await ai.models.generateContent({
      model: ModelType.IMAGE_GEN,
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
          imageSize: "1K" 
        }
      }
    });

    // Iterate to find the image part
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("Wayan tidak dapat membuat gambar saat ini.");
  } catch (error) {
    console.error("Gemini Image Gen Error:", error);
    throw error;
  }
};

export const generateVideo = async (prompt: string): Promise<string> => {
  try {
    // Veo 3.1 generation
    let operation = await ai.models.generateVideos({
      model: ModelType.VIDEO_GEN,
      prompt: prompt,
      config: {
        numberOfVideos: 1,
        resolution: '720p', 
        aspectRatio: '16:9'
      }
    });

    // Polling logic
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5s
      operation = await ai.operations.getVideosOperation({ operation });
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("Gagal membuat video.");
    
    // Append API Key for secure access
    return `${videoUri}&key=${process.env.API_KEY}`;
  } catch (error) {
    console.error("Veo Error:", error);
    throw error;
  }
};

export const generateSpeech = async (text: string): Promise<ArrayBuffer> => {
    try {
        const response = await ai.models.generateContent({
            model: ModelType.TTS,
            // Removed char limit to allow full reading
            contents: [{ parts: [{ text: text }] }], 
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        // Using 'Kore' or 'Puck' for a good assistant voice
                        prebuiltVoiceConfig: { voiceName: 'Puck' },
                    },
                },
            },
        });
        
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) throw new Error("No audio data returned");

        // Decode Base64
        const binaryString = atob(base64Audio);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes.buffer;
    } catch (error) {
        console.error("TTS Error:", error);
        throw error;
    }
}

export const createLiveSession = async (
  onOpen: () => void,
  onMessage: (msg: LiveServerMessage) => void,
  onClose: () => void,
  onError: (err: any) => void
) => {
  return ai.live.connect({
    model: ModelType.LIVE,
    callbacks: {
      onopen: onOpen,
      onmessage: onMessage,
      onclose: onClose,
      onerror: onError,
    },
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }, // Zephyr is usually good for conversation
      },
      systemInstruction: { parts: [{ text: "Kamu adalah Wayan, teman ngobrol yang asik dari Bali. Bicaralah dengan bahasa Indonesia yang natural, kadang pakai sedikit istilah gaul biar akrab. Jawab singkat dan padat karena ini percakapan suara." }] }
    },
  });
};
