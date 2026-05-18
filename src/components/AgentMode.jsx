import { useState, useEffect, useRef } from 'react'
import { parseTodos } from '../data/seedNotes.js'

async function semanticLookup(query) {
  try {
    const res = await fetch('http://localhost:3001/api/relate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, limit: 8 }),
    })
    if (!res.ok) return []
    return await res.json()
  } catch {
    return []
  }
}

const URGENCY_CONFIG = {
  overdue:  { color: '#f87171', bg: 'rgba(248,113,113,0.1)',  border: 'rgba(248,113,113,0.25)', label: 'Overdue',    dot: '#f87171' },
  today:    { color: '#fb923c', bg: 'rgba(251,146,60,0.1)',   border: 'rgba(251,146,60,0.25)',  label: 'Today',      dot: '#fb923c' },
  tomorrow: { color: '#fbbf24', bg: 'rgba(251,191,36,0.1)',   border: 'rgba(251,191,36,0.25)',  label: 'Tomorrow',   dot: '#fbbf24' },
  soon:     { color: '#a3e635', bg: 'rgba(163,230,53,0.08)',  border: 'rgba(163,230,53,0.2)',   label: 'Soon',       dot: '#a3e635' },
  thisweek: { color: '#7c6af7', bg: 'rgba(124,106,247,0.08)', border: 'rgba(124,106,247,0.2)',  label: 'This week',  dot: '#7c6af7' },
  later:    { color: '#555',    bg: 'transparent',            border: 'var(--border-subtle)',   label: 'Later',      dot: '#555'    },
}

const SUGGESTED_QUERIES = [
  'transformer attention', 'interface design', 'embedding search',
  'human memory', 'socratic questions', 'Memex history',
]

function timeAgo(date) {
  const diff = Date.now() - new Date(date).getTime()
  const days = Math.floor(diff / 86400000)
  const hours = Math.floor(diff / 3600000)
  const mins = Math.floor(diff / 60000)
  if (days > 0) return `${days}d ago`
  if (hours > 0) return `${hours}h ago`
  if (mins > 0) return `${mins}m ago`
  return 'just now'
}

export default function AgentMode({ notes }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [hasSearched, setHasSearched] = useState(false)
  const [todos, setTodos] = useState([])
  const [expandedTodo, setExpandedTodo] = useState(null)
  const inputRef = useRef(null)
  const debounceRef = useRef(null)

  // Parse todos from notes on mount + when notes change
  useEffect(() => {
    setTodos(parseTodos(notes))
  }, [notes])

  // Debounced semantic search via backend
  useEffect(() => {
    clearTimeout(debounceRef.current)
    if (!query.trim()) {
      setResults([])
      setHasSearched(false)
      return
    }
    debounceRef.current = setTimeout(async () => {
      const scored = await semanticLookup(query)
      setResults(scored)
      setHasSearched(true)
    }, 500)
    return () => clearTimeout(debounceRef.current)
  }, [query])

  const handleSuggest = (q) => {
    setQuery(q)
    inputRef.current?.focus()
  }

  const toggleDone = (id) => {
    setTodos(prev => prev.map(t => t.id === id ? { ...t, done: !t.done } : t))
  }

  // Count urgent items for the badge
  const urgentCount = todos.filter(t =>
    !t.done && ['overdue','today','tomorrow'].includes(t.urgency)
  ).length

  return (
    <div style={styles.root}>
      {/* ── Left: Lookup ── */}
      <div style={styles.leftPanel}>

        {/* Urgent banner — auto-surfaces when tab opens */}
        {urgentCount > 0 && (
          <div style={styles.urgentBanner}>
            <span style={styles.urgentBannerIcon}>⚡</span>
            <span style={styles.urgentBannerText}>
              {urgentCount} item{urgentCount > 1 ? 's' : ''} need your attention today
            </span>
            <span style={styles.urgentBannerSub}>→ see to-do panel</span>
          </div>
        )}

        {/* Search bar */}
        <div style={styles.searchWrap}>
          <SearchIcon />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Ask anything about your notes…"
            style={styles.searchInput}
            autoFocus
          />
          {query && (
            <button onClick={() => setQuery('')} style={styles.clearBtn}>✕</button>
          )}
        </div>

        {/* Results area */}
        <div style={styles.resultsArea}>

          {/* Empty state */}
          {!hasSearched && (
            <div style={styles.emptyState}>
              <p style={styles.emptyTitle}>Look up anything in your notes</p>
              <p style={styles.emptySubtitle}>Try one of these</p>
              <div style={styles.suggestions}>
                {SUGGESTED_QUERIES.map(q => (
                  <button key={q} onClick={() => handleSuggest(q)} style={styles.suggestionChip}>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* No results */}
          {hasSearched && results.length === 0 && (
            <div style={styles.emptyState}>
              <p style={styles.emptyTitle}>No notes match "{query}"</p>
              <p style={styles.emptySubtitle}>Try different keywords, or add a note in Notebook mode</p>
            </div>
          )}

          {/* Results */}
          {hasSearched && results.length > 0 && (
            <>
              <div style={styles.resultsHeader}>
                <span style={styles.resultsLabel}>
                  {results.length} result{results.length !== 1 ? 's' : ''} for
                </span>
                <span style={styles.resultsQuery}>"{query}"</span>
              </div>
              <div style={styles.resultsList}>
                {results.map((result, i) => (
                  <div key={result.id} style={{
                    ...styles.resultCard,
                    animationDelay: `${i * 50}ms`,
                  }} className="related-card-enter">
                    <div style={styles.resultCardTop}>
                      <span style={styles.resultTime}>{timeAgo(result.timestamp)}</span>
                      <RelevanceBar score={result.score} />
                    </div>
                    <p style={styles.resultText}>{highlightQuery(result.text, query)}</p>
                    <div style={styles.resultTags}>
                      {(result.tags || []).slice(0, 4).map(tag => (
                        <span
                          key={tag}
                          onClick={() => setQuery(tag)}
                          style={{
                            ...styles.tag,
                            ...(query.toLowerCase().includes(tag) ? styles.tagActive : {}),
                          }}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Divider */}
      <div style={styles.divider} />

      {/* ── Right: Smart To-Do ── */}
      <div style={styles.rightPanel}>
        <div style={styles.todoHeader}>
          <span style={styles.sectionLabel}>Smart To-Do</span>
          {urgentCount > 0 && (
            <span style={styles.urgentBadge}>{urgentCount} urgent</span>
          )}
        </div>
        <p style={styles.todoSubtitle}>Auto-extracted from your notes</p>

        <div style={styles.todoScroll}>
          {todos.length === 0 && (
            <p style={styles.emptySubtitle}>
              No deadlines detected yet. Add time-sensitive notes in Notebook mode.
            </p>
          )}
          {todos.map(todo => {
            const cfg = URGENCY_CONFIG[todo.urgency]
            const isExpanded = expandedTodo === todo.id
            return (
              <div
                key={todo.id}
                style={{
                  ...styles.todoCard,
                  background: cfg.bg,
                  borderColor: cfg.border,
                  opacity: todo.done ? 0.45 : 1,
                }}
              >
                <div style={styles.todoCardRow}>
                  {/* Checkbox */}
                  <button
                    onClick={() => toggleDone(todo.id)}
                    style={{
                      ...styles.todoCheck,
                      borderColor: todo.done ? cfg.color : cfg.dot,
                      background: todo.done ? cfg.color : 'transparent',
                    }}
                  >
                    {todo.done && <CheckIcon />}
                  </button>

                  {/* Content */}
                  <div style={styles.todoContent} onClick={() => setExpandedTodo(isExpanded ? null : todo.id)}>
                    <p style={{
                      ...styles.todoLabel,
                      textDecoration: todo.done ? 'line-through' : 'none',
                      color: todo.done ? 'var(--text-tertiary)' : 'var(--text-primary)',
                    }}>
                      {todo.label}
                    </p>
                    {isExpanded && (
                      <p style={styles.todoFull}>{todo.fullText}</p>
                    )}
                  </div>

                  {/* Due badge */}
                  <span style={{ ...styles.dueBadge, color: cfg.color }}>
                    <span style={{ ...styles.dueDot, background: cfg.dot }} />
                    {todo.dueLabel}
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        <div style={styles.todoFooter}>
          <span style={styles.todoFooterText}>
            {todos.filter(t => t.done).length}/{todos.length} complete
          </span>
          <div style={styles.todoProgress}>
            <div style={{
              ...styles.todoProgressFill,
              width: `${todos.length ? (todos.filter(t=>t.done).length / todos.length) * 100 : 0}%`
            }} />
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function highlightQuery(text, query) {
  if (!query) return text
  const words = query.toLowerCase().split(/\s+/).filter(w => w.length > 2)
  if (!words.length) return text

  const regex = new RegExp(`(${words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')
  const parts = text.split(regex)
  return parts.map((part, i) =>
    regex.test(part)
      ? <mark key={i} style={styles.highlight}>{part}</mark>
      : part
  )
}

function RelevanceBar({ score }) {
  const pct = Math.min(100, score * 12)
  return (
    <div style={styles.relevanceWrap} title={`Relevance: ${score}`}>
      <div style={{ ...styles.relevanceBar, width: `${pct}%` }} />
    </div>
  )
}

function SearchIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = {
  root: {
    display: 'flex',
    flex: 1,
    overflow: 'hidden',
    height: '100%',
  },
  leftPanel: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    padding: '20px',
    gap: 14,
    overflow: 'hidden',
    minWidth: 0,
  },
  rightPanel: {
    width: 320,
    flexShrink: 0,
    display: 'flex',
    flexDirection: 'column',
    padding: '20px',
    gap: 6,
    overflow: 'hidden',
    borderLeft: '1px solid var(--border-subtle)',
  },
  divider: {
    display: 'none', // border handled by rightPanel
  },

  // Urgent banner
  urgentBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '9px 14px',
    background: 'rgba(251,146,60,0.08)',
    border: '1px solid rgba(251,146,60,0.25)',
    borderRadius: 'var(--radius)',
    flexShrink: 0,
  },
  urgentBannerIcon: { fontSize: 13 },
  urgentBannerText: {
    fontSize: 13,
    color: '#fb923c',
    fontWeight: 500,
    flex: 1,
  },
  urgentBannerSub: {
    fontSize: 11,
    color: 'var(--text-tertiary)',
    fontStyle: 'italic',
  },

  // Search bar
  searchWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
    padding: '10px 14px',
    flexShrink: 0,
    transition: 'border-color 0.15s',
  },
  searchInput: {
    flex: 1,
    background: 'transparent',
    border: 'none',
    outline: 'none',
    color: 'var(--text-primary)',
    fontSize: 15,
    fontFamily: 'var(--font-sans)',
  },
  clearBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-tertiary)',
    fontSize: 12,
    cursor: 'pointer',
    padding: '2px 4px',
    lineHeight: 1,
  },

  // Results
  resultsArea: {
    flex: 1,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
  },
  resultsHeader: {
    display: 'flex',
    gap: 6,
    alignItems: 'baseline',
    marginBottom: 12,
    flexShrink: 0,
  },
  resultsLabel: {
    fontSize: 12,
    color: 'var(--text-tertiary)',
  },
  resultsQuery: {
    fontSize: 12,
    color: 'var(--text-secondary)',
    fontStyle: 'italic',
  },
  resultsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  resultCard: {
    background: 'var(--surface)',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius)',
    padding: '12px 14px',
    transition: 'border-color 0.15s',
    cursor: 'default',
  },
  resultCardTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 7,
  },
  resultTime: {
    fontSize: 11,
    color: 'var(--text-tertiary)',
    fontFamily: 'var(--font-mono)',
  },
  resultText: {
    fontSize: 13.5,
    lineHeight: 1.65,
    color: 'var(--text-primary)',
    marginBottom: 8,
  },
  resultTags: {
    display: 'flex',
    gap: 4,
    flexWrap: 'wrap',
  },
  tag: {
    fontSize: 10,
    color: 'var(--text-tertiary)',
    background: 'var(--surface-3)',
    padding: '1px 6px',
    borderRadius: 999,
    fontFamily: 'var(--font-mono)',
    cursor: 'pointer',
    transition: 'all 0.1s',
  },
  tagActive: {
    background: 'var(--accent-dim)',
    color: 'var(--accent)',
  },
  highlight: {
    background: 'rgba(251,191,36,0.2)',
    color: '#fbbf24',
    borderRadius: 2,
    padding: '0 1px',
  },
  relevanceWrap: {
    width: 48,
    height: 3,
    background: 'var(--surface-3)',
    borderRadius: 999,
    overflow: 'hidden',
  },
  relevanceBar: {
    height: '100%',
    background: 'var(--accent)',
    borderRadius: 999,
    transition: 'width 0.3s ease',
  },

  // Empty state
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingTop: 48,
    textAlign: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: 500,
    color: 'var(--text-secondary)',
  },
  emptySubtitle: {
    fontSize: 12,
    color: 'var(--text-tertiary)',
    lineHeight: 1.5,
    maxWidth: 280,
  },
  suggestions: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'center',
    marginTop: 8,
  },
  suggestionChip: {
    padding: '5px 12px',
    borderRadius: 999,
    border: '1px solid var(--border)',
    background: 'var(--surface)',
    color: 'var(--text-secondary)',
    fontSize: 12,
    cursor: 'pointer',
    transition: 'all 0.15s',
    fontFamily: 'var(--font-sans)',
  },

  // Smart Todo
  todoHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexShrink: 0,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: 600,
    color: 'var(--text-tertiary)',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
  },
  urgentBadge: {
    fontSize: 10,
    fontWeight: 600,
    color: '#fb923c',
    background: 'rgba(251,146,60,0.12)',
    border: '1px solid rgba(251,146,60,0.25)',
    padding: '2px 7px',
    borderRadius: 999,
    fontFamily: 'var(--font-mono)',
  },
  todoSubtitle: {
    fontSize: 11,
    color: 'var(--text-tertiary)',
    marginBottom: 6,
    flexShrink: 0,
  },
  todoScroll: {
    flex: 1,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  todoCard: {
    borderRadius: 'var(--radius)',
    border: '1px solid',
    padding: '10px 11px',
    transition: 'opacity 0.2s',
  },
  todoCardRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 9,
  },
  todoCheck: {
    width: 17,
    height: 17,
    borderRadius: 4,
    border: '1.5px solid',
    flexShrink: 0,
    marginTop: 2,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all 0.15s',
    background: 'transparent',
  },
  todoContent: {
    flex: 1,
    cursor: 'pointer',
    minWidth: 0,
  },
  todoLabel: {
    fontSize: 12.5,
    lineHeight: 1.5,
    transition: 'all 0.15s',
  },
  todoFull: {
    fontSize: 11.5,
    color: 'var(--text-tertiary)',
    lineHeight: 1.55,
    marginTop: 6,
    borderTop: '1px solid var(--border-subtle)',
    paddingTop: 6,
  },
  dueBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    fontSize: 10,
    fontFamily: 'var(--font-mono)',
    fontWeight: 600,
    flexShrink: 0,
    marginTop: 2,
  },
  dueDot: {
    width: 5,
    height: 5,
    borderRadius: '50%',
    flexShrink: 0,
  },

  // Footer progress
  todoFooter: {
    flexShrink: 0,
    paddingTop: 10,
    borderTop: '1px solid var(--border-subtle)',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  todoFooterText: {
    fontSize: 11,
    color: 'var(--text-tertiary)',
    fontFamily: 'var(--font-mono)',
  },
  todoProgress: {
    height: 3,
    background: 'var(--surface-3)',
    borderRadius: 999,
    overflow: 'hidden',
  },
  todoProgressFill: {
    height: '100%',
    background: 'var(--accent)',
    borderRadius: 999,
    transition: 'width 0.4s ease',
  },
}
