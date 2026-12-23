import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

// Layar desktop 100% bersih; pada tampilan HP/touch muncul joystick lingkaran analog ala Bruno Simon.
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
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });
  const joyRef = useRef(null);
  const activeKeysRef = useRef({ KeyW: false, KeyS: false, KeyA: false, KeyD: false });

  useEffect(() => {
    const checkTouch = () => {
      const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent || ''
      );
      const isCoarseNoHover =
        window.matchMedia && window.matchMedia('(pointer: coarse) and (hover: none)').matches;
      setIsTouchDevice(isMobileUA || isCoarseNoHover);
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  const setKeyState = (code, pressed) => {
    if (activeKeysRef.current[code] === pressed) return;
    activeKeysRef.current[code] = pressed;
    window.dispatchEvent(new KeyboardEvent(pressed ? 'keydown' : 'keyup', { code }));
  };

  const releaseAllKeys = () => {
    setKeyState('KeyW', false);
    setKeyState('KeyS', false);
    setKeyState('KeyA', false);
    setKeyState('KeyD', false);
    setKnob({ x: 0, y: 0, active: false });
  };

  const updateJoystickFromPointer = (clientX, clientY) => {
    if (!joyRef.current) return;
    const rect = joyRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    const nx = dx / maxR;
    const ny = dy / maxR;
    setKnob({ x: dx, y: dy, active: true });

    const dead = 0.22;
    setKeyState('KeyW', ny < -dead);
    setKeyState('KeyS', ny > dead);
    setKeyState('KeyA', nx < -dead);
    setKeyState('KeyD', nx > dead);
  };

  useEffect(() => {
    if (!activeProject && !showMap) return;
    const onKey = (e) => {
      if (e.code === 'Escape') {
        if (hikerPosRef?.current) {
          if (hikerPosRef.current.isSitting) {
            hikerPosRef.current.z = Math.max(hikerPosRef.current.z, -13.45);
          }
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

      {/* KONTROL JOYSTICK LINGKARAN ALA BRUNO SIMON — hanya muncul di layar HP/touch saat tidak ada modal */}
      {isTouchDevice && !showMap && !selectedExperience && !activeProject && (
        <div
          ref={joyRef}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            updateJoystickFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!knob.active) return;
            e.preventDefault();
            e.stopPropagation();
            updateJoystickFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            e.preventDefault();
            e.stopPropagation();
            releaseAllKeys();
          }}
          onPointerCancel={(e) => {
            e.preventDefault();
            e.stopPropagation();
            releaseAllKeys();
          }}
          style={{
            position: 'fixed',
            bottom: 32,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 35,
            width: 126,
            height: 126,
            borderRadius: '50%',
            border: '2px solid rgba(255, 255, 255, 0.82)',
            background: 'radial-gradient(circle, rgba(255,255,255,0.08) 0%, rgba(15,23,42,0.28) 100%)',
            boxShadow: '0 0 22px rgba(255, 255, 255, 0.25), inset 0 0 14px rgba(255, 255, 255, 0.12)',
            userSelect: 'none',
            WebkitUserSelect: 'none',
            touchAction: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Garis penunjuk arah saat joystick digeser */}
          {knob.active && (
            <svg
              width="126"
              height="126"
              style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
            >
              <line
                x1="63"
                y1="63"
                x2={63 + knob.x}
                y2={63 + knob.y}
                stroke="rgba(255,255,255,0.7)"
                strokeWidth="1.5"
              />
            </svg>
          )}
          {/* Lingkaran dalam (knob) yang mengikuti arah tekan/geser jari */}
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: '50%',
              border: '2px solid rgba(255, 255, 255, 0.95)',
              background: knob.active ? 'rgba(255, 255, 255, 0.22)' : 'rgba(255, 255, 255, 0.1)',
              boxShadow: '0 0 14px rgba(255, 255, 255, 0.45)',
              transform: `translate(${knob.x}px, ${knob.y}px)`,
              transition: knob.active ? 'none' : 'transform 0.16s ease-out',
              pointerEvents: 'none',
            }}
          />
        </div>
      )}
    </>
  );
}
