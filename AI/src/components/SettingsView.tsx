import { useState } from 'react';
import { store } from '../store/appStore';
import { sendEmailReminder } from '../utils/exportUtils';
import { v4 as uuidv4 } from 'uuid';
import { 
  Settings, Mail, Volume2, User, Save, Trash2, 
  Download, Bell, Upload, Mic
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const [email, setEmail] = useState(store.emailAddress);
  const [personality, setPersonality] = useState(store.activePersonality);
  const [voiceName, setVoiceName] = useState('');
  const [voicePersonality, setVoicePersonality] = useState('');
  const [saved, setSaved] = useState(false);
  const [ttsAvailable] = useState('speechSynthesis' in window);

  const handleSaveEmail = () => {
    store.setEmail(email);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleSavePersonality = () => {
    store.setPersonality(personality);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleSendReminder = () => {
    if (email) {
      sendEmailReminder(email);
    }
  };

  const handleVoiceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !voiceName.trim()) return;
    
    const file = e.target.files[0];
    if (!file) return;
    
    // Read audio file as base64
    const reader = new FileReader();
    reader.onload = () => {
      const profile = {
        id: uuidv4(),
        name: voiceName.trim(),
        personality: voicePersonality || 'Default professional medical teacher',
        audioData: reader.result as string,
      };
      store.addVoiceProfile(profile);
      setVoiceName('');
      setVoicePersonality('');
    };
    reader.readAsDataURL(file);
  };

  const handleClearAllData = () => {
    if (window.confirm('Are you sure you want to clear all data? This cannot be undone.')) {
      localStorage.removeItem('medmentor_data');
      window.location.reload();
    }
  };

  const handleExportAllData = () => {
    const data = localStorage.getItem('medmentor_data');
    if (!data) return;
    
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'medmentor_backup.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const dueReviews = store.getDueReviews();

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-2xl mx-auto p-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-3">
            <Settings size={24} /> Settings
          </h2>
          <p className="text-slate-400">Configure MedMentor AI to your preferences.</p>
        </div>

        {saved && (
          <div className="mb-6 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-3 text-sm text-emerald-400 flex items-center gap-2">
            <Save size={14} /> Settings saved successfully
          </div>
        )}

        {/* Email Reminders */}
        <section className="mb-8 bg-slate-800/50 border border-slate-700 rounded-2xl p-6">
          <h3 className="text-lg font-semibold text-white mb-1 flex items-center gap-2">
            <Mail size={18} className="text-cyan-400" /> Email Reminders
          </h3>
          <p className="text-sm text-slate-500 mb-4">
            Get notified about spaced repetition reviews due.
          </p>
          
          <div className="flex gap-2">
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="flex-1 bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
            <button
              onClick={handleSaveEmail}
              className="px-4 py-2 bg-emerald-500 text-white rounded-lg text-sm font-medium hover:bg-emerald-600 transition"
            >
              Save
            </button>
          </div>
          
          {email && dueReviews.length > 0 && (
            <button
              onClick={handleSendReminder}
              className="mt-3 flex items-center gap-2 text-sm text-cyan-400 hover:text-cyan-300 transition"
            >
              <Bell size={14} /> Send review reminder now ({dueReviews.length} topics due)
            </button>
          )}
        </section>

        {/* Personality / Teaching Style */}
        <section className="mb-8 bg-slate-800/50 border border-slate-700 rounded-2xl p-6">
          <h3 className="text-lg font-semibold text-white mb-1 flex items-center gap-2">
            <User size={18} className="text-purple-400" /> Teaching Personality
          </h3>
          <p className="text-sm text-slate-500 mb-4">
            Customise how MedMentor teaches. Describe a style, character, or reference a known personality.
          </p>
          
          <textarea
            value={personality}
            onChange={e => setPersonality(e.target.value)}
            placeholder="e.g. 'Teach like Dr. Najeeb — warm, uses lots of analogies, draws diagrams' or 'Concise and clinical, like a consultant on a ward round'"
            rows={3}
            className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none"
          />
          
          <button
            onClick={handleSavePersonality}
            className="mt-3 px-4 py-2 bg-purple-500/20 text-purple-400 rounded-lg text-sm font-medium hover:bg-purple-500/30 transition"
          >
            Apply Personality
          </button>
        </section>

        {/* Text-to-Speech / Voice */}
        <section className="mb-8 bg-slate-800/50 border border-slate-700 rounded-2xl p-6">
          <h3 className="text-lg font-semibold text-white mb-1 flex items-center gap-2">
            <Volume2 size={18} className="text-amber-400" /> Voice & TTS
          </h3>
          {ttsAvailable ? (
            <>
              <p className="text-sm text-slate-500 mb-4">
                Text-to-speech is available. You can also upload voice samples to create custom voice profiles.
              </p>
              
              <div className="space-y-3">
                <div>
                  <label className="block text-sm text-slate-400 mb-1">Voice Profile Name</label>
                  <input
                    type="text"
                    value={voiceName}
                    onChange={e => setVoiceName(e.target.value)}
                    placeholder="e.g. My Professor"
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm text-slate-400 mb-1">Voice Personality</label>
                  <input
                    type="text"
                    value={voicePersonality}
                    onChange={e => setVoicePersonality(e.target.value)}
                    placeholder="e.g. Calm, reassuring, academic"
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-500"
                  />
                </div>
                
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 text-amber-400 rounded-lg text-sm font-medium hover:bg-amber-500/20 transition cursor-pointer">
                    <Upload size={14} />
                    Upload Voice Sample (.mp3/.mp4)
                    <input
                      type="file"
                      accept=".mp3,.mp4,.wav,.ogg"
                      onChange={handleVoiceUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Saved voices */}
              {store.voiceProfiles.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-xs text-slate-500 uppercase tracking-wider">Saved Voices</p>
                  {store.voiceProfiles.map(v => (
                    <div key={v.id} className="flex items-center justify-between bg-slate-700/30 rounded-lg px-3 py-2">
                      <div className="flex items-center gap-2">
                        <Mic size={14} className="text-amber-400" />
                        <span className="text-sm text-white">{v.name}</span>
                        <span className="text-xs text-slate-500">{v.personality}</span>
                      </div>
                      <button
                        onClick={() => store.setActiveVoice(store.activeVoiceId === v.id ? null : v.id)}
                        className={`text-xs px-2 py-1 rounded ${
                          store.activeVoiceId === v.id
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {store.activeVoiceId === v.id ? 'Active' : 'Use'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-red-400">
              Text-to-speech is not supported in your browser. TTS and voice features are disabled.
            </p>
          )}
        </section>

        {/* Data Management */}
        <section className="mb-8 bg-slate-800/50 border border-slate-700 rounded-2xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Data Management</h3>
          
          <div className="flex gap-3">
            <button
              onClick={handleExportAllData}
              className="flex items-center gap-2 px-4 py-2 bg-cyan-500/10 text-cyan-400 rounded-lg text-sm font-medium hover:bg-cyan-500/20 transition"
            >
              <Download size={14} /> Export All Data
            </button>
            <button
              onClick={handleClearAllData}
              className="flex items-center gap-2 px-4 py-2 bg-red-500/10 text-red-400 rounded-lg text-sm font-medium hover:bg-red-500/20 transition"
            >
              <Trash2 size={14} /> Clear All Data
            </button>
          </div>
          
          <div className="mt-4 text-xs text-slate-500">
            <p>Lessons: {store.lessons.length} · Questions: {store.quizQuestions.length} · Dictionary: {store.dictionary.length} terms</p>
          </div>
        </section>

        {/* Stats */}
        <section className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Study Statistics</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center bg-slate-700/30 rounded-xl p-4">
              <p className="text-2xl font-bold text-emerald-400">{store.lessons.length}</p>
              <p className="text-xs text-slate-500 mt-1">Lessons</p>
            </div>
            <div className="text-center bg-slate-700/30 rounded-xl p-4">
              <p className="text-2xl font-bold text-cyan-400">{store.quizSessions.filter(s => s.completedAt).length}</p>
              <p className="text-xs text-slate-500 mt-1">Quizzes Taken</p>
            </div>
            <div className="text-center bg-slate-700/30 rounded-xl p-4">
              <p className="text-2xl font-bold text-amber-400">{dueReviews.reduce((a, r) => a + r.questionCount, 0)}</p>
              <p className="text-xs text-slate-500 mt-1">Reviews Due</p>
            </div>
          </div>
          
          {store.quizSessions.filter(s => s.completedAt && s.score !== undefined).length > 0 && (
            <div className="mt-4">
              <p className="text-xs text-slate-500 mb-2">Recent Quiz Scores</p>
              <div className="flex gap-2 flex-wrap">
                {store.quizSessions
                  .filter(s => s.completedAt && s.score !== undefined)
                  .slice(-10)
                  .map(s => (
                    <span
                      key={s.id}
                      className={`px-2 py-1 rounded text-xs font-bold ${
                        (s.score || 0) >= 80 ? 'bg-emerald-500/20 text-emerald-400' :
                        (s.score || 0) >= 50 ? 'bg-amber-500/20 text-amber-400' :
                        'bg-red-500/20 text-red-400'
                      }`}
                    >
                      {s.score}%
                    </span>
                  ))
                }
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
