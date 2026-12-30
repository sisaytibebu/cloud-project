import React, { useState } from "react";
import { FiDownload, FiTrash2, FiShare2, FiFile } from "react-icons/fi";
import { getDownloadUrl, deleteFile, shareFile } from "../services/api";

export default function FileCard({ file, onDeleted }) {
  const [shareEmail, setShareEmail] = useState("");
  const [showShareInput, setShowShareInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const fileSizeKB = (file.size / 1024).toFixed(1);
  const uploadedDate = new Date(file.lastModified).toLocaleDateString();

  const handleDownload = async () => {
    try {
      setLoading(true);
      const { downloadUrl } = await getDownloadUrl(file.key);
      window.open(downloadUrl, "_blank");
    } catch (err) {
      setMessage("Failed to get download link.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${file.fileName}"?`)) return;
    try {
      setLoading(true);
      await deleteFile(file.key);
      setMessage("Deleted!");
      onDeleted(file.key);
    } catch (err) {
      setMessage("Failed to delete file.");
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    if (!shareEmail) { setMessage("Enter a recipient email."); return; }
    try {
      setLoading(true);
      const { shareUrl } = await shareFile(file.key, shareEmail);
      await navigator.clipboard.writeText(shareUrl).catch(() => {});
      setMessage("Link copied to clipboard! Email notification sent.");
      setShowShareInput(false);
      setShareEmail("");
    } catch (err) {
      setMessage("Failed to generate share link.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <FiFile size={28} color="#2563eb" />
        <div style={styles.meta}>
          <div style={styles.name} title={file.fileName}>{file.fileName}</div>
          <div style={styles.info}>{fileSizeKB} KB &bull; {uploadedDate}</div>
        </div>
      </div>

      <div style={styles.actions}>
        <button onClick={handleDownload} disabled={loading} style={{ ...styles.btn, ...styles.downloadBtn }}>
          <FiDownload /> Download
        </button>
        <button onClick={() => setShowShareInput(!showShareInput)} style={{ ...styles.btn, ...styles.shareBtn }}>
          <FiShare2 /> Share
        </button>
        <button onClick={handleDelete} disabled={loading} style={{ ...styles.btn, ...styles.deleteBtn }}>
          <FiTrash2 /> Delete
        </button>
      </div>

      {showShareInput && (
        <div style={styles.shareBox}>
          <input
            type="email"
            placeholder="Recipient email address"
            value={shareEmail}
            onChange={(e) => setShareEmail(e.target.value)}
            style={styles.input}
          />
          <button onClick={handleShare} disabled={loading} style={{ ...styles.btn, ...styles.downloadBtn }}>
            Send Link
          </button>
        </div>
      )}

      {message && <div style={styles.message}>{message}</div>}
    </div>
  );
}

const styles = {
  card: {
    background: "white",
    borderRadius: 12,
    padding: "20px 24px",
    boxShadow: "0 2px 12px rgba(0,0,0,0.08)",
    display: "flex",
    flexDirection: "column",
    gap: 14,
    border: "1px solid #e5e7eb",
  },
  header: { display: "flex", alignItems: "center", gap: 14 },
  meta: { flex: 1, overflow: "hidden" },
  name: { fontWeight: 600, fontSize: 15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  info: { fontSize: 13, color: "#6b7280", marginTop: 2 },
  actions: { display: "flex", gap: 10, flexWrap: "wrap" },
  btn: {
    display: "flex", alignItems: "center", gap: 6,
    padding: "7px 14px", borderRadius: 7, border: "none",
    cursor: "pointer", fontSize: 13, fontWeight: 500,
  },
  downloadBtn: { background: "#2563eb", color: "white" },
  shareBtn: { background: "#f3f4f6", color: "#374151" },
  deleteBtn: { background: "#fee2e2", color: "#b91c1c" },
  shareBox: { display: "flex", gap: 10 },
  input: {
    flex: 1, padding: "8px 12px", borderRadius: 7, border: "1px solid #d1d5db", fontSize: 14,
  },
  message: { fontSize: 13, color: "#16a34a", fontWeight: 500 },
};
