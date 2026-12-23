import React, { useEffect, useState } from 'react';
import { ExternalLink, Code2, X, ChevronLeft, ChevronRight, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import { PROJECTS } from '../data/portfolioData';

// Layar desktop 100% bersih; pada tampilan HP/touch muncul kontrol D-Pad (maju, mundur, kiri, kanan) ala Bruno Simon.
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
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    const checkTouch = () => {
      const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      const small = window.innerWidth <= 900;
      setIsTouchDevice(coarse || small || 'ontouchstart' in window);
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  const triggerKey = (code, pressed) => {
    window.dispatchEvent(new KeyboardEvent(pressed ? 'keydown' : 'keyup', { code }));
  };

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

      {/* KONTROL SENTUH HP (Maju, Mundur, Kiri, Kanan) — hanya muncul di layar HP/touch saat tidak ada modal */}
      {isTouchDevice && !showMap && !selectedExperience && !activeProject && (
        <div
          style={{
            position: 'fixed',
            bottom: 26,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 35,
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 56px)',
            gridTemplateRows: 'repeat(2, 56px)',
            gap: 10,
            userSelect: 'none',
            WebkitUserSelect: 'none',
            touchAction: 'none',
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div />
          {[
            { code: 'KeyW', icon: <ArrowUp size={24} />, label: 'Maju', gridCol: 2, gridRow: 1 },
            { code: 'KeyA', icon: <ArrowLeft size={24} />, label: 'Kiri', gridCol: 1, gridRow: 2 },
            { code: 'KeyS', icon: <ArrowDown size={24} />, label: 'Mundur', gridCol: 2, gridRow: 2 },
            { code: 'KeyD', icon: <ArrowRight size={24} />, label: 'Kanan', gridCol: 3, gridRow: 2 },
          ].map((btn) => (
            <button
              key={btn.code}
              type="button"
              aria-label={btn.label}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                triggerKey(btn.code, true);
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                e.stopPropagation();
                triggerKey(btn.code, false);
              }}
              onPointerLeave={() => triggerKey(btn.code, false)}
              onPointerCancel={() => triggerKey(btn.code, false)}
              style={{
                gridColumn: btn.gridCol,
                gridRow: btn.gridRow,
                width: 56,
                height: 56,
                borderRadius: 16,
                border: '1.5px solid rgba(255, 255, 255, 0.35)',
                background: 'rgba(15, 23, 42, 0.58)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 6px 18px rgba(0, 0, 0, 0.35)',
                touchAction: 'none',
              }}
            >
              {btn.icon}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
