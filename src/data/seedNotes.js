// Today = May 17, 2026
export const SEED_NOTES = [
  // Time-sensitive notes (these feed Smart Todo)
  {
    id: 101,
    text: "Email Professor Lee about the CS 153 project direction change — need to confirm the new scope before the check-in. Due tomorrow May 18.",
    timestamp: new Date('2026-05-17T09:00:00'),
    tags: ['email', 'professor', 'project', 'confirm', 'scope'],
  },
  {
    id: 102,
    text: "Submit the one-page project proposal to the class portal by May 19. Should cover the core thesis, interface design, and technical approach.",
    timestamp: new Date('2026-05-17T10:30:00'),
    tags: ['submit', 'proposal', 'portal', 'thesis', 'design'],
  },
  {
    id: 103,
    text: "Check-in meeting with TA on May 20 at 3pm to review prototype progress. Need to have the notebook mode running and be able to demo it.",
    timestamp: new Date('2026-05-16T14:00:00'),
    tags: ['meeting', 'prototype', 'demo', 'review', 'progress'],
  },
  {
    id: 104,
    text: "Finish integrating Voyage AI embeddings for real semantic search before May 22. The keyword scorer is a placeholder — this is the real feature.",
    timestamp: new Date('2026-05-15T16:00:00'),
    tags: ['embeddings', 'semantic', 'voyage', 'integration', 'search'],
  },
  {
    id: 105,
    text: "Final project demo due May 28. Need to have notebook mode, agent mode, and a short recorded walkthrough ready.",
    timestamp: new Date('2026-05-14T11:00:00'),
    tags: ['demo', 'final', 'walkthrough', 'recorded', 'ready'],
  },

  // Conceptual notes (these feed the Lookup feature)
  {
    id: 1,
    text: "Attention mechanisms in transformers allow the model to weight the relevance of different input tokens dynamically. This is fundamentally different from RNNs which process sequentially.",
    timestamp: new Date('2026-05-12T10:00:00'),
    tags: ['attention', 'transformer', 'tokens', 'mechanisms', 'model'],
  },
  {
    id: 2,
    text: "The interface itself should be the intelligence — not a chatbot bolted onto a legacy UI. The medium shapes the message, and chat is an impoverished medium for structured thought.",
    timestamp: new Date('2026-05-13T09:00:00'),
    tags: ['interface', 'intelligence', 'chatbot', 'structured', 'medium'],
  },
  {
    id: 3,
    text: "Human memory is associative, not sequential. You don't remember by scrolling through a timeline — you remember by context and pattern. AI interfaces should work the same way.",
    timestamp: new Date('2026-05-14T08:00:00'),
    tags: ['memory', 'associative', 'context', 'pattern', 'interface'],
  },
  {
    id: 4,
    text: "Retrieval-Augmented Generation (RAG) grounds LLM outputs in real documents, reducing hallucination. The retrieval step is the bottleneck — embedding quality determines what gets surfaced.",
    timestamp: new Date('2026-05-14T15:00:00'),
    tags: ['retrieval', 'generation', 'embedding', 'hallucination', 'documents'],
  },
  {
    id: 5,
    text: "What if synthesis wasn't a separate action, but a continuous background process? The system is always building a coherent picture from your notes, surfacing it when relevant.",
    timestamp: new Date('2026-05-15T11:00:00'),
    tags: ['synthesis', 'continuous', 'background', 'coherent', 'surfacing'],
  },
  {
    id: 6,
    text: "Socratic questioning works because it forces you to articulate implicit assumptions. An AI that asks good questions is more valuable than one that gives good answers.",
    timestamp: new Date('2026-05-15T14:00:00'),
    tags: ['socratic', 'questions', 'assumptions', 'articulate', 'valuable'],
  },
  {
    id: 7,
    text: "Embeddings collapse high-dimensional semantic space into something searchable. Two sentences can be syntactically different but semantically close — cosine similarity captures this.",
    timestamp: new Date('2026-05-16T09:00:00'),
    tags: ['embeddings', 'semantic', 'similarity', 'cosine', 'dimensional'],
  },
  {
    id: 8,
    text: "The Memex, proposed by Vannevar Bush in 1945, imagined a device that stores all your books, records and communications and can be retrieved with speed and flexibility. We're still building it.",
    timestamp: new Date('2026-05-16T16:00:00'),
    tags: ['memex', 'vannevar', 'storage', 'retrieved', 'records'],
  },
]

// ─── Todo Parser ──────────────────────────────────────────────────────────────

const TODAY = new Date('2026-05-17T00:00:00')

function parseDeadlineDate(str) {
  const s = str.toLowerCase().trim()

  if (s === 'today') return new Date('2026-05-17')
  if (s === 'tomorrow') return new Date('2026-05-18')

  const dayMap = { sunday:0, monday:1, tuesday:2, wednesday:3, thursday:4, friday:5, saturday:6 }
  if (dayMap[s] !== undefined) {
    const todayIdx = TODAY.getDay()
    let diff = dayMap[s] - todayIdx
    if (diff <= 0) diff += 7
    const d = new Date(TODAY)
    d.setDate(d.getDate() + diff)
    return d
  }

  const monthMap = { january:0, february:1, march:2, april:3, may:4, june:5, july:6, august:7, september:8, october:9, november:10, december:11 }
  const m = s.match(/([a-z]+)\s+(\d{1,2})/)
  if (m && monthMap[m[1]] !== undefined) {
    return new Date(2026, monthMap[m[1]], parseInt(m[2]))
  }

  return null
}

function getUrgency(dueDate) {
  const diff = dueDate - TODAY
  const days = diff / (1000 * 60 * 60 * 24)
  if (days < 0) return 'overdue'
  if (days < 1) return 'today'
  if (days < 2) return 'tomorrow'
  if (days < 4) return 'soon'
  if (days < 8) return 'thisweek'
  return 'later'
}

function formatDue(dueDate) {
  const diff = dueDate - TODAY
  const days = Math.round(diff / (1000 * 60 * 60 * 24))
  if (days < 0) return `${Math.abs(days)}d overdue`
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days < 7) return `In ${days} days`
  return dueDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function parseTodos(notes) {
  const todos = []
  const seen = new Set()

  // Patterns that capture a date expression following a deadline keyword
  const patterns = [
    /(?:due|by|before|deadline)\s+(may\s+\d{1,2}|tomorrow|today|monday|tuesday|wednesday|thursday|friday|saturday|sunday)/gi,
    /(?:meeting|demo|check-in|submit)\s+(?:\w+\s+)?(?:on\s+)?(may\s+\d{1,2}|tomorrow|today|monday|tuesday|wednesday|thursday|friday)/gi,
  ]

  notes.forEach(note => {
    patterns.forEach(pattern => {
      pattern.lastIndex = 0
      let match
      while ((match = pattern.exec(note.text)) !== null) {
        const dateStr = match[1]
        const dueDate = parseDeadlineDate(dateStr)
        if (!dueDate) continue

        // Deduplicate by note + date
        const key = `${note.id}-${dueDate.toDateString()}`
        if (seen.has(key)) continue
        seen.add(key)

        // Pull a short action label from the note text
        const words = note.text.split(' ')
        const label = words.slice(0, 12).join(' ') + (words.length > 12 ? '…' : '')

        todos.push({
          id: key,
          noteId: note.id,
          label,
          fullText: note.text,
          dueDate,
          urgency: getUrgency(dueDate),
          dueLabel: formatDue(dueDate),
          done: false,
        })
      }
    })
  })

  // Sort: overdue first, then by date ascending
  const order = ['overdue','today','tomorrow','soon','thisweek','later']
  return todos.sort((a, b) => {
    const oi = order.indexOf(a.urgency) - order.indexOf(b.urgency)
    if (oi !== 0) return oi
    return a.dueDate - b.dueDate
  })
}

// ─── Lookup scorer ────────────────────────────────────────────────────────────

export function scoreLookup(query, notes) {
  if (!query || query.trim().length < 2) return []
  const qWords = new Set(
    query.toLowerCase().split(/\s+/).filter(w => w.length > 2)
  )
  return notes
    .map(note => {
      const noteWords = note.text.toLowerCase().split(/\s+/)
      const tagOverlap = note.tags.filter(t => qWords.has(t)).length * 3
      const wordOverlap = noteWords.filter(w => qWords.has(w)).length
      const score = tagOverlap + wordOverlap
      return { note, score }
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
}
