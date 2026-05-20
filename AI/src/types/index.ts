export interface UploadedFile {
  id: string;
  name: string;
  type: 'apkg' | 'pdf' | 'pptx' | 'txt' | 'docx';
  content: string;
  rawContent?: string;
  images?: ExtractedImage[];
  uploadedAt: number;
}

export interface ExtractedImage {
  id: string;
  data: string; // base64
  caption?: string;
}

export interface TopicClassification {
  year: string; // Yr1, Yr2, etc.
  module: string;
  category: 'Lecture' | 'Physiology' | 'Anatomy' | 'Clinical Skills' | 'TBL' | 'PBL' | 'Pharmacology' | 'Pathology' | 'Biochemistry' | 'Other';
  topicName: string;
}

export interface LearningObjective {
  id: string;
  text: string;
  covered: boolean;
}

export interface Lesson {
  id: string;
  classification: TopicClassification;
  sources: string[]; // file IDs
  content: string; // markdown/latex content
  learningObjectives: LearningObjective[];
  summary: string;
  mnemonics: string[];
  analogies: string[];
  keyTerms: DictionaryEntry[];
  sourceCorrections: SourceCorrection[];
  furtherReading: FurtherReadingLink[];
  createdAt: number;
  updatedAt: number;
  chatHistory: ChatMessage[];
  images: ExtractedImage[];
}

export interface SourceCorrection {
  original: string;
  corrected: string;
  source: string;
  reason: string;
}

export interface FurtherReadingLink {
  title: string;
  url: string;
  type: 'video' | 'article' | 'textbook' | 'website';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  images?: string[];
}

export interface QuizQuestion {
  id: string;
  type: 'MCQ' | 'SBA' | 'SHORT';
  question: string;
  options?: string[]; // 5 options for MCQ/SBA
  correctAnswer: string;
  explanation: string;
  topicId: string;
  difficulty: 'basic' | 'intermediate' | 'advanced';
  // Spaced repetition
  easinessFactor: number;
  interval: number;
  repetition: number;
  nextReview: number;
  lastReviewScore?: number;
}

export interface QuizSession {
  id: string;
  topicIds: string[];
  questions: QuizQuestion[];
  answers: QuizAnswer[];
  isExamMode: boolean;
  startedAt: number;
  completedAt?: number;
  score?: number;
}

export interface QuizAnswer {
  questionId: string;
  userAnswer: string;
  isCorrect: boolean;
  score: number; // 0-5 for spaced repetition
  answeredAt: number;
}

export interface MindMapNode {
  id: string;
  label: string;
  type: 'year' | 'module' | 'category' | 'topic';
  parentId?: string;
  topicId?: string; // links to Lesson
  x: number;
  y: number;
  connections: string[]; // other node IDs
  children: string[];
}

export interface DictionaryEntry {
  term: string;
  definition: string;
  etymology?: string;
  mnemonic?: string;
  aliases?: string[];
  abbreviation?: string;
  relatedTopics: string[]; // lesson IDs
  category?: string;
}

export interface VoiceProfile {
  id: string;
  name: string;
  personality: string;
  audioData?: string; // base64 of uploaded audio
}

export interface SpacedRepetitionData {
  questionId: string;
  easinessFactor: number;
  interval: number;
  repetition: number;
  nextReview: number;
}

export interface ReviewReminder {
  topicId: string;
  topicName: string;
  dueDate: number;
  questionCount: number;
}

export type AppView = 'upload' | 'lesson' | 'mindmap' | 'quiz' | 'dictionary' | 'settings';
export type QuizMode = 'practice' | 'exam';
