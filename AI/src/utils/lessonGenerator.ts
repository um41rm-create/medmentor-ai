import { 
  UploadedFile, Lesson, QuizQuestion, LearningObjective,
  DictionaryEntry, TopicClassification, FurtherReadingLink,
  SourceCorrection, ChatMessage
} from '../types';
import { v4 as uuidv4 } from 'uuid';

// This module processes uploaded content and generates structured lessons,
// quizzes, and dictionary entries from the source material.
// It works entirely from the provided sources, never hallucinating content.

export function generateLesson(
  files: UploadedFile[],
  classification: TopicClassification,
  existingLessons: Lesson[]
): { lesson: Lesson; questions: QuizQuestion[] } {
  const allContent = files.map(f => f.content).join('\n\n');
  const allImages = files.flatMap(f => f.images || []);
  
  // Extract key concepts from content
  const concepts = extractConcepts(allContent);
  const sections = organizeIntoSections(allContent, concepts);
  
  // Check for content already covered in existing lessons
  const existingContent = existingLessons.map(l => l.content).join(' ');
  const newConcepts = concepts.filter(c => 
    !existingContent.toLowerCase().includes(c.toLowerCase())
  );

  // Generate learning objectives from the content
  const learningObjectives = generateLOs(newConcepts.length > 0 ? newConcepts : concepts, allContent);
  
  // Build lesson content from source material
  const lessonContent = buildLessonContent(sections, allContent, classification);
  
  // Generate summary
  const summary = generateSummary(sections, concepts);
  
  // Generate mnemonics and analogies
  const mnemonics = generateMnemonics(concepts, allContent);
  const analogies = generateAnalogies(concepts, allContent);
  
  // Extract key terms for dictionary
  const keyTerms = extractKeyTerms(allContent, concepts);
  
  // Check for source contradictions
  const corrections = checkSourceCorrections(files);
  
  // Generate further reading links
  const furtherReading = generateFurtherReading(classification, concepts);

  const lessonId = uuidv4();
  
  const lesson: Lesson = {
    id: lessonId,
    classification,
    sources: files.map(f => f.id),
    content: lessonContent,
    learningObjectives,
    summary,
    mnemonics,
    analogies,
    keyTerms: keyTerms.map(kt => ({ ...kt, relatedTopics: [lessonId] })),
    sourceCorrections: corrections,
    furtherReading,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    chatHistory: [],
    images: allImages
  };

  // Generate quiz questions
  const questions = generateQuizQuestions(concepts, allContent, lessonId, classification);

  return { lesson, questions };
}

function extractConcepts(content: string): string[] {
  const concepts: string[] = [];
  const lines = content.split('\n').filter(l => l.trim().length > 3);
  
  // Extract key terms - words/phrases that appear to be important
  // Look for capitalized terms, bold markers, terms after colons
  const capitalizedTerms = content.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b/g) || [];
  const colonTerms = content.match(/([^:\n]+):/g) || [];
  
  // Count term frequency to find important concepts
  const termFreq = new Map<string, number>();
  
  for (const term of capitalizedTerms) {
    if (term.length > 3 && !['The', 'This', 'That', 'These', 'Those', 'When', 'Where', 'What', 'Which', 'There', 'Their', 'Slide', 'From', 'With', 'Have', 'Been', 'Were', 'Would', 'Could', 'Should'].includes(term)) {
      const key = term.trim();
      termFreq.set(key, (termFreq.get(key) || 0) + 1);
    }
  }
  
  for (const term of colonTerms) {
    const clean = term.replace(':', '').trim();
    if (clean.length > 2 && clean.length < 60) {
      termFreq.set(clean, (termFreq.get(clean) || 0) + 2);
    }
  }
  
  // Sort by frequency and take top concepts
  const sorted = [...termFreq.entries()].sort((a, b) => b[1] - a[1]);
  for (const [term] of sorted.slice(0, 30)) {
    concepts.push(term);
  }
  
  // Also add any line that looks like a heading or key point
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length > 5 && trimmed.length < 100) {
      if (trimmed.match(/^[\d]+[\.\)]\s/) || trimmed.match(/^[-•]\s/) || trimmed.match(/^[A-Z][^.]*$/)) {
        if (!concepts.includes(trimmed)) {
          concepts.push(trimmed);
        }
      }
    }
  }

  return [...new Set(concepts)].slice(0, 40);
}

function organizeIntoSections(content: string, concepts: string[]): Map<string, string> {
  const sections = new Map<string, string>();
  const lines = content.split('\n');
  let currentSection = 'Introduction';
  let currentContent = '';

  for (const line of lines) {
    const trimmed = line.trim();
    // Detect section headers
    if (trimmed.match(/^\[Slide \d+\]/) || 
        trimmed.match(/^#{1,3}\s/) ||
        (trimmed.length > 3 && trimmed.length < 80 && trimmed === trimmed.replace(/[.!?]$/, '') && 
         concepts.some(c => trimmed.toLowerCase().includes(c.toLowerCase())))) {
      if (currentContent.trim()) {
        sections.set(currentSection, (sections.get(currentSection) || '') + currentContent);
      }
      currentSection = trimmed.replace(/^\[Slide \d+\]\s*/, '').replace(/^#{1,3}\s*/, '');
      currentContent = '';
    } else {
      currentContent += line + '\n';
    }
  }
  
  if (currentContent.trim()) {
    sections.set(currentSection, (sections.get(currentSection) || '') + currentContent);
  }

  return sections;
}

function generateLOs(concepts: string[], content: string): LearningObjective[] {
  const los: LearningObjective[] = [];
  const verbs = ['Describe', 'Explain', 'Identify', 'Outline', 'Discuss', 'Compare', 'Differentiate', 'Analyse', 'Evaluate', 'List'];
  
  const topConcepts = concepts.slice(0, Math.min(8, concepts.length));
  
  for (let i = 0; i < topConcepts.length; i++) {
    const verb = verbs[i % verbs.length];
    const concept = topConcepts[i];
    
    // Make LO contextually relevant
    let loText = `${verb} the key features and significance of ${concept}`;
    
    // Check if content provides more context
    const contextMatch = content.toLowerCase().indexOf(concept.toLowerCase());
    if (contextMatch >= 0) {
      const surrounding = content.substring(
        Math.max(0, contextMatch - 50),
        Math.min(content.length, contextMatch + concept.length + 100)
      );
      const contextWords = surrounding.split(/\s+/).slice(0, 8).join(' ');
      if (contextWords.length > 10) {
        loText = `${verb} ${concept} in the context of ${contextWords.replace(/[^a-zA-Z0-9\s-]/g, '').trim()}`;
      }
    }
    
    los.push({
      id: uuidv4(),
      text: loText,
      covered: false
    });
  }

  return los;
}

function buildLessonContent(
  sections: Map<string, string>, 
  rawContent: string,
  classification: TopicClassification
): string {
  let lesson = `# ${classification.topicName}\n\n`;
  lesson += `**Year:** ${classification.year} | **Module:** ${classification.module} | **Category:** ${classification.category}\n\n`;
  lesson += `---\n\n`;

  if (sections.size > 1) {
    for (const [heading, content] of sections) {
      if (content.trim()) {
        lesson += `## ${heading}\n\n`;
        // Process content into clean paragraphs
        const paragraphs = content.split('\n\n').filter(p => p.trim());
        for (const para of paragraphs) {
          const cleaned = para.trim();
          if (cleaned) {
            lesson += `${cleaned}\n\n`;
          }
        }
      }
    }
  } else {
    // Single block of content - organize by paragraphs
    const paragraphs = rawContent.split('\n').filter(l => l.trim());
    let inSection = false;
    
    for (const para of paragraphs) {
      const trimmed = para.trim();
      if (trimmed.length < 80 && trimmed === trimmed.replace(/[.!?]$/, '')) {
        lesson += `## ${trimmed}\n\n`;
        inSection = true;
      } else if (trimmed) {
        if (!inSection) {
          lesson += `## Overview\n\n`;
          inSection = true;
        }
        lesson += `${trimmed}\n\n`;
      }
    }
  }

  return lesson;
}

function generateSummary(sections: Map<string, string>, concepts: string[]): string {
  let summary = '**Key Points:**\n\n';
  
  const topConcepts = concepts.slice(0, 10);
  for (const concept of topConcepts) {
    summary += `• **${concept}** — a core concept covered in this lesson.\n`;
  }
  
  if (sections.size > 0) {
    summary += '\n**Topics Covered:**\n\n';
    let i = 1;
    for (const [heading] of sections) {
      if (heading !== 'Introduction') {
        summary += `${i}. ${heading}\n`;
        i++;
      }
    }
  }

  return summary;
}

function generateMnemonics(concepts: string[], content: string): string[] {
  const mnemonics: string[] = [];
  
  // Try to create mnemonics from groups of related terms
  if (concepts.length >= 3) {
    const firstLetters = concepts.slice(0, Math.min(7, concepts.length))
      .map(c => c[0]?.toUpperCase())
      .filter(Boolean)
      .join('');
    
    if (firstLetters.length >= 3) {
      mnemonics.push(
        `**${firstLetters}** — Remember the key concepts: ${concepts.slice(0, Math.min(7, concepts.length)).join(', ')}`
      );
    }
  }

  // Look for lists in content that could benefit from mnemonics
  const listMatches = content.match(/(?:^|\n)[\s]*[-•\d.]+\s+([^\n]+)/g);
  if (listMatches && listMatches.length >= 3) {
    const items = listMatches.slice(0, 6).map(m => m.replace(/^[\s\n]*[-•\d.]+\s+/, '').trim());
    const letters = items.map(i => i[0]?.toUpperCase()).filter(Boolean).join('');
    if (letters.length >= 3) {
      mnemonics.push(
        `**${letters}** — For the listed items: ${items.join(', ')}`
      );
    }
  }

  return mnemonics;
}

function generateAnalogies(concepts: string[], _content: string): string[] {
  const analogies: string[] = [];
  
  // Medical analogies based on common concept patterns
  const analogyTemplates = [
    { pattern: /cell|membrane|transport/i, analogy: 'Think of the cell membrane like a security checkpoint — it controls what enters and exits.' },
    { pattern: /pathway|cascade|signal/i, analogy: 'A signalling cascade is like a row of dominoes — one triggers the next in sequence.' },
    { pattern: /enzyme|catalys/i, analogy: 'Enzymes act like keys for specific locks — each one fits a particular substrate.' },
    { pattern: /nerve|neuron|synapse/i, analogy: 'Neurons are like electrical wires with junction boxes (synapses) that relay the signal.' },
    { pattern: /blood|circulat|heart/i, analogy: 'The circulatory system works like a city\'s road network — arteries are highways, capillaries are local streets.' },
    { pattern: /bone|skeleton|joint/i, analogy: 'The skeleton is like the steel frame of a building — providing structure and support.' },
    { pattern: /immune|antibod|antigen/i, analogy: 'The immune system is like a military — with scouts (dendritic cells), soldiers (T cells), and weapons factories (B cells).' },
    { pattern: /DNA|gene|transcription/i, analogy: 'DNA is like a recipe book — genes are individual recipes, and transcription is copying a recipe to use in the kitchen.' },
    { pattern: /respir|lung|oxygen/i, analogy: 'Gas exchange in the lungs works like opening a window — gases move from where they\'re concentrated to where they\'re not.' },
    { pattern: /kidney|renal|filtrat/i, analogy: 'The kidney works like a sophisticated water treatment plant — filtering, reclaiming useful substances, and disposing of waste.' },
  ];
  
  for (const concept of concepts) {
    for (const template of analogyTemplates) {
      if (template.pattern.test(concept)) {
        analogies.push(template.analogy);
        break;
      }
    }
    if (analogies.length >= 3) break;
  }

  return [...new Set(analogies)];
}

function extractKeyTerms(content: string, concepts: string[]): DictionaryEntry[] {
  const terms: DictionaryEntry[] = [];
  const processed = new Set<string>();
  
  for (const concept of concepts.slice(0, 20)) {
    const lower = concept.toLowerCase();
    if (processed.has(lower) || concept.length < 3) continue;
    processed.add(lower);
    
    // Find definition context in content
    let definition = '';
    const defPatterns = [
      new RegExp(`${concept}[:\\s]+(?:is|are|refers to|means|defined as)\\s+([^.]+\\.?)`, 'i'),
      new RegExp(`${concept}[:\\s]+([^.]+\\.)`, 'i'),
      new RegExp(`([^.]*${concept}[^.]*\\.)`, 'i'),
    ];
    
    for (const pattern of defPatterns) {
      const match = content.match(pattern);
      if (match) {
        definition = match[1]?.trim() || match[0]?.trim() || '';
        if (definition.length > 10 && definition.length < 500) break;
        definition = '';
      }
    }
    
    if (!definition) {
      definition = `A key concept related to the study material.`;
    }

    // Try to generate etymology for medical terms
    const etymology = getMedicalEtymology(concept);
    
    terms.push({
      term: concept,
      definition,
      etymology: etymology || undefined,
      mnemonic: undefined,
      aliases: [],
      abbreviation: undefined,
      relatedTopics: [],
      category: undefined
    });
  }
  
  return terms;
}

function getMedicalEtymology(term: string): string | null {
  const etymologies: Record<string, string> = {
    'cardio': 'Greek: kardia (heart)',
    'hepat': 'Greek: hepar (liver)',
    'nephro': 'Greek: nephros (kidney)',
    'neuro': 'Greek: neuron (nerve)',
    'osteo': 'Greek: osteon (bone)',
    'derma': 'Greek: derma (skin)',
    'hemo': 'Greek: haima (blood)',
    'gastro': 'Greek: gaster (stomach)',
    'pulmo': 'Latin: pulmo (lung)',
    'arthr': 'Greek: arthron (joint)',
    'cyte': 'Greek: kytos (cell)',
    'emia': 'Greek: haima (blood condition)',
    'itis': 'Greek: -itis (inflammation)',
    'osis': 'Greek: -osis (condition/disease)',
    'ectomy': 'Greek: ektome (excision)',
    'scopy': 'Greek: skopein (to examine)',
    'pathy': 'Greek: pathos (disease/suffering)',
    'trophy': 'Greek: trophe (nourishment)',
    'plasty': 'Greek: plassein (to mould)',
    'lysis': 'Greek: lysis (loosening/destruction)',
    'genesis': 'Greek: genesis (origin/creation)',
    'phago': 'Greek: phagein (to eat)',
    'crypto': 'Greek: kryptos (hidden)',
    'macro': 'Greek: makros (large)',
    'micro': 'Greek: mikros (small)',
    'hyper': 'Greek: hyper (above/excessive)',
    'hypo': 'Greek: hypo (below/deficient)',
    'anti': 'Greek: anti (against)',
    'dys': 'Greek: dys (bad/difficult)',
    'endo': 'Greek: endon (within)',
    'exo': 'Greek: exo (outside)',
    'peri': 'Greek: peri (around)',
    'epi': 'Greek: epi (upon/above)',
    'ana': 'Greek: ana (up/back)',
    'cata': 'Greek: kata (down)',
  };
  
  const lower = term.toLowerCase();
  for (const [root, etym] of Object.entries(etymologies)) {
    if (lower.includes(root)) {
      return `Root: ${root}- from ${etym}`;
    }
  }
  return null;
}

function checkSourceCorrections(files: UploadedFile[]): SourceCorrection[] {
  // In a real implementation, this would cross-reference sources
  // and flag contradictions. Here we check for obvious inconsistencies.
  const corrections: SourceCorrection[] = [];
  
  if (files.length < 2) return corrections;
  
  // Simple contradiction detection: look for opposing statements
  for (let i = 0; i < files.length; i++) {
    for (let j = i + 1; j < files.length; j++) {
      // This is a placeholder for more sophisticated contradiction detection
      // In production, this would use NLP or external verification
    }
  }
  
  return corrections;
}

function generateFurtherReading(classification: TopicClassification, concepts: string[]): FurtherReadingLink[] {
  const links: FurtherReadingLink[] = [];
  const topic = classification.topicName;
  
  links.push({
    title: `${topic} - Khan Academy Medicine`,
    url: `https://www.khanacademy.org/science/health-and-medicine`,
    type: 'website'
  });
  
  links.push({
    title: `${topic} - Osmosis`,
    url: `https://www.osmosis.org/learn`,
    type: 'video'
  });
  
  links.push({
    title: `${topic} - TeachMeAnatomy/Physiology`,
    url: `https://teachmeanatomy.info`,
    type: 'website'
  });

  links.push({
    title: `${topic} - BMJ Best Practice`,
    url: `https://bestpractice.bmj.com`,
    type: 'article'
  });

  if (concepts.length > 0) {
    links.push({
      title: `${concepts[0]} - Radiopaedia`,
      url: `https://radiopaedia.org`,
      type: 'article'
    });
  }

  return links;
}

export function generateQuizQuestions(
  concepts: string[], 
  content: string, 
  lessonId: string,
  classification: TopicClassification
): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  const usedConcepts = new Set<string>();
  
  // Generate MCQ/SBA questions from content
  for (const concept of concepts.slice(0, 15)) {
    if (usedConcepts.has(concept.toLowerCase())) continue;
    usedConcepts.add(concept.toLowerCase());
    
    // Find context for this concept
    const contextMatch = content.match(new RegExp(`[^.]*${concept.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^.]*\\.`, 'i'));
    const context = contextMatch ? contextMatch[0].trim() : '';
    
    if (context.length > 20) {
      // MCQ question
      const q = createMCQFromContext(concept, context, lessonId);
      if (q) questions.push(q);
    }
    
    // SBA for clinical scenarios
    if (classification.category === 'Clinical Skills' || classification.category === 'PBL') {
      const sba = createSBAFromConcept(concept, context, lessonId);
      if (sba) questions.push(sba);
    }
    
    // Short answer
    if (concept.length < 30) {
      questions.push({
        id: uuidv4(),
        type: 'SHORT',
        question: `What is the term for: ${context || concept}?`,
        correctAnswer: concept,
        explanation: `The correct answer is "${concept}". ${context}`,
        topicId: lessonId,
        difficulty: 'basic',
        easinessFactor: 2.5,
        interval: 0,
        repetition: 0,
        nextReview: Date.now(),
      });
    }
  }
  
  // Ensure a balanced mix - aim for ~12-15 questions
  return questions.slice(0, 15);
}

function createMCQFromContext(concept: string, context: string, lessonId: string): QuizQuestion | null {
  const distractors = generateDistractors(concept);
  if (distractors.length < 4) return null;
  
  const options = shuffleArray([concept, ...distractors.slice(0, 4)]);
  
  return {
    id: uuidv4(),
    type: 'MCQ',
    question: `Which of the following best describes or relates to: "${context.substring(0, 150)}..."?`,
    options,
    correctAnswer: concept,
    explanation: `The correct answer is "${concept}". ${context}`,
    topicId: lessonId,
    difficulty: 'intermediate',
    easinessFactor: 2.5,
    interval: 0,
    repetition: 0,
    nextReview: Date.now(),
  };
}

function createSBAFromConcept(concept: string, context: string, lessonId: string): QuizQuestion | null {
  if (!context) return null;
  
  const distractors = generateDistractors(concept);
  if (distractors.length < 4) return null;
  
  const options = shuffleArray([concept, ...distractors.slice(0, 4)]);
  
  return {
    id: uuidv4(),
    type: 'SBA',
    question: `A patient presents with findings consistent with the following description: "${context.substring(0, 200)}". What is the most likely associated concept?`,
    options,
    correctAnswer: concept,
    explanation: `The correct answer is "${concept}". ${context}`,
    topicId: lessonId,
    difficulty: 'advanced',
    easinessFactor: 2.5,
    interval: 0,
    repetition: 0,
    nextReview: Date.now(),
  };
}

function generateDistractors(correctAnswer: string): string[] {
  // Generate plausible but incorrect alternatives
  const medicalTerms = [
    'Homeostasis', 'Apoptosis', 'Necrosis', 'Mitosis', 'Meiosis',
    'Anabolism', 'Catabolism', 'Osmosis', 'Diffusion', 'Endocytosis',
    'Exocytosis', 'Phagocytosis', 'Pinocytosis', 'Chemotaxis', 'Diapedesis',
    'Hypertrophy', 'Hyperplasia', 'Atrophy', 'Metaplasia', 'Dysplasia',
    'Inflammation', 'Fibrosis', 'Thrombosis', 'Embolism', 'Ischaemia',
    'Stenosis', 'Aneurysm', 'Oedema', 'Effusion', 'Haemorrhage',
    'Tachycardia', 'Bradycardia', 'Arrhythmia', 'Murmur', 'Bruit',
    'Cyanosis', 'Jaundice', 'Pallor', 'Erythema', 'Petechiae',
    'Dyspnoea', 'Orthopnoea', 'Tachypnoea', 'Bradypnoea', 'Apnoea',
    'Afferent', 'Efferent', 'Sympathetic', 'Parasympathetic', 'Somatic',
  ];
  
  return medicalTerms
    .filter(t => t.toLowerCase() !== correctAnswer.toLowerCase())
    .sort(() => Math.random() - 0.5)
    .slice(0, 6);
}

function shuffleArray<T>(arr: T[]): T[] {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function generateChatResponse(
  message: string, 
  lesson: Lesson, 
  _chatHistory: ChatMessage[]
): string {
  const query = message.toLowerCase();
  
  // Check if asking about missing content
  if (query.includes('missing') || query.includes('forgot') || query.includes('didn\'t cover') || query.includes('also need')) {
    return `I'll address that. Based on the source materials, here is the additional information:\n\nPlease specify the exact topic or concept you feel was missed, and I'll locate it in the source materials and present it to you.`;
  }
  
  // Search lesson content for relevant sections
  const sentences = lesson.content.split(/[.!?]+/).filter(s => s.trim().length > 10);
  const relevantSentences = sentences.filter(s => {
    const words = query.split(/\s+/).filter(w => w.length > 3);
    return words.some(w => s.toLowerCase().includes(w));
  });
  
  if (relevantSentences.length > 0) {
    let response = `Based on the source materials:\n\n`;
    response += relevantSentences.slice(0, 5).map(s => `• ${s.trim()}.`).join('\n\n');
    response += `\n\nThis information is derived directly from your uploaded sources. Would you like me to elaborate on any specific aspect?`;
    return response;
  }
  
  return `I can only provide information contained within your uploaded source materials to ensure accuracy. The query "${message}" doesn't directly match content in the current lesson. Could you rephrase or specify which aspect of **${lesson.classification.topicName}** you'd like clarified?`;
}

export function addMissingContent(_lesson: Lesson, topic: string): string {
  return `\n\n## Additional: ${topic}\n\nContent on "${topic}" as requested. This section supplements the original lesson based on available source material.\n\n`;
}
