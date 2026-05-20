import { useState, useMemo } from 'react';
import { store } from '../store/appStore';
import type { DictionaryEntry } from '../types';
import { Search, BookA, X, ExternalLink, Hash, Bookmark } from 'lucide-react';

export const DictionaryView: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<DictionaryEntry | null>(null);
  const [filterLetter, setFilterLetter] = useState('');

  const dictionary = store.dictionary;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  const filteredEntries = useMemo(() => {
    let entries = [...dictionary];
    
    if (filterLetter) {
      entries = entries.filter(e => e.term[0]?.toUpperCase() === filterLetter);
    }
    
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      entries = entries.filter(e => 
        e.term.toLowerCase().includes(q) || 
        e.definition.toLowerCase().includes(q) ||
        e.aliases?.some(a => a.toLowerCase().includes(q)) ||
        e.abbreviation?.toLowerCase().includes(q)
      );
    }
    
    return entries;
  }, [dictionary, searchQuery, filterLetter]);

  // Cross-reference: find in lessons
  const searchInLessons = (term: string) => {
    const results = store.searchAllContent(term);
    return results;
  };

  const handleTermClick = (entry: DictionaryEntry) => {
    setSelectedEntry(entry);
  };

  const handleHighlightInLessons = (term: string) => {
    const results = searchInLessons(term);
    if (results.lessonIds.length > 0) {
      store.setCurrentLesson(results.lessonIds[0]);
      store.setView('lesson');
    }
  };

  // Available letters
  const availableLetters = new Set(dictionary.map(d => d.term[0]?.toUpperCase()));

  if (dictionary.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <BookA size={64} className="mx-auto text-slate-600 mb-4" />
          <h3 className="text-xl font-semibold text-slate-400 mb-2">Dictionary Empty</h3>
          <p className="text-slate-500">Key terms will appear here after generating lessons.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex">
      {/* Term List */}
      <div className="w-80 border-r border-slate-700 flex flex-col shrink-0">
        {/* Search */}
        <div className="px-4 py-3 border-b border-slate-700">
          <div className="flex items-center gap-2 bg-slate-700/50 rounded-xl px-3 py-2">
            <Search size={16} className="text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search terms, definitions..."
              className="bg-transparent text-sm text-white placeholder:text-slate-500 outline-none w-full"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-white">
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Alphabet Filter */}
        <div className="px-4 py-2 border-b border-slate-700 flex flex-wrap gap-0.5">
          <button
            onClick={() => setFilterLetter('')}
            className={`w-6 h-6 text-xs font-medium rounded transition ${
              !filterLetter ? 'bg-emerald-500/20 text-emerald-400' : 'text-slate-500 hover:text-white hover:bg-slate-700'
            }`}
          >
            All
          </button>
          {alphabet.map(letter => (
            <button
              key={letter}
              onClick={() => setFilterLetter(filterLetter === letter ? '' : letter)}
              disabled={!availableLetters.has(letter)}
              className={`w-6 h-6 text-xs font-medium rounded transition ${
                filterLetter === letter
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : availableLetters.has(letter)
                  ? 'text-slate-400 hover:text-white hover:bg-slate-700'
                  : 'text-slate-700 cursor-not-allowed'
              }`}
            >
              {letter}
            </button>
          ))}
        </div>

        {/* Term List */}
        <div className="flex-1 overflow-y-auto">
          {filteredEntries.map((entry, i) => (
            <button
              key={`${entry.term}-${i}`}
              onClick={() => handleTermClick(entry)}
              className={`w-full text-left px-4 py-3 border-b border-slate-800 hover:bg-slate-800/50 transition ${
                selectedEntry?.term === entry.term ? 'bg-slate-800/80 border-l-2 border-l-emerald-500' : ''
              }`}
            >
              <p className="text-sm font-medium text-white">{entry.term}</p>
              <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{entry.definition}</p>
            </button>
          ))}
          
          {filteredEntries.length === 0 && (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-500">No terms found</p>
            </div>
          )}
        </div>
        
        <div className="px-4 py-2 border-t border-slate-700">
          <p className="text-xs text-slate-500">
            {filteredEntries.length} of {dictionary.length} terms
          </p>
        </div>
      </div>

      {/* Term Detail */}
      <div className="flex-1 overflow-y-auto">
        {selectedEntry ? (
          <div className="max-w-2xl mx-auto p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-white mb-1">{selectedEntry.term}</h2>
              {selectedEntry.abbreviation && (
                <p className="text-sm text-cyan-400">Abbr: {selectedEntry.abbreviation}</p>
              )}
              {selectedEntry.aliases && selectedEntry.aliases.length > 0 && (
                <p className="text-sm text-slate-400 mt-1">
                  Also known as: {selectedEntry.aliases.join(', ')}
                </p>
              )}
            </div>

            {/* Definition */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 mb-4">
              <h3 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Bookmark size={12} /> Definition
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">{selectedEntry.definition}</p>
            </div>

            {/* Etymology */}
            {selectedEntry.etymology && (
              <div className="bg-cyan-500/5 border border-cyan-500/20 rounded-xl p-5 mb-4">
                <h3 className="text-xs font-semibold text-cyan-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Hash size={12} /> Etymology
                </h3>
                <p className="text-sm text-slate-300">{selectedEntry.etymology}</p>
              </div>
            )}

            {/* Mnemonic */}
            {selectedEntry.mnemonic && (
              <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-5 mb-4">
                <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider mb-2">Mnemonic</h3>
                <p className="text-sm text-slate-300">{selectedEntry.mnemonic}</p>
              </div>
            )}

            {/* Related Topics / Cross-reference */}
            {selectedEntry.relatedTopics.length > 0 && (
              <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5 mb-4">
                <h3 className="text-xs font-semibold text-purple-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <ExternalLink size={12} /> Found In Lessons
                </h3>
                <div className="space-y-2">
                  {selectedEntry.relatedTopics.map(topicId => {
                    const lesson = store.lessons.find(l => l.id === topicId);
                    if (!lesson) return null;
                    return (
                      <button
                        key={topicId}
                        onClick={() => handleHighlightInLessons(selectedEntry.term)}
                        className="w-full text-left flex items-center gap-2 px-3 py-2 bg-slate-700/30 rounded-lg text-sm text-slate-300 hover:bg-slate-700/50 hover:text-emerald-400 transition"
                      >
                        <ExternalLink size={12} className="shrink-0" />
                        {lesson.classification.topicName}
                        <span className="text-xs text-slate-500 ml-auto">{lesson.classification.year}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Global search results for this term */}
            <button
              onClick={() => handleHighlightInLessons(selectedEntry.term)}
              className="w-full py-2.5 text-sm text-emerald-400 bg-emerald-500/5 border border-emerald-500/20 rounded-xl hover:bg-emerald-500/10 transition flex items-center justify-center gap-2"
            >
              <Search size={14} /> Search "{selectedEntry.term}" across all content
            </button>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <BookA size={48} className="mx-auto text-slate-600 mb-3" />
              <p className="text-slate-500">Select a term to view its details</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
