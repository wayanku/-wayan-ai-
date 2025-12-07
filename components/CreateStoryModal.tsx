
import React, { useState, useRef } from 'react';
import { X, Image as ImageIcon, Send, Type } from 'lucide-react';
import { blobToBase64 } from '../services/gemini';

interface CreateStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPost: (storyData: { type: 'text' | 'image'; content?: string; media?: string; color?: string }) => void;
}

const GRADIENTS = [
  'from-purple-500 to-pink-500',
  'from-blue-500 to-teal-400',
  'from-orange-400 to-red-500',
  'from-slate-700 to-slate-900',
  'from-indigo-500 to-purple-600'
];

const CreateStoryModal: React.FC<CreateStoryModalProps> = ({ isOpen, onClose, onPost }) => {
  const [mode, setMode] = useState<'text' | 'image'>('text');
  const [text, setText] = useState('');
  const [selectedGradient, setSelectedGradient] = useState(GRADIENTS[0]);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      try {
        const base64 = await blobToBase64(file);
        setImagePreview(`data:${file.type};base64,${base64}`);
        setMode('image');
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleSubmit = () => {
    if (mode === 'text' && !text.trim()) return;
    if (mode === 'image' && !imagePreview) return;

    onPost({
      type: mode,
      content: text,
      media: imagePreview || undefined,
      color: mode === 'text' ? selectedGradient : undefined
    });
    
    // Reset
    setText('');
    setImagePreview(null);
    setMode('text');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full h-full md:max-w-md md:h-[80vh] md:rounded-3xl overflow-hidden flex flex-col bg-slate-900">
        
        {/* Header */}
        <div className="absolute top-0 left-0 right-0 p-4 z-20 flex justify-between items-center pt-safe">
          <button onClick={onClose} className="p-2 bg-black/20 backdrop-blur-md rounded-full text-white hover:bg-black/40">
            <X size={24} />
          </button>
          <div className="flex gap-2">
             <button 
                onClick={() => setMode('text')} 
                className={`p-2 rounded-full backdrop-blur-md transition-colors ${mode === 'text' ? 'bg-white text-black' : 'bg-black/20 text-white'}`}
             >
               <Type size={20} />
             </button>
             <button 
                onClick={() => fileInputRef.current?.click()} 
                className={`p-2 rounded-full backdrop-blur-md transition-colors ${mode === 'image' ? 'bg-white text-black' : 'bg-black/20 text-white'}`}
             >
               <ImageIcon size={20} />
             </button>
          </div>
        </div>

        {/* Content Area */}
        <div className={`flex-1 flex items-center justify-center relative transition-all duration-500 ${mode === 'text' ? `bg-gradient-to-br ${selectedGradient}` : 'bg-black'}`}>
            
            {mode === 'text' ? (
                <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Ketik sesuatu..."
                    className="w-full max-w-[80%] bg-transparent border-0 text-center text-white text-2xl md:text-3xl font-bold placeholder:text-white/50 focus:ring-0 resize-none outline-none"
                    rows={5}
                    maxLength={200}
                />
            ) : (
                <div className="w-full h-full flex items-center justify-center relative">
                    {imagePreview ? (
                        <>
                            <img src={imagePreview} alt="Preview" className="w-full h-full object-contain" />
                            {/* Caption input for image */}
                            <div className="absolute bottom-24 left-0 right-0 px-4">
                                <input 
                                    value={text}
                                    onChange={(e) => setText(e.target.value)}
                                    placeholder="Tambah keterangan..."
                                    className="w-full bg-black/50 backdrop-blur-md text-white px-4 py-3 rounded-full border-none focus:ring-2 focus:ring-indigo-500 text-center"
                                />
                            </div>
                        </>
                    ) : (
                        <div className="text-white/50 flex flex-col items-center">
                            <ImageIcon size={48} />
                            <span className="mt-2 text-sm">Pilih foto dari galeri</span>
                        </div>
                    )}
                </div>
            )}
        </div>

        {/* Footer Controls */}
        <div className="absolute bottom-0 left-0 right-0 p-6 pb-safe bg-gradient-to-t from-black/80 to-transparent flex flex-col gap-4">
            
            {/* Color Picker (Text Mode) */}
            {mode === 'text' && (
                <div className="flex justify-center gap-3">
                    {GRADIENTS.map((grad, i) => (
                        <button 
                            key={i}
                            onClick={() => setSelectedGradient(grad)}
                            className={`w-8 h-8 rounded-full bg-gradient-to-br ${grad} border-2 ${selectedGradient === grad ? 'border-white scale-110' : 'border-transparent opacity-70'} transition-all`}
                        />
                    ))}
                </div>
            )}

            <button 
                onClick={handleSubmit}
                disabled={mode === 'text' && !text.trim() || mode === 'image' && !imagePreview}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-lg"
            >
                <Send size={20} />
                <span>Bagikan ke Story</span>
            </button>
        </div>

        <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*" 
            onChange={handleFileSelect} 
        />
      </div>
    </div>
  );
};

export default CreateStoryModal;
