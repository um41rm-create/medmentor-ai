import { useState, useEffect } from 'react';
import { store } from './store/appStore';
import { Sidebar } from './components/Sidebar';
import { UploadView } from './components/UploadView';
import { LessonView } from './components/LessonView';
import { MindMapView } from './components/MindMapView';
import { QuizView } from './components/QuizView';
import { DictionaryView } from './components/DictionaryView';
import { SettingsView } from './components/SettingsView';

function App() {
  const [, setRenderTick] = useState(0);

  useEffect(() => {
    return store.subscribe(() => {
      setRenderTick(t => t + 1);
    });
  }, []);

  const currentView = store.currentView;
  const currentLesson = store.getCurrentLesson();
  const dueReviews = store.getDueReviews().length;

  const renderView = () => {
    switch (currentView) {
      case 'upload':
        return <UploadView />;
      case 'lesson':
        return <LessonView lesson={currentLesson} />;
      case 'mindmap':
        return <MindMapView />;
      case 'quiz':
        return <QuizView />;
      case 'dictionary':
        return <DictionaryView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <UploadView />;
    }
  };

  return (
    <div className="h-screen flex bg-slate-900 text-white font-['Inter',sans-serif] overflow-hidden">
      <Sidebar currentView={currentView} dueReviews={dueReviews} />
      <main className="flex-1 overflow-hidden relative">
        {store.isProcessing && (
          <div className="absolute inset-0 bg-slate-900/80 z-50 flex items-center justify-center backdrop-blur-sm">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin mx-auto mb-4" />
              <p className="text-lg font-medium text-white mb-1">Processing...</p>
              <p className="text-sm text-slate-400">{store.processingStatus}</p>
            </div>
          </div>
        )}
        {renderView()}
      </main>
    </div>
  );
}

export default App;
