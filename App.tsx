
import React, { useState, useRef, useEffect } from 'react';
import { Message, Attachment, ModelType, AppSettings, DEFAULT_SETTINGS, ChatSession, Story } from './types';
import * as GeminiService from './services/gemini';
import ChatMessage from './components/ChatMessage';
import SettingsModal from './components/SettingsModal';
import CreateStoryModal from './components/CreateStoryModal';
import StoryViewer from './components/StoryViewer';
import { 
  Send, Image as ImageIcon, Video, Mic, 
  Settings, Sparkles, Loader2, Menu, Plus, 
  Trash2, Edit2, Headphones, StopCircle, Search, X
} from 'lucide-react';

const App: React.FC = () => {
  // State
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // History State
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  // Story State
  const [stories, setStories] = useState<Story[]>([]);
  const [isCreateStoryOpen, setIsCreateStoryOpen] = useState(false);
  const [activeStoryViewer, setActiveStoryViewer] = useState<{ userId: string; startIndex: number } | null>(null);

  // Live API State
  const [isLiveActive, setIsLiveActive] = useState(false);
  const [isLiveConnecting, setIsLiveConnecting] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const liveSessionRef = useRef<any>(null);
  const nextStartTimeRef = useRef<number>(0);
  
  // Audio Player State
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const playbackContextRef = useRef<AudioContext | null>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Initialization ---

  useEffect(() => {
    // Load Settings
    const savedSettings = localStorage.getItem('wayanSettings');
    if (savedSettings) setSettings(JSON.parse(savedSettings));

    // Load Chat History
    const savedSessions = localStorage.getItem('wayanSessions');
    if (savedSessions) {
        const parsed = JSON.parse(savedSessions);
        const hydrated = parsed.map((s: any) => ({
            ...s,
            timestamp: new Date(s.timestamp),
            messages: s.messages.map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) }))
        }));
        setChatSessions(hydrated);
        if (hydrated.length > 0) {
            setActiveSessionId(hydrated[0].id);
            setMessages(hydrated[0].messages);
        } else {
            startNewChat();
        }
    } else {
        startNewChat();
    }

    // Load Stories & Clean Expired
    loadStories();
  }, []);

  // Save Settings
  useEffect(() => {
    localStorage.setItem('wayanSettings', JSON.stringify(settings));
  }, [settings]);

  // Save Sessions
  useEffect(() => {
    if (chatSessions.length > 0) {
        localStorage.setItem('wayanSessions', JSON.stringify(chatSessions));
    }
  }, [chatSessions]);

  // Sync Messages to active session
  useEffect(() => {
      if (activeSessionId) {
          setChatSessions(prev => prev.map(s => 
              s.id === activeSessionId ? { ...s, messages } : s
          ));
      }
  }, [messages]);

  // Dark Mode
  useEffect(() => {
    if (settings.darkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [settings.darkMode]);

  // Background Effect
  useEffect(() => {
      const container = document.getElementById('app-container');
      if (container) {
          if (settings.backgroundUrl) {
              container.classList.add('custom-background');
              container.style.setProperty('--custom-bg-url', `url('${settings.backgroundUrl}')`);
              if(settings.backgroundBlur === 'light') container.classList.add('background-blur-light');
              else if(settings.backgroundBlur === 'strong') container.classList.add('background-blur-strong');
              else {
                  container.classList.remove('background-blur-light');
                  container.classList.remove('background-blur-strong');
              }
              if(settings.backgroundSize === 'contain') container.classList.add('background-size-contain');
              else container.classList.add('background-size-cover');
          } else {
              container.classList.remove('custom-background');
              container.style.setProperty('--custom-bg-url', 'none');
          }
      }
  }, [settings.backgroundUrl, settings.backgroundBlur, settings.backgroundSize]);

  // Auto scroll
  useEffect(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // --- Story Logic ---

  const loadStories = () => {
      const savedStories = localStorage.getItem('wayanStories');
      const now = new Date();
      let loadedStories: Story[] = [];

      if (savedStories) {
          const parsed = JSON.parse(savedStories);
          loadedStories = parsed.map((s: any) => ({
              ...s,
              timestamp: new Date(s.timestamp),
              expiresAt: new Date(s.expiresAt)
          })).filter((s: Story) => s.expiresAt > now); // Filter expired
      }

      // Add default Wayan Story if empty or none from Wayan
      if (!loadedStories.some(s => s.userId === 'wayan')) {
          const wayanStory: Story = {
              id: 'wayan-welcome',
              userId: 'wayan',
              userName: 'Wayan AI',
              userAvatar: 'https://github.com/wayanku/Wayan-ai-dari-storybali/blob/main/foto%20semua.webp?raw=true',
              type: 'text',
              content: 'Halo! Selamat datang di Wayan AI 3.0. Coba fitur "Story" baru ini ya! Klik tombol (+) di sebelah kiri.',
              color: 'from-blue-500 to-indigo-600',
              timestamp: new Date(),
              expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000)
          };
          loadedStories.unshift(wayanStory);
      }

      setStories(loadedStories);
      saveStories(loadedStories);
  };

  const saveStories = (newStories: Story[]) => {
      localStorage.setItem('wayanStories', JSON.stringify(newStories));
  };

  const handlePostStory = (data: { type: 'text' | 'image', content?: string, media?: string, color?: string }) => {
      const newStory: Story = {
          id: Date.now().toString(),
          userId: 'user', // Current User
          userName: 'Pengguna', // Could be dynamic if we had auth
          userAvatar: 'https://ui-avatars.com/api/?name=User&background=random',
          type: data.type,
          content: data.content,
          media: data.media,
          color: data.color,
          timestamp: new Date(),
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
          viewed: false
      };

      const updatedStories = [...stories, newStory];
      setStories(updatedStories);
      saveStories(updatedStories);
  };

  const handleViewStory = (storyId: string) => {
      const updatedStories = stories.map(s => s.id === storyId ? { ...s, viewed: true } : s);
      setStories(updatedStories);
      saveStories(updatedStories);
  };

  // Group stories by User
  const groupedStories = stories.reduce((acc, story) => {
      if (!acc[story.userId]) {
          acc[story.userId] = [];
      }
      acc[story.userId].push(story);
      return acc;
  }, {} as Record<string, Story[]>);

  // --- Chat Logic ---

  const startNewChat = () => {
      const newSession: ChatSession = {
          id: Date.now().toString(),
          title: "Percakapan Baru",
          timestamp: new Date(),
          messages: [{
            id: 'init',
            role: 'model',
            text: "Halo! Gue Wayan nih, AI assistant yang siap bantu jawab pertanyaan kamu. Santai aja, tanya apa aja yang kamu mau tau ya!",
            timestamp: new Date()
          }]
      };
      setChatSessions(prev => [newSession, ...prev]);
      setActiveSessionId(newSession.id);
      setMessages(newSession.messages);
      if (window.innerWidth < 768) setIsSidebarOpen(false);
  };

  const loadSession = (id: string) => {
      const session = chatSessions.find(s => s.id === id);
      if (session) {
          setActiveSessionId(id);
          setMessages(session.messages);
          if (window.innerWidth < 768) setIsSidebarOpen(false);
      }
  };

  const deleteSession = (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      const newSessions = chatSessions.filter(s => s.id !== id);
      setChatSessions(newSessions);
      if (activeSessionId === id) {
          if (newSessions.length > 0) loadSession(newSessions[0].id);
          else startNewChat();
      }
  };

  const handleSendMessage = async () => {
    if ((!input.trim() && attachments.length === 0) || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date(),
      attachments: [...attachments]
    };

    setMessages(prev => [...prev, userMsg]);
    
    if (messages.length === 1 && activeSessionId) {
        setChatSessions(prev => prev.map(s => 
            s.id === activeSessionId ? { ...s, title: input.slice(0, 30) || "Percakapan Baru" } : s
        ));
    }

    setInput('');
    setAttachments([]);
    setIsLoading(true);

    try {
      let responseText = '';
      
      const lowerInput = userMsg.text.toLowerCase();
      const isImageGen = /buat\s+gambar|generate\s+image|bikin\s+gambar/.test(lowerInput);
      const isVideoGen = /buat\s+video|generate\s+video|bikin\s+video/.test(lowerInput);
      const isEditImage = attachments.length > 0 && (lowerInput.includes('edit') || lowerInput.includes('ubah') || lowerInput.includes('hapus') || lowerInput.includes('ganti'));

      if (isImageGen) {
        const prompt = userMsg.text.replace(/buat\s+gambar|generate\s+image|bikin\s+gambar/i, '').trim();
        const base64Image = await GeminiService.generateImage(prompt);
        responseText = base64Image;
      } else if (isVideoGen) {
        const prompt = userMsg.text.replace(/buat\s+video|generate\s+video|bikin\s+video/i, '').trim();
        setMessages(prev => [...prev, {
            id: Date.now().toString() + '_loading',
            role: 'model',
            text: "Oke, Wayan lagi bikinin videonya nih pake Veo. Tunggu bentar ya, agak lama dikit...",
            timestamp: new Date(),
            isThinking: true
        }]);
        
        const videoUrl = await GeminiService.generateVideo(prompt);
        setMessages(prev => prev.filter(m => !m.id.endsWith('_loading')));
        responseText = videoUrl;
      } else {
        let model = settings.useSearch ? ModelType.FLASH : ModelType.PRO;
        if (isEditImage) model = ModelType.IMAGE_EDIT;

        const imageParts = await Promise.all(userMsg.attachments?.filter(a => a.type === 'image').map(async (a) => ({
            inlineData: {
                mimeType: a.mimeType,
                data: a.data
            }
        })) || []);

        responseText = await GeminiService.generateText(
            userMsg.text,
            model,
            imageParts,
            settings
        );
      }

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        timestamp: new Date()
      }]);

    } catch (error: any) {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: `Aduh, Wayan error: ${error.message || 'Coba lagi nanti ya!'}`,
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      try {
        const base64 = await GeminiService.blobToBase64(file);
        setAttachments(prev => [...prev, {
          type: file.type.startsWith('image') ? 'image' : 'file',
          mimeType: file.type,
          data: base64,
          name: file.name
        }]);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const toggleLiveMode = async () => {
    if (isLiveActive) {
        liveSessionRef.current?.close();
        if (audioContextRef.current) audioContextRef.current.close();
        setIsLiveActive(false);
        setIsLiveConnecting(false);
        return;
    }

    setIsLiveConnecting(true);
    try {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const source = audioContextRef.current.createMediaStreamSource(stream);
        const processor = audioContextRef.current.createScriptProcessor(4096, 1, 1);
        nextStartTimeRef.current = 0;

        const sessionPromise = GeminiService.createLiveSession(
            () => { setIsLiveConnecting(false); setIsLiveActive(true); },
            async (msg) => {
                if (msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data) {
                    playPcmAudio(msg.serverContent.modelTurn.parts[0].inlineData.data);
                }
            },
            () => setIsLiveActive(false),
            (err) => { console.error(err); setIsLiveActive(false); setIsLiveConnecting(false); }
        );

        liveSessionRef.current = await sessionPromise;

        processor.onaudioprocess = (e) => {
            const inputData = e.inputBuffer.getChannelData(0);
            const pcmData = convertFloat32ToInt16(inputData);
            const base64Audio = btoa(String.fromCharCode(...new Uint8Array(pcmData.buffer)));
            sessionPromise.then(session => {
                session.sendRealtimeInput({ 
                    media: { mimeType: "audio/pcm;rate=16000", data: base64Audio } 
                });
            });
        };

        source.connect(processor);
        processor.connect(audioContextRef.current.destination);

    } catch (err) {
        console.error("Failed to start Live mode", err);
        setIsLiveConnecting(false);
        alert("Gagal memulai mode suara. Pastikan browser mengizinkan mikrofon.");
    }
  };

  const playPcmAudio = async (base64: string) => {
      if (!audioContextRef.current) return;
      const binary = atob(base64);
      const len = binary.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
      const int16 = new Int16Array(bytes.buffer);
      const float32 = new Float32Array(int16.length);
      for(let i=0; i<int16.length; i++) float32[i] = int16[i] / 32768.0;

      const buffer = audioContextRef.current.createBuffer(1, float32.length, 24000);
      buffer.getChannelData(0).set(float32);
      const source = audioContextRef.current.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContextRef.current.destination);
      
      const currentTime = audioContextRef.current.currentTime;
      if (nextStartTimeRef.current < currentTime) nextStartTimeRef.current = currentTime;
      source.start(nextStartTimeRef.current);
      nextStartTimeRef.current += buffer.duration;
  };

  const convertFloat32ToInt16 = (buffer: Float32Array) => {
      let l = buffer.length;
      const buf = new Int16Array(l);
      while (l--) buf[l] = Math.min(1, Math.max(-1, buffer[l])) * 0x7FFF;
      return buf;
  };

  const handleStopTTS = () => {
      if (audioSourceRef.current) {
          try { audioSourceRef.current.stop(); } catch(e) {}
          audioSourceRef.current = null;
      }
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      activeUtteranceRef.current = null;
  };

  const handleTTS = async (text: string, onEnd: () => void) => {
      try {
          handleStopTTS();
          if (!playbackContextRef.current) playbackContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
          if (playbackContextRef.current.state === 'suspended') await playbackContextRef.current.resume();

          const audioBufferRaw = await GeminiService.generateSpeech(text);
          const audioBuffer = await playbackContextRef.current.decodeAudioData(audioBufferRaw);
          const source = playbackContextRef.current.createBufferSource();
          source.buffer = audioBuffer;
          source.connect(playbackContextRef.current.destination);
          source.onended = () => { onEnd(); audioSourceRef.current = null; };
          audioSourceRef.current = source;
          source.start(0);
      } catch (e) {
          console.warn("Gemini TTS Failed, falling back to Browser API:", e);
          if ('speechSynthesis' in window) {
              const voices = window.speechSynthesis.getVoices();
              const utterance = new SpeechSynthesisUtterance(text);
              utterance.lang = settings.language === 'en' ? 'en-US' : 'id-ID';
              if (voices.length > 0) {
                  const preferredVoice = voices.find(v => v.lang.includes(utterance.lang) && v.name.includes('Google')) || voices.find(v => v.lang.includes(utterance.lang));
                  if(preferredVoice) utterance.voice = preferredVoice;
              }
              activeUtteranceRef.current = utterance;
              utterance.onend = () => { onEnd(); activeUtteranceRef.current = null; };
              utterance.onerror = () => { onEnd(); activeUtteranceRef.current = null; };
              window.speechSynthesis.speak(utterance);
          } else {
              alert("Maaf, fitur suara tidak didukung di browser ini.");
              onEnd();
          }
      }
  };

  const handleQuickAction = (text: string) => setInput(text);

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 overflow-hidden font-sans text-slate-900 dark:text-slate-100 relative">
      
      {/* Overlay for Mobile Sidebar */}
      {isSidebarOpen && (
          <div className="fixed inset-0 bg-black/50 z-20 md:hidden" onClick={() => setIsSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <div className={`
        glass-sidebar flex flex-col w-[280px] h-full fixed md:relative z-30 transition-transform duration-300 ease-in-out shrink-0
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="p-4 pt-safe">
            <button 
                onClick={startNewChat}
                className="w-full flex items-center justify-between px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm hover:border-indigo-400 hover:text-indigo-600 transition-all group"
            >
                <span className="font-semibold text-sm">Mulai Chat Baru</span>
                <Edit2 size={18} className="text-slate-400 group-hover:text-indigo-600" />
            </button>
        </div>

        {/* Stories Bar */}
        <div className="px-4 pb-2 border-b border-slate-200 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-500 mb-2">Stories</div>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                {/* Create Story Button */}
                <div 
                    onClick={() => setIsCreateStoryOpen(true)}
                    className="flex flex-col items-center gap-1 cursor-pointer min-w-[56px]"
                >
                    <div className="w-14 h-14 rounded-full border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                        <Plus size={24} className="text-slate-400" />
                    </div>
                    <span className="text-[10px] text-slate-500">Add</span>
                </div>

                {/* Render Stories */}
                {Object.keys(groupedStories).map(userId => {
                    const userStories = groupedStories[userId];
                    const latestStory = userStories[userStories.length - 1];
                    const allViewed = userStories.every(s => s.viewed);
                    const ringColor = allViewed ? 'border-slate-300 dark:border-slate-600' : 'border-indigo-500';

                    return (
                        <div 
                            key={userId}
                            onClick={() => setActiveStoryViewer({ userId, startIndex: 0 })}
                            className="flex flex-col items-center gap-1 cursor-pointer min-w-[56px]"
                        >
                            <div className={`w-14 h-14 rounded-full p-[2px] border-2 ${ringColor} ${!allViewed && 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500 border-transparent'}`}>
                                <img 
                                    src={latestStory.userAvatar} 
                                    className="w-full h-full rounded-full border-2 border-white dark:border-slate-900 object-cover" 
                                    alt={latestStory.userName} 
                                />
                            </div>
                            <span className="text-[10px] text-slate-500 truncate w-14 text-center">{latestStory.userName.split(' ')[0]}</span>
                        </div>
                    );
                })}
            </div>
        </div>

        <div className="flex-1 overflow-y-auto px-2 mt-2">
            <h3 className="px-4 py-2 text-xs font-bold text-slate-500 uppercase tracking-wider">Riwayat Chat</h3>
            <div className="space-y-1">
                {chatSessions.map(session => (
                    <div 
                        key={session.id}
                        onClick={() => loadSession(session.id)}
                        className={`
                            group flex items-center justify-between px-3 py-2.5 rounded-lg cursor-pointer text-sm transition-all
                            ${activeSessionId === session.id ? 'bg-indigo-600 text-white shadow-md' : 'hover:bg-slate-200/50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'}
                        `}
                    >
                        <span className="truncate flex-1">{session.title}</span>
                        <button 
                            onClick={(e) => deleteSession(e, session.id)}
                            className={`p-1 rounded hover:bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity`}
                        >
                            <Trash2 size={14} />
                        </button>
                    </div>
                ))}
            </div>
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-pink-500 p-0.5">
                    <div className="w-full h-full rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
                        <img src="https://ui-avatars.com/api/?name=User&background=random" alt="User" className="w-full h-full" />
                    </div>
                </div>
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">Pengguna</p>
                    <p className="text-xs text-slate-500 truncate">StoryBali Member</p>
                </div>
            </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div id="app-container" className="flex-1 flex flex-col h-full relative transition-all duration-300">
        
        {/* Header */}
        <header className="header-glass absolute top-0 left-0 right-0 z-10 px-4 py-3 pt-safe flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setIsSidebarOpen(true)} className="md:hidden p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10">
                <Menu size={20} />
            </button>
            <div className="flex items-center gap-3">
                <div className="ai-avatar w-10 h-10 rounded-full flex items-center justify-center overflow-hidden border-2 border-white/30">
                    <img src="https://github.com/wayanku/Wayan-ai-dari-storybali/blob/main/foto%20semua.webp?raw=true" alt="Wayan" className="w-full h-full object-cover" />
                </div>
                <div>
                    <h1 className="font-bold text-base leading-tight">Wayan AI 3.0</h1>
                    <p className="text-[10px] opacity-70">Asisten Cerdas StoryBali</p>
                </div>
            </div>
          </div>
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md transition-all"
          >
            <Settings size={20} />
          </button>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto pt-24 pb-32 px-4 scroll-smooth">
          {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-4 opacity-50">
                  <Sparkles size={48} />
                  <p>Mulai percakapan dengan Wayan AI</p>
              </div>
          ) : (
              messages.map((msg) => (
                <ChatMessage 
                    key={msg.id} 
                    message={msg} 
                    onPlayAudio={handleTTS}
                    onStopAudio={handleStopTTS}
                    onCopy={(t) => navigator.clipboard.writeText(t)}
                    onRegenerate={() => { /* Regenerate logic */ }}
                    onGoogleSearch={(q) => window.open(`https://google.com/search?q=${encodeURIComponent(q)}`, '_blank')}
                />
              ))
          )}
          {isLoading && (
            <div className="flex justify-start w-full mb-6 ml-1">
               <div className="flex items-center gap-2 px-4 py-3 bg-white dark:bg-slate-800 rounded-2xl rounded-tl-none border border-slate-200 dark:border-slate-700 shadow-sm">
                 <div className="flex gap-1">
                    <div className="dot"></div><div className="dot"></div><div className="dot"></div>
                 </div>
                 <span className="text-xs text-slate-500 ml-2">Wayan sedang berpikir...</span>
               </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Footer Area */}
        <div className="footer-glass absolute bottom-0 left-0 right-0 z-20 p-4 pb-safe flex flex-col gap-2">
            
            {/* Quick Actions */}
            {messages.length < 2 && !isLoading && (
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                    {['Halo Wayan!', 'Apa kabar?', 'Ceritakan lelucon', 'Tips produktif', 'Rekomendasi film'].map(txt => (
                        <button 
                            key={txt}
                            onClick={() => handleQuickAction(txt)}
                            className="whitespace-nowrap px-3 py-1.5 bg-white/40 dark:bg-slate-800/40 backdrop-blur-md border border-white/20 rounded-full text-xs font-medium hover:bg-white/60 transition-all"
                        >
                            {txt}
                        </button>
                    ))}
                </div>
            )}

            {/* Input Wrapper */}
            <div className="w-full max-w-4xl mx-auto flex flex-col gap-2">
                {/* Attachments Preview */}
                {attachments.length > 0 && (
                    <div className="flex gap-2 p-2 bg-slate-100/80 dark:bg-slate-800/80 rounded-xl backdrop-blur-sm border border-slate-200 dark:border-slate-700">
                        {attachments.map((att, idx) => (
                            <div key={idx} className="relative group">
                                {att.type === 'image' ? (
                                    <img src={`data:${att.mimeType};base64,${att.data}`} className="h-12 w-12 object-cover rounded-lg" alt="preview" />
                                ) : (
                                    <div className="h-12 w-12 flex items-center justify-center bg-white dark:bg-slate-700 rounded-lg">
                                        <span className="text-[8px] truncate max-w-full px-1">{att.name}</span>
                                    </div>
                                )}
                                <button onClick={() => setAttachments(prev => prev.filter((_, i) => i !== idx))} className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5"><X size={10} /></button>
                            </div>
                        ))}
                    </div>
                )}

                <div className="input-box-glass p-2 rounded-[24px] flex items-end gap-2 shadow-sm transition-all focus-within:shadow-md focus-within:ring-1 ring-indigo-500/30">
                    <div className="flex gap-1 pb-1.5 pl-1">
                        <button onClick={() => fileInputRef.current?.click()} className="p-2 rounded-full text-slate-500 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 transition-colors">
                            <Plus size={20} />
                        </button>
                        <button 
                            onClick={toggleLiveMode}
                            className={`p-2 rounded-full transition-all ${isLiveActive ? 'bg-red-500 text-white animate-pulse' : 'text-slate-500 hover:bg-slate-200/50 dark:hover:bg-slate-700/50'}`}
                        >
                            {isLiveConnecting ? <Loader2 size={20} className="animate-spin" /> : isLiveActive ? <Headphones size={20} /> : <Mic size={20} />}
                        </button>
                        <button 
                            onClick={() => setSettings(s => ({...s, useSearch: !s.useSearch}))}
                            className={`p-2 rounded-full transition-all ${settings.useSearch ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' : 'text-slate-500 hover:bg-slate-200/50 dark:hover:bg-slate-700/50'}`}
                            title={settings.useSearch ? "Search Aktif" : "Search Mati"}
                        >
                            <Search size={20} />
                        </button>
                    </div>

                    <textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
                        placeholder={isLiveActive ? "Mode Suara Aktif..." : "Minta Wayan AI..."}
                        className="flex-1 bg-transparent border-0 focus:ring-0 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 resize-none max-h-32 min-h-[44px] py-3 text-sm"
                        disabled={isLiveActive || isLoading}
                        rows={1}
                    />

                    <button 
                        onClick={handleSendMessage}
                        disabled={(!input.trim() && attachments.length === 0) || isLoading || isLiveActive}
                        className={`p-3 rounded-full mb-0.5 transition-all ${
                            (input.trim() || attachments.length > 0) && !isLoading 
                            ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/30 transform hover:scale-105' 
                            : 'bg-slate-200 dark:bg-slate-700 text-slate-400 cursor-not-allowed'
                        }`}
                    >
                        {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                    </button>
                </div>
            </div>
        </div>

        <input type="file" ref={fileInputRef} className="hidden" accept="image/*, .txt, .pdf, .js, .html" onChange={handleFileSelect} />
        
        <SettingsModal 
            isOpen={isSettingsOpen} 
            onClose={() => setIsSettingsOpen(false)}
            settings={settings}
            onUpdateSettings={setSettings}
        />

        <CreateStoryModal
            isOpen={isCreateStoryOpen}
            onClose={() => setIsCreateStoryOpen(false)}
            onPost={handlePostStory}
        />

        {activeStoryViewer && (
            <StoryViewer 
                stories={groupedStories[activeStoryViewer.userId] || []}
                initialIndex={activeStoryViewer.startIndex}
                onClose={() => setActiveStoryViewer(null)}
                onView={handleViewStory}
            />
        )}

        {/* Live Call Modal */}
        {isLiveActive && (
            <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 backdrop-blur-xl animate-fade-in">
                <div className="text-white text-center space-y-8 p-8">
                    <div className="relative">
                        <div className="w-32 h-32 rounded-full border-4 border-white/20 p-1 mx-auto call-avatar-container">
                            <img src="https://github.com/wayanku/Wayan-ai-dari-storybali/blob/main/foto%20semua.webp?raw=true" alt="Wayan" className="w-full h-full rounded-full object-cover" />
                        </div>
                        <div className="absolute inset-0 rounded-full border-2 border-blue-400 opacity-0 animate-[call-visualizer-pulse_2s_infinite]"></div>
                    </div>
                    
                    <div>
                        <h2 className="text-3xl font-bold mb-2">Wayan AI 3.0 (Live)</h2>
                        <p className="text-lg text-white/70 animate-pulse">Sedang mendengarkan...</p>
                    </div>

                    <button 
                        onClick={toggleLiveMode}
                        className="bg-red-600 hover:bg-red-700 text-white rounded-full p-6 transition-transform hover:scale-110 shadow-lg shadow-red-600/40"
                    >
                        <StopCircle size={48} />
                    </button>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default App;
