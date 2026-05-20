import { useState, useRef, useCallback, useEffect } from 'react';
import { store } from '../store/appStore';
import { MindMapNode, Lesson } from '../types';
import { Search, Filter, Edit3, X, ZoomIn, ZoomOut, Maximize, MessageSquare } from 'lucide-react';

export const MindMapView: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [selectedNode, setSelectedNode] = useState<MindMapNode | null>(null);
  const [editingNode, setEditingNode] = useState<MindMapNode | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [showChatHistory, setShowChatHistory] = useState(false);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [hoverTimer, setHoverTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showHoverLabel, setShowHoverLabel] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [draggingNode, setDraggingNode] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const nodes = store.mindMapNodes;
  const years = [...new Set(nodes.filter(n => n.type === 'year').map(n => n.label))];
  const categories = [...new Set(nodes.filter(n => n.type === 'category').map(n => n.label))];

  // Filter nodes
  const filteredNodes = nodes.filter(n => {
    if (searchQuery) {
      if (!n.label.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    }
    if (filterYear) {
      if (n.type === 'year' && n.label !== filterYear) return false;
      if (n.type !== 'year') {
        // Check ancestry
        let parent = nodes.find(p => p.id === n.parentId);
        let yearMatch = false;
        while (parent) {
          if (parent.type === 'year' && parent.label === filterYear) {
            yearMatch = true;
            break;
          }
          parent = nodes.find(p => p.id === parent?.parentId);
        }
        if (!yearMatch) return false;
      }
    }
    if (filterCategory && n.type === 'category' && n.label !== filterCategory) return false;
    return true;
  });

  const highlightedNodeIds = searchQuery 
    ? filteredNodes.map(n => n.id) 
    : [];

  // Get connected lesson for a topic node
  const getLesson = (node: MindMapNode): Lesson | undefined => {
    if (node.topicId) {
      return store.lessons.find(l => l.id === node.topicId);
    }
    return undefined;
  };

  const getNodeColor = (type: string) => {
    switch (type) {
      case 'year': return { fill: '#10b981', stroke: '#059669', text: '#ffffff' };
      case 'module': return { fill: '#06b6d4', stroke: '#0891b2', text: '#ffffff' };
      case 'category': return { fill: '#8b5cf6', stroke: '#7c3aed', text: '#ffffff' };
      case 'topic': return { fill: '#f59e0b', stroke: '#d97706', text: '#000000' };
      default: return { fill: '#64748b', stroke: '#475569', text: '#ffffff' };
    }
  };

  const getNodeRadius = (type: string) => {
    switch (type) {
      case 'year': return 40;
      case 'module': return 35;
      case 'category': return 30;
      case 'topic': return 25;
      default: return 20;
    }
  };

  // Mouse handlers for panning
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.target === svgRef.current || (e.target as SVGElement).tagName === 'svg') {
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  }, [pan]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning) {
      setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
    }
    if (draggingNode) {
      const rect = svgRef.current?.getBoundingClientRect();
      if (rect) {
        const x = (e.clientX - rect.left - pan.x) / zoom - dragOffset.x;
        const y = (e.clientY - rect.top - pan.y) / zoom - dragOffset.y;
        store.updateNodePosition(draggingNode, x, y);
      }
    }
  }, [isPanning, panStart, draggingNode, dragOffset, pan, zoom]);

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
    setDraggingNode(null);
  }, []);

  const handleNodeMouseDown = (e: React.MouseEvent<Element>, node: MindMapNode) => {
    e.stopPropagation();
    const rect = svgRef.current?.getBoundingClientRect();
    if (rect) {
      const mouseX = (e.clientX - rect.left - pan.x) / zoom;
      const mouseY = (e.clientY - rect.top - pan.y) / zoom;
      setDragOffset({ x: mouseX - node.x, y: mouseY - node.y });
      setDraggingNode(node.id);
    }
  };

  const handleNodeClick = (node: MindMapNode) => {
    if (!draggingNode) {
      setSelectedNode(node);
      if (node.topicId) {
        store.setCurrentLesson(node.topicId);
      }
    }
  };

  const handleNodeHoverEnter = (nodeId: string) => {
    setHoveredNode(nodeId);
    const timer = setTimeout(() => {
      setShowHoverLabel(nodeId);
    }, 1000);
    setHoverTimer(timer);
  };

  const handleNodeHoverLeave = () => {
    setHoveredNode(null);
    setShowHoverLabel(null);
    if (hoverTimer) {
      clearTimeout(hoverTimer);
      setHoverTimer(null);
    }
  };

  const handleEditSave = () => {
    if (editingNode && editLabel.trim()) {
      store.editNode(editingNode.id, { label: editLabel.trim() });
      setEditingNode(null);
      setEditLabel('');
    }
  };

  useEffect(() => {
    return () => {
      if (hoverTimer) clearTimeout(hoverTimer);
    };
  }, [hoverTimer]);

  // Draw connections (parent-child lines + manual connections)
  const renderConnections = () => {
    const lines: React.JSX.Element[] = [];
    
    for (const node of filteredNodes) {
      // Parent connection
      if (node.parentId) {
        const parent = nodes.find(n => n.id === node.parentId);
        if (parent && filteredNodes.includes(parent)) {
          lines.push(
            <line
              key={`parent-${node.id}`}
              x1={parent.x}
              y1={parent.y + getNodeRadius(parent.type)}
              x2={node.x}
              y2={node.y - getNodeRadius(node.type)}
              stroke="#334155"
              strokeWidth={2}
              opacity={0.6}
            />
          );
        }
      }

      // Manual connections
      for (const connId of node.connections) {
        const target = nodes.find(n => n.id === connId);
        if (target && filteredNodes.includes(target)) {
          lines.push(
            <line
              key={`conn-${node.id}-${connId}`}
              x1={node.x}
              y1={node.y}
              x2={target.x}
              y2={target.y}
              stroke="#06b6d4"
              strokeWidth={1.5}
              strokeDasharray="6 3"
              opacity={0.4}
            />
          );
        }
      }
    }
    
    return lines;
  };

  if (nodes.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 rounded-2xl bg-slate-800 flex items-center justify-center mx-auto mb-4">
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              <circle cx="24" cy="16" r="6" stroke="#10b981" strokeWidth="2" />
              <circle cx="12" cy="34" r="5" stroke="#06b6d4" strokeWidth="2" />
              <circle cx="36" cy="34" r="5" stroke="#8b5cf6" strokeWidth="2" />
              <line x1="24" y1="22" x2="14" y2="30" stroke="#334155" strokeWidth="1.5" />
              <line x1="24" y1="22" x2="34" y2="30" stroke="#334155" strokeWidth="1.5" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-slate-400 mb-2">No Mind Map Yet</h3>
          <p className="text-slate-500 max-w-sm">Generate lessons to build your knowledge map. Topics connect automatically.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Toolbar */}
      <div className="bg-slate-800/50 border-b border-slate-700 px-4 py-3 flex items-center gap-3">
        <div className="flex items-center gap-2 bg-slate-700/50 rounded-xl px-3 py-1.5 flex-1 max-w-sm">
          <Search size={16} className="text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search nodes..."
            className="bg-transparent text-sm text-white placeholder:text-slate-500 outline-none w-full"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-white">
              <X size={14} />
            </button>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-slate-400" />
          <select
            value={filterYear}
            onChange={e => setFilterYear(e.target.value)}
            className="bg-slate-700 border border-slate-600 rounded-lg px-2 py-1 text-sm text-white"
          >
            <option value="">All Years</option>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <select
            value={filterCategory}
            onChange={e => setFilterCategory(e.target.value)}
            className="bg-slate-700 border border-slate-600 rounded-lg px-2 py-1 text-sm text-white"
          >
            <option value="">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-1 ml-auto">
          <button onClick={() => setZoom(z => Math.max(0.3, z - 0.1))} 
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition">
            <ZoomOut size={16} />
          </button>
          <span className="text-xs text-slate-500 w-12 text-center">{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom(z => Math.min(2, z + 0.1))}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition">
            <ZoomIn size={16} />
          </button>
          <button onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition">
            <Maximize size={16} />
          </button>
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="flex-1 overflow-hidden relative" ref={containerRef}>
        <svg
          ref={svgRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <g transform={`translate(${pan.x},${pan.y}) scale(${zoom})`}>
            {/* Connections */}
            {renderConnections()}

            {/* Nodes */}
            {filteredNodes.map(node => {
              const colors = getNodeColor(node.type);
              const radius = getNodeRadius(node.type);
              const isHighlighted = highlightedNodeIds.length > 0 && highlightedNodeIds.includes(node.id);
              const isHovered = hoveredNode === node.id;
              const isSelected = selectedNode?.id === node.id;

              return (
                <g
                  key={node.id}
                  onMouseDown={(e) => handleNodeMouseDown(e, node)}
                  onClick={() => handleNodeClick(node)}
                  onMouseEnter={() => handleNodeHoverEnter(node.id)}
                  onMouseLeave={handleNodeHoverLeave}
                  className="cursor-pointer"
                >
                  {/* Glow effect for highlighted */}
                  {(isHighlighted || isSelected) && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={radius + 6}
                      fill="none"
                      stroke={isSelected ? '#10b981' : '#f59e0b'}
                      strokeWidth={2}
                      opacity={0.5}
                    />
                  )}
                  
                  {/* Node circle */}
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={radius}
                    fill={colors.fill}
                    stroke={isHovered ? '#ffffff' : colors.stroke}
                    strokeWidth={isHovered ? 3 : 2}
                    opacity={highlightedNodeIds.length > 0 && !isHighlighted ? 0.3 : 1}
                  />
                  
                  {/* Label */}
                  <text
                    x={node.x}
                    y={node.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={colors.text}
                    fontSize={node.type === 'year' ? 14 : node.type === 'module' ? 11 : 10}
                    fontWeight={node.type === 'year' ? 700 : 600}
                    className="pointer-events-none select-none"
                  >
                    {node.label.length > 12 ? node.label.substring(0, 10) + '…' : node.label}
                  </text>

                  {/* Hover label (shown after 1 second) */}
                  {showHoverLabel === node.id && node.label.length > 12 && (
                    <g>
                      <rect
                        x={node.x - node.label.length * 3.5 - 8}
                        y={node.y + radius + 8}
                        width={node.label.length * 7 + 16}
                        height={24}
                        rx={6}
                        fill="#1e293b"
                        stroke="#334155"
                        strokeWidth={1}
                      />
                      <text
                        x={node.x}
                        y={node.y + radius + 23}
                        textAnchor="middle"
                        fill="#e2e8f0"
                        fontSize={11}
                        className="pointer-events-none"
                      >
                        {node.label}
                      </text>
                    </g>
                  )}

                  {/* Type badge */}
                  <text
                    x={node.x}
                    y={node.y - radius - 8}
                    textAnchor="middle"
                    fill="#64748b"
                    fontSize={8}
                    className="pointer-events-none uppercase tracking-wider"
                  >
                    {node.type}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Legend */}
        <div className="absolute bottom-4 left-4 bg-slate-800/90 border border-slate-700 rounded-xl px-4 py-3 backdrop-blur-sm">
          <p className="text-xs text-slate-500 mb-2 font-medium">Node Types</p>
          <div className="flex gap-4">
            {[
              { type: 'Year', color: '#10b981' },
              { type: 'Module', color: '#06b6d4' },
              { type: 'Category', color: '#8b5cf6' },
              { type: 'Topic', color: '#f59e0b' },
            ].map(item => (
              <div key={item.type} className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-xs text-slate-400">{item.type}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Selected Node Panel */}
      {selectedNode && (
        <div className="absolute top-16 right-4 w-72 bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-10">
          <div className="px-4 py-3 border-b border-slate-700 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-white">{selectedNode.label}</h4>
            <div className="flex gap-1">
              <button
                onClick={() => {
                  setEditingNode(selectedNode);
                  setEditLabel(selectedNode.label);
                }}
                className="p-1 text-slate-400 hover:text-white rounded transition"
              >
                <Edit3 size={14} />
              </button>
              <button onClick={() => setSelectedNode(null)} className="p-1 text-slate-400 hover:text-white rounded transition">
                <X size={14} />
              </button>
            </div>
          </div>
          
          <div className="px-4 py-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Type</span>
              <span className="text-slate-300 capitalize">{selectedNode.type}</span>
            </div>
            
            {selectedNode.topicId && (
              <>
                <button
                  onClick={() => {
                    store.setCurrentLesson(selectedNode.topicId!);
                    store.setView('lesson');
                  }}
                  className="w-full text-left px-3 py-2 bg-emerald-500/10 text-emerald-400 rounded-lg text-xs font-medium hover:bg-emerald-500/20 transition"
                >
                  Open Lesson →
                </button>
                
                {getLesson(selectedNode)?.chatHistory && getLesson(selectedNode)!.chatHistory.length > 0 && (
                  <button
                    onClick={() => setShowChatHistory(!showChatHistory)}
                    className="w-full text-left px-3 py-2 bg-slate-700/50 text-slate-300 rounded-lg text-xs font-medium hover:bg-slate-700 transition flex items-center gap-2"
                  >
                    <MessageSquare size={12} />
                    Chat History ({getLesson(selectedNode)!.chatHistory.length})
                  </button>
                )}
              </>
            )}
          </div>

          {/* Chat History */}
          {showChatHistory && selectedNode.topicId && (
            <div className="border-t border-slate-700 px-4 py-3 max-h-60 overflow-y-auto">
              {getLesson(selectedNode)?.chatHistory.map(msg => (
                <div key={msg.id} className="mb-2">
                  <p className="text-xs font-medium text-slate-500">{msg.role === 'user' ? 'You' : 'MedMentor'}</p>
                  <p className="text-xs text-slate-300">{msg.content.substring(0, 100)}...</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Edit Modal */}
      {editingNode && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-20">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 w-80">
            <h4 className="text-sm font-semibold text-white mb-3">Edit Node</h4>
            <input
              type="text"
              value={editLabel}
              onChange={e => setEditLabel(e.target.value)}
              className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white mb-3"
              autoFocus
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setEditingNode(null)}
                className="px-4 py-1.5 text-sm text-slate-400 hover:text-white transition"
              >
                Cancel
              </button>
              <button
                onClick={handleEditSave}
                className="px-4 py-1.5 text-sm bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
