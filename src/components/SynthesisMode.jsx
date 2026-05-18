import { useState } from 'react'
import { MOCK_SYNTHESIS } from '../data/seedNotes.js'

function timeAgo(date) {
  const diff = Date.now() - new Date(date).getTime()
  const days = Math.floor(diff / 86400000)
  const hours = Math.floor(diff / 3600000)
  if (days > 0) return `${days}d ago`
  if (hours > 0) return `${hours}h ago`
  return 'just now'
}

export default function SynthesisMode({ notes }) {
  const [selected, setSelected] = useState(new Set(notes.slice(0, 5).map(n => n.id)))
  const [hoveredSentence, setHoveredSentence] = useState(null)
  const [synthesized, setSynthesized] = useState(true) // start with synthesis shown for demo
  const [isSynthesizing, setIsSynthesizing] = useState(false)

  const toggleNote = (id) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
    setSynthesized(false)
  }

  const handleSynthesize = () => {
    if (selected.size < 2) return
    setIsSynthesizing(true)
    setSynthesized(false)
    setTimeout(() => {
      setIsSynthesizing(false)
      setSynthesized(true)
    }, 1400)
  }

  // Filter synthesis sentences to only show those whose source note is selected
  const visibleSentences = MOCK_SYNTHESIS.sentences.filter(s =>
    selected.has(s.sourceNoteId)
  )

  const highlightedNoteId = hoveredSentence !== null
    ? visibleSentences[hoveredSentence]?.sourceNoteId
    : null

  return (
    <div style={styles.root}>
      {/* Left: note selector */}
      <div style={styles.leftPanel}>
        <div style={styles.panelHeader}>
          <span style={styles.sectionLabel}>Source notes</span>
          <span style={styles.selectedCount}>{selected.size} selected</span>
        </div>

        <div style={styles.noteScroll}>
          {notes.map(note => {
            const isSelected = selected.has(note.id)
            const isHighlighted = highlightedNoteId === note.id
            return (
              <div
                key={note.id}
                onClick={() => toggleNote(note.id)}
                style={{
                  ...styles.noteCard,
                  ...(isSelected ? styles.noteCardSelected : styles.noteCardUnselected),
                  ...(isHighlighted ? styles.noteCardHighlighted : {}),
                }}
              >
                <div style={styles.noteCardTop}>
                  <div style={{
                    ...styles.checkbox,
                    ...(isSelected ? styles.checkboxChecked : {}),
                  }}>
                    {isSelected && <CheckIcon />}
                  </div>
                  <span style={styles.noteTime}>{timeAgo(note.timestamp)}</span>
                </div>
                <p style={{
                  ...styles.noteText,
                  color: isSelected ? 'var(--text-primary)' : 'var(--text-tertiary)',
                }}>
                  {note.text}
                </p>
                {isHighlighted && (
                  <div style={styles.sourceIndicator}>
                    ↗ referenced in synthesis
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <button
          onClick={handleSynthesize}
          disabled={selected.size < 2 || isSynthesizing}
          style={{
            ...styles.synthesizeBtn,
            ...(selected.size >= 2 && !isSynthesizing ? styles.synthesizeBtnActive : {}),
          }}
        >
          {isSynthesizing ? (
            <span style={styles.synthesizingText}>
              <Spinner /> Synthesizing...
            </span>
          ) : (
            <>✦ Synthesize {selected.size} notes</>
          )}
        </button>
      </div>

      {/* Divider */}
      <div style={styles.divider} />

      {/* Right: synthesized document */}
      <div style={styles.rightPanel}>
        <div style={styles.panelHeader}>
          <span style={styles.sectionLabel}>Synthesis</span>
          {synthesized && (
            <span style={styles.provenanceHint}>hover sentences to trace sources</span>
          )}
        </div>

        <div style={styles.docScroll}>
          {!synthesized && !isSynthesizing && (
            <div style={styles.emptyState}>
              <SynthIcon />
              <p style={styles.emptyTitle}>Ready to synthesize</p>
              <p style={styles.emptyText}>
                Select notes on the left and click Synthesize to generate a coherent document with source tracing.
              </p>
            </div>
          )}

          {isSynthesizing && (
            <div style={styles.emptyState}>
              <div style={styles.synthesizingAnim}>
                <div style={styles.synthesizingDot} />
                <div style={{ ...styles.synthesizingDot, animationDelay: '0.2s' }} />
                <div style={{ ...styles.synthesizingDot, animationDelay: '0.4s' }} />
              </div>
              <p style={styles.emptyText}>Building synthesis from {selected.size} notes...</p>
            </div>
          )}

          {synthesized && !isSynthesizing && (
            <div style={styles.document}>
              <h1 style={styles.docTitle}>{MOCK_SYNTHESIS.title}</h1>
              <div style={styles.docMeta}>
                <span style={styles.docMetaText}>Generated from {selected.size} notes</span>
                <span style={styles.docMetaDot}>·</span>
                <span style={styles.docMetaText}>just now</span>
              </div>
              <div style={styles.docBody}>
                {visibleSentences.map((sentence, i) => (
                  <span
                    key={i}
                    onMouseEnter={() => setHoveredSentence(i)}
                    onMouseLeave={() => setHoveredSentence(null)}
                    style={{
                      ...styles.sentence,
                      ...(hoveredSentence === i ? styles.sentenceHovered : {}),
                    }}
                  >
                    {sentence.text}{' '}
                    {hoveredSentence === i && (
                      <span style={styles.sourceTag}>
                        ↗ source note
                      </span>
                    )}
                  </span>
                ))}
              </div>

              <div style={styles.docFooter}>
                <div style={styles.docFooterRow}>
                  <span style={styles.docFooterLabel}>Sources used</span>
                  <div style={styles.sourceList}>
                    {Array.from(new Set(visibleSentences.map(s => s.sourceNoteId))).map(id => {
                      const note = notes.find(n => n.id === id)
                      return note ? (
                        <div key={id} style={styles.sourceItem}>
                          <div style={styles.sourceDot} />
                          <span style={styles.sourceText}>{note.text.slice(0, 60)}…</span>
                        </div>
                      ) : null
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function CheckIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

function SynthIcon() {
  return (
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 16, opacity: 0.4 }}>
      <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
    </svg>
  )
}

function Spinner() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{ animation: 'spin 0.8s linear infinite', marginRight: 6 }}>
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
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
    width: '38%',
    display: 'flex',
    flexDirection: 'column',
    padding: '20px',
    gap: 12,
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
  panelHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
    flexShrink: 0,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: 600,
    color: 'var(--text-tertiary)',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
  },
  selectedCount: {
    fontSize: 11,
    color: 'var(--text-tertiary)',
    fontFamily: 'var(--font-mono)',
  },
  provenanceHint: {
    fontSize: 11,
    color: 'var(--accent)',
    fontStyle: 'italic',
  },
  noteScroll: {
    flex: 1,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  noteCard: {
    borderRadius: 'var(--radius)',
    padding: '10px 12px',
    cursor: 'pointer',
    border: '1px solid transparent',
    transition: 'all 0.15s ease',
  },
  noteCardSelected: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
  },
  noteCardUnselected: {
    background: 'transparent',
    border: '1px solid transparent',
    opacity: 0.5,
  },
  noteCardHighlighted: {
    borderColor: 'var(--accent-border)',
    background: 'var(--accent-dim)',
    opacity: 1,
  },
  noteCardTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  checkbox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    border: '1.5px solid var(--border)',
    background: 'transparent',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.15s ease',
  },
  checkboxChecked: {
    background: 'var(--accent)',
    borderColor: 'var(--accent)',
  },
  noteTime: {
    fontSize: 10,
    color: 'var(--text-tertiary)',
    fontFamily: 'var(--font-mono)',
  },
  noteText: {
    fontSize: 12.5,
    lineHeight: 1.55,
    transition: 'color 0.15s ease',
  },
  sourceIndicator: {
    marginTop: 6,
    fontSize: 11,
    color: 'var(--accent)',
    fontWeight: 500,
  },
  synthesizeBtn: {
    width: '100%',
    padding: '10px',
    borderRadius: 'var(--radius)',
    border: '1px solid var(--border)',
    background: 'var(--surface)',
    color: 'var(--text-tertiary)',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'not-allowed',
    transition: 'all 0.2s ease',
    flexShrink: 0,
  },
  synthesizeBtnActive: {
    background: 'var(--accent)',
    borderColor: 'var(--accent)',
    color: '#fff',
    cursor: 'pointer',
    boxShadow: '0 0 16px rgba(124, 106, 247, 0.35)',
  },
  synthesizingText: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Document
  docScroll: {
    flex: 1,
    overflowY: 'auto',
  },
  document: {
    maxWidth: 640,
  },
  docTitle: {
    fontSize: 22,
    fontWeight: 600,
    color: 'var(--text-primary)',
    letterSpacing: '-0.4px',
    marginBottom: 8,
    lineHeight: 1.3,
  },
  docMeta: {
    display: 'flex',
    gap: 8,
    alignItems: 'center',
    marginBottom: 24,
    paddingBottom: 16,
    borderBottom: '1px solid var(--border-subtle)',
  },
  docMetaText: {
    fontSize: 12,
    color: 'var(--text-tertiary)',
    fontFamily: 'var(--font-mono)',
  },
  docMetaDot: {
    color: 'var(--text-tertiary)',
    fontSize: 12,
  },
  docBody: {
    fontSize: 15,
    lineHeight: 1.8,
    color: 'var(--text-primary)',
    marginBottom: 32,
  },
  sentence: {
    cursor: 'default',
    borderRadius: 3,
    padding: '1px 0',
    transition: 'all 0.1s ease',
    position: 'relative',
  },
  sentenceHovered: {
    background: 'var(--accent-dim)',
    borderBottom: '1px solid var(--accent-border)',
  },
  sourceTag: {
    fontSize: 10,
    color: 'var(--accent)',
    fontWeight: 600,
    fontFamily: 'var(--font-mono)',
    marginLeft: 4,
    verticalAlign: 'middle',
  },

  // Footer
  docFooter: {
    borderTop: '1px solid var(--border-subtle)',
    paddingTop: 16,
  },
  docFooterRow: {},
  docFooterLabel: {
    fontSize: 11,
    fontWeight: 600,
    color: 'var(--text-tertiary)',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    display: 'block',
    marginBottom: 10,
  },
  sourceList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  sourceItem: {
    display: 'flex',
    gap: 8,
    alignItems: 'flex-start',
  },
  sourceDot: {
    width: 6,
    height: 6,
    borderRadius: '50%',
    background: 'var(--accent)',
    marginTop: 5,
    flexShrink: 0,
  },
  sourceText: {
    fontSize: 12,
    color: 'var(--text-tertiary)',
    lineHeight: 1.5,
  },

  // Empty / loading states
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    textAlign: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: 500,
    color: 'var(--text-secondary)',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 13,
    color: 'var(--text-tertiary)',
    maxWidth: 260,
    lineHeight: 1.6,
  },
  synthesizingAnim: {
    display: 'flex',
    gap: 6,
    marginBottom: 16,
  },
  synthesizingDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    background: 'var(--accent)',
    animation: 'pulse 1s ease-in-out infinite',
  },
}
