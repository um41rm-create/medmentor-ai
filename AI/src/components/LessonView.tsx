import { useState, useRef, useEffect } from 'react';
import { store } from '../store/appStore';
import type { Lesson, ChatMessage } from '../types';
import { generateChatResponse } from '../utils/lessonGenerator';
import { downloadAsLaTeX, downloadAsMarkdown, downloadAsJSON, copyLaTeXToClipboard } from '../utils/exportUtils';
import { v4 as uuidv4 } from 'uuid';
import {
  Send, Download, BookOpen, MessageSquare, CheckCircle, 
  FileText, Copy, ChevronDown, ExternalLink, Lightbulb,
  Volume2, VolumeX, Star, List
} from 'lucide-react';

interface LessonViewProps {
  lesson: Lesson | null;
}

export const LessonView: React.FC<LessonViewProps> = ({ lesson }) => {
  const [chatInput, setChatInput] = useState('');
  const [showChat, setShowChat] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeTab, setActiveTab] = useState<'content' | 'summary' | 'mnemonics'>('content');
  const chatEndRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lesson?.chatHistory.length]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setShowExport(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  if (!lesson) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <BookOpen size={64} className="mx-auto text-slate-600 mb-4" />
          <h3 className="text-xl font-semibold text-slate-400 mb-2">No Lesson Selected</h3>
          <p className="text-slate-500">Upload files and generate a lesson, or select one from the sidebar.</p>
          <button
            onClick={() => store.setView('upload')}
            className="mt-4 px-6 py-2 bg-emerald-500/20 text-emerald-400 rounded-lg hover:bg-emerald-500/30 transition text-sm font-medium"
          >
            Upload Files
          </button>
        </div>
      </div>
    );
  }

  const handleSendChat = () => {
    if (!chatInput.trim()) return;

    const userMsg: ChatMessage = {
      id: uuidv4(),
      role: 'user',
      content: chatInput.trim(),
      timestamp: Date.now()
    };
    store.addChatMessage(userMsg);

    const response = generateChatResponse(chatInput.trim(), lesson, lesson.chatHistory);
    const aiMsg: ChatMessage = {
      id: uuidv4(),
      role: 'assistant',
      content: response,
      timestamp: Date.now()
    };
    store.addChatMessage(aiMsg);
    setChatInput('');
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      if (isSpeaking) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
        return;
      }
      const clean = text.replace(/[#*_`\[\](){}|]/g, '').replace(/\n+/g, '. ');
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.rate = 0.9;
      utterance.onend = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
      setIsSpeaking(true);
    }
  };

  const renderMarkdown = (text: string): string => {
    return text
      .replace(/^### (.*$)/gm, '<h3 class="text-lg font-semibold text-emerald-400 mt-6 mb-2">$1</h3>')
      .replace(/^## (.*$)/gm, '<h2 class="text-xl font-bold text-white mt-8 mb-3 pb-2 border-b border-slate-700">$1</h2>')
      .replace(/^# (.*$)/gm, '<h1 class="text-2xl font-bold text-white mt-6 mb-4">$1</h1>')
      .replace(/\*\*(.*?)\*\*/g, '<strong class="text-emerald-300 font-semibold">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="text-slate-300 italic">$1</em>')
      .replace(/`(.*?)`/g, '<code class="bg-slate-700 text-cyan-300 px-1.5 py-0.5 rounded text-sm font-mono">$1</code>')
      .replace(/^---$/gm, '<hr class="border-slate-700 my-6" />')
      .replace(/^[•\-]\s+(.*$)/gm, '<li class="text-slate-300 ml-4 mb-1 list-disc">$1</li>')
      .replace(/^(\d+)\.\s+(.*$)/gm, '<li class="text-slate-300 ml-4 mb-1 list-decimal" value="$1">$2</li>')
      .replace(/\n\n/g, '</p><p class="text-slate-300 leading-relaxed mb-3">')
      .replace(/\n/g, '<br/>');
  };

  const scoreClass = (score: number | undefined) => {
    if (!score) return '';
    if (score >= 100) return 'text-emerald-400';
    if (score >= 80) return 'text-cyan-400';
    if (score >= 50) return 'text-amber-400';
    return 'text-red-400';
  };

  const lessonQuizSessions = store.quizSessions.filter(s => 
    s.topicIds.includes(lesson.id) && s.completedAt
  );
  const latestScore = lessonQuizSessions.length > 0 
    ? lessonQuizSessions[lessonQuizSessions.length - 1].score 
    : null;

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="bg-slate-800/50 border-b border-slate-700 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                {lesson.classification.year}
              </span>
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400">
                {lesson.classification.module}
              </span>
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400">
                {lesson.classification.category}
              </span>
            </div>
            <h2 className="text-xl font-bold text-white">{lesson.classification.topicName}</h2>
          </div>
          
          <div className="flex items-center gap-2">
            {latestScore !== null && latestScore !== undefined && (
              <div className={`flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-700/50 ${scoreClass(latestScore)}`}>
                <Star size={14} />
                <span className="text-sm font-semibold">{latestScore}%</span>
              </div>
            )}
            
            <button
              onClick={() => speakText(lesson.content)}
              className={`p-2 rounded-lg transition ${isSpeaking ? 'bg-emerald-500/20 text-emerald-400' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}
              title={isSpeaking ? 'Stop speaking' : 'Read aloud'}
            >
              {isSpeaking ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>

            <button
              onClick={() => setShowChat(!showChat)}
              className={`p-2 rounded-lg transition ${showChat ? 'bg-emerald-500/20 text-emerald-400' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}
              title="Chat"
            >
              <MessageSquare size={18} />
            </button>
            
            <div className="relative" ref={exportRef}>
              <button
                onClick={() => setShowExport(!showExport)}
                className="flex items-center gap-1 px-3 py-2 text-sm text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition"
              >
                <Download size={16} />
                <ChevronDown size={14} />
              </button>
              
              {showExport && (
                <div className="absolute right-0 mt-1 w-48 bg-slate-700 border border-slate-600 rounded-xl shadow-xl z-50 py-1">
                  <button onClick={() => { downloadAsLaTeX(lesson.id); setShowExport(false); }}
                    className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-600 hover:text-white flex items-center gap-2">
                    <FileText size={14} /> Export LaTeX (.tex)
                  </button>
                  <button onClick={() => { downloadAsMarkdown(lesson.id); setShowExport(false); }}
                    className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-600 hover:text-white flex items-center gap-2">
                    <FileText size={14} /> Export Markdown (.md)
                  </button>
                  <button onClick={() => { downloadAsJSON(lesson.id); setShowExport(false); }}
                    className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-600 hover:text-white flex items-center gap-2">
                    <FileText size={14} /> Export JSON
                  </button>
                  <hr className="border-slate-600 my-1" />
                  <button onClick={() => { copyLaTeXToClipboard(lesson.id); setShowExport(false); }}
                    className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-slate-600 hover:text-white flex items-center gap-2">
                    <Copy size={14} /> Copy LaTeX
                  </button>
                </div>
              )}
            </div>
            
            <button
              onClick={() => {
                store.currentQuizSession = null;
                store.setView('quiz');
              }}
              className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-cyan-500 text-white rounded-lg text-sm font-medium hover:shadow-lg hover:shadow-emerald-500/25 transition"
            >
              Start Quiz
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mt-4">
          {(['content', 'summary', 'mnemonics'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${
                activeTab === tab
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              {tab === 'content' && <span className="flex items-center gap-1.5"><BookOpen size={14} /> Lesson</span>}
              {tab === 'summary' && <span className="flex items-center gap-1.5"><List size={14} /> Summary</span>}
              {tab === 'mnemonics' && <span className="flex items-center gap-1.5"><Lightbulb size={14} /> Memory Aids</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex overflow-hidden">
        <div className={`flex-1 overflow-y-auto ${showChat ? 'border-r border-slate-700' : ''}`}>
          <div className="max-w-4xl mx-auto px-6 py-6">
            {activeTab === 'content' && (
              <>
                {/* Learning Objectives */}
                <div className="mb-8 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl p-5">
                  <h3 className="text-sm font-semibold text-emerald-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <CheckCircle size={16} /> Learning Objectives
                  </h3>
                  <ol className="space-y-2">
                    {lesson.learningObjectives.map((lo, i) => (
                      <li key={lo.id} className="flex items-start gap-3 text-sm text-slate-300">
                        <span className="shrink-0 w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-bold mt-0.5">
                          {i + 1}
                        </span>
                        <span>{lo.text}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Lesson Content */}
                <div 
                  className="prose prose-invert max-w-none lesson-content"
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(lesson.content) }}
                />

                {/* Images from sources */}
                {lesson.images.length > 0 && (
                  <div className="mt-8">
                    <h3 className="text-lg font-semibold text-white mb-4">Source Images</h3>
                    <div className="grid grid-cols-2 gap-4">
                      {lesson.images.map(img => (
                        <div key={img.id} className="bg-slate-800 rounded-xl overflow-hidden border border-slate-700">
                          <img src={img.data} alt={img.caption || 'Source image'} className="w-full" />
                          {img.caption && (
                            <p className="text-xs text-slate-400 px-3 py-2">{img.caption}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Source Corrections */}
                {lesson.sourceCorrections.length > 0 && (
                  <div className="mt-8 bg-amber-500/5 border border-amber-500/20 rounded-2xl p-5">
                    <h3 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-3">
                      ⚠ Addendum: Source Corrections
                    </h3>
                    {lesson.sourceCorrections.map((sc, i) => (
                      <div key={i} className="mb-3 text-sm">
                        <p className="text-slate-400"><strong className="text-red-400">Original:</strong> {sc.original}</p>
                        <p className="text-slate-400"><strong className="text-emerald-400">Corrected:</strong> {sc.corrected}</p>
                        <p className="text-slate-500 text-xs mt-1">Source: {sc.source} — {sc.reason}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Further Reading */}
                {lesson.furtherReading.length > 0 && (
                  <div className="mt-8 bg-slate-800/50 border border-slate-700 rounded-2xl p-5">
                    <h3 className="text-sm font-semibold text-cyan-400 uppercase tracking-wider mb-3">
                      Further Reading & Resources
                    </h3>
                    <div className="space-y-2">
                      {lesson.furtherReading.map((link, i) => (
                        <a
                          key={i}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 text-sm text-slate-300 hover:text-emerald-400 transition"
                        >
                          <ExternalLink size={14} className="shrink-0" />
                          <span>{link.title}</span>
                          <span className="text-xs text-slate-500 ml-auto">{link.type}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {activeTab === 'summary' && (
              <div>
                <div 
                  className="prose prose-invert max-w-none"
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(lesson.summary) }}
                />
              </div>
            )}

            {activeTab === 'mnemonics' && (
              <div className="space-y-6">
                {lesson.mnemonics.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                      <Lightbulb size={20} className="text-amber-400" /> Mnemonics
                    </h3>
                    {lesson.mnemonics.map((m, i) => (
                      <div key={i} className="mb-4 bg-amber-500/5 border border-amber-500/20 rounded-xl p-4">
                        <div 
                          className="text-sm text-slate-300"
                          dangerouslySetInnerHTML={{ __html: renderMarkdown(m) }}
                        />
                      </div>
                    ))}
                  </div>
                )}
                
                {lesson.analogies.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-4">Analogies</h3>
                    {lesson.analogies.map((a, i) => (
                      <div key={i} className="mb-4 bg-cyan-500/5 border border-cyan-500/20 rounded-xl p-4">
                        <p className="text-sm text-slate-300">{a}</p>
                      </div>
                    ))}
                  </div>
                )}

                {lesson.mnemonics.length === 0 && lesson.analogies.length === 0 && (
                  <p className="text-slate-500 text-center py-12">No memory aids generated for this topic yet.</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Chat Panel */}
        {showChat && (
          <div className="w-96 flex flex-col bg-slate-850 shrink-0">
            <div className="px-4 py-3 border-b border-slate-700">
              <h3 className="text-sm font-semibold text-white">Ask MedMentor</h3>
              <p className="text-xs text-slate-500">Clarify any concept from the lesson</p>
            </div>
            
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
              {lesson.chatHistory.length === 0 && (
                <div className="text-center py-8">
                  <MessageSquare size={32} className="mx-auto text-slate-600 mb-2" />
                  <p className="text-sm text-slate-500">Ask any question about this topic.</p>
                  <p className="text-xs text-slate-600 mt-1">Answers are derived from your sources only.</p>
                </div>
              )}
              
              {lesson.chatHistory.map(msg => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                    msg.role === 'user'
                      ? 'bg-emerald-500/20 text-emerald-100 rounded-br-md'
                      : 'bg-slate-700/50 text-slate-300 rounded-bl-md'
                  }`}>
                    <div dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }} />
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            
            <div className="px-4 py-3 border-t border-slate-700">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSendChat()}
                  placeholder="Ask a question..."
                  className="flex-1 bg-slate-700 border border-slate-600 rounded-xl px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
                <button
                  onClick={handleSendChat}
                  disabled={!chatInput.trim()}
                  className="p-2 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 transition disabled:opacity-40"
                >
                  <Send size={16} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
