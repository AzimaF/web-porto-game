import React, { useEffect, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';

// Loading & Transisi Grid Hijau Hutan 3D + Lingkaran Perspektif Neon ala bruno-simon.com + Toggle Suara di Awal
export default function LoadingScreen({ onStart }) {
  const { active, progress } = useProgress();
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    // Tunggu sampai aset 3D benar-benar selesai dimuat (!active && progress >= 100)
    if (!active && progress >= 100) {
      const t = setTimeout(() => setReady(true), 250);
      return () => clearTimeout(t);
    }
  }, [active, progress]);

  const handleStart = () => {
    if (!ready || leaving) return;
    soundEngine.setMuted(muted);
    if (!muted) soundEngine.init();
    setLeaving(true);
    setTimeout(() => {
      onStart();
    }, 800);
  };

  const toggleMute = (e) => {
    e.stopPropagation();
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const pct = Math.min(100, Math.round(progress));
  const radius = 138;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct / 100);

  return (
    <div
      className={`bs-loader ${ready ? 'is-ready' : ''} ${leaving ? 'is-leaving' : ''}`}
      style={ready ? { background: 'transparent' } : undefined}
      onClick={handleStart}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') handleStart();
      }}
    >
      {/* Saat masih loading (<100%): tampilkan grid hijau + progress; begitu 100% langsung serahkan ke Cincin 3D nyata di tanah! */}
      {!ready && (
        <>
          <div className="bs-grid-layer" />
          <div className="bs-ring-container">
            <svg width="260" height="260" viewBox="0 0 260 260">
              <circle cx="130" cy="130" r="112" fill="none" stroke="rgba(56, 189, 248, 0.25)" strokeWidth="2.5" />
              <circle
                cx="130"
                cy="130"
                r="112"
                fill="none"
                stroke="#bae6fd"
                strokeWidth="3.6"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 112}
                strokeDashoffset={2 * Math.PI * 112 * (1 - pct / 100)}
                transform="rotate(-90 130 130)"
                style={{ filter: 'drop-shadow(0 0 10px #38bdf8)' }}
              />
            </svg>
          </div>
        </>
      )}

      {/* Prompt "CLICK TO START" + panah melengkung + tombol toggle suara */}
      {ready && !leaving && (
        <div className="spotlight-cta" style={{ pointerEvents: 'auto' }}>
          <svg
            className="spotlight-arrow"
            width="52"
            height="36"
            viewBox="0 0 52 36"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M46 8 C30 4, 16 12, 8 26"
              stroke="#ffffff"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M6 17 L7.5 27 L17 24"
              stroke="#ffffff"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div className="spotlight-cta-text">
            <span>CLICK TO</span>
            <span>START</span>
            <button
              type="button"
              onClick={toggleMute}
              title={muted ? 'Aktifkan Suara' : 'Matikan Suara'}
              style={{
                marginTop: 8,
                background: 'rgba(15, 23, 42, 0.65)',
                border: '1px solid rgba(56, 189, 248, 0.55)',
                borderRadius: 999,
                padding: '6px 10px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                color: muted ? '#f87171' : '#7dd3fc',
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              {muted ? 'MUTED' : 'SOUND'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
