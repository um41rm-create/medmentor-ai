import type React from 'react';
import { store } from '../store/appStore';
import { AppView } from '../types';
import { 
  Upload, BookOpen, Brain, ClipboardCheck, 
  BookA, Settings, AlertCircle
} from 'lucide-react';

const navItems: { view: AppView; label: string; icon: React.ReactNode }[] = [
  { view: 'upload', label: 'Upload & Process', icon: <Upload size={20} /> },
  { view: 'lesson', label: 'Lessons', icon: <BookOpen size={20} /> },
  { view: 'mindmap', label: 'Mind Map', icon: <Brain size={20} /> },
  { view: 'quiz', label: 'Quiz', icon: <ClipboardCheck size={20} /> },
  { view: 'dictionary', label: 'Dictionary', icon: <BookA size={20} /> },
  { view: 'settings', label: 'Settings', icon: <Settings size={20} /> },
];

interface SidebarProps {
  currentView: AppView;
  dueReviews: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, dueReviews }) => {
  return (
    <aside className="w-64 bg-slate-900 text-white flex flex-col h-full border-r border-slate-700 shrink-0">
      {/* Logo */}
      <div className="p-5 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center font-bold text-lg text-slate-900">
            M
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">MedMentor</h1>
            <p className="text-xs text-slate-400">AI Medical Tutor</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {navItems.map(item => (
          <button
            key={item.view}
            onClick={() => store.setView(item.view)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
              currentView === item.view
                ? 'bg-emerald-500/20 text-emerald-400 shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.view === 'quiz' && dueReviews > 0 && (
              <span className="ml-auto bg-amber-500 text-slate-900 text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                <AlertCircle size={10} />
                {dueReviews}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Lesson Quick Access */}
      {store.lessons.length > 0 && (
        <div className="px-3 py-3 border-t border-slate-700">
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-2 px-2">Recent Topics</p>
          <div className="space-y-1 max-h-40 overflow-y-auto">
            {store.lessons.slice(-5).reverse().map(lesson => (
              <button
                key={lesson.id}
                onClick={() => store.setCurrentLesson(lesson.id)}
                className="w-full text-left text-xs text-slate-400 hover:text-emerald-400 px-2 py-1.5 rounded hover:bg-slate-800 transition truncate"
              >
                {lesson.classification.topicName}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Version */}
      <div className="p-4 border-t border-slate-700">
        <p className="text-xs text-slate-600 text-center">MedMentor AI v1.0</p>
      </div>
    </aside>
  );
};
