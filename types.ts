
export interface Message {
  id: string;
  role: 'user' | 'model' | 'system';
  text: string;
  timestamp: Date;
  attachments?: Attachment[];
  isThinking?: boolean;
}

export interface Attachment {
  type: 'image' | 'file';
  mimeType: string;
  data: string; // Base64
  name?: string;
}

export enum ModelType {
  FLASH = 'gemini-2.5-flash',
  PRO = 'gemini-3-pro-preview',
  IMAGE_GEN = 'gemini-3-pro-image-preview',
  IMAGE_EDIT = 'gemini-2.5-flash-image',
  VIDEO_GEN = 'veo-3.1-fast-generate-preview',
  LIVE = 'gemini-2.5-flash-native-audio-preview-09-2025',
  TTS = 'gemini-2.5-flash-preview-tts'
}

export interface AppSettings {
  language: 'id' | 'en' | 'ja';
  personality: 'santai' | 'profesional' | 'lucu';
  aiRole: 'umum' | 'guru_jepang' | 'guru_matematika' | 'dokter' | 'programmer' | 'penerjemah' | 'kustom';
  customAiRolePrompt: string;
  darkMode: boolean;
  useSearch: boolean;
  backgroundUrl: string;
  backgroundBlur: 'none' | 'light' | 'strong';
  backgroundSize: 'cover' | 'contain';
  fontSize: 'sm' | 'base' | 'lg';
  animationsEnabled: boolean;
  audioSource: 'browser' | 'elevenlabs';
  elevenLabsVoiceId: string;
  saveHistory: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'id',
  personality: 'santai',
  aiRole: 'umum',
  customAiRolePrompt: '',
  darkMode: false,
  useSearch: false,
  backgroundUrl: '',
  backgroundBlur: 'none',
  backgroundSize: 'cover',
  fontSize: 'base',
  animationsEnabled: true,
  audioSource: 'browser',
  elevenLabsVoiceId: '',
  saveHistory: true
};

export interface ChatSession {
    id: string;
    title: string;
    messages: Message[];
    timestamp: Date;
}

export interface Story {
    id: string;
    userId: string;
    userName: string;
    userAvatar: string;
    type: 'text' | 'image';
    content?: string; // Text content
    media?: string; // Base64 image
    color?: string; // Background gradient for text stories
    timestamp: Date; // Created At
    expiresAt: Date;
    viewed?: boolean;
}
