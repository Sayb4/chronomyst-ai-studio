import React from 'react';
import type { HealthInfo } from '../../shared/types';
import { Icon } from './Icon';

interface TopBarProps {
  health: HealthInfo | null;
  onHome: () => void;
  onOpenSettings: () => void;
}

const BrandMark: React.FC = () => (
  <svg width="25" height="25" viewBox="0 0 36 36" aria-hidden="true">
    <circle cx="18" cy="18" r="15" fill="none" stroke="#d6a64a" strokeWidth="1.5" opacity="0.75" />
    <path d="M18 4 L22 14 L32 18 L22 22 L18 32 L14 22 L4 18 L14 14 Z" fill="rgba(214,166,74,0.18)" stroke="#d6a64a" strokeWidth="1.4" />
    <circle cx="18" cy="18" r="4" fill="#d6a64a" />
    <line x1="18" y1="1" x2="18" y2="6" stroke="#d6a64a" strokeWidth="1.6" />
  </svg>
);

export const TopBar: React.FC<TopBarProps> = ({ health, onHome, onOpenSettings }) => {
  const pill = (label: string, available: boolean | undefined, title: string, optional = false) => (
    <button type="button" className="status-pill" title={title} onClick={onOpenSettings}>
      <span className={`status-dot ${available ? 'on' : optional ? 'off' : 'off'}`} />
      <span>{label}</span>
    </button>
  );
  const whisperAvailable = Boolean(health?.whisper.available);
  const browserAvailable = Boolean(health?.browser.available);
  const ffmpegAvailable = Boolean(health?.ffmpeg.available);
  return (
    <header className="topbar">
      <button type="button" className="brand" onClick={onHome} title="ChronoMyst AI Studio — all productions">
        <span className="brand-mark"><BrandMark /></span>
        <span>
          <span className="brand-name">CHRONOMYST</span>
          <span className="brand-sub">AI Studio</span>
        </span>
      </button>
      <div className="topbar-tagline">History has secrets. We uncover them.</div>
      <div className="topbar-spacer" />
      <div className="status-pills" aria-label="Local service status">
        {pill('LLM', health?.ollama.available, health?.ollama.detail || 'Checking local Ollama…', true)}
        {pill('Kokoro', health?.kokoro.available, health?.kokoro.detail || 'Checking local Kokoro TTS…')}
        {pill('Whisper', whisperAvailable, health?.whisper.detail || 'Checking Whisper…', true)}
        <button type="button" className="status-pill" onClick={onOpenSettings} title={`FFmpeg: ${health?.ffmpeg.detail || '…'} · Remotion browser: ${health?.browser.detail || '…'}`}>
          <span className={`status-dot ${ffmpegAvailable && browserAvailable ? 'on' : 'off'}`} />
          <span>Render</span>
        </button>
      </div>
      <button type="button" className="btn btn-outline btn-sm" onClick={onOpenSettings} title="Settings & setup help">
        <Icon name="settings" size={16} />
        Settings
      </button>
    </header>
  );
};

export { BrandMark };
