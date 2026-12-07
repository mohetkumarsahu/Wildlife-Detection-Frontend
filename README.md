# Wildlife Watch — Frontend

A responsive React + Vite frontend for the Wildlife Detection and Re-Identification API.

## Features

- Image analysis upload (`.jpg`, `.jpeg`, `.png`, `.webp`)
- Video analysis upload (`.mp4`, `.mov`, `.avi`, `.mkv`)
- Source preview before submission
- API health indicator
- Annotated image and video result previews
- Image species counts and animal identity table
- Video sampled-frame observations
- JSON report download
- Responsive desktop and mobile layout

## Run locally

Requirements: Node.js 18+.

```bash
npm install
cp .env.example .env
```

Edit `.env` and set your deployed API URL:

```env
VITE_API_BASE_URL=https://YOUR-RENDER-SERVICE.onrender.com
```

Then:

```bash
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

Create a production build:

```bash
npm run build
```

The build output is in `dist/`.

## API contract used

- `GET /health`
- `POST /api/v1/detect/image` — multipart form field `file`
- `POST /api/v1/detect/video` — multipart form field `file`
- Annotated outputs are loaded from the relative URL returned by the API:
  - `annotated_image_url`
  - `annotated_video_url`

## Important: enable CORS on the FastAPI backend

The current API source does not include CORS middleware. Since this frontend runs on a different origin from Render, the browser will block API requests until CORS is configured.

Add this to `app/main.py` after creating the `FastAPI` app (and before routes are used):

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://YOUR-FRONTEND-DOMAIN",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)
```

Replace `https://YOUR-FRONTEND-DOMAIN` with the actual deployed frontend origin. For temporary testing only, `allow_origins=["*"]` can be used with `allow_credentials=False`; restrict it before production.

Commit and push the backend CORS change, then allow Render to redeploy.

## Video processing note

The current backend samples video frames every 10 seconds. Its report explicitly describes sampled-frame observations, not unique animal counts across the entire video. This frontend displays that note and the sample timeline.

## Project structure

```text
wildlife-frontend/
├── public/
├── src/
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
├── .env.example
├── index.html
├── package.json
├── vite.config.js
└── README.md
```
