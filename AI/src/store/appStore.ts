import { 
  UploadedFile, Lesson, QuizQuestion, QuizSession, QuizAnswer,
  MindMapNode, DictionaryEntry, VoiceProfile, ChatMessage,
  AppView, ReviewReminder
} from '../types';
import { v4 as uuidv4 } from 'uuid';

// Simple reactive store
type Listener = () => void;

class AppStore {
  private listeners: Set<Listener> = new Set();

  // State
  files: UploadedFile[] = [];
  lessons: Lesson[] = [];
  quizQuestions: QuizQuestion[] = [];
  quizSessions: QuizSession[] = [];
  mindMapNodes: MindMapNode[] = [];
  dictionary: DictionaryEntry[] = [];
  voiceProfiles: VoiceProfile[] = [];
  currentView: AppView = 'upload';
  currentLessonId: string | null = null;
  currentQuizSession: QuizSession | null = null;
  isProcessing: boolean = false;
  processingStatus: string = '';
  activePersonality: string = '';
  activeVoiceId: string | null = null;
  isTTSEnabled: boolean = false;
  emailAddress: string = '';
  chatMessages: ChatMessage[] = [];
  searchQuery: string = '';
  mindMapFilter: string = '';
  mindMapSearch: string = '';
  showExportMenu: boolean = false;

  constructor() {
    this.loadFromStorage();
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  private notify() {
    this.listeners.forEach(l => l());
    this.saveToStorage();
  }

  private loadFromStorage() {
    try {
      const data = localStorage.getItem('medmentor_data');
      if (data) {
        const parsed = JSON.parse(data);
        this.lessons = parsed.lessons || [];
        this.quizQuestions = parsed.quizQuestions || [];
        this.quizSessions = parsed.quizSessions || [];
        this.mindMapNodes = parsed.mindMapNodes || [];
        this.dictionary = parsed.dictionary || [];
        this.voiceProfiles = parsed.voiceProfiles || [];
        this.emailAddress = parsed.emailAddress || '';
        this.activePersonality = parsed.activePersonality || '';
      }
    } catch (e) {
      console.error('Failed to load from storage:', e);
    }
  }

  private saveToStorage() {
    try {
      const data = {
        lessons: this.lessons,
        quizQuestions: this.quizQuestions,
        quizSessions: this.quizSessions,
        mindMapNodes: this.mindMapNodes,
        dictionary: this.dictionary,
        voiceProfiles: this.voiceProfiles,
        emailAddress: this.emailAddress,
        activePersonality: this.activePersonality,
      };
      localStorage.setItem('medmentor_data', JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save to storage:', e);
    }
  }

  setView(view: AppView) {
    this.currentView = view;
    this.notify();
  }

  setProcessing(status: boolean, message: string = '') {
    this.isProcessing = status;
    this.processingStatus = message;
    this.notify();
  }

  addFile(file: UploadedFile) {
    this.files.push(file);
    this.notify();
  }

  removeFile(id: string) {
    this.files = this.files.filter(f => f.id !== id);
    this.notify();
  }

  addLesson(lesson: Lesson) {
    this.lessons.push(lesson);
    this.updateMindMap(lesson);
    this.updateDictionary(lesson.keyTerms);
    this.currentLessonId = lesson.id;
    this.notify();
  }

  updateLesson(id: string, updates: Partial<Lesson>) {
    const idx = this.lessons.findIndex(l => l.id === id);
    if (idx >= 0) {
      this.lessons[idx] = { ...this.lessons[idx], ...updates, updatedAt: Date.now() };
      this.notify();
    }
  }

  getCurrentLesson(): Lesson | null {
    if (!this.currentLessonId) return null;
    return this.lessons.find(l => l.id === this.currentLessonId) || null;
  }

  setCurrentLesson(id: string) {
    this.currentLessonId = id;
    this.currentView = 'lesson';
    this.notify();
  }

  addChatMessage(msg: ChatMessage) {
    const lesson = this.getCurrentLesson();
    if (lesson) {
      lesson.chatHistory.push(msg);
      this.notify();
    }
  }

  // Mind Map
  updateMindMap(lesson: Lesson) {
    const { year, module, category, topicName } = lesson.classification;

    // Year node
    let yearNode = this.mindMapNodes.find(n => n.type === 'year' && n.label === year);
    if (!yearNode) {
      yearNode = {
        id: uuidv4(), label: year, type: 'year',
        x: this.mindMapNodes.filter(n => n.type === 'year').length * 300 + 100,
        y: 80, connections: [], children: []
      };
      this.mindMapNodes.push(yearNode);
    }

    // Module node
    let moduleNode = this.mindMapNodes.find(n => n.type === 'module' && n.label === module && n.parentId === yearNode!.id);
    if (!moduleNode) {
      const moduleCount = this.mindMapNodes.filter(n => n.parentId === yearNode!.id).length;
      moduleNode = {
        id: uuidv4(), label: module, type: 'module', parentId: yearNode.id,
        x: yearNode.x + (moduleCount - 1) * 200,
        y: 200, connections: [], children: []
      };
      this.mindMapNodes.push(moduleNode);
      yearNode.children.push(moduleNode.id);
    }

    // Category node
    let catNode = this.mindMapNodes.find(n => n.type === 'category' && n.label === category && n.parentId === moduleNode!.id);
    if (!catNode) {
      const catCount = this.mindMapNodes.filter(n => n.parentId === moduleNode!.id).length;
      catNode = {
        id: uuidv4(), label: category, type: 'category', parentId: moduleNode.id,
        x: moduleNode.x + (catCount - 1) * 180,
        y: 320, connections: [], children: []
      };
      this.mindMapNodes.push(catNode);
      moduleNode.children.push(catNode.id);
    }

    // Topic node
    let topicNode = this.mindMapNodes.find(n => n.type === 'topic' && n.label === topicName && n.parentId === catNode!.id);
    if (!topicNode) {
      const topicCount = this.mindMapNodes.filter(n => n.parentId === catNode!.id).length;
      topicNode = {
        id: uuidv4(), label: topicName, type: 'topic', parentId: catNode.id,
        topicId: lesson.id,
        x: catNode.x + (topicCount - 1) * 160,
        y: 440, connections: [], children: []
      };
      this.mindMapNodes.push(topicNode);
      catNode.children.push(topicNode.id);
    }
  }

  updateNodePosition(id: string, x: number, y: number) {
    const node = this.mindMapNodes.find(n => n.id === id);
    if (node) {
      node.x = x;
      node.y = y;
      this.notify();
    }
  }

  editNode(id: string, updates: Partial<MindMapNode>) {
    const idx = this.mindMapNodes.findIndex(n => n.id === id);
    if (idx >= 0) {
      this.mindMapNodes[idx] = { ...this.mindMapNodes[idx], ...updates };
      this.notify();
    }
  }

  addConnection(nodeId1: string, nodeId2: string) {
    const n1 = this.mindMapNodes.find(n => n.id === nodeId1);
    const n2 = this.mindMapNodes.find(n => n.id === nodeId2);
    if (n1 && n2) {
      if (!n1.connections.includes(nodeId2)) n1.connections.push(nodeId2);
      if (!n2.connections.includes(nodeId1)) n2.connections.push(nodeId1);
      this.notify();
    }
  }

  // Dictionary
  updateDictionary(entries: DictionaryEntry[]) {
    for (const entry of entries) {
      const existing = this.dictionary.findIndex(d => d.term.toLowerCase() === entry.term.toLowerCase());
      if (existing >= 0) {
        // Merge related topics
        const existingTopics = new Set(this.dictionary[existing].relatedTopics);
        entry.relatedTopics.forEach(t => existingTopics.add(t));
        this.dictionary[existing].relatedTopics = Array.from(existingTopics);
      } else {
        this.dictionary.push(entry);
      }
    }
    this.dictionary.sort((a, b) => a.term.localeCompare(b.term));
  }

  // Quiz / Spaced Repetition
  addQuizQuestions(questions: QuizQuestion[]) {
    this.quizQuestions.push(...questions);
    this.notify();
  }

  startQuizSession(topicIds: string[], isExamMode: boolean): QuizSession {
    const questions = this.quizQuestions.filter(q => topicIds.includes(q.topicId));
    const shuffled = [...questions].sort(() => Math.random() - 0.5).slice(0, Math.min(questions.length, 20));
    const session: QuizSession = {
      id: uuidv4(),
      topicIds,
      questions: shuffled,
      answers: [],
      isExamMode,
      startedAt: Date.now(),
    };
    this.currentQuizSession = session;
    this.quizSessions.push(session);
    this.notify();
    return session;
  }

  submitAnswer(questionId: string, userAnswer: string): { isCorrect: boolean; explanation: string } {
    const question = this.quizQuestions.find(q => q.id === questionId);
    if (!question || !this.currentQuizSession) return { isCorrect: false, explanation: '' };

    const isCorrect = this.checkAnswer(question, userAnswer);
    const score = isCorrect ? 5 : 1;

    const answer: QuizAnswer = {
      questionId, userAnswer, isCorrect, score, answeredAt: Date.now()
    };
    this.currentQuizSession.answers.push(answer);

    // Update spaced repetition
    this.updateSpacedRepetition(question, score);
    this.notify();

    return { isCorrect, explanation: question.explanation };
  }

  private checkAnswer(question: QuizQuestion, userAnswer: string): boolean {
    const correct = question.correctAnswer.toLowerCase().trim();
    const user = userAnswer.toLowerCase().trim();
    if (question.type === 'SHORT') {
      // Allow minor spelling variance
      if (correct === user) return true;
      if (Math.abs(correct.length - user.length) > 2) return false;
      let diff = 0;
      const maxLen = Math.max(correct.length, user.length);
      for (let i = 0; i < maxLen; i++) {
        if (correct[i] !== user[i]) diff++;
      }
      return diff <= 2;
    }
    return correct === user;
  }

  private updateSpacedRepetition(question: QuizQuestion, score: number) {
    const oldEF = question.easinessFactor;
    const newEF = Math.max(1.3, oldEF + (0.1 - (5 - score) * (0.08 + (5 - score) * 0.02)));
    question.easinessFactor = newEF;

    if (score >= 3) {
      question.repetition += 1;
      if (question.repetition === 1) {
        question.interval = 1;
      } else if (question.repetition === 2) {
        question.interval = 6;
      } else {
        question.interval = Math.round(question.interval * newEF);
      }
    } else {
      question.repetition = 0;
      question.interval = 1;
    }

    question.nextReview = Date.now() + question.interval * 24 * 60 * 60 * 1000;
    question.lastReviewScore = score;
  }

  completeQuizSession() {
    if (!this.currentQuizSession) return;
    this.currentQuizSession.completedAt = Date.now();
    const total = this.currentQuizSession.answers.length;
    const correct = this.currentQuizSession.answers.filter(a => a.isCorrect).length;
    this.currentQuizSession.score = total > 0 ? Math.round((correct / total) * 100) : 0;
    this.notify();
  }

  getDueReviews(): ReviewReminder[] {
    const now = Date.now();
    const dueByTopic = new Map<string, number>();
    
    for (const q of this.quizQuestions) {
      if (q.nextReview <= now) {
        dueByTopic.set(q.topicId, (dueByTopic.get(q.topicId) || 0) + 1);
      }
    }

    const reminders: ReviewReminder[] = [];
    for (const [topicId, count] of dueByTopic) {
      const lesson = this.lessons.find(l => l.id === topicId);
      if (lesson) {
        reminders.push({
          topicId, topicName: lesson.classification.topicName,
          dueDate: now, questionCount: count
        });
      }
    }
    return reminders;
  }

  // Voice
  addVoiceProfile(profile: VoiceProfile) {
    this.voiceProfiles.push(profile);
    this.notify();
  }

  setActiveVoice(id: string | null) {
    this.activeVoiceId = id;
    this.notify();
  }

  setPersonality(p: string) {
    this.activePersonality = p;
    this.notify();
  }

  setEmail(email: string) {
    this.emailAddress = email;
    this.notify();
  }

  // Search
  searchAllContent(query: string): { lessonIds: string[]; nodeIds: string[]; dictEntries: DictionaryEntry[] } {
    const q = query.toLowerCase();
    const lessonIds = this.lessons
      .filter(l => l.content.toLowerCase().includes(q) || l.classification.topicName.toLowerCase().includes(q))
      .map(l => l.id);
    const nodeIds = this.mindMapNodes
      .filter(n => n.label.toLowerCase().includes(q))
      .map(n => n.id);
    const dictEntries = this.dictionary
      .filter(d => d.term.toLowerCase().includes(q) || d.definition.toLowerCase().includes(q));
    return { lessonIds, nodeIds, dictEntries };
  }

  // Export
  exportToLaTeX(lessonId: string): string {
    const lesson = this.lessons.find(l => l.id === lessonId);
    if (!lesson) return '';
    
    let latex = `\\documentclass[12pt]{article}\n`;
    latex += `\\usepackage[utf8]{inputenc}\n`;
    latex += `\\usepackage{amsmath,amssymb}\n`;
    latex += `\\usepackage{graphicx}\n`;
    latex += `\\usepackage{hyperref}\n`;
    latex += `\\usepackage{enumitem}\n`;
    latex += `\\usepackage[margin=1in]{geometry}\n\n`;
    latex += `\\title{${lesson.classification.topicName}}\n`;
    latex += `\\author{MedMentor AI}\n`;
    latex += `\\date{${new Date(lesson.createdAt).toLocaleDateString()}}\n\n`;
    latex += `\\begin{document}\n\\maketitle\n\n`;

    // Learning Objectives
    latex += `\\section*{Learning Objectives}\n\\begin{enumerate}\n`;
    lesson.learningObjectives.forEach(lo => {
      latex += `  \\item ${lo.text}\n`;
    });
    latex += `\\end{enumerate}\n\n`;

    // Content - convert markdown to basic LaTeX
    const content = lesson.content
      .replace(/^### (.*)/gm, '\\subsection*{$1}')
      .replace(/^## (.*)/gm, '\\section*{$1}')
      .replace(/^# (.*)/gm, '\\chapter*{$1}')
      .replace(/\*\*(.*?)\*\*/g, '\\textbf{$1}')
      .replace(/\*(.*?)\*/g, '\\textit{$1}')
      .replace(/`(.*?)`/g, '\\texttt{$1}');
    latex += content + '\n\n';

    // Summary
    latex += `\\section*{Summary}\n${lesson.summary}\n\n`;

    // Mnemonics
    if (lesson.mnemonics.length > 0) {
      latex += `\\section*{Mnemonics}\n\\begin{itemize}\n`;
      lesson.mnemonics.forEach(m => {
        latex += `  \\item ${m}\n`;
      });
      latex += `\\end{itemize}\n\n`;
    }

    // Source Corrections
    if (lesson.sourceCorrections.length > 0) {
      latex += `\\section*{Addendum: Source Corrections}\n`;
      lesson.sourceCorrections.forEach(sc => {
        latex += `\\textbf{Original:} ${sc.original}\\\\\n`;
        latex += `\\textbf{Corrected to:} ${sc.corrected}\\\\\n`;
        latex += `\\textbf{Reason:} ${sc.reason}\n\n`;
      });
    }

    // Chat history
    if (lesson.chatHistory.length > 0) {
      latex += `\\section*{Discussion History}\n`;
      lesson.chatHistory.forEach(msg => {
        latex += `\\textbf{${msg.role === 'user' ? 'Student' : 'MedMentor'}:} ${msg.content}\n\n`;
      });
    }

    latex += `\\end{document}`;
    return latex;
  }

  exportChatToLaTeX(): string {
    const lesson = this.getCurrentLesson();
    if (!lesson) return '';
    return this.exportToLaTeX(lesson.id);
  }
}

export const store = new AppStore();

// React hook
import { useSyncExternalStore } from 'react';

export function useStore() {
  return useSyncExternalStore(
    (cb) => store.subscribe(cb),
    () => store
  );
}

// Force re-render helper
let renderCount = 0;
export function useForceRender() {
  return useSyncExternalStore(
    (cb) => store.subscribe(cb),
    () => ++renderCount
  );
}
