import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import OpenAI from 'openai'
import { SEED_NOTES } from './src/data/seedNotes.js'

const app = express()
app.use(cors())
app.use(express.json())

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

// ── In-memory vector store ──────────────────────────────────────────────────
// Each entry: { id, text, tags, timestamp, embedding }
const store = []

function cosineSimilarity(a, b) {
  let dot = 0, magA = 0, magB = 0
  for (let i = 0; i < a.length; i++) {
    dot  += a[i] * b[i]
    magA += a[i] * a[i]
    magB += b[i] * b[i]
  }
  return dot / (Math.sqrt(magA) * Math.sqrt(magB))
}

async function embed(text) {
  const res = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: text,
  })
  return res.data[0].embedding
}

// ── Routes ──────────────────────────────────────────────────────────────────

// Add or update a note in the store
app.post('/api/notes', async (req, res) => {
  try {
    const { id, text, tags, timestamp } = req.body
    const embedding = await embed(text)
    const existing = store.findIndex(n => n.id === id)
    const entry = { id, text, tags, timestamp, embedding }
    if (existing >= 0) store[existing] = entry
    else store.push(entry)
    res.json({ ok: true })
  } catch (err) {
    console.error('POST /api/notes error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

// Find top-k notes semantically related to a query string
app.post('/api/relate', async (req, res) => {
  try {
    const { query, limit = 5, excludeId } = req.body
    if (!query || store.length === 0) return res.json([])

    const queryEmbedding = await embed(query)

    const scored = store
      .filter(n => n.id !== excludeId)
      .map(n => ({ note: n, score: cosineSimilarity(queryEmbedding, n.embedding) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .filter(({ score }) => score > 0.25)

    res.json(scored.map(({ note, score }) => ({ ...note, score, embedding: undefined })))
  } catch (err) {
    console.error('POST /api/relate error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

// Health check
app.get('/api/health', (_, res) => res.json({ ok: true, notes: store.length }))

// ── Seed on startup ─────────────────────────────────────────────────────────
async function seed() {
  console.log(`Embedding ${SEED_NOTES.length} seed notes...`)
  for (const note of SEED_NOTES) {
    try {
      const embedding = await embed(note.text)
      store.push({ ...note, embedding })
      process.stdout.write('.')
    } catch (err) {
      console.error(`\nFailed to embed note ${note.id}:`, err.message)
    }
  }
  console.log(`\nSeeded ${store.length} notes.`)
}

const PORT = 3001
seed().then(() => {
  app.listen(PORT, () => console.log(`Synapse backend running on http://localhost:${PORT}`))
})
