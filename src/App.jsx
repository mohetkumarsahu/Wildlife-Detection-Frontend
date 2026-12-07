
import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowUpRight, CheckCircle2, ChevronRight, CloudUpload,
  Download, FileImage, Film, Image as ImageIcon, Leaf, LoaderCircle,
  ShieldCheck, Sparkles, XCircle
} from "lucide-react";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const IMAGE_ENDPOINT = "/api/v1/detect/image";
const VIDEO_ENDPOINT = "/api/v1/detect/video";

function prettySpecies(value = "") {
  return String(value).replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase());
}

function apiUrl(path) {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${API_BASE}${path.startsWith("/") ? "" : "/"}${path}`;
}

function downloadJson(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function Stat({ label, value }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <strong>{value ?? "—"}</strong>
    </div>
  );
}

function App() {
  const [mode, setMode] = useState("image");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [health, setHealth] = useState({ state: "checking" });

  useEffect(() => {
    let alive = true;

    if (!API_BASE) {
      setHealth({ state: "unconfigured" });
      return () => {
        alive = false;
      };
    }

    fetch(`${API_BASE}/health`)
      .then(async r => {
        if (!r.ok) throw new Error(`API returned ${r.status}`);
        return r.json();
      })
      .then(data => alive && setHealth({ state: "online", data }))
      .catch(err => alive && setHealth({
        state: "offline",
        message: err.message
      }));

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }

    const url = URL.createObjectURL(file);
    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  const isImage = mode === "image";

  const accepted = isImage
    ? "image/jpeg,image/png,image/webp"
    : "video/mp4,video/quicktime,video/x-msvideo,video/x-matroska";

  const extensions = isImage
    ? ".jpg, .jpeg, .png, .webp"
    : ".mp4, .mov, .avi, .mkv";

  const counts = useMemo(() => {
    const source = isImage ? result?.report?.species_counts : null;
    return source && typeof source === "object"
      ? Object.entries(source)
      : [];
  }, [result, isImage]);

  function resetForMode(nextMode) {
    setMode(nextMode);
    setFile(null);
    setResult(null);
    setError("");
  }

  function chooseFile(nextFile) {
    if (!nextFile) return;

    const valid = isImage
      ? ["image/jpeg", "image/png", "image/webp"].includes(nextFile.type)
      : [
          "video/mp4",
          "video/quicktime",
          "video/x-msvideo",
          "video/x-matroska"
        ].includes(nextFile.type);

    if (!valid) {
      setError(`Unsupported file. Choose ${extensions}.`);
      return;
    }

    setFile(nextFile);
    setResult(null);
    setError("");
  }

  async function processFile() {
    if (!file) {
      setError("Choose a file before starting analysis.");
      return;
    }

    if (!API_BASE) {
      setError("API URL is not configured. Set VITE_API_BASE_URL in your .env file.");
      return;
    }

    setBusy(true);
    setError("");
    setResult(null);

    try {
      const body = new FormData();
      body.append("file", file);

      const response = await fetch(
        `${API_BASE}${isImage ? IMAGE_ENDPOINT : VIDEO_ENDPOINT}`,
        {
          method: "POST",
          body
        }
      );

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        const detail = typeof payload.detail === "string"
          ? payload.detail
          : JSON.stringify(payload.detail || payload);

        throw new Error(detail || `Request failed (${response.status})`);
      }

      setResult(payload);
    } catch (err) {
      setError(err.message || "Processing failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const outputUrl = result
    ? apiUrl(
        isImage
          ? result.annotated_image_url || result.report?.annotated_image_url
          : result.annotated_video_url || result.report?.output_video
      )
    : "";

  const videoReport = result?.report || result;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Leaf size={22} /></div>
          <div>
            <b>WILDLIFE</b>
            <span>FIELD INTELLIGENCE</span>
          </div>
        </div>

        <div className="side-label">WORKSPACE</div>

        <button
          className={`nav-item ${mode === "image" ? "active" : ""}`}
          onClick={() => resetForMode("image")}
        >
          <ImageIcon size={18} /> Image analysis <ChevronRight size={15} />
        </button>

        <button
          className={`nav-item ${mode === "video" ? "active" : ""}`}
          onClick={() => resetForMode("video")}
        >
          <Film size={18} /> Video analysis <ChevronRight size={15} />
        </button>

        <div className="sidebar-bottom">
          <div className="privacy-card">
            <ShieldCheck size={18} />
            <b>Research workspace</b>
            <p>
              Review detections and animal identity matches from your uploaded media.
            </p>
          </div>
          <div className="side-foot">WILDLIFE WATCH <span>·</span> v1.0</div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="crumb">
            <span>Workspace</span>
            <b>/</b>
            <strong>{isImage ? "Image analysis" : "Video analysis"}</strong>
          </div>

          <div className={`api-pill ${health.state}`}>
            <span className="pulse" />
            {health.state === "online"
              ? "API connected"
              : health.state === "checking"
                ? "Checking API"
                : health.state === "unconfigured"
                  ? "API not configured"
                  : "API unavailable"}
          </div>
        </header>

        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow">
              <Sparkles size={14} /> AI-POWERED CONSERVATION
            </div>

            <h1>See wildlife.<br /><em>Understand identity.</em></h1>

            <p>
              Detect, segment and re-identify animals in field images and video
              footage using your wildlife AI models.
            </p>

            <div className="hero-tags">
              <span>YOLO detection</span>
              <span>Instance segmentation</span>
              <span>DINOv2 re-identification</span>
            </div>
          </div>

          <div className="hero-art" aria-hidden="true">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="animal-symbol">♧</div>
            <div className="scan-line" />
            <div className="coordinate coord-a">FIELD / 01</div>
            <div className="coordinate coord-b">AI VISION ACTIVE</div>
          </div>
        </section>

        <section className="workspace-grid">
          <div className="panel upload-panel">
            <div className="panel-heading">
              <div>
                <div className="section-kicker">ANALYSIS STUDIO</div>
                <h2>Start processing</h2>
              </div>
              <span className="step-badge">01 / UPLOAD</span>
            </div>

            <div className="mode-switch">
              <button
                className={isImage ? "selected" : ""}
                onClick={() => resetForMode("image")}
              >
                <FileImage size={17} /> Image
              </button>

              <button
                className={!isImage ? "selected" : ""}
                onClick={() => resetForMode("video")}
              >
                <Film size={17} /> Video
              </button>
            </div>

            <div
              className={`dropzone ${dragging ? "dragging" : ""} ${file ? "has-file" : ""}`}
              onDragOver={e => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={e => {
                e.preventDefault();
                setDragging(false);
                chooseFile(e.dataTransfer.files?.[0]);
              }}
            >
              <input
                id="file-input"
                type="file"
                accept={accepted}
                onChange={e => chooseFile(e.target.files?.[0])}
              />

              {file ? (
                <div className="file-picked">
                  <div className="upload-icon"><CheckCircle2 size={24} /></div>
                  <b>{file.name}</b>
                  <span>{(file.size / (1024 * 1024)).toFixed(2)} MB · Ready to process</span>
                  <button className="text-button" onClick={() => setFile(null)}>
                    Remove file
                  </button>
                </div>
              ) : (
                <label htmlFor="file-input" className="drop-label">
                  <div className="upload-icon"><CloudUpload size={25} /></div>
                  <b>Drop your {isImage ? "image" : "video"} here</b>
                  <span>or <u>browse files</u> from your device</span>
                  <small>Supported: {extensions}</small>
                </label>
              )}
            </div>

            {file && (
              <div className="preview-box">
                <div className="preview-title">SOURCE PREVIEW</div>
                {isImage
                  ? <img src={preview} alt="Selected wildlife source" />
                  : <video src={preview} controls />}
              </div>
            )}

            {!isImage && (
              <div className="notice">
                <Activity size={16} />
                <span>
                  Video analysis samples frames every 10 seconds. The report
                  describes sampled observations, not unique animals across the
                  entire video.
                </span>
              </div>
            )}

            {error && (
              <div className="error-box">
                <XCircle size={17} />{error}
              </div>
            )}

            <button
              className="primary-button"
              disabled={!file || busy}
              onClick={processFile}
            >
              {busy
                ? <><LoaderCircle className="spin" size={18} /> Processing media…</>
                : <><Sparkles size={17} /> Analyse {isImage ? "image" : "video"} <ArrowUpRight size={17} /></>}
            </button>

            <p className="upload-footnote">
              Your file is sent to your configured Wildlife Detection API for processing.
            </p>
          </div>

          <div className="panel results-panel">
            <div className="panel-heading">
              <div>
                <div className="section-kicker">ANALYSIS OUTPUT</div>
                <h2>Detection results</h2>
              </div>
              <span className="step-badge">02 / RESULTS</span>
            </div>

            {!result && !busy && (
              <div className="empty-state">
                <div className="empty-graphic"><Activity size={31} /></div>
                <b>Waiting for your analysis</b>
                <p>
                  Upload an image or video and run the AI pipeline. Annotated
                  media and structured detection details will appear here.
                </p>
                <div className="pipeline">
                  <span><i>01</i> Detect</span><b>—</b>
                  <span><i>02</i> Segment</span><b>—</b>
                  <span><i>03</i> Identify</span>
                </div>
              </div>
            )}

            {busy && (
              <div className="loading-state">
                <LoaderCircle className="spin" size={30} />
                <b>Analysing your media</b>
                <p>
                  Running detection, segmentation and animal identity matching.
                  Large videos may take several minutes.
                </p>
              </div>
            )}

            {result && (
              <div className="result-content">
                <div className="success-banner">
                  <CheckCircle2 size={17} />
                  <span>Processing completed successfully</span>
                  <button
                    onClick={() => downloadJson(
                      result.report || result,
                      `${isImage ? "image" : "video"}-report.json`
                    )}
                  >
                    Download report ↓
                  </button>
                </div>

                {isImage ? (
                  <>
                    <div className="result-media">
                      {outputUrl && (
                        <img src={outputUrl} alt="AI annotated wildlife result" />
                      )}
                    </div>

                    <div className="stats-row">
                      <Stat
                        label="Animals detected"
                        value={result.total_animals ?? result.report?.total_animals}
                      />
                      <Stat
                        label="Image dimensions"
                        value={
                          result.report?.image_width && result.report?.image_height
                            ? `${result.report.image_width} × ${result.report.image_height}`
                            : "—"
                        }
                      />
                      <Stat label="Species found" value={counts.length} />
                    </div>

                    {counts.length > 0 && (
                      <div className="species-block">
                        <h3>Species summary</h3>
                        <div className="species-list">
                          {counts.map(([species, count]) => (
                            <div key={species}>
                              <span>{prettySpecies(species)}</span>
                              <b>{count}</b>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <DetectionTable detections={result.report?.detections || []} />
                  </>
                ) : (
                  <>
                    <div className="result-media video-result">
                      {outputUrl && <video src={outputUrl} controls />}
                    </div>

                    <div className="stats-row">
                      <Stat
                        label="Duration"
                        value={videoReport.duration_seconds != null
                          ? `${videoReport.duration_seconds}s`
                          : "—"}
                      />
                      <Stat
                        label="Samples processed"
                        value={videoReport.processed_samples}
                      />
                      <Stat
                        label="Sampling interval"
                        value={videoReport.sample_interval_seconds != null
                          ? `${videoReport.sample_interval_seconds}s`
                          : "—"}
                      />
                    </div>

                    <div className="notice">
                      <Activity size={16} />
                      <span>
                        {videoReport.sampling_note ||
                          "Video results are based on sampled frames."}
                      </span>
                    </div>

                    <VideoSamples
                      samples={videoReport.samples || videoReport.snapshots || []}
                    />
                  </>
                )}
              </div>
            )}
          </div>
        </section>

        <footer className="footer">
          <span>WILDLIFE WATCH · FIELD INTELLIGENCE</span>
          <span>Built for conservation research <Leaf size={13} /></span>
        </footer>
      </main>
    </div>
  );
}

function DetectionTable({ detections }) {
  if (!detections.length) {
    return <p className="muted">No animal detections were returned for this image.</p>;
  }

  return (
    <div className="table-wrap">
      <h3>Identified animals <span>{detections.length}</span></h3>

      <table>
        <thead>
          <tr>
            <th>Animal ID</th>
            <th>Species</th>
            <th>Confidence</th>
            <th>Identity</th>
          </tr>
        </thead>

        <tbody>
          {detections.map((d, i) => (
            <tr key={`${d.animal_id}-${i}`}>
              <td className="animal-id">{d.animal_id || "—"}</td>
              <td>{prettySpecies(d.species)}</td>
              <td>
                {d.confidence != null
                  ? `${(d.confidence * 100).toFixed(1)}%`
                  : "—"}
              </td>
              <td>
                <span className="identity-tag">
                  {d.identity_status || "—"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function VideoSamples({ samples }) {
  if (!samples.length) {
    return <p className="muted">No sampled frames were returned.</p>;
  }

  return (
    <div className="table-wrap">
      <h3>
        Analysed snapshots <span>{samples.length}</span>
      </h3>

      <div
        className="snapshot-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
          gap: "16px",
          marginTop: "16px"
        }}
      >
        {samples.map((sample, index) => {
          const imageUrl = apiUrl(
            sample.annotated_image_url ||
            sample.image_url ||
            sample.snapshot_url
          );

          const detections = sample.report?.detections || [];
          const speciesCounts = sample.report?.species_counts || {};

          const timestamp = sample.timestamp ||
            `${Number(sample.timestamp_seconds || 0).toFixed(1)}s`;

          return (
            <div
              key={sample.snapshot_number || index}
              className="snapshot-card"
              style={{
                border: "1px solid rgba(190, 225, 170, 0.18)",
                borderRadius: "12px",
                overflow: "hidden",
                background: "rgba(255,255,255,0.025)"
              }}
            >
              <div
                style={{
                  padding: "12px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center"
                }}
              >
                <b>Snapshot {String(index + 1).padStart(2, "0")}</b>
                <span className="identity-tag">{timestamp}</span>
              </div>

              {imageUrl ? (
                <>
                  <a
                    href={imageUrl}
                    target="_blank"
                    rel="noreferrer"
                    title="Open full-size annotated snapshot"
                  >
                    <img
                      src={imageUrl}
                      alt={`Annotated wildlife snapshot ${index + 1}`}
                      loading="lazy"
                      style={{
                        display: "block",
                        width: "100%",
                        aspectRatio: "16 / 10",
                        objectFit: "contain",
                        background: "#080f0c"
                      }}
                    />
                  </a>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "flex-end",
                      padding: "8px 12px"
                    }}
                  >
                    <a
                      href={imageUrl}
                      download={`wildlife-snapshot-${index + 1}.jpg`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-button"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        textDecoration: "none"
                      }}
                    >
                      <Download size={14} /> Download snapshot
                    </a>
                  </div>
                </>
              ) : (
                <div
                  style={{
                    padding: "35px 12px",
                    textAlign: "center",
                    color: "#a6b4a9"
                  }}
                >
                  Snapshot image URL not returned by API
                </div>
              )}

              <div style={{ padding: "12px" }}>
                <div className="stats-row">
                  <Stat label="Animals" value={sample.animal_count ?? 0} />
                  <Stat label="Detections" value={detections.length} />
                </div>

                {Object.keys(speciesCounts).length > 0 && (
                  <div className="species-list" style={{ marginTop: "10px" }}>
                    {Object.entries(speciesCounts).map(([species, count]) => (
                      <div key={species}>
                        <span>{prettySpecies(species)}</span>
                        <b>{count}</b>
                      </div>
                    ))}
                  </div>
                )}

                {detections.length > 0 && (
                  <div style={{ marginTop: "12px" }}>
                    <b style={{ fontSize: "12px" }}>Identified animals</b>

                    {detections.map((d, i) => (
                      <div
                        key={`${d.animal_id || "animal"}-${i}`}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: "8px",
                          padding: "7px 0",
                          borderBottom: "1px solid rgba(190,225,170,0.1)",
                          fontSize: "12px"
                        }}
                      >
                        <span>
                          <b>{d.animal_id || "Unknown ID"}</b>
                          {" · "}
                          {prettySpecies(d.species || "Unknown species")}
                        </span>

                        <span>
                          {d.confidence != null
                            ? `${(d.confidence * 100).toFixed(1)}%`
                            : "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default App;
