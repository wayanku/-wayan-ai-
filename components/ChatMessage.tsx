
import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Message } from '../types';
import { Copy, Volume2, ThumbsUp, ThumbsDown, RefreshCw, Share2, Search, Square, Loader2 } from 'lucide-react';

interface ChatMessageProps {
  message: Message;
  onPlayAudio: (text: string, onEnd: () => void) => void;
  onStopAudio: () => void;
  onCopy: (text: string) => void;
  onRegenerate: () => void;
  onGoogleSearch: (query: string) => void;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message, onPlayAudio, onStopAudio, onCopy, onRegenerate, onGoogleSearch }) => {
  const isUser = message.role === 'user';
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);

  // Parse suggestions
  let displayContent = message.text;
  let suggestions: string[] = [];
  if (!isUser && message.text.includes('[SUGGESTIONS]')) {
      const parts = message.text.split('[SUGGESTIONS]');
      displayContent = parts[0].trim();
      suggestions = parts[1] ? parts[1].split('|').map(s => s.trim()).filter(Boolean) : [];
  }

  const handlePlayClick = () => {
      if (isPlaying) {
          onStopAudio();
          setIsPlaying(false);
      } else {
          setIsAudioLoading(true);
          onPlayAudio(displayContent, () => {
              setIsPlaying(false);
              setIsAudioLoading(false);
          });
          setIsPlaying(true);
      }
  };

  return (
    <div className={`message-bubble w-full mb-6 flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
      
      {/* Header for AI */}
      {!isUser && (
        <div className="flex items-center gap-3 mb-2 ml-1">
            <div className="ai-avatar w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center overflow-hidden border border-white/20 shadow-md">
                <img src="https://github.com/wayanku/Wayan-ai-dari-storybali/blob/main/foto%20semua.webp?raw=true" alt="Wayan AI" className="w-full h-full object-cover" />
            </div>
            <div className="font-bold text-sm text-slate-700 dark:text-slate-200">Wayan AI</div>
        </div>
      )}

      {/* Bubble */}
      <div className={`
        relative max-w-[90%] md:max-w-[80%] 
        ${isUser ? 'user-message text-white self-end' : 'ai-message text-slate-800 dark:text-slate-100 self-start'}
      `}>
        {/* Attachments */}
        {message.attachments && message.attachments.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-2">
            {message.attachments.map((att, idx) => (
                att.type === 'image' ? (
                <img key={idx} src={`data:${att.mimeType};base64,${att.data}`} alt="Attachment" className="max-w-full h-auto rounded-lg max-h-48 object-cover border border-white/20" />
                ) : (
                <div key={idx} className="flex items-center gap-2 p-2 bg-white/20 rounded-lg text-xs">
                    <span>📄 {att.name || 'File'}</span>
                </div>
                )
            ))}
            </div>
        )}

        {/* Content */}
        <div className={`markdown-content prose ${isUser ? 'prose-invert' : 'dark:prose-invert'} max-w-none text-sm leading-relaxed break-words`}>
            {displayContent.startsWith('data:image') || displayContent.includes('&key=') ? (
               displayContent.includes('&key=') ? (
                 <video controls className="w-full rounded-lg mt-2 shadow-lg" src={displayContent}></video>
               ) : (
                 <img src={displayContent} alt="Generated" className="w-full rounded-lg mt-2 shadow-lg" />
               )
            ) : (
                <ReactMarkdown 
                    components={{
                        pre: ({node, ...props}) => (
                            <div className="relative group">
                                <pre {...props} className="bg-slate-900 text-slate-200 p-4 rounded-lg overflow-x-auto my-2" />
                                <button 
                                    onClick={() => onCopy(props.children?.[0]?.props?.children || '')}
                                    className="copy-code-btn absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-white/10 p-1 rounded text-xs text-white"
                                >
                                    Salin
                                </button>
                            </div>
                        ),
                        a: ({node, ...props}) => <a {...props} className="text-blue-500 underline hover:text-blue-600" target="_blank" rel="noopener noreferrer" />
                    }}
                >
                    {displayContent}
                </ReactMarkdown>
            )}
        </div>

        {/* User Search Button */}
        {isUser && (
            <div className="mt-2 text-right">
                <button 
                    onClick={() => onGoogleSearch(message.text)}
                    className="inline-flex items-center gap-1.5 text-[10px] px-2 py-1 rounded-full bg-white/20 hover:bg-white/30 transition-colors text-white"
                >
                    <Search size={10} />
                    <span>Cari di Google</span>
                </button>
            </div>
        )}

        {/* AI Footer Actions */}
        {!isUser && !displayContent.startsWith('data:') && (
            <div className="flex items-center gap-2 mt-3 pt-2 border-t border-slate-200 dark:border-slate-700/50">
                <span className="text-[10px] text-slate-400 mr-auto">
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                
                <div className="flex gap-1">
                    <button onClick={() => onCopy(displayContent)} className="p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 transition-colors" title="Salin">
                        <Copy size={14} />
                    </button>
                    
                    <button 
                        onClick={handlePlayClick} 
                        className={`p-1.5 rounded-full transition-colors ${isPlaying ? 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900 dark:text-indigo-300' : 'hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600'}`} 
                        title={isPlaying ? "Berhenti" : "Baca"}
                    >
                        {isAudioLoading ? (
                            <Loader2 size={14} className="animate-spin" />
                        ) : isPlaying ? (
                            <Square size={14} fill="currentColor" />
                        ) : (
                            <Volume2 size={14} />
                        )}
                    </button>

                    <button className="p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 transition-colors" title="Suka">
                        <ThumbsUp size={14} />
                    </button>
                    <button onClick={onRegenerate} className="p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 transition-colors" title="Regenerate">
                        <RefreshCw size={14} />
                    </button>
                    <button className="p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 transition-colors" title="Share">
                        <Share2 size={14} />
                    </button>
                </div>
            </div>
        )}
        
        {/* Timestamp for User */}
        {isUser && (
            <div className="text-[10px] text-white/70 mt-1 text-right">
                {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
        )}
      </div>

      {/* Suggestions Chips */}
      {!isUser && suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2 ml-1 max-w-[90%]">
              {suggestions.map((s, i) => (
                  <button 
                    key={i} 
                    onClick={() => { /* This needs to be wired up in App.tsx via prop or context, for now visual */ }} 
                    className="text-xs bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-full px-3 py-1.5 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors"
                  >
                      {s}
                  </button>
              ))}
          </div>
      )}
    </div>
  );
};

export default ChatMessage;
