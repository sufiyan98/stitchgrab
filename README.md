# StitchGrab

**Google Stitch Prototype → MP4 Downloader**

Convert Google Stitch prototypes into shareable MP4 videos with automated recording, watermark overlays, and a clean download experience.

---

## Architecture

**Monorepo Structure:**
- `frontend/` — React + Vite + TypeScript + Tailwind CSS v4
- `backend/` — Node.js + Express + TypeScript
- `docker-compose.yml` — Redis for job queue

**Tech Stack:**
- **Frontend:** React, React Router, Framer Motion, Tailwind CSS v4, Lucide Icons
- **Backend:** Express.js, BullMQ + Redis, Playwright (Chromium), FFmpeg
- **Job Pipeline:** Video generation via queued jobs

---

## Quick Start

### 1. Install Dependencies

```bash
cd /home/workspace/stitchgrab
npm install
```

### 2. Start Redis

```bash
# Requires Docker
docker-compose up -d redis
```

### 3. Start Development Servers

```bash
# Start both frontend and backend concurrently
npm run dev
```

Or separately:
```bash
npm run dev:backend   # http://localhost:3001
npm run dev:frontend  # http://localhost:5173
```

### 4. Build for Production

```bash
npm run build
```

---

## Features

### MVP (Phase 1) ✅ Complete
- [x] URL input with Stitch validation
- [x] Headless browser rendering via Playwright
- [x] Auto 30-second screen capture
- [x] MP4 encoding with FFmpeg (H.264, CRF 23)
- [x] Watermark overlay for free tier
- [x] Job status tracking via BullMQ
- [x] Download delivery with 1-hour expiry
- [x] Real-time progress updates

### Phase 2 — Planned
- Device frame overlay (iPhone, Pixel, Desktop)
- Resolution selector (720p, 1080p)
- GIF export option
- User dashboard with history
- Authentication (Google OAuth)

### Phase 3 — Planned
- Payment integration (Stripe/Razorpay)
- API access for teams
- Batch processing
- White-label output

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/generate` | Create a new video job |
| GET | `/api/status/:jobId` | Get job status |
| GET | `/api/download/:jobId` | Download generated MP4 |
| GET | `/api/health` | Health check |

---

## Environment Variables

Create `.env` in `backend/` (see `.env.example`):

```bash
PORT=3001
REDIS_URL=redis://localhost:6379
MAX_CONCURRENT_JOBS=3
RECORD_DURATION_SECONDS=30
FREE_FILE_TTL_SECONDS=3600
STORAGE_DIR=./tmp/output
WATERMARK_TEXT=StitchGrab.io
RATE_LIMIT_PER_HOUR=5
CORS_ORIGIN=http://localhost:5173
```

---

## Job States

```
queued → rendering → recording → encoding → ready
                               ↓
                            failed
```

---

## Development Timeline

| Week | Tasks |
|------|-------|
| Week 1 | Scaffolding, API, Queue, Browser service |
| Week 2 | Recorder, Encoder, storage, Worker, Frontend UI |
| Week 3 | Integration, Polish, Docker, Launch preparation |

---

## Deployment

For production deployment with Docker:

```bash
# Build production images
docker-compose -f docker-compose.prod.yml build

# Start services
docker-compose -f docker-compose.prod.yml up -d
```

---

## License

MIT — Built for the Stitch community.
