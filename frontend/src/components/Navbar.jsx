import React from "react";
import { NavLink } from "react-router-dom";
import { FiCloud, FiUpload, FiFolder } from "react-icons/fi";

export default function Navbar() {
  return (
    <nav style={styles.nav}>
      <div style={styles.brand}>
        <FiCloud size={24} />
        <span style={styles.brandText}>Cloud Files</span>
      </div>
      <div style={styles.links}>
        <NavLink to="/upload" style={({ isActive }) => ({ ...styles.link, ...(isActive ? styles.active : {}) })}>
          <FiUpload /> Upload
        </NavLink>
        <NavLink to="/files" style={({ isActive }) => ({ ...styles.link, ...(isActive ? styles.active : {}) })}>
          <FiFolder /> My Files
        </NavLink>
      </div>
    </nav>
  );
}

const styles = {
  nav: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "14px 32px",
    background: "#1e3a8a",
    color: "white",
    boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
  },
  brand: { display: "flex", alignItems: "center", gap: 10, fontSize: 20, fontWeight: "bold" },
  brandText: { letterSpacing: 1 },
  links: { display: "flex", gap: 24 },
  link: {
    color: "rgba(255,255,255,0.75)",
    textDecoration: "none",
    display: "flex",
    alignItems: "center",
    gap: 6,
    fontSize: 15,
    padding: "6px 12px",
    borderRadius: 6,
    transition: "all 0.2s",
  },
  active: { color: "white", background: "rgba(255,255,255,0.15)" },
};
