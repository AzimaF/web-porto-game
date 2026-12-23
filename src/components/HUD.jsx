import React, { useEffect, useState } from 'react';
import { ExternalLink, Code2, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { PROJECTS } from '../data/portfolioData';

// Layar 100% bersih tanpa tombol panah — hanya menampilkan modal detail saat tenda diklik.
export default function HUD({
  hikerPosRef,
  selectedExperience,
  onCloseExperience,
  selectedProject,
  onCloseProject,
  showMap,
  onCloseMap,
}) {
  const activeProject = selectedProject;

  useEffect(() => {
    if (!activeProject && !showMap) return;
    const onKey = (e) => {
      if (e.code === 'Escape') {
        if (hikerPosRef?.current) {
          hikerPosRef.current.isSitting = false;
          hikerPosRef.current.focusCam = null;
          hikerPosRef.current.autoWalkTo = null;
        }
        if (activeProject) onCloseProject();
        if (showMap) onCloseMap();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeProject, showMap, hikerPosRef, onCloseProject, onCloseMap]);

  return (
    <>
      {/* MODE LIHAT MADING 3D: tanpa tombol exit, cukup klik layar mana saja untuk langsung keluar! */}
      {showMap && (
        <div
          onClick={() => {
            if (hikerPosRef?.current) hikerPosRef.current.focusCam = null;
            onCloseMap();
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 40,
            cursor: 'pointer',
          }}
        />
      )}

      {/* MODAL DETAIL PENGALAMAN (POS 1) */}
      {selectedExperience && (
        <div className="modal-backdrop" onClick={onCloseExperience}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: 12,
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: 999,
                    background: `${selectedExperience.tentColor}33`,
                    color: selectedExperience.accentColor,
                    marginBottom: 8,
                  }}
                >
                  POS 1 • {selectedExperience.period}
                </span>
                <h2 style={{ fontSize: 22, fontWeight: 800, color: '#fff' }}>
                  {selectedExperience.role}
                </h2>
                <div style={{ fontSize: 14, color: '#94a3b8', marginTop: 2 }}>
                  {selectedExperience.company}
                </div>
              </div>
              <button className="close-btn" onClick={onCloseExperience} aria-label="Tutup">
                <X size={18} />
              </button>
            </div>

            <p style={{ marginTop: 14, fontSize: 14, lineHeight: 1.6, color: '#e2e8f0' }}>
              {selectedExperience.shortDesc}
            </p>

            <ul
              style={{
                marginTop: 14,
                paddingLeft: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                fontSize: 13.5,
                color: '#cbd5e1',
                lineHeight: 1.5,
              }}
            >
              {selectedExperience.details.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>

            <div style={{ marginTop: 18, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {selectedExperience.tags.map((tag) => (
                <span key={tag} className="tag-pill">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODE LIHAT PROYEK 3D DI WARUNG NYAK JOHN: tanpa tombol exit/silang — tekan Esc atau WASD untuk langsung keluar! */}
    </>
  );
}
