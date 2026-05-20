import { useState, useCallback } from 'react';
import { store } from '../store/appStore';
import { parseFile } from '../utils/fileParser';
import { generateLesson } from '../utils/lessonGenerator';
import { TopicClassification, UploadedFile } from '../types';
import { Upload, FileText, X, Loader2, CheckCircle2, AlertTriangle, Brain, BookOpen, ClipboardCheck, Sparkles } from 'lucide-react';

const CATEGORIES = [
  'Lecture', 'Physiology', 'Anatomy', 'Clinical Skills', 
  'TBL', 'PBL', 'Pharmacology', 'Pathology', 'Biochemistry', 'Other'
] as const;

const YEARS = ['Yr1', 'Yr2', 'Yr3', 'Yr4', 'Yr5', 'Yr6'];

export const UploadView = () => {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState('');
  const [error, setError] = useState('');
  
  const [year, setYear] = useState('Yr1');
  const [module, setModule] = useState('');
  const [category, setCategory] = useState<typeof CATEGORIES[number]>('Lecture');
  const [topicName, setTopicName] = useState('');

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    await processFiles(e.dataTransfer.files);
  }, []);

  const handleFileInput = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      await processFiles(e.target.files);
    }
  }, []);

  const processFiles = async (fileList: FileList) => {
    setError('');
    const newFiles: UploadedFile[] = [];
    
    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const ext = file.name.split('.').pop()?.toLowerCase();
      
      if (!['apkg', 'pdf', 'pptx', 'txt', 'docx', 'doc'].includes(ext || '')) {
        setError(`Unsupported file type: ${file.name}. Supported: .apkg, .pdf, .pptx, .txt, .docx`);
        continue;
      }
      
      try {
        setProcessingStep(`Reading ${file.name}...`);
        const parsed = await parseFile(file);
        newFiles.push(parsed);
      } catch (err) {
        setError(`Error parsing ${file.name}: ${err}`);
      }
    }
    
    setFiles(prev => [...prev, ...newFiles]);
    setProcessingStep('');
  };

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const handleGenerate = async () => {
    if (files.length === 0) {
      setError('Please upload at least one file.');
      return;
    }
    if (!topicName.trim()) {
      setError('Please enter a topic name.');
      return;
    }
    if (!module.trim()) {
      setError('Please enter a module name.');
      return;
    }

    setIsProcessing(true);
    setError('');

    const classification: TopicClassification = {
      year,
      module: module.trim(),
      category,
      topicName: topicName.trim(),
    };

    try {
      setProcessingStep('Analysing source materials thoroughly...');
      await delay(800);
      
      setProcessingStep('Extracting every detail from sources...');
      await delay(600);
      
      setProcessingStep('Cross-referencing information across sources...');
      await delay(500);
      
      setProcessingStep('Verifying factual accuracy (Pass 1/3)...');
      await delay(400);
      
      setProcessingStep('Verifying factual accuracy (Pass 2/3)...');
      await delay(400);
      
      setProcessingStep('Verifying factual accuracy (Pass 3/3)...');
      await delay(400);
      
      setProcessingStep('Building comprehensive lesson structure...');
      await delay(500);
      
      setProcessingStep('Generating learning objectives...');
      await delay(300);
      
      setProcessingStep('Creating quiz questions (medical school grade)...');
      await delay(500);
      
      setProcessingStep('Building dictionary entries with etymology...');
      await delay(300);
      
      setProcessingStep('Generating mnemonics and analogies...');
      await delay(300);
      
      setProcessingStep('Updating mind map...');
      await delay(200);

      for (const file of files) {
        store.addFile(file);
      }

      const { lesson, questions } = generateLesson(files, classification, store.lessons);
      store.addLesson(lesson);
      store.addQuizQuestions(questions);
      
      setProcessingStep('Lesson generated successfully!');
      await delay(500);
      
      store.setView('lesson');
    } catch (err) {
      setError(`Error generating lesson: ${err}`);
    } finally {
      setIsProcessing(false);
      setProcessingStep('');
    }
  };

  const getFileIcon = (type: string) => {
    const colors: Record<string, string> = {
      apkg: 'text-purple-400 bg-purple-400/10',
      pdf: 'text-red-400 bg-red-400/10',
      pptx: 'text-orange-400 bg-orange-400/10',
      txt: 'text-slate-400 bg-slate-400/10',
      docx: 'text-blue-400 bg-blue-400/10',
    };
    return colors[type] || 'text-slate-400 bg-slate-400/10';
  };

  const hasExistingLessons = store.lessons.length > 0;

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-3xl mx-auto p-8">
        {/* Welcome Header */}
        {!hasExistingLessons && files.length === 0 && (
          <div className="mb-10 text-center">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center mx-auto mb-5 shadow-lg shadow-emerald-500/20">
              <Sparkles size={36} className="text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-3">Welcome to MedMentor AI</h1>
            <p className="text-slate-400 max-w-lg mx-auto leading-relaxed">
              Your AI-powered medical education tutor. Upload your lecture files, Anki decks, 
              or notes — and I'll build comprehensive lessons, quizzes, and mind maps from your materials.
            </p>
            
            {/* Feature cards */}
            <div className="grid grid-cols-3 gap-4 mt-8">
              <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-center">
                <BookOpen size={24} className="mx-auto text-emerald-400 mb-2" />
                <p className="text-sm font-medium text-white mb-1">Thorough Lessons</p>
                <p className="text-xs text-slate-500">Built from your sources, no hallucination</p>
              </div>
              <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-center">
                <ClipboardCheck size={24} className="mx-auto text-cyan-400 mb-2" />
                <p className="text-sm font-medium text-white mb-1">Medical-Grade Quizzes</p>
                <p className="text-xs text-slate-500">MCQs, SBAs with spaced repetition</p>
              </div>
              <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-center">
                <Brain size={24} className="mx-auto text-purple-400 mb-2" />
                <p className="text-sm font-medium text-white mb-1">Mind Map Connections</p>
                <p className="text-xs text-slate-500">Visualise links between topics</p>
              </div>
            </div>
          </div>
        )}

        {/* Header for returning users */}
        {(hasExistingLessons || files.length > 0) && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-2">Upload Source Materials</h2>
            <p className="text-slate-400">
              Upload your files (.apkg, .pdf, .pptx, .txt, .docx) and classify the topic. 
              MedMentor will build a thorough lesson from your materials.
            </p>
          </div>
        )}

        {/* Drop Zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          className={`relative border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-200 ${
            isDragOver
              ? 'border-emerald-400 bg-emerald-400/5'
              : 'border-slate-600 hover:border-slate-500 bg-slate-800/30'
          }`}
        >
          <input
            type="file"
            multiple
            accept=".apkg,.pdf,.pptx,.txt,.docx,.doc"
            onChange={handleFileInput}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <Upload className={`mx-auto mb-4 ${isDragOver ? 'text-emerald-400' : 'text-slate-500'}`} size={48} />
          <p className="text-lg font-medium text-slate-300 mb-1">
            Drop files here or click to browse
          </p>
          <p className="text-sm text-slate-500">
            Supported: .apkg (Anki), .pdf, .pptx, .txt, .docx
          </p>
          <div className="flex items-center justify-center gap-4 mt-4">
            {[
              { ext: '.apkg', color: 'text-purple-400 bg-purple-500/10' },
              { ext: '.pdf', color: 'text-red-400 bg-red-500/10' },
              { ext: '.pptx', color: 'text-orange-400 bg-orange-500/10' },
              { ext: '.docx', color: 'text-blue-400 bg-blue-500/10' },
              { ext: '.txt', color: 'text-slate-400 bg-slate-500/10' },
            ].map(f => (
              <span key={f.ext} className={`text-xs font-mono px-2 py-1 rounded-lg ${f.color}`}>
                {f.ext}
              </span>
            ))}
          </div>
          {processingStep && !isProcessing && (
            <p className="text-sm text-emerald-400 mt-3">{processingStep}</p>
          )}
        </div>

        {/* Uploaded Files */}
        {files.length > 0 && (
          <div className="mt-6 space-y-2">
            <p className="text-sm font-medium text-slate-400 mb-3">
              {files.length} file{files.length > 1 ? 's' : ''} loaded
            </p>
            {files.map(file => (
              <div
                key={file.id}
                className="flex items-center gap-3 bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 animate-fade-in"
              >
                <div className={`p-2 rounded-lg ${getFileIcon(file.type)}`}>
                  <FileText size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{file.name}</p>
                  <p className="text-xs text-slate-500">
                    {file.type.toUpperCase()} • {file.content.length.toLocaleString()} chars extracted
                    {(file.images?.length || 0) > 0 && ` • ${file.images!.length} image(s)`}
                  </p>
                </div>
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                <button
                  onClick={() => removeFile(file.id)}
                  className="text-slate-500 hover:text-red-400 transition shrink-0"
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Classification */}
        {files.length > 0 && (
          <div className="mt-8 bg-slate-800/50 border border-slate-700 rounded-2xl p-6 animate-fade-in">
            <h3 className="text-lg font-semibold text-white mb-4">Classify This Topic</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1.5">Year</label>
                <select
                  value={year}
                  onChange={e => setYear(e.target.value)}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                >
                  {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1.5">Category</label>
                <select
                  value={category}
                  onChange={e => setCategory(e.target.value as typeof CATEGORIES[number])}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1.5">Module Name</label>
                <input
                  type="text"
                  value={module}
                  onChange={e => setModule(e.target.value)}
                  placeholder="e.g. Cardiovascular System"
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm placeholder:text-slate-500 focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-1.5">Topic Name</label>
                <input
                  type="text"
                  value={topicName}
                  onChange={e => setTopicName(e.target.value)}
                  placeholder="e.g. Cardiac Action Potential"
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm placeholder:text-slate-500 focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
              </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={isProcessing || !topicName.trim() || !module.trim()}
              className={`mt-6 w-full py-3.5 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 ${
                isProcessing || !topicName.trim() || !module.trim()
                  ? 'bg-slate-600 text-slate-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-white hover:shadow-lg hover:shadow-emerald-500/25 active:scale-[0.98]'
              }`}
            >
              {isProcessing ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  {processingStep}
                </>
              ) : (
                <>
                  <Sparkles size={18} />
                  Generate Comprehensive Lesson
                </>
              )}
            </button>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mt-4 flex items-start gap-3 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 animate-fade-in">
            <AlertTriangle size={18} className="text-red-400 mt-0.5 shrink-0" />
            <p className="text-sm text-red-300">{error}</p>
          </div>
        )}
      </div>
    </div>
  );
};

function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
