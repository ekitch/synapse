import { useState, useEffect, useRef, useCallback } from 'react'

async function getRelatedNotes(query) {
  if (!query || query.trim().length < 8) return []
  try {
    const res = await fetch('http://localhost:3001/api/relate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, limit: 4 }),
    })
    if (!res.ok) return []
    return await res.json()
  } catch {
    return []
  }
}

function timeAgo(date) {
  const diff = Date.now() - new Date(date).getTime()
  const mins = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  if (days > 0) return `${days}d ago`
  if (hours > 0) return `${hours}h ago`
  if (mins > 0) return `${mins}m ago`
  return 'just now'
}

export default function NotebookMode({ notes, onAddNote }) {
  const [draft, setDraft] = useState('')
  const [related, setRelated] = useState([])
  const [highlightedNote, setHighlightedNote] = useState(null)
  const [justAdded, setJustAdded] = useState(null)
  const textareaRef = useRef(null)
  const debounceRef = useRef(null)

  // Auto-focus on mount
  useEffect(() => {
    textareaRef.current?.focus()
  }, [])

  // Debounced related note surfacing (semantic via backend)
  useEffect(() => {
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      const found = await getRelatedNotes(draft)
      setRelated(found)
    }, 500)
    return () => clearTimeout(debounceRef.current)
  }, [draft])

  const handleSubmit = useCallback(() => {
    if (!draft.trim()) return
    const note = onAddNote(draft.trim())
    setJustAdded(note.id)
    setDraft('')
    setRelated([])
    setTimeout(() => setJustAdded(null), 1500)
    textareaRef.current?.focus()
  }, [draft, onAddNote])

  const handleKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div style={styles.root}>
      {/* Left panel: editor + note history */}
      <div style={styles.leftPanel}>
        {/* Input area */}
        <div style={styles.inputCard}>
          <div style={styles.inputHeader}>
            <span style={styles.inputLabel}>New thought</span>
            <span style={styles.inputHint}>⌘↵ to save</span>
          </div>
          <textarea
            ref={textareaRef}
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="What are you thinking about..."
            style={styles.textarea}
            rows={4}
          />
          <div style={styles.inputFooter}>
            <span style={styles.charCount}>{draft.length} chars</span>
            <button
              onClick={handleSubmit}
              disabled={!draft.trim()}
              style={{
                ...styles.saveBtn,
                ...(draft.trim() ? styles.saveBtnActive : {}),
              }}
            >
              Save note
            </button>
          </div>
        </div>

        {/* Note history */}
        <div style={styles.noteList}>
          <div style={styles.sectionLabel}>Your notes</div>
          <div style={styles.noteScroll}>
            {notes.map(note => (
              <div
                key={note.id}
                style={{
                  ...styles.noteCard,
                  ...(highlightedNote === note.id ? styles.noteCardHighlighted : {}),
                  ...(justAdded === note.id ? styles.noteCardNew : {}),
                }}
                onMouseEnter={() => setHighlightedNote(note.id)}
                onMouseLeave={() => setHighlightedNote(null)}
              >
                <p style={styles.noteText}>{note.text}</p>
                <div style={styles.noteMeta}>
                  <span style={styles.noteTime}>{timeAgo(note.timestamp)}</span>
                  <div style={styles.noteTags}>
                    {note.tags.slice(0, 3).map(tag => (
                      <span key={tag} style={styles.tag}>{tag}</span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Divider */}
      <div style={styles.divider} />

      {/* Right panel: related notes */}
      <div style={styles.rightPanel}>
        <div style={styles.relatedHeader}>
          <div style={styles.sectionLabel}>
            <span style={{
              ...styles.relatedDot,
              background: related.length > 0 ? 'var(--green)' : 'var(--text-tertiary)',
              boxShadow: related.length > 0 ? '0 0 6px var(--green)' : 'none',
            }} />
            Related thoughts
          </div>
          {related.length > 0 && (
            <span style={styles.relatedCount}>{related.length} found</span>
          )}
        </div>

        <div style={styles.relatedScroll}>
          {related.length === 0 && (
            <div style={styles.emptyState}>
              <EmptyIcon />
              <p style={styles.emptyText}>
                {draft.length < 8
                  ? 'Start writing to surface related notes'
                  : 'No related notes found yet'}
              </p>
            </div>
          )}

          {related.map((note, i) => (
            <div
              key={note.id}
              style={{
                ...styles.relatedCard,
                animationDelay: `${i * 60}ms`,
              }}
              className="related-card-enter"
            >
              <div style={styles.relatedCardHeader}>
                <span style={styles.relatedTime}>{timeAgo(note.timestamp)}</span>
                <span style={styles.relatedMatch}>↗ related</span>
              </div>
              <p style={styles.relatedText}>{note.text}</p>
              <div style={styles.noteTags}>
                {note.tags.slice(0, 3).map(tag => (
                  <span key={tag} style={styles.tag}>{tag}</span>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* AI prompt area */}
        {related.length > 0 && (
          <div style={styles.aiPrompt}>
            <div style={styles.aiPromptIcon}>✦</div>
            <p style={styles.aiPromptText}>
              These notes seem connected. Consider how they might inform or contradict each other.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

function EmptyIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 12, opacity: 0.5 }}>
      <circle cx="11" cy="11" r="8"/>
      <line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  )
}

const styles = {
  root: {
    display: 'flex',
    flex: 1,
    overflow: 'hidden',
    height: '100%',
  },
  leftPanel: {
    width: '55%',
    display: 'flex',
    flexDirection: 'column',
    padding: '20px',
    gap: 16,
    overflow: 'hidden',
  },
  rightPanel: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    padding: '20px',
    overflow: 'hidden',
  },
  divider: {
    width: 1,
    background: 'var(--border-subtle)',
    flexShrink: 0,
  },

  // Input card
  inputCard: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
    padding: '16px',
    flexShrink: 0,
  },
  inputHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: 600,
    color: 'var(--text-tertiary)',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
  },
  inputHint: {
    fontSize: 11,
    color: 'var(--text-tertiary)',
    fontFamily: 'var(--font-mono)',
  },
  textarea: {
    width: '100%',
    background: 'transparent',
    border: 'none',
    outline: 'none',
    color: 'var(--text-primary)',
    fontSize: 15,
    lineHeight: 1.65,
    resize: 'none',
    letterSpacing: '-0.1px',
  },
  inputFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTop: '1px solid var(--border-subtle)',
  },
  charCount: {
    fontSize: 11,
    color: 'var(--text-tertiary)',
    fontFamily: 'var(--font-mono)',
  },
  saveBtn: {
    padding: '5px 14px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border)',
    background: 'transparent',
    color: 'var(--text-tertiary)',
    fontSize: 12,
    fontWeight: 500,
    transition: 'all 0.15s ease',
    cursor: 'not-allowed',
  },
  saveBtnActive: {
    background: 'var(--accent)',
    borderColor: 'var(--accent)',
    color: '#fff',
    cursor: 'pointer',
    boxShadow: '0 0 12px rgba(124, 106, 247, 0.3)',
  },

  // Note list
  noteList: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  sectionLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    fontSize: 11,
    fontWeight: 600,
    color: 'var(--text-tertiary)',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    marginBottom: 10,
  },
  noteScroll: {
    flex: 1,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  noteCard: {
    background: 'var(--surface)',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius)',
    padding: '12px 14px',
    transition: 'all 0.15s ease',
    cursor: 'default',
  },
  noteCardHighlighted: {
    borderColor: 'var(--border)',
    background: 'var(--surface-2)',
  },
  noteCardNew: {
    borderColor: 'var(--accent-border)',
    background: 'var(--accent-dim)',
  },
  noteText: {
    fontSize: 13.5,
    lineHeight: 1.6,
    color: 'var(--text-primary)',
    marginBottom: 8,
  },
  noteMeta: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  noteTime: {
    fontSize: 11,
    color: 'var(--text-tertiary)',
    fontFamily: 'var(--font-mono)',
  },
  noteTags: {
    display: 'flex',
    gap: 4,
    flexWrap: 'wrap',
  },
  tag: {
    fontSize: 10,
    color: 'var(--text-tertiary)',
    background: 'var(--surface-3)',
    padding: '1px 6px',
    borderRadius: '999px',
    fontFamily: 'var(--font-mono)',
  },

  // Related panel
  relatedHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  relatedDot: {
    width: 7,
    height: 7,
    borderRadius: '50%',
    display: 'inline-block',
    transition: 'all 0.3s ease',
  },
  relatedCount: {
    fontSize: 11,
    color: 'var(--text-tertiary)',
    fontFamily: 'var(--font-mono)',
  },
  relatedScroll: {
    flex: 1,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  relatedCard: {
    background: 'var(--surface)',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius)',
    padding: '12px 14px',
    borderLeft: '2px solid var(--accent-border)',
    transition: 'all 0.2s ease',
  },
  relatedCardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  relatedTime: {
    fontSize: 11,
    color: 'var(--text-tertiary)',
    fontFamily: 'var(--font-mono)',
  },
  relatedMatch: {
    fontSize: 11,
    color: 'var(--accent)',
    fontWeight: 500,
  },
  relatedText: {
    fontSize: 13,
    lineHeight: 1.6,
    color: 'var(--text-secondary)',
    marginBottom: 8,
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingTop: 60,
  },
  emptyText: {
    fontSize: 13,
    color: 'var(--text-tertiary)',
    textAlign: 'center',
    maxWidth: 200,
    lineHeight: 1.5,
  },

  // AI prompt
  aiPrompt: {
    display: 'flex',
    gap: 10,
    alignItems: 'flex-start',
    marginTop: 12,
    padding: '12px',
    background: 'var(--accent-dim)',
    border: '1px solid var(--accent-border)',
    borderRadius: 'var(--radius)',
  },
  aiPromptIcon: {
    color: 'var(--accent)',
    fontSize: 14,
    flexShrink: 0,
    marginTop: 1,
  },
  aiPromptText: {
    fontSize: 12.5,
    color: 'var(--text-secondary)',
    lineHeight: 1.55,
    fontStyle: 'italic',
  },
}
