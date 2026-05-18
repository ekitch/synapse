import { useState } from 'react'
import NotebookMode from './components/NotebookMode.jsx'
import AgentMode from './components/AgentMode.jsx'
import { SEED_NOTES } from './data/seedNotes.js'

const MODES = ['Notebook', 'Agent']

export default function App() {
  const [mode, setMode] = useState('Notebook')
  const [notes, setNotes] = useState(SEED_NOTES)

  const addNote = (text) => {
    const note = {
      id: Date.now(),
      text,
      timestamp: new Date(),
      tags: extractTags(text),
    }
    setNotes(prev => [note, ...prev])

    // Embed and store in backend (fire and forget)
    fetch('http://localhost:3001/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(note),
    }).catch(err => console.warn('Backend unavailable:', err.message))

    return note
  }

  return (
    <div style={styles.root}>
      {/* Top bar */}
      <header style={styles.header}>
        <div style={styles.headerLeft}>
          <span style={styles.logo}>synapse</span>
          <span style={styles.logoDot}>·</span>
          <span style={styles.logoSub}>AI Notebook</span>
        </div>

        <nav style={styles.nav}>
          {MODES.map(m => (
            <button
              key={m}
              onClick={() => setMode(m)}
              style={{
                ...styles.navBtn,
                ...(mode === m ? styles.navBtnActive : {}),
              }}
            >
              {m === 'Notebook' && <NoteIcon active={mode === m} />}
              {m === 'Agent' && <AgentIcon active={mode === m} />}
              {m}
            </button>
          ))}
        </nav>

        <div style={styles.headerRight}>
          <span style={styles.noteCount}>{notes.length} notes</span>
        </div>
      </header>

      {/* Main content */}
      <main style={styles.main}>
        {mode === 'Notebook' && (
          <NotebookMode notes={notes} onAddNote={addNote} />
        )}
        {mode === 'Agent' && (
          <AgentMode notes={notes} onAddNote={addNote} />
        )}
      </main>
    </div>
  )
}

function extractTags(text) {
  const words = text.toLowerCase().split(/\s+/)
  const stopwords = new Set(['the','a','an','is','in','on','at','to','of','and','or','but','for','with','this','that','it','as','be','by','we','i'])
  return words.filter(w => w.length > 4 && !stopwords.has(w)).slice(0, 5)
}

function NoteIcon({ active }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={active ? '#7c6af7' : '#666'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6 }}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/>
      <line x1="16" y1="17" x2="8" y2="17"/>
    </svg>
  )
}

function AgentIcon({ active }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={active ? '#7c6af7' : '#666'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6 }}>
      <path d="M12 2a10 10 0 1 0 10 10"/>
      <path d="M12 6v6l4 2"/>
      <path d="M22 2l-5 5"/>
      <path d="M17 2h5v5"/>
    </svg>
  )
}

const styles = {
  root: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    background: 'var(--bg)',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 24px',
    height: 52,
    borderBottom: '1px solid var(--border-subtle)',
    background: 'var(--bg)',
    flexShrink: 0,
    zIndex: 10,
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    width: 200,
  },
  logo: {
    fontSize: 15,
    fontWeight: 600,
    color: 'var(--accent)',
    letterSpacing: '-0.3px',
  },
  logoDot: {
    color: 'var(--text-tertiary)',
  },
  logoSub: {
    fontSize: 13,
    color: 'var(--text-tertiary)',
    fontWeight: 400,
  },
  nav: {
    display: 'flex',
    gap: 4,
    background: 'var(--surface)',
    padding: '4px',
    borderRadius: 'var(--radius)',
    border: '1px solid var(--border-subtle)',
  },
  navBtn: {
    display: 'flex',
    alignItems: 'center',
    padding: '5px 14px',
    borderRadius: 'var(--radius-sm)',
    border: 'none',
    background: 'transparent',
    color: 'var(--text-secondary)',
    fontSize: 13,
    fontWeight: 500,
    transition: 'all 0.15s ease',
    cursor: 'pointer',
  },
  navBtnActive: {
    background: 'var(--surface-3)',
    color: 'var(--text-primary)',
    boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
  },
  headerRight: {
    width: 200,
    display: 'flex',
    justifyContent: 'flex-end',
  },
  noteCount: {
    fontSize: 12,
    color: 'var(--text-tertiary)',
    fontFamily: 'var(--font-mono)',
  },
  main: {
    flex: 1,
    overflow: 'hidden',
    display: 'flex',
  },
}
