import React, { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { FiUploadCloud, FiCheckCircle, FiAlertCircle } from "react-icons/fi";
import { getUploadUrl, uploadFileToS3 } from "../services/api";

export default function UploadPage() {
  const [userEmail, setUserEmail] = useState("");
  const [uploads, setUploads] = useState([]); // { file, status, progress, error }

  const onDrop = useCallback((acceptedFiles) => {
    const newUploads = acceptedFiles.map((file) => ({
      file,
      status: "pending",
      progress: 0,
      error: null,
    }));
    setUploads((prev) => [...prev, ...newUploads]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop });

  const handleUploadAll = async () => {
    if (!userEmail) { alert("Please enter your email to receive upload notifications."); return; }

    const pending = uploads.filter((u) => u.status === "pending");
    if (!pending.length) { alert("No files pending upload."); return; }

    for (let i = 0; i < uploads.length; i++) {
      if (uploads[i].status !== "pending") continue;

      setUploads((prev) =>
        prev.map((u, idx) => idx === i ? { ...u, status: "uploading" } : u)
      );

      try {
        const { uploadUrl } = await getUploadUrl(
          uploads[i].file.name,
          uploads[i].file.type,
          uploads[i].file.size,
          userEmail
        );
        await uploadFileToS3(uploadUrl, uploads[i].file);

        setUploads((prev) =>
          prev.map((u, idx) => idx === i ? { ...u, status: "done" } : u)
        );
      } catch (err) {
        setUploads((prev) =>
          prev.map((u, idx) => idx === i ? { ...u, status: "error", error: err.message } : u)
        );
      }
    }
  };

  const removeFile = (idx) => setUploads((prev) => prev.filter((_, i) => i !== idx));
  const clearAll = () => setUploads([]);

  return (
    <div style={styles.page}>
      <h1 style={styles.title}>Upload Files</h1>

      <div style={styles.emailRow}>
        <input
          type="email"
          placeholder="Your email (for upload confirmation)"
          value={userEmail}
          onChange={(e) => setUserEmail(e.target.value)}
          style={styles.emailInput}
        />
      </div>

      <div {...getRootProps()} style={{ ...styles.dropzone, ...(isDragActive ? styles.dropzoneActive : {}) }}>
        <input {...getInputProps()} />
        <FiUploadCloud size={48} color="#2563eb" />
        <p style={styles.dropText}>
          {isDragActive ? "Drop files here..." : "Drag & drop files here, or click to browse"}
        </p>
        <p style={styles.dropHint}>Any file type supported</p>
      </div>

      {uploads.length > 0 && (
        <div style={styles.fileList}>
          <div style={styles.listHeader}>
            <span>{uploads.length} file(s) queued</span>
            <button onClick={clearAll} style={styles.clearBtn}>Clear All</button>
          </div>
          {uploads.map((u, idx) => (
            <div key={idx} style={styles.fileRow}>
              <div style={styles.fileInfo}>
                <span style={styles.fileName}>{u.file.name}</span>
                <span style={styles.fileSize}>{(u.file.size / 1024).toFixed(1)} KB</span>
              </div>
              <div style={styles.fileStatus}>
                {u.status === "done" && <FiCheckCircle color="#16a34a" size={20} />}
                {u.status === "error" && <span style={styles.errText}><FiAlertCircle color="#dc2626" /> {u.error}</span>}
                {u.status === "uploading" && <span style={styles.uploadingText}>Uploading…</span>}
                {u.status === "pending" && (
                  <button onClick={() => removeFile(idx)} style={styles.removeBtn}>✕</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        onClick={handleUploadAll}
        disabled={!uploads.some((u) => u.status === "pending")}
        style={styles.uploadBtn}
      >
        Upload All Files
      </button>
    </div>
  );
}

const styles = {
  page: { maxWidth: 700, margin: "40px auto", padding: "0 24px" },
  title: { fontSize: 28, fontWeight: 700, marginBottom: 24, color: "#1e3a8a" },
  emailRow: { marginBottom: 20 },
  emailInput: {
    width: "100%", padding: "10px 14px", borderRadius: 8,
    border: "1px solid #d1d5db", fontSize: 14, boxSizing: "border-box",
  },
  dropzone: {
    border: "2px dashed #93c5fd", borderRadius: 12, padding: "48px 24px",
    textAlign: "center", cursor: "pointer", background: "#eff6ff",
    transition: "all 0.2s",
  },
  dropzoneActive: { borderColor: "#2563eb", background: "#dbeafe" },
  dropText: { fontSize: 16, color: "#1e40af", margin: "12px 0 4px", fontWeight: 500 },
  dropHint: { fontSize: 13, color: "#93c5fd", margin: 0 },
  fileList: {
    marginTop: 24, border: "1px solid #e5e7eb", borderRadius: 10, overflow: "hidden",
  },
  listHeader: {
    display: "flex", justifyContent: "space-between", alignItems: "center",
    padding: "10px 16px", background: "#f9fafb", borderBottom: "1px solid #e5e7eb",
    fontSize: 14, color: "#6b7280",
  },
  clearBtn: { background: "none", border: "none", color: "#6b7280", cursor: "pointer", fontSize: 13 },
  fileRow: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "10px 16px", borderBottom: "1px solid #f3f4f6",
  },
  fileInfo: { display: "flex", flexDirection: "column", gap: 2 },
  fileName: { fontSize: 14, fontWeight: 500, color: "#111827" },
  fileSize: { fontSize: 12, color: "#9ca3af" },
  fileStatus: { display: "flex", alignItems: "center", gap: 8 },
  uploadingText: { fontSize: 13, color: "#2563eb" },
  errText: { fontSize: 13, color: "#dc2626", display: "flex", alignItems: "center", gap: 4 },
  removeBtn: { background: "none", border: "none", cursor: "pointer", color: "#9ca3af", fontSize: 16 },
  uploadBtn: {
    marginTop: 24, width: "100%", padding: "12px", background: "#2563eb",
    color: "white", border: "none", borderRadius: 10, fontSize: 16,
    fontWeight: 600, cursor: "pointer",
  },
};
