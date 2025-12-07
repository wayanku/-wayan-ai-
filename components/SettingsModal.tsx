import React, { useState } from 'react';
import { AppSettings } from '../types';
import { X, Moon, Search, Globe, UserCheck, MessageSquare, ChevronRight, Image as ImageIcon } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (newSettings: AppSettings) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, onUpdateSettings }) => {
  const [activeTab, setActiveTab] = useState<'main' | 'language' | 'personality' | 'role' | 'appearance' | 'background'>('main');

  if (!isOpen) return null;

  const renderMainTab = () => (
    <div className="space-y-6">
      {/* General Section */}
      <div>
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 px-1">Umum</h3>
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
            
            {/* AI Name */}
            <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-700/50">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-purple-500 flex items-center justify-center text-white">
                        <MessageSquare size={18} />
                    </div>
                    <span className="text-sm font-medium">Nama AI</span>
                </div>
                <span className="text-sm text-slate-500">Wayan</span>
            </div>

            {/* Language */}
            <div onClick={() => setActiveTab('language')} className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-700/50 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-sky-500 flex items-center justify-center text-white">
                        <Globe size={18} />
                    </div>
                    <span className="text-sm font-medium">Bahasa</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400">
                    <span className="text-sm">{settings.language === 'id' ? 'Indonesia' : settings.language === 'en' ? 'English' : 'Jepang'}</span>
                    <ChevronRight size={16} />
                </div>
            </div>

            {/* Personality */}
            <div onClick={() => setActiveTab('personality')} className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-700/50 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white">
                        <UserCheck size={18} />
                    </div>
                    <span className="text-sm font-medium">Gaya Bahasa</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400">
                    <span className="text-sm capitalize">{settings.personality}</span>
                    <ChevronRight size={16} />
                </div>
            </div>

            {/* AI Role */}
            <div onClick={() => setActiveTab('role')} className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center text-white">
                        <UserCheck size={18} />
                    </div>
                    <span className="text-sm font-medium">Mode Peran AI</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400">
                    <span className="text-sm capitalize">{settings.aiRole.replace('_', ' ')}</span>
                    <ChevronRight size={16} />
                </div>
            </div>
        </div>
      </div>

      {/* Appearance Section */}
      <div>
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 px-1">Tampilan</h3>
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
            
            {/* Dark Mode */}
            <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-700/50">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-700 flex items-center justify-center text-white">
                        <Moon size={18} />
                    </div>
                    <span className="text-sm font-medium">Mode Gelap</span>
                </div>
                <button 
                    onClick={() => onUpdateSettings({ ...settings, darkMode: !settings.darkMode })}
                    className={`w-12 h-7 rounded-full transition-colors relative ${settings.darkMode ? 'bg-green-500' : 'bg-slate-200 dark:bg-slate-600'}`}
                >
                    <div className={`w-6 h-6 bg-white rounded-full shadow-sm absolute top-0.5 transition-transform ${settings.darkMode ? 'left-[22px]' : 'left-0.5'}`} />
                </button>
            </div>

            {/* Background */}
            <div onClick={() => setActiveTab('background')} className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-rose-500 flex items-center justify-center text-white">
                        <ImageIcon size={18} />
                    </div>
                    <span className="text-sm font-medium">Gambar Latar</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400">
                    <span className="text-sm">{settings.backgroundUrl ? 'Kustom' : 'Default'}</span>
                    <ChevronRight size={16} />
                </div>
            </div>
        </div>
      </div>

      {/* Advanced Section */}
      <div>
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 px-1">Lanjutan</h3>
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
             {/* Google Search */}
             <div className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center text-white">
                        <Search size={18} />
                    </div>
                    <span className="text-sm font-medium">Google Search Grounding</span>
                </div>
                <button 
                    onClick={() => onUpdateSettings({ ...settings, useSearch: !settings.useSearch })}
                    className={`w-12 h-7 rounded-full transition-colors relative ${settings.useSearch ? 'bg-green-500' : 'bg-slate-200 dark:bg-slate-600'}`}
                >
                    <div className={`w-6 h-6 bg-white rounded-full shadow-sm absolute top-0.5 transition-transform ${settings.useSearch ? 'left-[22px]' : 'left-0.5'}`} />
                </button>
            </div>
        </div>
      </div>
    </div>
  );

  const renderSubTab = (title: string, content: React.ReactNode) => (
      <div className="flex flex-col h-full">
          <div className="flex items-center gap-3 mb-6">
              <button onClick={() => setActiveTab('main')} className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800">
                  <ChevronRight size={24} className="rotate-180" />
              </button>
              <h3 className="text-lg font-bold">{title}</h3>
          </div>
          <div className="flex-1 overflow-y-auto">
              {content}
          </div>
      </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-slate-50 dark:bg-slate-900 w-full h-full md:h-auto md:max-h-[85vh] md:max-w-md md:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center shrink-0">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {activeTab === 'main' ? 'Pengaturan' : 'Kembali'}
          </h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center bg-slate-100 dark:bg-slate-800 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
            <X size={18} className="text-slate-500" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
            {activeTab === 'main' && renderMainTab()}
            
            {activeTab === 'language' && renderSubTab('Bahasa', (
                <div className="bg-white dark:bg-slate-800 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700">
                    {[
                        { id: 'id', label: 'Indonesia', flag: '🇮🇩' },
                        { id: 'en', label: 'English', flag: '🇬🇧' },
                        { id: 'ja', label: '日本語', flag: '🇯🇵' }
                    ].map((opt) => (
                        <div 
                            key={opt.id}
                            onClick={() => onUpdateSettings({ ...settings, language: opt.id as any })}
                            className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-700/50 last:border-0 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50"
                        >
                            <span className="text-sm font-medium">{opt.flag} {opt.label}</span>
                            {settings.language === opt.id && <div className="w-4 h-4 bg-blue-500 rounded-full"></div>}
                        </div>
                    ))}
                </div>
            ))}

            {activeTab === 'personality' && renderSubTab('Gaya Bahasa', (
                <div className="bg-white dark:bg-slate-800 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700">
                    {[
                        { id: 'santai', label: 'Santai', desc: 'Ramah dan natural' },
                        { id: 'profesional', label: 'Profesional', desc: 'Formal dan to-the-point' },
                        { id: 'lucu', label: 'Humoris', desc: 'Cerdas dan jenaka' }
                    ].map((opt) => (
                        <div 
                            key={opt.id}
                            onClick={() => onUpdateSettings({ ...settings, personality: opt.id as any })}
                            className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-700/50 last:border-0 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50"
                        >
                            <div>
                                <div className="text-sm font-medium">{opt.label}</div>
                                <div className="text-xs text-slate-500">{opt.desc}</div>
                            </div>
                            {settings.personality === opt.id && <div className="w-4 h-4 bg-blue-500 rounded-full"></div>}
                        </div>
                    ))}
                </div>
            ))}

            {activeTab === 'role' && renderSubTab('Mode Peran AI', (
                <div className="space-y-4">
                    <div className="bg-white dark:bg-slate-800 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700">
                        {[
                            'umum', 'guru_jepang', 'guru_matematika', 'dokter', 'programmer', 'penerjemah', 'kustom'
                        ].map((role) => (
                            <div 
                                key={role}
                                onClick={() => onUpdateSettings({ ...settings, aiRole: role as any })}
                                className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-700/50 last:border-0 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50"
                            >
                                <span className="text-sm font-medium capitalize">{role.replace('_', ' ')}</span>
                                {settings.aiRole === role && <div className="w-4 h-4 bg-blue-500 rounded-full"></div>}
                            </div>
                        ))}
                    </div>
                    
                    {settings.aiRole === 'kustom' && (
                        <div>
                            <label className="text-xs text-slate-500 mb-2 block">Definisikan peran kustom:</label>
                            <textarea
                                value={settings.customAiRolePrompt}
                                onChange={(e) => onUpdateSettings({ ...settings, customAiRolePrompt: e.target.value })}
                                className="w-full p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                rows={4}
                                placeholder="Contoh: Kamu adalah ahli sejarah..."
                            />
                        </div>
                    )}
                </div>
            ))}

            {activeTab === 'background' && renderSubTab('Gambar Latar', (
                <div className="space-y-4">
                    <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 text-center">
                        <label className="block w-full p-4 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                            <ImageIcon className="mx-auto text-slate-400 mb-2" />
                            <span className="text-sm text-slate-600 dark:text-slate-300">Unggah Gambar Latar</span>
                            <input 
                                type="file" 
                                className="hidden" 
                                accept="image/*"
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                        const reader = new FileReader();
                                        reader.onload = (ev) => {
                                            onUpdateSettings({ ...settings, backgroundUrl: ev.target?.result as string });
                                        };
                                        reader.readAsDataURL(file);
                                    }
                                }}
                            />
                        </label>
                        {settings.backgroundUrl && (
                            <div className="mt-4">
                                <p className="text-xs text-slate-500 mb-2">Pratinjau</p>
                                <div 
                                    className="w-full h-32 rounded-lg bg-cover bg-center"
                                    style={{ backgroundImage: `url(${settings.backgroundUrl})` }}
                                ></div>
                                <button 
                                    onClick={() => onUpdateSettings({ ...settings, backgroundUrl: '' })}
                                    className="mt-2 text-xs text-red-500 hover:underline"
                                >
                                    Hapus Latar
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            ))}
        </div>

        {/* Footer */}
        <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shrink-0">
            <button 
                onClick={onClose}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold text-sm transition-colors shadow-lg shadow-blue-500/30"
            >
                Simpan & Tutup
            </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;