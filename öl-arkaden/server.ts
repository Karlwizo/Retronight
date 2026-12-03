import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';

interface Punishment {
  id: string;
  title: string;
  description: string;
  category: 'ol' | 'spel';
  intensity: string;
  author: string;
  isDefault: boolean;
  active: boolean;
  createdAt: string;
}

interface SpinLogEntry {
  id: string;
  playerName: string;
  punishmentId: string;
  punishmentTitle: string;
  category: 'ol' | 'spel';
  intensity: string;
  timestamp: string;
}

interface ArcadeState {
  punishments: Punishment[];
  history: SpinLogEntry[];
}

const DEFAULT_PUNISHMENTS: Punishment[] = [
  {
    id: 'std-1',
    title: 'Två snabba klunkar',
    description: 'Ta två rejäla klunkar ur din öl innan nästa match får starta.',
    category: 'ol',
    intensity: '2 klunkar',
    author: 'Standard',
    isDefault: true,
    active: true,
    createdAt: '2026-01-01T18:00:00.000Z',
  },
  {
    id: 'std-2',
    title: 'En hand på kontrollen',
    description: 'Kör hela nästa runda med bara en hand! Andra handen måste hålla i din öl.',
    category: 'spel',
    intensity: '1 runda',
    author: 'Standard',
    isDefault: true,
    active: true,
    createdAt: '2026-01-01T18:01:00.000Z',
  },
  {
    id: 'std-3',
    title: 'Byt kontroll med grannen',
    description: 'Byt handkontroll med spelaren till vänster om dig inför nästa runda.',
    category: 'spel',
    intensity: 'Kontrollbyte',
    author: 'Standard',
    isDefault: true,
    active: true,
    createdAt: '2026-01-01T18:02:00.000Z',
  },
  {
    id: 'std-4',
    title: 'Halva glaset kvar!',
    description: 'Drick upp hälften av det som är kvar i din burk eller ditt glas direkt.',
    category: 'ol',
    intensity: 'Halva kvar',
    author: 'Standard',
    isDefault: true,
    active: true,
    createdAt: '2026-01-01T18:03:00.000Z',
  },
  {
    id: 'std-5',
    title: 'Kontrollen upp & ner',
    description: 'Håll handkontrollen helt upp och ner under hela nästa match. Lycka till!',
    category: 'spel',
    intensity: '1 match',
    author: 'Standard',
    isDefault: true,
    active: true,
    createdAt: '2026-01-01T18:04:00.000Z',
  },
  {
    id: 'std-6',
    title: 'Vattenfall i soffan',
    description: 'Alla börjar dricka samtidigt. Du får inte sluta förrän vinnaren sätter ner sin öl.',
    category: 'ol',
    intensity: 'Lagstraff',
    author: 'Standard',
    isDefault: true,
    active: true,
    createdAt: '2026-01-01T18:05:00.000Z',
  },
  {
    id: 'std-7',
    title: 'Skål för mästaren',
    description: 'Ställ dig upp, hylla vinnaren som kvällens spelgud och ta tre stora klunkar.',
    category: 'ol',
    intensity: '3 klunkar',
    author: 'Standard',
    isDefault: true,
    active: true,
    createdAt: '2026-01-01T18:06:00.000Z',
  },
  {
    id: 'std-8',
    title: 'Blindstart i 10 sek',
    description: 'Titta bort från TV:n de första 10 sekunderna av nästa runda medan spelet rullar.',
    category: 'spel',
    intensity: '10 sekunder',
    author: 'Standard',
    isDefault: true,
    active: true,
    createdAt: '2026-01-01T18:07:00.000Z',
  },
  {
    id: 'std-9',
    title: 'Vinnaren väljer gubbe',
    description: 'Den som vann matchen får fritt välja din karaktär, bil eller bana i nästa omgång.',
    category: 'spel',
    intensity: 'Tvångsval',
    author: 'Standard',
    isDefault: true,
    active: true,
    createdAt: '2026-01-01T18:08:00.000Z',
  },
  {
    id: 'std-10',
    title: 'Botten upp & ny öl',
    description: 'Svep det sista i din öl och hämta en iskall ny till både dig och närmaste spelare.',
    category: 'ol',
    intensity: 'Svep!',
    author: 'Standard',
    isDefault: true,
    active: true,
    createdAt: '2026-01-01T18:09:00.000Z',
  },
];

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'arcade-state.json');

function ensureState(): ArcadeState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const initial: ArcadeState = {
      punishments: DEFAULT_PUNISHMENTS,
      history: [],
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<ArcadeState>;
    const punishments = Array.isArray(parsed.punishments) && parsed.punishments.length > 0
      ? parsed.punishments
      : DEFAULT_PUNISHMENTS;
    const history = Array.isArray(parsed.history) ? parsed.history : [];
    return { punishments, history };
  } catch {
    const fallback: ArcadeState = {
      punishments: DEFAULT_PUNISHMENTS,
      history: [],
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(fallback, null, 2), 'utf-8');
    return fallback;
  }
}

function saveState(state: ArcadeState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function cleanText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/punishments', (_req, res) => {
    const state = ensureState();
    res.json({ punishments: state.punishments });
  });

  app.post('/api/punishments', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const title = cleanText(body.title, 60);
    const description = cleanText(body.description, 220);
    const category = body.category === 'spel' ? 'spel' : body.category === 'ol' ? 'ol' : null;
    const intensity = cleanText(body.intensity, 28) || (category === 'ol' ? '2 klunkar' : '1 runda');
    const author = cleanText(body.author, 24) || 'Gäst';

    if (!title || title.length < 2) {
      res.status(400).json({ error: 'Skriv en kort rubrik för straffet (minst 2 tecken).' });
      return;
    }
    if (!description || description.length < 4) {
      res.status(400).json({ error: 'Beskriv vad straffet innebär (minst 4 tecken).' });
      return;
    }
    if (!category) {
      res.status(400).json({ error: 'Välj kategori: Öl-straff eller Spelhandikapp.' });
      return;
    }

    const state = ensureState();
    if (state.punishments.length >= 80) {
      res.status(400).json({ error: 'Maxgränsen på 80 straff i hjulet är nådd.' });
      return;
    }

    const newItem: Punishment = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      description,
      category,
      intensity,
      author,
      isDefault: false,
      active: true,
      createdAt: new Date().toISOString(),
    };

    state.punishments.unshift(newItem);
    saveState(state);
    res.status(201).json({ punishment: newItem });
  });

  app.patch('/api/punishments/:id', (req, res) => {
    const { id } = req.params;
    const body = req.body as Record<string, unknown>;
    const state = ensureState();
    const target = state.punishments.find((p) => p.id === id);
    if (!target) {
      res.status(404).json({ error: 'Straffet hittades inte.' });
      return;
    }
    if (typeof body.active === 'boolean') {
      target.active = body.active;
    }
    saveState(state);
    res.json({ punishment: target });
  });

  app.delete('/api/punishments/:id', (req, res) => {
    const { id } = req.params;
    const state = ensureState();
    const target = state.punishments.find((p) => p.id === id);
    if (!target) {
      res.status(404).json({ error: 'Straffet hittades inte.' });
      return;
    }
    if (target.isDefault) {
      res.status(400).json({ error: 'Standardstraff kan inte raderas, men du kan pausa dem från hjulet.' });
      return;
    }
    state.punishments = state.punishments.filter((p) => p.id !== id);
    saveState(state);
    res.json({ deletedId: id });
  });

  app.get('/api/history', (_req, res) => {
    const state = ensureState();
    res.json({ history: state.history });
  });

  app.post('/api/history', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const playerName = cleanText(body.playerName, 24) || 'Spelare';
    const punishmentId = cleanText(body.punishmentId, 64);
    const punishmentTitle = cleanText(body.punishmentTitle, 60);
    const category = body.category === 'spel' ? 'spel' : 'ol';
    const intensity = cleanText(body.intensity, 28) || 'Straff';

    if (!punishmentTitle) {
      res.status(400).json({ error: 'Strafftitel saknas.' });
      return;
    }

    const state = ensureState();
    const entry: SpinLogEntry = {
      id: `spin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      playerName,
      punishmentId,
      punishmentTitle,
      category,
      intensity,
      timestamp: new Date().toISOString(),
    };

    state.history = [entry, ...state.history].slice(0, 30);
    saveState(state);
    res.status(201).json({ entry });
  });

  app.delete('/api/history', (_req, res) => {
    const state = ensureState();
    state.history = [];
    saveState(state);
    res.json({ ok: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ÖL-ARKADEN server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
