import React, { useEffect, useState } from "react";
import { FiRefreshCw, FiFolder } from "react-icons/fi";
import FileCard from "../components/FileCard";
import { listFiles } from "../services/api";

export default function FilesPage() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const fetchFiles = async () => {
    setLoading(true);
    setError("");
    try {
      const { files: data } = await listFiles();
      setFiles(data || []);
    } catch (err) {
      setError("⚠️ Backend not connected. To run locally: start LocalStack with docker-compose up, then refresh.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchFiles(); }, []);

  const handleDeleted = (key) => setFiles((prev) => prev.filter((f) => f.key !== key));

  const filtered = files.filter((f) =>
    f.fileName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <h1 style={styles.title}>My Files</h1>
        <button onClick={fetchFiles} style={styles.refreshBtn}>
          <FiRefreshCw /> Refresh
        </button>
      </div>

      <input
        type="text"
        placeholder="Search files..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={styles.search}
      />

      {loading && <p style={styles.info}>Loading files…</p>}
      {error && <p style={styles.error}>{error}</p>}

      {!loading && !error && filtered.length === 0 && (
        <div style={styles.empty}>
          <FiFolder size={56} color="#d1d5db" />
          <p>{search ? "No files match your search." : "No files uploaded yet."}</p>
        </div>
      )}

      <div style={styles.grid}>
        {filtered.map((file) => (
          <FileCard key={file.key} file={file} onDeleted={handleDeleted} />
        ))}
      </div>
    </div>
  );
}

const styles = {
  page: { maxWidth: 900, margin: "40px auto", padding: "0 24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  title: { fontSize: 28, fontWeight: 700, color: "#1e3a8a", margin: 0 },
  refreshBtn: {
    display: "flex", alignItems: "center", gap: 6,
    padding: "8px 16px", background: "#f3f4f6", border: "1px solid #e5e7eb",
    borderRadius: 8, cursor: "pointer", fontSize: 14, color: "#374151",
  },
  search: {
    width: "100%", padding: "10px 14px", borderRadius: 8,
    border: "1px solid #d1d5db", fontSize: 14, marginBottom: 24, boxSizing: "border-box",
  },
  info: { textAlign: "center", color: "#6b7280" },
  error: { color: "#dc2626", textAlign: "center" },
  empty: { textAlign: "center", color: "#9ca3af", marginTop: 60, fontSize: 16 },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
    gap: 20,
  },
};
