# Rekha — Interactive Educational Whiteboard & Digital Classroom Platform

**A product of AkashaVyom Labs** | *Teach Better. Learn Visually.*

Rekha is a single-application, serverless interactive teaching whiteboard built with React, Vite, Konva.js, Vercel Serverless Functions (`/api/v1/*`), and MongoDB. The core whiteboard also works offline via IndexedDB and a Service Worker.

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Konva.js (`react-konva`), `perfect-freehand`, TipTap, KaTeX, JSXGraph, PDF.js, Radix UI, Lucide Icons, Zustand, IndexedDB (`idb`)
- **Serverless API:** Vercel Serverless Functions (`api/v1/[...path].ts`) with MongoDB (`mongodb`), `bcryptjs`, and `jsonwebtoken`
- **AI (Optional):** Provider-independent endpoints supporting Google Gemini, Groq, and OpenRouter

## Deploy to Vercel (Single App + MongoDB)

1. Push this repository to GitHub.
2. Import the repository in **Vercel** (Root Directory: `.`).
3. Configure **Environment Variables** in Vercel Project Settings:
   - `MONGODB_URI` — your MongoDB Atlas connection string
   - `MONGODB_DB_NAME` — `rekha` (optional, defaults to `rekha`)
   - `JWT_SECRET` — a random secret string (32+ characters)
   - *(Optional)* `GEMINI_API_KEY`, `GROQ_API_KEY`, or `OPENROUTER_API_KEY`
4. Click **Deploy**. Vercel builds `frontend/dist` and serves `/api/v1/*` automatically.

## Local Development

```bash
# Install root serverless dependencies & frontend dependencies
npm install
cd frontend && npm install && cd ..

# Configure environment variables
cp .env.example .env
cp frontend/.env.example frontend/.env

# Run full-stack locally with Vercel CLI (frontend + /api/v1/* serverless functions)
npx vercel dev
```

## Documentation

- [API Reference](docs/API.md)
- [Architecture Overview](docs/ARCHITECTURE.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Teacher User Guide](docs/TEACHER_GUIDE.md)
- [Student User Guide](docs/STUDENT_GUIDE.md)
