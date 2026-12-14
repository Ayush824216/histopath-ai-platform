// import React, { useEffect, useMemo, useState } from "react";
// import axios from "axios";
// import {
//   Microscope, Upload, Activity, Gauge, Clock3, Cpu, Layers,
//   ShieldCheck, FileDown, AlertTriangle, Image as ImageIcon, X,
//   CheckCircle2, XCircle
// } from "lucide-react";

// const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

// const fmt = (value, digits = 4) =>
//   value === null || value === undefined || !Number.isFinite(Number(value))
//     ? "—"
//     : Number(value).toFixed(digits);

// function useObjectUrls(files) {
//   const signature = files
//     .map(file => `${file.name}-${file.size}-${file.lastModified}`)
//     .join("|");

//   const items = useMemo(() => files.map(file => ({
//     file,
//     url: URL.createObjectURL(file),
//     key: `${file.name}-${file.size}-${file.lastModified}`
//   })), [signature]);

//   useEffect(
//     () => () => items.forEach(item => URL.revokeObjectURL(item.url)),
//     [items]
//   );

//   return items;
// }

// function PreviewGrid({ files, onRemove, compact = false }) {
//   const previews = useObjectUrls(files);

//   if (!files.length) return null;

//   return (
//     <div className={`preview-grid ${compact ? "preview-grid-compact" : ""}`}>
//       {previews.map(({ file, url, key }, index) => (
//         <div className="preview-item" key={`${key}-${index}`}>
//           <img src={url} alt={file.name} />

//           <div className="preview-caption">
//             <span title={file.name}>{file.name}</span>

//             {onRemove && (
//               <button
//                 type="button"
//                 className="remove-file"
//                 onClick={() => onRemove(index)}
//                 title="Remove image"
//               >
//                 <X size={14} />
//               </button>
//             )}
//           </div>
//         </div>
//       ))}
//     </div>
//   );
// }

// function Metric({ label, value, icon: Icon }) {
//   return (
//     <div className="metric">
//       {Icon && <Icon size={17} />}
//       <small>{label}</small>
//       <b>{value ?? "—"}</b>
//     </div>
//   );
// }

// function FileSet({ title, subtitle, files, setFiles }) {
//   const addFiles = selected => {
//     const incoming = Array.from(selected || []);

//     setFiles(previous => {
//       const keys = new Set(
//         previous.map(f => `${f.name}-${f.size}-${f.lastModified}`)
//       );

//       return [
//         ...previous,
//         ...incoming.filter(
//           f => !keys.has(`${f.name}-${f.size}-${f.lastModified}`)
//         )
//       ];
//     });
//   };

//   return (
//     <section className="card generator-card">
//       <div className="generator-heading">
//         <div>
//           <h3>{title}</h3>
//           <p>{subtitle}</p>
//         </div>

//         <span className="file-count">{files.length} images</span>
//       </div>

//       <label className="drop compact">
//         <Upload size={25} />
//         <b>Add image files</b>
//         <small>Choose multiple PNG, JPG or TIFF images</small>

//         <input
//           type="file"
//           multiple
//           accept="image/png,image/jpeg,image/tiff,image/*"
//           onChange={event => {
//             addFiles(event.target.files);
//             event.target.value = "";
//           }}
//         />
//       </label>

//       <PreviewGrid
//         files={files}
//         compact
//         onRemove={index =>
//           setFiles(previous => previous.filter((_, i) => i !== index))
//         }
//       />

//       {files.length > 0 && (
//         <button
//           className="text-button"
//           type="button"
//           onClick={() => setFiles([])}
//         >
//           Clear this generator set
//         </button>
//       )}
//     </section>
//   );
// }

// function ResultsTable({ rows, compare = false }) {
//   return (
//     <div className="scroll">
//       <table>
//         <thead>
//           <tr>
//             <th>Image</th>
//             {compare && <th>Generator</th>}
//             <th>Prediction</th>
//             <th>Quality</th>
//             <th>Raw logit</th>
//             <th>Synthetic probability</th>
//             <th>Latency</th>
//             <th>Status</th>
//           </tr>
//         </thead>

//         <tbody>
//           {rows.map((row, index) => (
//             <tr key={`${row.filename}-${index}`}>
//               <td className="filename-cell">{row.filename}</td>

//               {compare && <td>{row.generator}</td>}

//               <td>
//                 {row.predicted_label ? (
//                   <span
//                     className={`result-pill ${
//                       row.predicted_label === "Real"
//                         ? "real-pill"
//                         : "synthetic-pill"
//                     }`}
//                   >
//                     {row.predicted_label}
//                   </span>
//                 ) : (
//                   row.error || "—"
//                 )}
//               </td>

//               <td>{fmt(row.quality_score)}</td>
//               <td>{fmt(row.synthetic_logit, 5)}</td>
//               <td>{fmt(row.synthetic_probability, 6)}</td>

//               <td>
//                 {row.latency_ms == null
//                   ? "—"
//                   : `${fmt(row.latency_ms, 1)} ms`}
//               </td>

//               <td>
//                 {row.status === "failed" || row.error ? (
//                   <span className="status-failed">
//                     <XCircle size={13} /> Failed
//                   </span>
//                 ) : (
//                   <span className="status-success">
//                     <CheckCircle2 size={13} /> Success
//                   </span>
//                 )}
//               </td>
//             </tr>
//           ))}
//         </tbody>
//       </table>
//     </div>
//   );
// }

// function exportCsv(rows, filename) {
//   if (!rows?.length) return;

//   const keys = [
//     "filename",
//     "generator",
//     "predicted_label",
//     "quality_score",
//     "synthetic_logit",
//     "synthetic_probability",
//     "threshold",
//     "latency_ms",
//     "status",
//     "error"
//   ];

//   const quote = value =>
//     `"${String(value ?? "").replaceAll('"', '""')}"`;

//   const content = [
//     keys.join(","),
//     ...rows.map(row => keys.map(key => quote(row[key])).join(","))
//   ].join("\n");

//   const url = URL.createObjectURL(
//     new Blob([content], { type: "text/csv;charset=utf-8;" })
//   );

//   const link = document.createElement("a");
//   link.href = url;
//   link.download = filename;
//   link.click();

//   URL.revokeObjectURL(url);
// }

// export default function App() {
//   const [health, setHealth] = useState(null);
//   const [seed, setSeed] = useState("Seed 42");
//   const [threshold, setThreshold] = useState(0.5);
//   const [tab, setTab] = useState("single");
//   const [busy, setBusy] = useState(false);
//   const [error, setError] = useState("");

//   const [singleFile, setSingleFile] = useState(null);
//   const [singleResult, setSingleResult] = useState(null);

//   const [batchFiles, setBatchFiles] = useState([]);
//   const [batchRows, setBatchRows] = useState([]);
//   const [batchProgress, setBatchProgress] = useState(0);
//   const [batchRunning, setBatchRunning] = useState(false);

//   const [generatorA, setGeneratorA] = useState([]);
//   const [generatorB, setGeneratorB] = useState([]);
//   const [comparison, setComparison] = useState(null);

//   useEffect(() => {
//     axios.get(`${API}/api/health`)
//       .then(response => setHealth(response.data))
//       .catch(() => setHealth({ status: "offline" }));
//   }, []);

//   const ready = health?.checkpoints?.[seed] === true;

//   const singlePreview = useObjectUrls(
//     singleFile ? [singleFile] : []
//   );

//   const batchSummary = useMemo(() => {
//     const successful = batchRows.filter(
//       row => row.status === "success" && !row.error
//     );

//     const qualities = successful
//       .map(row => Number(row.quality_score))
//       .filter(Number.isFinite);

//     return {
//       total: batchRows.length,
//       successful: successful.length,
//       failed: batchRows.length - successful.length,
//       real: successful.filter(
//         row => row.predicted_label === "Real"
//       ).length,
//       synthetic: successful.filter(
//         row => row.predicted_label === "Synthetic"
//       ).length,
//       meanQuality: qualities.length
//         ? qualities.reduce((sum, value) => sum + value, 0) /
//           qualities.length
//         : null
//     };
//   }, [batchRows]);

//   function resetResults() {
//     setSingleResult(null);
//     setBatchRows([]);
//     setComparison(null);
//     setError("");
//   }

//   async function analyzeSingle() {
//     if (!singleFile) return;

//     setBusy(true);
//     setError("");
//     setSingleResult(null);

//     try {
//       const data = new FormData();

//       data.append("file", singleFile);
//       data.append("seed", seed);
//       data.append("threshold", String(threshold));

//       const response = await axios.post(
//         `${API}/api/predict`,
//         data
//       );

//       setSingleResult(response.data);
//     } catch (e) {
//       setError(
//         e.response?.data?.detail || e.message
//       );
//     } finally {
//       setBusy(false);
//     }
//   }

//   async function runBatch() {
//     if (!batchFiles.length) return;

//     setBatchRunning(true);
//     setBatchProgress(0);
//     setBatchRows([]);
//     setError("");

//     const rows = [];

//     for (let index = 0; index < batchFiles.length; index++) {
//       const file = batchFiles[index];

//       try {
//         const data = new FormData();

//         data.append("file", file);
//         data.append("seed", seed);
//         data.append("threshold", String(threshold));

//         const response = await axios.post(
//           `${API}/api/predict`,
//           data
//         );

//         rows.push({
//           ...response.data,
//           filename: file.name,
//           status: "success"
//         });
//       } catch (e) {
//         rows.push({
//           filename: file.name,
//           status: "failed",
//           error: e.response?.data?.detail || e.message
//         });
//       }

//       setBatchRows([...rows]);

//       setBatchProgress(
//         Math.round(((index + 1) / batchFiles.length) * 100)
//       );
//     }

//     setBatchRunning(false);
//   }

//   async function runComparison() {
//     if (!generatorA.length || !generatorB.length) return;

//     setBusy(true);
//     setError("");
//     setComparison(null);

//     try {
//       const data = new FormData();

//       generatorA.forEach(file =>
//         data.append("generator_a", file)
//       );

//       generatorB.forEach(file =>
//         data.append("generator_b", file)
//       );

//       data.append("seed", seed);
//       data.append("threshold", String(threshold));

//       const response = await axios.post(
//         `${API}/api/compare`,
//         data
//       );

//       setComparison(response.data);
//     } catch (e) {
//       setError(
//         e.response?.data?.detail || e.message
//       );
//     } finally {
//       setBusy(false);
//     }
//   }

//   const tabs = [
//     ["single", "Single analysis"],
//     ["batch", "Batch analysis"],
//     ["compare", "Cross-generator"],
//     ["model", "Model details"]
//   ];

//   return (
//     <div className="shell">
//       <aside>
//         <div className="brand">
//           <div className="logo">
//             <Microscope />
//           </div>

//           <div>
//             <b>Histo<span>Path</span> AI</b>
//             <small>RESEARCH AUDITOR</small>
//           </div>
//         </div>

//         <label>WORKSPACE</label>

//         {tabs.map(([id, title]) => (
//           <button
//             key={id}
//             className={tab === id ? "nav active" : "nav"}
//             onClick={() => setTab(id)}
//           >
//             {title}
//           </button>
//         ))}

//         <hr />

//         <label>MODEL SETTINGS</label>

//         <small>Checkpoint / training seed</small>

//         <select
//           value={seed}
//           onChange={event => {
//             setSeed(event.target.value);
//             resetResults();
//           }}
//         >
//           {["Seed 42", "Seed 123", "Seed 2024"].map(value => (
//             <option key={value}>{value}</option>
//           ))}
//         </select>

//         <small>
//           Decision threshold
//           <b className="val">{threshold.toFixed(2)}</b>
//         </small>

//         <input
//           type="range"
//           min=".05"
//           max=".95"
//           step=".01"
//           value={threshold}
//           onChange={event => {
//             setThreshold(Number(event.target.value));
//             setComparison(null);
//           }}
//         />

//         <p className="muted">
//           Exploratory threshold. Lock a validation-selected threshold
//           before formal unseen-generator evaluation.
//         </p>

//         <div className="status">
//           {health?.status === "ok"
//             ? "● API connected"
//             : "● API offline"}
//         </div>

//         <small className="device-line">
//           Device: {health?.device || "Checking..."}
//         </small>

//         <footer>
//           BEYOND FID RESEARCH
//           <br />
//           NOT FOR CLINICAL USE
//         </footer>
//       </aside>

//       <main>
//         <header>
//           <div>
//             <small>
//               RESEARCH WORKSPACE / {tab.toUpperCase()}
//             </small>

//             <h1>
//               {{
//                 single: "Image intelligence",
//                 batch: "Batch image evaluation",
//                 compare: "Cross-generator evaluation",
//                 model: "Model architecture"
//               }[tab]}
//             </h1>
//           </div>

//           <span className="online">
//             {health?.status === "ok"
//               ? "SYSTEM ONLINE"
//               : "CONNECTING"}
//           </span>
//         </header>

//         {error && (
//           <div className="error">
//             <AlertTriangle size={16} />
//             {error}
//           </div>
//         )}

//         {health?.status === "ok" && !ready && (
//           <div className="warning">
//             Selected checkpoint is unavailable.
//             Check backend/model_weights/.
//           </div>
//         )}

//         {tab === "single" && (
//           <>
//             <div className="hero">
//               <small>✦ AI-POWERED IMAGE AUDIT</small>
//               <h2>Inspect. Evaluate. Understand.</h2>
//               <p>
//                 ResNet18-based colorectal histopathology image
//                 quality and authenticity research tool.
//               </p>
//             </div>

//             <div className="section">
//               <div>
//                 <h2>Single image analysis</h2>
//                 <p>
//                   Upload one image to evaluate authenticity
//                   and image quality.
//                 </p>
//               </div>

//               <span className="chip">RESEARCH MODE</span>
//             </div>

//             <div className="cols">
//               <section className="card">
//                 <h3><span>01</span> Input image</h3>

//                 <label className="drop single-drop">
//                   {singlePreview.length ? (
//                     <img
//                       src={singlePreview[0].url}
//                       alt="Selected histopathology"
//                     />
//                   ) : (
//                     <>
//                       <Upload size={30} />
//                       <b>Drop image or browse files</b>
//                       <small>PNG · JPG · TIFF</small>
//                     </>
//                   )}

//                   <input
//                     type="file"
//                     accept="image/*"
//                     onChange={event => {
//                       const selected = event.target.files?.[0];

//                       if (selected) {
//                         setSingleFile(selected);
//                         setSingleResult(null);
//                       }
//                     }}
//                   />
//                 </label>

//                 {singleFile && (
//                   <div className="selected-file">
//                     <ImageIcon size={14} />
//                     {singleFile.name}

//                     <button
//                       className="remove-file"
//                       onClick={() => {
//                         setSingleFile(null);
//                         setSingleResult(null);
//                       }}
//                     >
//                       <X size={14} />
//                     </button>
//                   </div>
//                 )}

//                 <button
//                   className="primary"
//                   disabled={!singleFile || busy || !ready}
//                   onClick={analyzeSingle}
//                 >
//                   {busy ? "Analyzing..." : "✦ Analyze image"}
//                 </button>
//               </section>

//               <section className="card">
//                 <h3><span>02</span> Analysis results</h3>

//                 {!singleResult ? (
//                   <div className="empty">
//                     <Activity size={35} />
//                     <b>Waiting for an image</b>
//                     <p>Model predictions will appear here.</p>
//                   </div>
//                 ) : (
//                   <>
//                     <div className="prediction">
//                       <div>
//                         <small>PREDICTED AUTHENTICITY</small>

//                         <strong
//                           className={
//                             singleResult.predicted_label === "Real"
//                               ? "real"
//                               : "synthetic"
//                           }
//                         >
//                           {singleResult.predicted_label}
//                         </strong>
//                       </div>
//                     </div>

//                     <div className="metrics">
//                       <Metric
//                         label="Synthetic probability"
//                         value={fmt(
//                           singleResult.synthetic_probability,
//                           6
//                         )}
//                       />

//                       <Metric
//                         label="Quality head output"
//                         value={fmt(singleResult.quality_score)}
//                       />

//                       <Metric
//                         label="Raw synthetic logit"
//                         value={fmt(singleResult.synthetic_logit, 5)}
//                       />

//                       <Metric
//                         label="Inference time"
//                         value={`${fmt(singleResult.latency_ms, 1)} ms`}
//                       />
//                     </div>

//                     <h4>Image diagnostics</h4>

//                     <div className="diagnostics">
//                       {Object.entries(
//                         singleResult.diagnostics || {}
//                       ).map(([key, value]) => (
//                         <div key={key}>
//                           <small>{key.replaceAll("_", " ")}</small>
//                           <b>{value}</b>
//                         </div>
//                       ))}
//                     </div>

//                     <div className="warning">
//                       Quality output on synthetic images is experimental
//                       because synthetic samples do not have validated
//                       quality targets.
//                     </div>
//                   </>
//                 )}
//               </section>
//             </div>
//           </>
//         )}

//         {tab === "batch" && (
//           <>
//             <div className="section">
//               <div>
//                 <h2>Batch image evaluation</h2>
//                 <p>
//                   Select as many images as required. Each image is
//                   evaluated and listed separately.
//                 </p>
//               </div>
//             </div>

//             <section className="card">
//               <label className="drop batch-drop">
//                 <Upload size={28} />
//                 <b>Add multiple images</b>

//                 <small>
//                   {batchFiles.length} images selected · click to browse
//                 </small>

//                 <input
//                   type="file"
//                   multiple
//                   accept="image/*"
//                   onChange={event => {
//                     const incoming = Array.from(
//                       event.target.files || []
//                     );

//                     setBatchFiles(previous => {
//                       const existing = new Set(
//                         previous.map(file =>
//                           `${file.name}-${file.size}-${file.lastModified}`
//                         )
//                       );

//                       return [
//                         ...previous,
//                         ...incoming.filter(file =>
//                           !existing.has(
//                             `${file.name}-${file.size}-${file.lastModified}`
//                           )
//                         )
//                       ];
//                     });

//                     setBatchRows([]);
//                     event.target.value = "";
//                   }}
//                 />
//               </label>

//               <PreviewGrid
//                 files={batchFiles}
//                 onRemove={index => {
//                   setBatchFiles(previous =>
//                     previous.filter((_, i) => i !== index)
//                   );

//                   setBatchRows([]);
//                 }}
//               />

//               <div className="action-row">
//                 <button
//                   className="primary"
//                   disabled={
//                     !batchFiles.length ||
//                     batchRunning ||
//                     !ready
//                   }
//                   onClick={runBatch}
//                 >
//                   {batchRunning
//                     ? "Evaluating images..."
//                     : `Run batch analysis (${batchFiles.length})`}
//                 </button>

//                 {batchFiles.length > 0 && (
//                   <button
//                     className="secondary"
//                     onClick={() => {
//                       setBatchFiles([]);
//                       setBatchRows([]);
//                       setBatchProgress(0);
//                     }}
//                   >
//                     Clear all
//                   </button>
//                 )}
//               </div>
//             </section>

//             {(batchRunning || batchRows.length > 0) && (
//               <section className="card">
//                 <div className="tablehead">
//                   <h3>Processing progress</h3>
//                   <b>{batchProgress}%</b>
//                 </div>

//                 <div className="progress-track">
//                   <div
//                     className="progress-fill"
//                     style={{ width: `${batchProgress}%` }}
//                   />
//                 </div>

//                 <p className="note">
//                   {batchRows.length} of {batchFiles.length} images processed
//                 </p>
//               </section>
//             )}

//             {batchRows.length > 0 && (
//               <>
//                 <div className="metrics four">
//                   <Metric
//                     label="Processed"
//                     value={batchSummary.successful}
//                   />

//                   <Metric
//                     label="Real predictions"
//                     value={batchSummary.real}
//                   />

//                   <Metric
//                     label="Synthetic predictions"
//                     value={batchSummary.synthetic}
//                   />

//                   <Metric
//                     label="Mean quality"
//                     value={fmt(batchSummary.meanQuality)}
//                   />
//                 </div>

//                 <div className="metrics">
//                   <Metric
//                     label="Successful"
//                     value={batchSummary.successful}
//                   />

//                   <Metric
//                     label="Failed"
//                     value={batchSummary.failed}
//                   />

//                   <Metric
//                     label="Total images"
//                     value={batchSummary.total}
//                   />
//                 </div>

//                 <section className="card">
//                   <div className="tablehead">
//                     <h3>Image-level results</h3>

//                     <button
//                       className="secondary"
//                       onClick={() =>
//                         exportCsv(
//                           batchRows,
//                           "histopath-batch-results.csv"
//                         )
//                       }
//                     >
//                       <FileDown size={15} />
//                       Export CSV
//                     </button>
//                   </div>

//                   <ResultsTable rows={batchRows} />
//                 </section>
//               </>
//             )}
//           </>
//         )}

//         {tab === "compare" && (
//           <>
//             <div className="section">
//               <div>
//                 <h2>Cross-generator evaluation</h2>
//                 <p>
//                   Upload multiple images per generator and compare
//                   the complete sets in one evaluation.
//                 </p>
//               </div>
//             </div>

//             <div className="warning">
//               Generator B is reserved for unseen-generator evaluation.
//               Do not use Generator B for training, validation,
//               threshold selection or tuning.
//             </div>

//             <div className="cols compare-cols">
//               <FileSet
//                 title="Generator A · Seen"
//                 subtitle="Upload all selected-generator images."
//                 files={generatorA}
//                 setFiles={files => {
//                   setGeneratorA(files);
//                   setComparison(null);
//                 }}
//               />

//               <FileSet
//                 title="Generator B · Unseen"
//                 subtitle="Upload all unseen-generator images."
//                 files={generatorB}
//                 setFiles={files => {
//                   setGeneratorB(files);
//                   setComparison(null);
//                 }}
//               />
//             </div>

//             <div className="action-row compare-action">
//               <button
//                 className="primary"
//                 disabled={
//                   !generatorA.length ||
//                   !generatorB.length ||
//                   busy ||
//                   !ready
//                 }
//                 onClick={runComparison}
//               >
//                 {busy
//                   ? "Comparing image sets..."
//                   : `Compare ${generatorA.length} vs ${generatorB.length} images`}
//               </button>

//               {(generatorA.length > 0 || generatorB.length > 0) && (
//                 <button
//                   className="secondary"
//                   onClick={() => {
//                     setGeneratorA([]);
//                     setGeneratorB([]);
//                     setComparison(null);
//                   }}
//                 >
//                   Clear both sets
//                 </button>
//               )}
//             </div>

//             {comparison && (
//               <>
//                 <div className="metrics compare-metrics">
//                   <Metric
//                     label="A vs B score-separation AUC"
//                     value={fmt(comparison.a_vs_b_auc)}
//                   />

//                   <Metric
//                     label="Threshold-based group agreement"
//                     value={`${fmt(
//                       comparison.accuracy_at_threshold * 100,
//                       2
//                     )}%`}
//                   />

//                   <Metric
//                     label="Images evaluated"
//                     value={comparison.images_evaluated}
//                   />

//                   <Metric
//                     label="Generator A mean probability"
//                     value={fmt(
//                       comparison.generator_a_mean_probability,
//                       6
//                     )}
//                   />

//                   <Metric
//                     label="Generator B mean probability"
//                     value={fmt(
//                       comparison.generator_b_mean_probability,
//                       6
//                     )}
//                   />

//                   <Metric
//                     label="Decision threshold"
//                     value={fmt(comparison.threshold, 2)}
//                   />
//                 </div>

//                 <section className="card">
//                   <h3>
//                     Confusion matrix · Generator group vs model prediction
//                   </h3>

//                   <p className="note">
//                     Rows are uploaded generator groups; columns are
//                     the model's Real/Synthetic predictions. This is
//                     a descriptive cross-tabulation, not a real-vs-
//                     synthetic ground-truth confusion matrix.
//                   </p>

//                   <div className="matrix-wrap">
//                     <table className="matrix-table">
//                       <thead>
//                         <tr>
//                           <th>Actual upload group</th>
//                           <th>Predicted Real</th>
//                           <th>Predicted Synthetic</th>
//                           <th>Total</th>
//                         </tr>
//                       </thead>

//                       <tbody>
//                         <tr>
//                           <th>Generator A · Seen</th>
//                           <td>
//                             {comparison.confusion_matrix.generator_a.predicted_real}
//                           </td>
//                           <td>
//                             {comparison.confusion_matrix.generator_a.predicted_synthetic}
//                           </td>
//                           <td>{comparison.generator_a_count}</td>
//                         </tr>

//                         <tr>
//                           <th>Generator B · Unseen</th>
//                           <td>
//                             {comparison.confusion_matrix.generator_b.predicted_real}
//                           </td>
//                           <td>
//                             {comparison.confusion_matrix.generator_b.predicted_synthetic}
//                           </td>
//                           <td>{comparison.generator_b_count}</td>
//                         </tr>
//                       </tbody>
//                     </table>
//                   </div>
//                 </section>

//                 <section className="card">
//                   <div className="tablehead">
//                     <h3>Generator image-level results</h3>

//                     <button
//                       className="secondary"
//                       onClick={() =>
//                         exportCsv(
//                           comparison.results,
//                           "histopath-generator-comparison.csv"
//                         )
//                       }
//                     >
//                       <FileDown size={15} />
//                       Export CSV
//                     </button>
//                   </div>

//                   <ResultsTable
//                     rows={comparison.results}
//                     compare
//                   />
//                 </section>

//                 <div className="warning">
//                   {comparison.note}
//                 </div>
//               </>
//             )}
//           </>
//         )}

//         {tab === "model" && (
//           <div className="detailgrid">
//             <section className="card">
//               <Cpu />
//               <h2>ResNet18 backbone</h2>
//               <p>
//                 512-dimensional feature representation. RGB input
//                 resized to 224 × 224 and ImageNet normalized.
//               </p>
//             </section>

//             <section className="card">
//               <Layers />
//               <h2>Two-head architecture</h2>
//               <p>
//                 Quality head: Linear(512,128) → ReLU → Dropout →
//                 Sigmoid. Authenticity head: Linear(512,128) →
//                 ReLU → Dropout → logit.
//               </p>
//             </section>

//             <section className="card wide">
//               <ShieldCheck />
//               <h2>Research safeguards</h2>
//               <p>
//                 Generator B is reserved for unseen-generator testing.
//                 The supplied checkpoint has two outputs only; it is
//                 not a 9-class tissue classifier.
//               </p>
//               <p>This prototype is not a clinical diagnostic system.</p>
//             </section>
//           </div>
//         )}

//         <footer className="mainfoot">
//           HISTOPATH AI AUDITOR · BEYOND FID RESEARCH PROJECT · NOT FOR CLINICAL USE
//         </footer>
//       </main>
//     </div>
//   );
// }

import React, {
  useEffect,
  useMemo,
  useState
} from "react";

import axios from "axios";

import {
  Microscope,
  Upload,
  Activity,
  Gauge,
  Clock3,
  Cpu,
  Layers,
  ShieldCheck,
  FileDown,
  AlertTriangle,
  Image as ImageIcon,
  X,
  CheckCircle2,
  XCircle
} from "lucide-react";


const API =
  import.meta.env.VITE_API_URL ||
  "https://histopath-ai-platform.onrender.com";


const MIN_SCAN_MS = 1300;


const finishScanCycle = async startedAt => {

  if (
    window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
  ) return;

  const remaining =
    MIN_SCAN_MS - (performance.now() - startedAt);

  if (remaining > 0) {
    await new Promise(resolve =>
      window.setTimeout(resolve, remaining)
    );
  }
};


function ScanOverlay({ compact = false }) {

  return (
    <div
      className={`scan-overlay${compact ? " scan-mini" : ""}`}
      aria-hidden="true"
    >
      <div className="scan-line" />

      {!compact && (
        <div className="scan-tag">
          <span /> AI SCANNING
        </div>
      )}
    </div>
  );
}


// Normal number formatter
const fmt = (value, digits = 4) => {

  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) return "—";

  return Number(value).toFixed(digits);
};


// Probability formatter
// Very small probabilities are displayed in scientific notation.
const formatProbability = value => {

  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) return "—";

  const probability = Number(value);

  if (
    probability !== 0 &&
    Math.abs(probability) < 0.000001
  ) {
    return probability.toExponential(6);
  }

  return probability.toFixed(8);
};


function useObjectUrls(files) {

  const signature = files
    .map(file =>
      `${file.name}-${file.size}-${file.lastModified}`
    )
    .join("|");

  const items = useMemo(
    () => files.map(file => ({
      file,
      url: URL.createObjectURL(file),
      key: `${file.name}-${file.size}-${file.lastModified}`
    })),
    [signature]
  );

  useEffect(
    () => () => {
      items.forEach(item =>
        URL.revokeObjectURL(item.url)
      );
    },
    [items]
  );

  return items;
}


function PreviewGrid({
  files,
  onRemove,
  compact = false,
  activeIndex = -1,
  scanning = false
}) {

  const previews = useObjectUrls(files);

  if (!files.length) return null;

  return (
    <div
      className={`preview-grid ${
        compact ? "preview-grid-compact" : ""
      }`}
    >

      {previews.map(({ file, url, key }, index) => (

        <div
          className="preview-item"
          key={`${key}-${index}`}
        >

          <div
            className={`preview-image${
              scanning || index === activeIndex
                ? " scanning"
                : ""
            }`}
          >

            <img src={url} alt={file.name} />

            {(scanning || index === activeIndex) && (
              <ScanOverlay compact />
            )}

          </div>

          <div className="preview-caption">

            <span title={file.name}>
              {file.name}
            </span>

            {onRemove && (

              <button
                type="button"
                className="remove-file"
                onClick={() => onRemove(index)}
                title="Remove image"
              >
                <X size={14} />
              </button>

            )}

          </div>

        </div>

      ))}

    </div>
  );
}


function Metric({ label, value, icon: Icon }) {

  return (
    <div className="metric">

      {Icon && <Icon size={17} />}

      <small>{label}</small>

      <b>{value ?? "—"}</b>

    </div>
  );
}


function FileSet({
  title,
  subtitle,
  files,
  setFiles,
  scanning = false
}) {

  const addFiles = selected => {

    const incoming = Array.from(selected || []);

    setFiles(previous => {

      const keys = new Set(
        previous.map(file =>
          `${file.name}-${file.size}-${file.lastModified}`
        )
      );

      return [
        ...previous,
        ...incoming.filter(file =>
          !keys.has(
            `${file.name}-${file.size}-${file.lastModified}`
          )
        )
      ];
    });
  };

  return (

    <section className="card generator-card">

      <div className="generator-heading">

        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>

        <span className="file-count">
          {files.length} images
        </span>

      </div>

      <label className="drop compact">

        <Upload size={25} />

        <b>Add image files</b>

        <small>
          Choose multiple PNG, JPG or TIFF images
        </small>

        <input
          type="file"
          multiple
          accept="image/png,image/jpeg,image/tiff,image/*"
          disabled={scanning}
          onChange={event => {
            addFiles(event.target.files);
            event.target.value = "";
          }}
        />

      </label>

      <PreviewGrid
        files={files}
        compact
        scanning={scanning}
        onRemove={
          scanning
            ? undefined
            : index =>
                setFiles(previous =>
                  previous.filter((_, i) => i !== index)
                )
        }
      />

      {files.length > 0 && (

        <button
          className="text-button"
          type="button"
          disabled={scanning}
          onClick={() => setFiles([])}
        >
          Clear this generator set
        </button>

      )}

    </section>
  );
}


function ResultsTable({ rows, compare = false }) {

  return (

    <div className="scroll">

      <table>

        <thead>
          <tr>
            <th>Image</th>

            {compare && <th>Generator</th>}

            <th>Prediction</th>
            <th>Quality</th>
            <th>Raw logit</th>
            <th>Synthetic probability</th>
            <th>Latency</th>
            <th>Status</th>
          </tr>
        </thead>

        <tbody>

          {rows.map((row, index) => (

            <tr key={`${row.filename}-${index}`}>

              <td className="filename-cell">
                {row.filename}
              </td>

              {compare && <td>{row.generator}</td>}

              <td>

                {row.predicted_label ? (

                  <span
                    className={`result-pill ${
                      row.predicted_label === "Real"
                        ? "real-pill"
                        : "synthetic-pill"
                    }`}
                  >
                    {row.predicted_label}
                  </span>

                ) : (
                  row.error || "—"
                )}

              </td>

              <td>{fmt(row.quality_score)}</td>

              <td>{fmt(row.synthetic_logit, 5)}</td>

              <td>
                {formatProbability(row.synthetic_probability)}
              </td>

              <td>
                {row.latency_ms == null
                  ? "—"
                  : `${fmt(row.latency_ms, 1)} ms`}
              </td>

              <td>

                {row.status === "failed" || row.error ? (

                  <span className="status-failed">
                    <XCircle size={13} /> Failed
                  </span>

                ) : (

                  <span className="status-success">
                    <CheckCircle2 size={13} /> Success
                  </span>

                )}

              </td>

            </tr>

          ))}

        </tbody>

      </table>

    </div>
  );
}


function exportCsv(rows, filename) {

  if (!rows?.length) return;

  const keys = [
    "filename",
    "generator",
    "predicted_label",
    "quality_score",
    "synthetic_logit",
    "synthetic_probability",
    "threshold",
    "latency_ms",
    "status",
    "error"
  ];

  const quote = value =>
    `"${String(value ?? "").replaceAll('"', '""')}"`;

  const content = [
    keys.join(","),
    ...rows.map(row =>
      keys.map(key => quote(row[key])).join(",")
    )
  ].join("\n");

  const url = URL.createObjectURL(
    new Blob(
      [content],
      { type: "text/csv;charset=utf-8;" }
    )
  );

  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  link.click();

  URL.revokeObjectURL(url);
}


export default function App() {

  const [health, setHealth] = useState(null);

  const [seed, setSeed] = useState("Seed 42");

  const [threshold, setThreshold] = useState(0.5);

  const [tab, setTab] = useState("single");

  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");

  const [singleFile, setSingleFile] = useState(null);

  const [singleImageRatio, setSingleImageRatio] = useState(1);

  const [singleResult, setSingleResult] = useState(null);

  const [batchFiles, setBatchFiles] = useState([]);

  const [batchRows, setBatchRows] = useState([]);

  const [batchProgress, setBatchProgress] = useState(0);

  const [batchRunning, setBatchRunning] = useState(false);

  const [generatorA, setGeneratorA] = useState([]);

  const [generatorB, setGeneratorB] = useState([]);

  const [comparison, setComparison] = useState(null);


  useEffect(() => {

    axios.get(`${API}/api/health`)
      .then(response => setHealth(response.data))
      .catch(() => setHealth({ status: "offline" }));

  }, []);


  const ready = health?.checkpoints?.[seed] === true;

  const processing = busy || batchRunning;


  const singlePreview = useObjectUrls(
    singleFile ? [singleFile] : []
  );


  const batchSummary = useMemo(() => {

    const successful = batchRows.filter(
      row => row.status === "success" && !row.error
    );

    const qualities = successful
      .map(row => Number(row.quality_score))
      .filter(Number.isFinite);

    return {

      total: batchRows.length,

      successful: successful.length,

      failed: batchRows.length - successful.length,

      real: successful.filter(
        row => row.predicted_label === "Real"
      ).length,

      synthetic: successful.filter(
        row => row.predicted_label === "Synthetic"
      ).length,

      meanQuality: qualities.length
        ? qualities.reduce((sum, value) => sum + value, 0) /
          qualities.length
        : null

    };

  }, [batchRows]);


  function resetResults() {

    setSingleResult(null);
    setBatchRows([]);
    setComparison(null);
    setError("");

  }


  async function analyzeSingle() {

    if (!singleFile || processing || !ready) return;

    const scanStartedAt = performance.now();

    setBusy(true);
    setError("");
    setSingleResult(null);

    try {

      const data = new FormData();

      data.append("file", singleFile);
      data.append("seed", seed);
      data.append("threshold", String(threshold));

      const response = await axios.post(
        `${API}/api/predict`,
        data
      );

      await finishScanCycle(scanStartedAt);

      setSingleResult(response.data);

    } catch (e) {

      setError(
        e.response?.data?.detail || e.message
      );

    } finally {

      setBusy(false);

    }
  }


  async function runBatch() {

    if (!batchFiles.length || processing || !ready) return;

    setBatchRunning(true);
    setBatchProgress(0);
    setBatchRows([]);
    setError("");

    const rows = [];

    for (
      let index = 0;
      index < batchFiles.length;
      index++
    ) {

      const file = batchFiles[index];

      try {

        const data = new FormData();

        data.append("file", file);
        data.append("seed", seed);
        data.append("threshold", String(threshold));

        const response = await axios.post(
          `${API}/api/predict`,
          data
        );

        rows.push({
          ...response.data,
          filename: file.name,
          status: "success"
        });

      } catch (e) {

        rows.push({
          filename: file.name,
          status: "failed",
          error: e.response?.data?.detail || e.message
        });

      }

      setBatchRows([...rows]);

      setBatchProgress(
        Math.round(
          ((index + 1) / batchFiles.length) * 100
        )
      );

    }

    setBatchRunning(false);
  }


  async function runComparison() {

    if (
      !generatorA.length ||
      !generatorB.length ||
      processing ||
      !ready
    ) return;

    const scanStartedAt = performance.now();

    setBusy(true);
    setError("");
    setComparison(null);

    try {

      const data = new FormData();

      generatorA.forEach(file =>
        data.append("generator_a", file)
      );

      generatorB.forEach(file =>
        data.append("generator_b", file)
      );

      data.append("seed", seed);
      data.append("threshold", String(threshold));

      const response = await axios.post(
        `${API}/api/compare`,
        data
      );

      await finishScanCycle(scanStartedAt);

      setComparison(response.data);

    } catch (e) {

      setError(
        e.response?.data?.detail || e.message
      );

    } finally {

      setBusy(false);

    }
  }


  const tabs = [
    ["single", "Single analysis"],
    ["batch", "Batch analysis"],
    ["compare", "Cross-generator"],
    ["model", "Model details"]
  ];


  return (

    <div className="shell">

      <aside>

        <div className="brand">

          <div className="logo">
            <Microscope />
          </div>

          <div>
            <b>Histo<span>Path</span> AI</b>
            <small>RESEARCH AUDITOR</small>
          </div>

        </div>


        <label>WORKSPACE</label>


        {tabs.map(([id, title]) => (

          <button
            key={id}
            className={
              tab === id ? "nav active" : "nav"
            }
            disabled={processing}
            onClick={() => setTab(id)}
          >
            {title}
          </button>

        ))}


        <hr />


        <label>MODEL SETTINGS</label>

        <small>Checkpoint / training seed</small>


        <select
          value={seed}
          disabled={processing}
          onChange={event => {
            setSeed(event.target.value);
            resetResults();
          }}
        >

          {[
            "Seed 42",
            "Seed 123",
            "Seed 2024"
          ].map(value => (

            <option key={value}>
              {value}
            </option>

          ))}

        </select>


        <small>
          Decision threshold
          <b className="val">
            {threshold.toFixed(2)}
          </b>
        </small>


        <input
          type="range"
          min=".05"
          max=".95"
          step=".01"
          value={threshold}
          disabled={processing}
          onChange={event => {
            setThreshold(Number(event.target.value));
            setComparison(null);
          }}
        />


        <p className="muted">
          Exploratory threshold. Lock a validation-selected
          threshold before formal unseen-generator evaluation.
        </p>


        <div className="status">
          {health?.status === "ok"
            ? "● API connected"
            : "● API offline"}
        </div>


        <small className="device-line">
          Device: {health?.device || "Checking..."}
        </small>


        <footer>
          BEYOND FID RESEARCH
          <br />
          NOT FOR CLINICAL USE
        </footer>

      </aside>


      <main>

        <header>

          <div>

            <small>
              RESEARCH WORKSPACE / {tab.toUpperCase()}
            </small>

            <h1>
              {{
                single: "Image intelligence",
                batch: "Batch image evaluation",
                compare: "Cross-generator evaluation",
                model: "Model architecture"
              }[tab]}
            </h1>

          </div>

          <span className="online">
            {health?.status === "ok"
              ? "SYSTEM ONLINE"
              : "CONNECTING"}
          </span>

        </header>


        {error && (

          <div className="error">
            <AlertTriangle size={16} />
            {error}
          </div>

        )}


        {health?.status === "ok" && !ready && (

          <div className="warning">
            Selected checkpoint is unavailable.
            Check backend/model_weights/.
          </div>

        )}


        {tab === "single" && (

          <>

            <div className="hero">

              <small>✦ AI-POWERED IMAGE AUDIT</small>

              <h2>Inspect. Evaluate. Understand.</h2>

              <p>
                ResNet18-based colorectal histopathology image
                quality and authenticity research tool.
              </p>

            </div>


            <div className="section">

              <div>
                <h2>Single image analysis</h2>

                <p>
                  Upload one image to evaluate authenticity
                  and image quality.
                </p>
              </div>

              <span className="chip">
                RESEARCH MODE
              </span>

            </div>


            <div className="cols">


              <section className="card">

                <h3>
                  <span>01</span> Input image
                </h3>


                <label
                  className={`drop single-drop${
                    busy ? " scanning" : ""
                  }`}
                  aria-busy={busy}
                >

                  {singlePreview.length ? (

                    <div
                      className="scan-image-frame"
                      style={{
                        "--image-ratio": singleImageRatio
                      }}
                    >

                      <img
                        src={singlePreview[0].url}
                        alt="Selected histopathology"
                        onLoad={event => {

                          const {
                            naturalWidth,
                            naturalHeight
                          } = event.currentTarget;

                          if (naturalWidth && naturalHeight) {

                            setSingleImageRatio(
                              naturalWidth / naturalHeight
                            );

                          }

                        }}
                      />

                      {busy && <ScanOverlay />}

                    </div>

                  ) : (

                    <>
                      <Upload size={30} />
                      <b>Drop image or browse files</b>
                      <small>PNG · JPG · TIFF</small>
                    </>

                  )}


                  <input
                    type="file"
                    accept="image/*"
                    disabled={busy}
                    onChange={event => {

                      const selected =
                        event.target.files?.[0];

                      if (selected) {
                        setSingleFile(selected);
                        setSingleResult(null);
                      }

                      event.target.value = "";

                    }}
                  />

                </label>


                {singleFile && (

                  <div className="selected-file">

                    <ImageIcon size={14} />

                    {singleFile.name}

                    <button
                      className="remove-file"
                      type="button"
                      disabled={busy}
                      aria-label="Remove selected image"
                      onClick={() => {

                        setSingleImageRatio(1);
                        setSingleFile(null);
                        setSingleResult(null);

                      }}
                    >
                      <X size={14} />
                    </button>

                  </div>

                )}


                <button
                  className={`primary${
                    busy ? " is-analyzing" : ""
                  }`}
                  disabled={
                    !singleFile ||
                    processing ||
                    !ready
                  }
                  onClick={analyzeSingle}
                >

                  {busy ? (

                    <>
                      <span className="button-spinner" />
                      Analyzing image...
                    </>

                  ) : (
                    "✦ Analyze image"
                  )}

                </button>

              </section>


              <section className="card">

                <h3>
                  <span>02</span> Analysis results
                </h3>


                {!singleResult ? (

                  <div
                    className={`empty${
                      busy ? " result-loading" : ""
                    }`}
                    role="status"
                  >

                    {busy ? (

                      <>

                        <div className="scan-spinner">
                          <div />
                        </div>

                        <b>Analyzing image...</b>

                        <p>
                          Evaluating authenticity and image quality.
                        </p>

                        <div className="scan-progress">
                          <div />
                        </div>

                      </>

                    ) : (

                      <>

                        <Activity size={35} />

                        <b>
                          {error
                            ? "Analysis unsuccessful"
                            : "Waiting for an image"}
                        </b>

                        <p>
                          {error
                            ? "Check the error message and try again."
                            : "Model predictions will appear here."}
                        </p>

                      </>

                    )}

                  </div>

                ) : (

                  <>

                    <div className="prediction">

                      <div>

                        <small>
                          PREDICTED AUTHENTICITY
                        </small>

                        <strong
                          className={
                            singleResult.predicted_label === "Real"
                              ? "real"
                              : "synthetic"
                          }
                        >
                          {singleResult.predicted_label}
                        </strong>

                      </div>

                    </div>


                    <div className="metrics">

                      <Metric
                        label="Synthetic probability"
                        value={formatProbability(
                          singleResult.synthetic_probability
                        )}
                      />

                      <Metric
                        label="Quality head output"
                        value={fmt(singleResult.quality_score)}
                      />

                      <Metric
                        label="Raw synthetic logit"
                        value={fmt(
                          singleResult.synthetic_logit,
                          5
                        )}
                      />

                      <Metric
                        label="Inference time"
                        value={`${fmt(
                          singleResult.latency_ms,
                          1
                        )} ms`}
                      />

                    </div>


                    <h4>Image diagnostics</h4>


                    <div className="diagnostics">

                      {Object.entries(
                        singleResult.diagnostics || {}
                      ).map(([key, value]) => (

                        <div key={key}>

                          <small>
                            {key.replaceAll("_", " ")}
                          </small>

                          <b>{value}</b>

                        </div>

                      ))}

                    </div>


                    <div className="warning">
                      Quality output on synthetic images is experimental
                      because synthetic samples do not have validated
                      quality targets.
                    </div>

                  </>

                )}

              </section>

            </div>

          </>

        )}


        {tab === "batch" && (

          <>

            <div className="section">

              <div>

                <h2>Batch image evaluation</h2>

                <p>
                  Select as many images as required.
                  Each image is evaluated and listed separately.
                </p>

              </div>

            </div>


            <section className="card">

              <label className="drop batch-drop">

                <Upload size={28} />

                <b>Add multiple images</b>

                <small>
                  {batchFiles.length} images selected · click to browse
                </small>


                <input
                  type="file"
                  multiple
                  accept="image/*"
                  disabled={batchRunning}
                  onChange={event => {

                    const incoming = Array.from(
                      event.target.files || []
                    );

                    setBatchFiles(previous => {

                      const existing = new Set(
                        previous.map(file =>
                          `${file.name}-${file.size}-${file.lastModified}`
                        )
                      );

                      return [
                        ...previous,
                        ...incoming.filter(file =>
                          !existing.has(
                            `${file.name}-${file.size}-${file.lastModified}`
                          )
                        )
                      ];

                    });

                    setBatchRows([]);
                    event.target.value = "";

                  }}
                />

              </label>


              <PreviewGrid
                files={batchFiles}
                activeIndex={
                  batchRunning ? batchRows.length : -1
                }
                onRemove={
                  batchRunning
                    ? undefined
                    : index => {

                        setBatchFiles(previous =>
                          previous.filter((_, i) => i !== index)
                        );

                        setBatchRows([]);

                      }
                }
              />


              <div className="action-row">

                <button
                  className="primary"
                  disabled={
                    !batchFiles.length ||
                    processing ||
                    !ready
                  }
                  onClick={runBatch}
                >

                  {batchRunning
                    ? "Evaluating images..."
                    : `Run batch analysis (${batchFiles.length})`}

                </button>


                {batchFiles.length > 0 && (

                  <button
                    className="secondary"
                    disabled={batchRunning}
                    onClick={() => {

                      setBatchFiles([]);
                      setBatchRows([]);
                      setBatchProgress(0);

                    }}
                  >
                    Clear all
                  </button>

                )}

              </div>

            </section>


            {(batchRunning || batchRows.length > 0) && (

              <section className="card">

                <div className="tablehead">

                  <h3>Processing progress</h3>

                  <b>{batchProgress}%</b>

                </div>


                <div className="progress-track">

                  <div
                    className="progress-fill"
                    style={{
                      width: `${batchProgress}%`
                    }}
                  />

                </div>


                <p className="note">
                  {batchRows.length} of {batchFiles.length}
                  {" "}images processed
                </p>

              </section>

            )}


            {batchRows.length > 0 && (

              <>

                <div className="metrics four">

                  <Metric
                    label="Processed"
                    value={batchSummary.successful}
                  />

                  <Metric
                    label="Real predictions"
                    value={batchSummary.real}
                  />

                  <Metric
                    label="Synthetic predictions"
                    value={batchSummary.synthetic}
                  />

                  <Metric
                    label="Mean quality"
                    value={fmt(batchSummary.meanQuality)}
                  />

                </div>


                <div className="metrics">

                  <Metric
                    label="Successful"
                    value={batchSummary.successful}
                  />

                  <Metric
                    label="Failed"
                    value={batchSummary.failed}
                  />

                  <Metric
                    label="Total images"
                    value={batchSummary.total}
                  />

                </div>


                <section className="card">

                  <div className="tablehead">

                    <h3>Image-level results</h3>

                    <button
                      className="secondary"
                      onClick={() =>
                        exportCsv(
                          batchRows,
                          "histopath-batch-results.csv"
                        )
                      }
                    >
                      <FileDown size={15} />
                      Export CSV
                    </button>

                  </div>

                  <ResultsTable rows={batchRows} />

                </section>

              </>

            )}

          </>

        )}


        {tab === "compare" && (

          <>

            <div className="section">

              <div>

                <h2>Cross-generator evaluation</h2>

                <p>
                  Upload multiple images per generator and compare
                  the complete sets in one evaluation.
                </p>

              </div>

            </div>


            <div className="warning">
              Generator B is reserved for unseen-generator evaluation.
              Do not use Generator B for training, validation,
              threshold selection or tuning.
            </div>


            <div className="cols compare-cols">

              <FileSet
                title="Generator A · Seen"
                subtitle="Upload all selected-generator images."
                files={generatorA}
                scanning={busy}
                setFiles={files => {
                  setGeneratorA(files);
                  setComparison(null);
                }}
              />


              <FileSet
                title="Generator B · Unseen"
                subtitle="Upload all unseen-generator images."
                files={generatorB}
                scanning={busy}
                setFiles={files => {
                  setGeneratorB(files);
                  setComparison(null);
                }}
              />

            </div>


            <div className="action-row compare-action">

              <button
                className="primary"
                disabled={
                  !generatorA.length ||
                  !generatorB.length ||
                  processing ||
                  !ready
                }
                onClick={runComparison}
              >

                {busy
                  ? "Comparing image sets..."
                  : `Compare ${generatorA.length} vs ${generatorB.length} images`}

              </button>


              {(generatorA.length > 0 || generatorB.length > 0) && (

                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() => {

                    setGeneratorA([]);
                    setGeneratorB([]);
                    setComparison(null);

                  }}
                >
                  Clear both sets
                </button>

              )}

            </div>


            {comparison && (

              <>

                <div className="metrics compare-metrics">

                  <Metric
                    label="A vs B score-separation AUC"
                    value={fmt(comparison.a_vs_b_auc)}
                  />

                  <Metric
                    label="Threshold-based group agreement"
                    value={`${fmt(
                      comparison.accuracy_at_threshold * 100,
                      2
                    )}%`}
                  />

                  <Metric
                    label="Images evaluated"
                    value={comparison.images_evaluated}
                  />

                  <Metric
                    label="Generator A mean probability"
                    value={formatProbability(
                      comparison.generator_a_mean_probability
                    )}
                  />

                  <Metric
                    label="Generator B mean probability"
                    value={formatProbability(
                      comparison.generator_b_mean_probability
                    )}
                  />

                  <Metric
                    label="Decision threshold"
                    value={fmt(comparison.threshold, 2)}
                  />

                </div>


                <section className="card">

                  <h3>
                    Confusion matrix · Generator group vs model prediction
                  </h3>

                  <p className="note">
                    Rows are uploaded generator groups; columns are
                    the model's Real/Synthetic predictions. This is
                    a descriptive cross-tabulation, not a real-vs-
                    synthetic ground-truth confusion matrix.
                  </p>


                  <div className="matrix-wrap">

                    <table className="matrix-table">

                      <thead>
                        <tr>
                          <th>Actual upload group</th>
                          <th>Predicted Real</th>
                          <th>Predicted Synthetic</th>
                          <th>Total</th>
                        </tr>
                      </thead>


                      <tbody>

                        <tr>

                          <th>Generator A · Seen</th>

                          <td>
                            {comparison.confusion_matrix.generator_a.predicted_real}
                          </td>

                          <td>
                            {comparison.confusion_matrix.generator_a.predicted_synthetic}
                          </td>

                          <td>
                            {comparison.generator_a_count}
                          </td>

                        </tr>


                        <tr>

                          <th>Generator B · Unseen</th>

                          <td>
                            {comparison.confusion_matrix.generator_b.predicted_real}
                          </td>

                          <td>
                            {comparison.confusion_matrix.generator_b.predicted_synthetic}
                          </td>

                          <td>
                            {comparison.generator_b_count}
                          </td>

                        </tr>

                      </tbody>

                    </table>

                  </div>

                </section>


                <section className="card">

                  <div className="tablehead">

                    <h3>Generator image-level results</h3>

                    <button
                      className="secondary"
                      onClick={() =>
                        exportCsv(
                          comparison.results,
                          "histopath-generator-comparison.csv"
                        )
                      }
                    >
                      <FileDown size={15} />
                      Export CSV
                    </button>

                  </div>


                  <ResultsTable
                    rows={comparison.results}
                    compare
                  />

                </section>


                <div className="warning">
                  {comparison.note}
                </div>

              </>

            )}

          </>

        )}


        {tab === "model" && (

          <div className="detailgrid">

            <section className="card">

              <Cpu />

              <h2>ResNet18 backbone</h2>

              <p>
                512-dimensional feature representation.
                RGB input resized to 224 × 224 and
                ImageNet normalized.
              </p>

            </section>


            <section className="card">

              <Layers />

              <h2>Two-head architecture</h2>

              <p>
                Quality head: Linear(512,128) → ReLU → Dropout →
                Sigmoid. Authenticity head: Linear(512,128) →
                ReLU → Dropout → logit.
              </p>

            </section>


            <section className="card wide">

              <ShieldCheck />

              <h2>Research safeguards</h2>

              <p>
                Generator B is reserved for unseen-generator testing.
                The supplied checkpoint has two outputs only; it is
                not a 9-class tissue classifier.
              </p>

              <p>
                This prototype is not a clinical diagnostic system.
              </p>

            </section>

          </div>

        )}


        <footer className="mainfoot">
          HISTOPATH AI AUDITOR · BEYOND FID RESEARCH PROJECT · NOT FOR CLINICAL USE
        </footer>

      </main>

    </div>

  );
}
