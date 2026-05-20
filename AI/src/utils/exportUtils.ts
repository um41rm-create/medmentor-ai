import { store } from '../store/appStore';

export function downloadAsLaTeX(lessonId: string) {
  const latex = store.exportToLaTeX(lessonId);
  if (!latex) return;
  
  const lesson = store.lessons.find(l => l.id === lessonId);
  const filename = `${lesson?.classification.topicName || 'lesson'}_MedMentor.tex`;
  
  const blob = new Blob([latex], { type: 'application/x-latex' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadAsMarkdown(lessonId: string) {
  const lesson = store.lessons.find(l => l.id === lessonId);
  if (!lesson) return;
  
  let md = lesson.content + '\n\n';
  md += `## Summary\n\n${lesson.summary}\n\n`;
  
  if (lesson.mnemonics.length > 0) {
    md += `## Mnemonics\n\n${lesson.mnemonics.join('\n\n')}\n\n`;
  }
  
  if (lesson.chatHistory.length > 0) {
    md += `## Discussion\n\n`;
    for (const msg of lesson.chatHistory) {
      md += `**${msg.role === 'user' ? 'Student' : 'MedMentor'}:** ${msg.content}\n\n`;
    }
  }
  
  const filename = `${lesson.classification.topicName || 'lesson'}_MedMentor.md`;
  const blob = new Blob([md], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadAsJSON(lessonId: string) {
  const lesson = store.lessons.find(l => l.id === lessonId);
  if (!lesson) return;
  
  const data = {
    lesson,
    quizQuestions: store.quizQuestions.filter(q => q.topicId === lessonId),
    dictionary: store.dictionary.filter(d => d.relatedTopics.includes(lessonId)),
  };
  
  const filename = `${lesson.classification.topicName || 'lesson'}_MedMentor.json`;
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function copyLaTeXToClipboard(lessonId: string) {
  const latex = store.exportToLaTeX(lessonId);
  if (latex) {
    navigator.clipboard.writeText(latex);
  }
}

export function generateEmailBody(): string {
  const reviews = store.getDueReviews();
  if (reviews.length === 0) return 'No reviews due at this time.';
  
  let body = 'MedMentor AI - Review Reminders\n\n';
  body += 'The following topics have questions due for review:\n\n';
  
  for (const review of reviews) {
    body += `• ${review.topicName}: ${review.questionCount} question(s) due\n`;
  }
  
  body += '\nOpen MedMentor AI to start your review session.';
  return body;
}

export function sendEmailReminder(email: string) {
  const body = generateEmailBody();
  const subject = encodeURIComponent('MedMentor AI - Review Reminders');
  const encodedBody = encodeURIComponent(body);
  window.open(`mailto:${email}?subject=${subject}&body=${encodedBody}`);
}
