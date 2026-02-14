import { useState } from "react";
import axios from "../../api/axios";
import "./Upload.css";

function Upload({ onUploaded, onWellCreated }) {
  const [file, setFile] = useState(null);
  const [wellName, setWellName] = useState("");
  const [saveToHistory, setSaveToHistory] = useState(true);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async () => {
    if (!file) {
      alert("Select a LAS file");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("wellName", wellName || file.name);
    formData.append("saveToHistory", saveToHistory ? "true" : "false");

    try {
      setUploading(true);
      const res = await axios.post("/wells/upload", formData);

      if (onUploaded && res.data?.parsed) {
        onUploaded(res.data.parsed);
      }
      if (onWellCreated && res.data?.well) {
        onWellCreated(res.data.well);
      }
    } catch (err) {
      console.error(err);
      alert("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="card upload-card">
      <h2>Upload LAS File</h2>

      <input
        type="file"
        accept=".las"
        onChange={(e) => setFile(e.target.files[0])}
      />

      <input
        type="text"
        placeholder="Well name"
        value={wellName}
        onChange={(e) => setWellName(e.target.value)}
      />

      <label className="toggle-row">
        <input
          type="checkbox"
          checked={saveToHistory}
          onChange={(e) => setSaveToHistory(e.target.checked)}
        />
        <span>Save well to history</span>
      </label>

      <button type="button" onClick={handleUpload} disabled={uploading}>
        {uploading ? "Uploading..." : "Upload"}
      </button>

      {uploading && (
        <div className="loading-overlay">
          <div className="spinner" />
          <span>Parsing LAS and preparing plot...</span>
        </div>
      )}
    </div>
  );
}

export default Upload;
