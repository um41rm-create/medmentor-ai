import { useState, useMemo } from 'react';
import { store } from '../store/appStore';
import type { } from '../types';
import { 
  ClipboardCheck, Lock, Unlock, ChevronRight, CheckCircle2, 
  XCircle, AlertCircle, RotateCcw, Trophy, BookOpen, Timer,
  ArrowRight, Brain
} from 'lucide-react';

export const QuizView: React.FC = () => {
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [isExamMode, setIsExamMode] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [shortAnswer, setShortAnswer] = useState('');
  const [showResult, setShowResult] = useState(false);
  const [lastResult, setLastResult] = useState<{ isCorrect: boolean; explanation: string } | null>(null);
  const [quizStarted, setQuizStarted] = useState(false);
  const [showDueReviews, setShowDueReviews] = useState(false);

  const session = store.currentQuizSession;
  const lessons = store.lessons;
  const dueReviews = store.getDueReviews();

  const topicQuestionCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of store.quizQuestions) {
      counts.set(q.topicId, (counts.get(q.topicId) || 0) + 1);
    }
    return counts;
  }, [store.quizQuestions.length]);

  const toggleTopic = (id: string) => {
    setSelectedTopics(prev => 
      prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]
    );
  };

  const startQuiz = () => {
    if (selectedTopics.length === 0) return;
    store.startQuizSession(selectedTopics, isExamMode);
    setQuizStarted(true);
    setCurrentQuestion(0);
    setShowResult(false);
    setLastResult(null);
  };

  const startDueReview = () => {
    const topicIds = dueReviews.map(r => r.topicId);
    if (topicIds.length === 0) return;
    store.startQuizSession(topicIds, false);
    setQuizStarted(true);
    setCurrentQuestion(0);
    setShowResult(false);
  };

  const submitAnswer = () => {
    if (!session) return;
    const question = session.questions[currentQuestion];
    if (!question) return;

    const answer = question.type === 'SHORT' ? shortAnswer : selectedAnswer;
    const result = store.submitAnswer(question.id, answer);
    setLastResult(result);
    setShowResult(true);
  };

  const nextQuestion = () => {
    if (!session) return;
    setShowResult(false);
    setLastResult(null);
    setSelectedAnswer('');
    setShortAnswer('');
    
    if (currentQuestion < session.questions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
    } else {
      // Quiz complete
      store.completeQuizSession();
    }
  };

  const resetQuiz = () => {
    store.currentQuizSession = null;
    setQuizStarted(false);
    setCurrentQuestion(0);
    setShowResult(false);
    setLastResult(null);
    setSelectedAnswer('');
    setShortAnswer('');
    setSelectedTopics([]);
  };

  const getScoreGrade = (score: number) => {
    if (score >= 100) return { text: 'Excellent!', color: 'text-emerald-400', bg: 'bg-emerald-500/10', emoji: '🏆' };
    if (score >= 80) return { text: 'Good', color: 'text-cyan-400', bg: 'bg-cyan-500/10', emoji: '⭐' };
    if (score >= 50) return { text: 'Satisfactory', color: 'text-amber-400', bg: 'bg-amber-500/10', emoji: '📝' };
    return { text: 'Needs Improvement', color: 'text-red-400', bg: 'bg-red-500/10', emoji: '📖' };
  };

  // Quiz completed view
  if (session?.completedAt) {
    const score = session.score || 0;
    const grade = getScoreGrade(score);
    const totalQ = session.questions.length;
    const correctQ = session.answers.filter(a => a.isCorrect).length;

    return (
      <div className="h-full overflow-y-auto">
        <div className="max-w-2xl mx-auto p-8">
          <div className={`text-center py-12 rounded-3xl ${grade.bg} border border-slate-700`}>
            <div className="text-6xl mb-4">{grade.emoji}</div>
            <h2 className={`text-3xl font-bold mb-2 ${grade.color}`}>{grade.text}</h2>
            <p className="text-5xl font-black text-white mb-2">{score}%</p>
            <p className="text-slate-400">
              {correctQ} out of {totalQ} correct
            </p>

            {/* Score thresholds */}
            <div className="flex justify-center gap-6 mt-6 text-xs">
              <div className={score >= 50 ? 'text-emerald-400' : 'text-slate-600'}>
                <CheckCircle2 size={14} className="mx-auto mb-1" />
                50% Pass
              </div>
              <div className={score >= 80 ? 'text-emerald-400' : 'text-slate-600'}>
                <CheckCircle2 size={14} className="mx-auto mb-1" />
                80% Good
              </div>
              <div className={score >= 100 ? 'text-emerald-400' : 'text-slate-600'}>
                <CheckCircle2 size={14} className="mx-auto mb-1" />
                100% Excellent
              </div>
            </div>

            {/* Spaced repetition info */}
            <div className="mt-8 mx-8 bg-slate-800/50 rounded-xl p-4">
              <div className="flex items-center gap-2 justify-center mb-2">
                <Brain size={16} className="text-cyan-400" />
                <p className="text-sm font-semibold text-cyan-400">Active Recall Scheduling</p>
              </div>
              <p className="text-xs text-slate-400">
                Your spaced repetition intervals have been updated. Questions you answered correctly will appear at increasing intervals. 
                Missed questions are reset to review tomorrow.
              </p>
            </div>
          </div>

          {/* Review answers */}
          {!isExamMode && (
            <div className="mt-8 space-y-4">
              <h3 className="text-lg font-semibold text-white">Review</h3>
              {session.questions.map((q, i) => {
                const answer = session.answers[i];
                return (
                  <div 
                    key={q.id} 
                    className={`bg-slate-800/50 border rounded-xl p-4 ${
                      answer?.isCorrect ? 'border-emerald-500/30' : 'border-red-500/30'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {answer?.isCorrect ? (
                        <CheckCircle2 size={16} className="text-emerald-400 mt-0.5 shrink-0" />
                      ) : (
                        <XCircle size={16} className="text-red-400 mt-0.5 shrink-0" />
                      )}
                      <div className="flex-1">
                        <p className="text-sm text-slate-300 mb-1">{q.question}</p>
                        {answer && !answer.isCorrect && (
                          <div className="mt-2">
                            <p className="text-xs text-red-400">Your answer: {answer.userAnswer}</p>
                            <p className="text-xs text-emerald-400">Correct: {q.correctAnswer}</p>
                            <p className="text-xs text-slate-400 mt-1">{q.explanation}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Actions */}
          <div className="mt-8 flex gap-3 justify-center">
            <button
              onClick={resetQuiz}
              className="flex items-center gap-2 px-6 py-3 bg-slate-700 text-white rounded-xl hover:bg-slate-600 transition text-sm font-medium"
            >
              <RotateCcw size={16} /> New Quiz
            </button>
            <button
              onClick={() => {
                store.startQuizSession(session.topicIds, isExamMode);
                setCurrentQuestion(0);
                setShowResult(false);
                setLastResult(null);
              }}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-500 to-cyan-500 text-white rounded-xl hover:shadow-lg transition text-sm font-medium"
            >
              <RotateCcw size={16} /> Requiz Same Topics
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active quiz
  if (quizStarted && session && session.questions.length > 0) {
    const question = session.questions[currentQuestion];
    const progress = ((currentQuestion + (showResult ? 1 : 0)) / session.questions.length) * 100;

    return (
      <div className="h-full flex flex-col">
        {/* Progress bar */}
        <div className="bg-slate-800/50 border-b border-slate-700 px-6 py-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              {isExamMode && (
                <span className="flex items-center gap-1 text-xs font-bold text-red-400 bg-red-500/10 px-2 py-1 rounded-full">
                  <Lock size={12} /> EXAM MODE
                </span>
              )}
              <span className="text-sm text-slate-400">
                Question {currentQuestion + 1} of {session.questions.length}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                question.type === 'MCQ' ? 'bg-cyan-500/20 text-cyan-400' :
                question.type === 'SBA' ? 'bg-purple-500/20 text-purple-400' :
                'bg-amber-500/20 text-amber-400'
              }`}>
                {question.type}
              </span>
              {!isExamMode && (
                <button onClick={resetQuiz} className="text-xs text-slate-500 hover:text-white transition">
                  Exit Quiz
                </button>
              )}
            </div>
          </div>
          <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Question */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-2xl mx-auto p-8">
            <div className="mb-8">
              <p className="text-lg text-white font-medium leading-relaxed">{question.question}</p>
            </div>

            {/* MCQ/SBA Options */}
            {(question.type === 'MCQ' || question.type === 'SBA') && question.options && (
              <div className="space-y-3">
                {question.options.map((option, i) => {
                  const letter = String.fromCharCode(65 + i);
                  const isSelected = selectedAnswer === option;
                  const isCorrect = showResult && option === question.correctAnswer;
                  const isWrong = showResult && isSelected && !lastResult?.isCorrect;

                  return (
                    <button
                      key={i}
                      onClick={() => !showResult && setSelectedAnswer(option)}
                      disabled={showResult}
                      className={`w-full text-left flex items-center gap-4 px-5 py-4 rounded-xl border transition-all duration-200 ${
                        isCorrect
                          ? 'border-emerald-500 bg-emerald-500/10'
                          : isWrong
                          ? 'border-red-500 bg-red-500/10'
                          : isSelected
                          ? 'border-emerald-400 bg-emerald-500/5'
                          : 'border-slate-700 bg-slate-800/50 hover:border-slate-500 hover:bg-slate-800'
                      }`}
                    >
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${
                        isCorrect
                          ? 'bg-emerald-500 text-white'
                          : isWrong
                          ? 'bg-red-500 text-white'
                          : isSelected
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-slate-700 text-slate-400'
                      }`}>
                        {showResult && isCorrect ? <CheckCircle2 size={16} /> :
                         showResult && isWrong ? <XCircle size={16} /> :
                         letter}
                      </span>
                      <span className={`text-sm ${
                        isCorrect ? 'text-emerald-300' :
                        isWrong ? 'text-red-300' :
                        'text-slate-300'
                      }`}>
                        {option}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Short Answer */}
            {question.type === 'SHORT' && (
              <div>
                <input
                  type="text"
                  value={shortAnswer}
                  onChange={e => setShortAnswer(e.target.value)}
                  disabled={showResult}
                  placeholder="Type your answer (2-3 words)..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-5 py-4 text-white text-lg placeholder:text-slate-500 focus:ring-2 focus:ring-emerald-500 focus:border-transparent disabled:opacity-50"
                  onKeyDown={e => e.key === 'Enter' && !showResult && submitAnswer()}
                />
                {showResult && (
                  <div className={`mt-3 px-4 py-2 rounded-lg ${lastResult?.isCorrect ? 'bg-emerald-500/10' : 'bg-red-500/10'}`}>
                    <p className={`text-sm font-medium ${lastResult?.isCorrect ? 'text-emerald-400' : 'text-red-400'}`}>
                      Correct answer: {question.correctAnswer}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Explanation on wrong answer */}
            {showResult && lastResult && !lastResult.isCorrect && (
              <div className="mt-6 bg-red-500/5 border border-red-500/20 rounded-xl p-5">
                <div className="flex items-start gap-3">
                  <AlertCircle size={18} className="text-red-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-red-400 mb-1">Incorrect</p>
                    <p className="text-sm text-slate-300">{lastResult.explanation}</p>
                  </div>
                </div>
              </div>
            )}

            {showResult && lastResult && lastResult.isCorrect && (
              <div className="mt-6 bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-5">
                <div className="flex items-start gap-3">
                  <CheckCircle2 size={18} className="text-emerald-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-emerald-400 mb-1">Correct!</p>
                    <p className="text-sm text-slate-300">{lastResult.explanation}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Action buttons */}
            <div className="mt-8 flex justify-end">
              {!showResult ? (
                <button
                  onClick={submitAnswer}
                  disabled={question.type === 'SHORT' ? !shortAnswer.trim() : !selectedAnswer}
                  className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-emerald-500 to-cyan-500 text-white rounded-xl font-medium text-sm hover:shadow-lg hover:shadow-emerald-500/25 transition disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Submit Answer <ChevronRight size={16} />
                </button>
              ) : (
                <button
                  onClick={nextQuestion}
                  className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-emerald-500 to-cyan-500 text-white rounded-xl font-medium text-sm hover:shadow-lg hover:shadow-emerald-500/25 transition"
                >
                  {currentQuestion < session.questions.length - 1 ? (
                    <>Next Question <ArrowRight size={16} /></>
                  ) : (
                    <>Finish Quiz <Trophy size={16} /></>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Quiz setup
  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-3xl mx-auto p-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-2">Quiz</h2>
          <p className="text-slate-400">
            Select topics to be quizzed on. Questions are MCQ, SBA, and short-answer — medical school grade.
          </p>
        </div>

        {/* Due reviews */}
        {dueReviews.length > 0 && (
          <div className="mb-6 bg-amber-500/5 border border-amber-500/20 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Timer size={18} className="text-amber-400" />
                <h3 className="text-sm font-semibold text-amber-400">Reviews Due (Spaced Repetition)</h3>
              </div>
              <button
                onClick={() => setShowDueReviews(!showDueReviews)}
                className="text-xs text-slate-400 hover:text-white"
              >
                {showDueReviews ? 'Hide' : 'Show'}
              </button>
            </div>
            {showDueReviews && (
              <div className="space-y-2 mb-3">
                {dueReviews.map(r => (
                  <div key={r.topicId} className="flex items-center justify-between text-sm">
                    <span className="text-slate-300">{r.topicName}</span>
                    <span className="text-amber-400 text-xs">{r.questionCount} questions</span>
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={startDueReview}
              className="w-full py-2 bg-amber-500/20 text-amber-400 rounded-lg text-sm font-medium hover:bg-amber-500/30 transition"
            >
              Start Review Session
            </button>
          </div>
        )}

        {/* Exam Mode Toggle */}
        <div className="mb-6 bg-slate-800/50 border border-slate-700 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {isExamMode ? <Lock size={18} className="text-red-400" /> : <Unlock size={18} className="text-slate-400" />}
            <div>
              <p className="text-sm font-medium text-white">Exam Mode</p>
              <p className="text-xs text-slate-500">
                {isExamMode ? 'Locked in — no exit, no feedback until end' : 'Practice mode — feedback after each question'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsExamMode(!isExamMode)}
            className={`relative w-12 h-6 rounded-full transition-colors ${isExamMode ? 'bg-red-500' : 'bg-slate-600'}`}
          >
            <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${isExamMode ? 'left-6' : 'left-0.5'}`} />
          </button>
        </div>

        {/* Topic Selection */}
        {lessons.length === 0 ? (
          <div className="text-center py-12 bg-slate-800/30 rounded-2xl border border-slate-700">
            <ClipboardCheck size={48} className="mx-auto text-slate-600 mb-4" />
            <h3 className="text-lg font-semibold text-slate-400 mb-2">No Topics Available</h3>
            <p className="text-slate-500 mb-4">Generate lessons first to create quizzes.</p>
            <button
              onClick={() => store.setView('upload')}
              className="px-6 py-2 bg-emerald-500/20 text-emerald-400 rounded-lg hover:bg-emerald-500/30 transition text-sm font-medium"
            >
              Upload Files
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-2 mb-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Select Topics</h3>
                <button
                  onClick={() => {
                    if (selectedTopics.length === lessons.length) {
                      setSelectedTopics([]);
                    } else {
                      setSelectedTopics(lessons.map(l => l.id));
                    }
                  }}
                  className="text-xs text-emerald-400 hover:text-emerald-300"
                >
                  {selectedTopics.length === lessons.length ? 'Deselect All' : 'Select All'}
                </button>
              </div>
              
              {lessons.map(lesson => {
                const qCount = topicQuestionCounts.get(lesson.id) || 0;
                const isSelected = selectedTopics.includes(lesson.id);
                
                return (
                  <button
                    key={lesson.id}
                    onClick={() => toggleTopic(lesson.id)}
                    className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl border transition-all ${
                      isSelected
                        ? 'border-emerald-500/50 bg-emerald-500/5'
                        : 'border-slate-700 bg-slate-800/30 hover:border-slate-600'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition ${
                      isSelected ? 'border-emerald-500 bg-emerald-500' : 'border-slate-600'
                    }`}>
                      {isSelected && <CheckCircle2 size={12} className="text-white" />}
                    </div>
                    <div className="flex-1 text-left">
                      <p className="text-sm font-medium text-white">{lesson.classification.topicName}</p>
                      <p className="text-xs text-slate-500">
                        {lesson.classification.year} · {lesson.classification.module} · {lesson.classification.category}
                      </p>
                    </div>
                    <span className="text-xs text-slate-500">{qCount} questions</span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={startQuiz}
              disabled={selectedTopics.length === 0}
              className={`w-full py-3.5 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 ${
                selectedTopics.length === 0
                  ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                  : 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-white hover:shadow-lg hover:shadow-emerald-500/25'
              }`}
            >
              <BookOpen size={18} />
              Start Quiz ({selectedTopics.length} topic{selectedTopics.length !== 1 ? 's' : ''})
            </button>
          </>
        )}
      </div>
    </div>
  );
};
