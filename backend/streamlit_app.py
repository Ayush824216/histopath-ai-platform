from pathlib import Path
import io, time
import numpy as np
import streamlit as st
import torch
from PIL import Image
from sklearn.metrics import roc_auc_score
from model import QualityAuditor, MEAN, STD

BASE = Path(__file__).resolve().parent
WEIGHTS = BASE / "model_weights"
CHECKPOINTS = {
    "Seed 42": "best_auditor_seed42.pt",
    "Seed 123": "best_auditor_seed123.pt",
    "Seed 2024": "best_auditor_seed2024.pt",
}

st.set_page_config(page_title="HistoPath AI Auditor", page_icon="🔬", layout="wide")
st.markdown("""
<style>
.stApp{background:#090914;color:#f5f1fa}
section[data-testid="stSidebar"]{background:#101018}
h1,h2,h3{color:#f7f0ff}
div[data-testid="stMetric"]{background:#17141e;border:1px solid #49305f;padding:12px;border-radius:12px}
.stButton>button{background:#7025a8;color:white;border:0;border-radius:10px}
</style>
""", unsafe_allow_html=True)

@st.cache_resource(max_entries=1, show_spinner=False)
def load_model(seed):
    path = WEIGHTS / CHECKPOINTS[seed]
    if not path.is_file():
        raise FileNotFoundError(f"Checkpoint not found: {path}")
    state = torch.load(path, map_location="cpu", weights_only=True)
    model = QualityAuditor()
    model.load_state_dict(state, strict=True)
    model.eval()
    return model

def decode(upload):
    try:
        image = Image.open(io.BytesIO(upload.getvalue()))
        image.load()
        return image.convert("RGB")
    except Exception as exc:
        raise ValueError("Unsupported or corrupted image file.") from exc

def preprocess(image):
    image = image.convert("RGB")
    if image.size != (224, 224):
        image = image.resize((224, 224), Image.Resampling.BILINEAR)
    arr = np.asarray(image, dtype=np.float32).transpose(2, 0, 1) / 255.0
    arr = (arr - MEAN) / STD
    return torch.from_numpy(np.ascontiguousarray(arr)).unsqueeze(0)

def predict(image, model, threshold):
    x = preprocess(image)
    start = time.perf_counter()
    with torch.inference_mode():
        quality, logit_tensor = model(x)
        logit = logit_tensor.reshape(-1)[0]
        probability = torch.sigmoid(logit.to(torch.float64)).item()
        quality_score = quality.reshape(-1)[0].item()
        raw_logit = logit.item()
    return {
        "quality_score": float(quality_score),
        "synthetic_logit": float(raw_logit),
        "synthetic_probability": float(probability),
        "predicted_label": "Synthetic" if probability >= threshold else "Real",
        "threshold": float(threshold),
        "latency_ms": (time.perf_counter() - start) * 1000,
    }

def get_model(seed):
    try:
        return load_model(seed)
    except Exception as exc:
        st.error(f"Checkpoint loading failed: {exc}")
        st.stop()

st.sidebar.title("🔬 HistoPath AI")
st.sidebar.caption("RESEARCH AUDITOR")
seed = st.sidebar.selectbox("Checkpoint / training seed", list(CHECKPOINTS))
threshold = st.sidebar.slider("Decision threshold", 0.01, 0.99, 0.50, 0.01)
st.sidebar.caption("Use a validation-selected threshold for formal evaluation.")
st.sidebar.success("Inference device: CPU")
st.sidebar.caption("Beyond FID research · Not for clinical use")

st.title("HistoPath AI Auditor")
st.subheader("Inspect. Evaluate. Understand.")
st.caption("ResNet18-based colorectal histopathology image quality and authenticity research tool.")

single, batch, compare, details = st.tabs(
    ["Single analysis", "Batch analysis", "Cross-generator", "Model details"]
)

with single:
    st.header("Single image analysis")
    file = st.file_uploader("Upload image", type=["png","jpg","jpeg","tif","tiff"], key="single")
    if file:
        image = decode(file)
        left, right = st.columns(2)
        left.image(image, caption=file.name, use_container_width=True)
        if left.button("Analyse image", use_container_width=True):
            model = get_model(seed)
            with st.spinner("Running inference..."):
                result = predict(image, model, threshold)
            with right:
                st.subheader(f"Predicted authenticity: {result['predicted_label']}")
                c1,c2 = st.columns(2)
                c1.metric("Synthetic probability", f"{result['synthetic_probability']:.8g}")
                c2.metric("Quality head output", f"{result['quality_score']:.4f}")
                c3,c4 = st.columns(2)
                c3.metric("Raw synthetic logit", f"{result['synthetic_logit']:.5f}")
                c4.metric("Inference time", f"{result['latency_ms']:.1f} ms")
                gray = np.asarray(image.convert("L"), dtype=np.float32)
                sharp = (np.var(np.diff(gray,axis=0))+np.var(np.diff(gray,axis=1)))/2
                st.write("**Image diagnostics**")
                st.json({
                    "width": image.width, "height": image.height,
                    "brightness_0_255": round(float(gray.mean()),2),
                    "contrast_std": round(float(gray.std()),2),
                    "sharpness_proxy": round(float(sharp),2),
                })
                st.warning("Quality output on synthetic images is experimental because synthetic samples do not have validated quality targets.")
    else:
        st.info("Upload one image to begin.")

with batch:
    st.header("Batch image analysis")
    files = st.file_uploader("Upload multiple images", type=["png","jpg","jpeg","tif","tiff"], accept_multiple_files=True, key="batch")
    if st.button("Analyse batch", disabled=not files):
        model = get_model(seed)
        rows = []
        progress = st.progress(0)
        for i, f in enumerate(files):
            try:
                out = predict(decode(f), model, threshold)
                rows.append({"filename": f.name, **out, "error": ""})
            except Exception as exc:
                rows.append({"filename": f.name, "error": str(exc)})
            progress.progress((i+1)/len(files))
        good = [r for r in rows if not r.get("error")]
        real = sum(r["predicted_label"] == "Real" for r in good)
        synthetic = sum(r["predicted_label"] == "Synthetic" for r in good)
        a,b,c,d = st.columns(4)
        a.metric("Total",len(files)); b.metric("Successful",len(good))
        c.metric("Predicted real",real); d.metric("Predicted synthetic",synthetic)
        st.dataframe(rows, use_container_width=True)
        if good:
            import pandas as pd
            st.download_button("Download CSV", pd.DataFrame(rows).to_csv(index=False), "batch_results.csv", "text/csv")

with compare:
    st.header("Cross-generator comparison")
    st.caption("Generator B must remain unseen during training, threshold selection and tuning.")
    a_col,b_col = st.columns(2)
    with a_col:
        files_a = st.file_uploader("Generator A images", type=["png","jpg","jpeg","tif","tiff"], accept_multiple_files=True, key="gen_a")
    with b_col:
        files_b = st.file_uploader("Generator B images", type=["png","jpg","jpeg","tif","tiff"], accept_multiple_files=True, key="gen_b")
    if st.button("Compare generators", disabled=not files_a or not files_b):
        model = get_model(seed)
        scores_a, scores_b, errors = [], [], []
        all_files = [(f,scores_a) for f in files_a] + [(f,scores_b) for f in files_b]
        progress = st.progress(0)
        for i,(f,dest) in enumerate(all_files):
            try:
                dest.append(predict(decode(f),model,threshold)["synthetic_probability"])
            except Exception as exc:
                errors.append(f"{f.name}: {exc}")
            progress.progress((i+1)/len(all_files))
        if scores_a and scores_b:
            labels = np.array([0]*len(scores_a)+[1]*len(scores_b))
            auc = roc_auc_score(labels, np.array(scores_a+scores_b))
            x,y,z = st.columns(3)
            x.metric("Generator A images",len(scores_a))
            y.metric("Generator B images",len(scores_b))
            z.metric("A-vs-B score-separation AUC",f"{auc:.4f}")
            st.write(f"Generator A mean probability: **{np.mean(scores_a):.6g}**")
            st.write(f"Generator B mean probability: **{np.mean(scores_b):.6g}**")
            st.info("A-vs-B AUC measures score separation between generator sets; it is not real-vs-synthetic AUC.")
        else:
            st.error("At least one successfully processed image is required in each set.")
        if errors:
            st.warning("Some files failed:\\n" + "\\n".join(errors))

with details:
    st.header("Model details")
    st.write("**Architecture:** ResNet18 backbone with two output heads.")
    st.write("- Quality head: sigmoid scalar output.")
    st.write("- Authenticity head: raw synthetic logit; sigmoid applied at inference.")
    st.write(f"**Checkpoint:** {seed} (`{CHECKPOINTS[seed]}`)")
    st.write(f"**Checkpoint available:** {(WEIGHTS / CHECKPOINTS[seed]).is_file()}")
    st.warning("Research prototype only; not for clinical use. Do not use Generator B for training or threshold tuning.")
