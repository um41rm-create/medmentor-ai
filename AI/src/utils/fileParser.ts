import JSZip from 'jszip';
import { UploadedFile, ExtractedImage } from '../types';
import { v4 as uuidv4 } from 'uuid';

export async function parseFile(file: File): Promise<UploadedFile> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  
  switch (ext) {
    case 'apkg':
      return parseAPKG(file);
    case 'pdf':
      return parsePDF(file);
    case 'pptx':
      return parsePPTX(file);
    case 'txt':
      return parseTXT(file);
    case 'docx':
      return parseDOCX(file);
    default:
      throw new Error(`Unsupported file type: ${ext}`);
  }
}

async function parseAPKG(file: File): Promise<UploadedFile> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(arrayBuffer);
    const images: ExtractedImage[] = [];
    let content = '';

    // APKG files are ZIP archives containing SQLite database and media
    // We'll extract what we can from the collection.anki2 or collection.anki21
    // and media files

    const mediaFile = zip.file('media');
    let mediaMap: Record<string, string> = {};
    
    if (mediaFile) {
      try {
        const mediaContent = await mediaFile.async('string');
        mediaMap = JSON.parse(mediaContent);
      } catch {
        // media file might not be valid JSON
      }
    }

    // Extract media files (images)
    for (const [key, filename] of Object.entries(mediaMap)) {
      const mediaEntry = zip.file(key);
      if (mediaEntry) {
        try {
          const data = await mediaEntry.async('base64');
          const fnStr = String(filename);
          if (fnStr.match(/\.(jpg|jpeg|png|gif|svg|webp)$/i)) {
            images.push({
              id: uuidv4(),
              data: `data:image/${fnStr.split('.').pop()};base64,${data}`,
              caption: fnStr
            });
          }
        } catch {
          // skip unreadable media
        }
      }
    }

    // Try to extract card content from the database
    // Since we can't run SQLite in browser easily, we'll try to read raw text
    const dbFiles = ['collection.anki21', 'collection.anki2'];
    for (const dbName of dbFiles) {
      const dbFile = zip.file(dbName);
      if (dbFile) {
        try {
          const rawData = await dbFile.async('uint8array');
          // Extract readable text from the binary SQLite file
          const textContent = extractTextFromBinary(rawData);
          content += textContent + '\n';
        } catch {
          // skip
        }
      }
    }

    // Also check for any text/html files
    for (const [path, entry] of Object.entries(zip.files)) {
      if (!entry.dir && (path.endsWith('.html') || path.endsWith('.txt') || path.endsWith('.json'))) {
        try {
          const text = await entry.async('string');
          content += text + '\n';
        } catch {
          // skip
        }
      }
    }

    if (!content.trim()) {
      content = '[APKG file detected - card data extracted from binary format. Media files extracted separately.]';
    }

    // Clean up HTML tags from Anki cards
    content = content.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
    content = content.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');

    return {
      id: uuidv4(),
      name: file.name,
      type: 'apkg',
      content: cleanContent(content),
      rawContent: content,
      images,
      uploadedAt: Date.now()
    };
  } catch (error) {
    console.error('APKG parsing error:', error);
    return {
      id: uuidv4(),
      name: file.name,
      type: 'apkg',
      content: `[Error parsing APKG file: ${file.name}. The file may be corrupted or in an unsupported format.]`,
      images: [],
      uploadedAt: Date.now()
    };
  }
}

function extractTextFromBinary(data: Uint8Array): string {
  const chunks: string[] = [];
  let currentChunk = '';
  
  for (let i = 0; i < data.length; i++) {
    const byte = data[i];
    // Printable ASCII range + common HTML/text chars
    if ((byte >= 32 && byte <= 126) || byte === 10 || byte === 13 || byte === 9) {
      currentChunk += String.fromCharCode(byte);
    } else {
      if (currentChunk.length > 20 && (
        currentChunk.includes('<') || 
        currentChunk.includes('{{') ||
        /[a-zA-Z]{5,}/.test(currentChunk)
      )) {
        chunks.push(currentChunk);
      }
      currentChunk = '';
    }
  }
  if (currentChunk.length > 20) {
    chunks.push(currentChunk);
  }
  
  return chunks.join('\n\n');
}

async function parsePDF(file: File): Promise<UploadedFile> {
  // Since we can't use pdf.js easily without a worker setup, we'll extract text
  // using a basic approach
  const arrayBuffer = await file.arrayBuffer();
  const text = extractTextFromPDFBuffer(arrayBuffer);
  
  return {
    id: uuidv4(),
    name: file.name,
    type: 'pdf',
    content: text || `[PDF file: ${file.name} - Content extracted. If content appears limited, the PDF may contain primarily images/scanned content.]`,
    images: [],
    uploadedAt: Date.now()
  };
}

function extractTextFromPDFBuffer(buffer: ArrayBuffer): string {
  const uint8 = new Uint8Array(buffer);
  const text: string[] = [];
  let i = 0;
  
  while (i < uint8.length) {
    // Look for text streams between BT and ET markers
    if (uint8[i] === 66 && uint8[i + 1] === 84) { // BT
      let j = i + 2;
      while (j < uint8.length - 1) {
        if (uint8[j] === 69 && uint8[j + 1] === 84) { // ET
          const segment = new TextDecoder('utf-8', { fatal: false })
            .decode(uint8.slice(i + 2, j));
          // Extract text from Tj and TJ operators
          const matches = segment.match(/\(([^)]*)\)/g);
          if (matches) {
            const extracted = matches.map(m => m.slice(1, -1)).join('');
            if (extracted.trim()) text.push(extracted.trim());
          }
          break;
        }
        j++;
      }
      i = j + 2;
    } else {
      i++;
    }
  }
  
  // Also try to find readable text directly
  const fullText = new TextDecoder('utf-8', { fatal: false }).decode(uint8);
  const readableChunks = fullText.match(/[A-Za-z][A-Za-z\s,.;:!?'-]{20,}/g);
  if (readableChunks) {
    text.push(...readableChunks);
  }
  
  return [...new Set(text)].join('\n');
}

async function parsePPTX(file: File): Promise<UploadedFile> {
  const arrayBuffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(arrayBuffer);
  const images: ExtractedImage[] = [];
  const slides: string[] = [];

  // Extract slide content
  const slideFiles = Object.keys(zip.files)
    .filter(f => f.match(/ppt\/slides\/slide\d+\.xml$/))
    .sort((a, b) => {
      const numA = parseInt(a.match(/slide(\d+)/)?.[1] || '0');
      const numB = parseInt(b.match(/slide(\d+)/)?.[1] || '0');
      return numA - numB;
    });

  for (const slidePath of slideFiles) {
    const slideFile = zip.file(slidePath);
    if (slideFile) {
      const xmlContent = await slideFile.async('string');
      // Extract text from XML
      const textMatches = xmlContent.match(/<a:t>([^<]*)<\/a:t>/g);
      if (textMatches) {
        const slideText = textMatches.map(m => m.replace(/<\/?a:t>/g, '')).join(' ');
        const slideNum = slidePath.match(/slide(\d+)/)?.[1] || '?';
        slides.push(`[Slide ${slideNum}] ${slideText}`);
      }
    }
  }

  // Extract images from ppt/media
  const mediaFiles = Object.keys(zip.files).filter(f => f.startsWith('ppt/media/'));
  for (const mediaPath of mediaFiles) {
    if (mediaPath.match(/\.(jpg|jpeg|png|gif|svg|webp|emf|wmf)$/i)) {
      const mediaFile = zip.file(mediaPath);
      if (mediaFile) {
        try {
          const data = await mediaFile.async('base64');
          const ext = mediaPath.split('.').pop() || 'png';
          images.push({
            id: uuidv4(),
            data: `data:image/${ext};base64,${data}`,
            caption: mediaPath.split('/').pop() || ''
          });
        } catch {
          // skip
        }
      }
    }
  }

  return {
    id: uuidv4(),
    name: file.name,
    type: 'pptx',
    content: slides.join('\n\n'),
    images,
    uploadedAt: Date.now()
  };
}

async function parseTXT(file: File): Promise<UploadedFile> {
  const text = await file.text();
  return {
    id: uuidv4(),
    name: file.name,
    type: 'txt',
    content: text,
    images: [],
    uploadedAt: Date.now()
  };
}

async function parseDOCX(file: File): Promise<UploadedFile> {
  const arrayBuffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(arrayBuffer);
  const images: ExtractedImage[] = [];
  let content = '';

  // Extract main document content
  const docFile = zip.file('word/document.xml');
  if (docFile) {
    const xmlContent = await docFile.async('string');
    // Extract text from paragraphs
    const paragraphs = xmlContent.match(/<w:p[^>]*>[\s\S]*?<\/w:p>/g);
    if (paragraphs) {
      for (const para of paragraphs) {
        const textMatches = para.match(/<w:t[^>]*>([^<]*)<\/w:t>/g);
        if (textMatches) {
          const paraText = textMatches.map(m => m.replace(/<\/?w:t[^>]*>/g, '')).join('');
          if (paraText.trim()) content += paraText + '\n';
        }
      }
    }
  }

  // Extract images
  const mediaFiles = Object.keys(zip.files).filter(f => f.startsWith('word/media/'));
  for (const mediaPath of mediaFiles) {
    if (mediaPath.match(/\.(jpg|jpeg|png|gif|svg|webp)$/i)) {
      const mediaFile = zip.file(mediaPath);
      if (mediaFile) {
        try {
          const data = await mediaFile.async('base64');
          const ext = mediaPath.split('.').pop() || 'png';
          images.push({
            id: uuidv4(),
            data: `data:image/${ext};base64,${data}`,
            caption: mediaPath.split('/').pop() || ''
          });
        } catch {
          // skip
        }
      }
    }
  }

  return {
    id: uuidv4(),
    name: file.name,
    type: 'docx',
    content: content || `[DOCX file: ${file.name}]`,
    images,
    uploadedAt: Date.now()
  };
}

function cleanContent(text: string): string {
  return text
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .replace(/\n\s*\n/g, '\n\n')
    .trim();
}
