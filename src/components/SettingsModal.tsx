import React, { useEffect, useState } from 'react';
import type { GlMode, HealthInfo, StudioSettings } from '../../shared/types';
import { api } from '../lib/api';
import { voiceOptions } from '../lib/status';
import { Button } from './Button';
import { Icon } from './Icon';

interface SettingsModalProps {
  open: boolean;
  health: HealthInfo | null;
  onClose: () => void;
  onSaved: (force?: boolean) => void;
  notify: (message: string, kind?: 'info' | 'success' | 'error' | 'warn') => void;
}

const FALLBACK_SETTINGS: StudioSettings = {
  ollamaUrl: 'http://127.0.0.1:11434',
  ollamaModel: '',
  kokoroUrl: 'http://127.0.0.1:8880',
  whisperBackend: 'auto',
  defaultVoice: 'bm_george',
  defaultSpeed: 0.9,
  defaultGl: 'auto',
  defaultConcurrency: 1,
};

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, health, onClose, onSaved, notify }) => {
  const [form, setForm] = useState<StudioSettings>(health?.settings ?? FALLBACK_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (open) setForm(health?.settings ?? FALLBACK_SETTINGS);
  }, [open, health?.settings]);

  if (!open) return null;

  const set = <K extends keyof StudioSettings>(key: K, value: StudioSettings[K]) => setForm((f) => ({ ...f, [key]: value }));
  const voices = voiceOptions(health);
  const models = health?.ollama.models ?? [];

  const save = async () => {
    setSaving(true);
    try {
      const saved = await api.saveSettings(form);
      setForm(saved);
      onSaved(true);
      notify('Settings saved.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    setTesting(true);
    try {
      onSaved(true);
      await new Promise((r) => setTimeout(r, 650));
      notify('Connection test requested. Check the capability indicators.', 'info');
    } finally {
      setTesting(false);
    }
  };

  const capRow = (name: string, available: boolean, detail: string) => (
    <div className="cap-row" key={name}>
      <span className={`status-dot ${available ? 'on' : 'off'}`} style={{ marginTop: 6 }} />
      <div>
        <div className="cap-name">{name} {available ? <span className="badge badge-ok" style={{ marginLeft: 6, padding: '1px 7px' }}>Ready</span> : <span className="badge badge-warn" style={{ marginLeft: 6, padding: '1px 7px' }}>Unavailable</span>}</div>
        <div className="cap-detail">{detail}</div>
      </div>
    </div>
  );

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Settings and setup">
        <div className="modal-head">
          <div>
            <div className="eyebrow">Studio configuration</div>
            <h2 className="modal-title">Settings &amp; local services</h2>
          </div>
          <button type="button" className="btn btn-outline btn-icon" onClick={onClose} aria-label="Close settings"><Icon name="close" size={18} /></button>
        </div>

        <div className="grid-2">
          <div className="stack-sm">
            <div className="eyebrow" style={{ marginBottom: 2 }}>Local AI services</div>
            <div className="field">
              <label className="field-label" htmlFor="ollama-url">Ollama URL (local LLM, optional)</label>
              <input id="ollama-url" className="input" value={form.ollamaUrl} onChange={(e) => set('ollamaUrl', e.target.value)} placeholder="http://127.0.0.1:11434" />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="ollama-model">Preferred Ollama model (blank = first installed)</label>
              {models.length > 0 ? (
                <select id="ollama-model" className="select" value={form.ollamaModel} onChange={(e) => set('ollamaModel', e.target.value)}>
                  <option value="">First installed model</option>
                  {models.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              ) : (
                <input id="ollama-model" className="input" value={form.ollamaModel} onChange={(e) => set('ollamaModel', e.target.value)} placeholder="qwen2.5:7b" />
              )}
            </div>
            <div className="field">
              <label className="field-label" htmlFor="kokoro-url">Kokoro TTS URL</label>
              <input id="kokoro-url" className="input" value={form.kokoroUrl} onChange={(e) => set('kokoroUrl', e.target.value)} placeholder="http://127.0.0.1:8880" />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="whisper-backend">Whisper subtitle alignment</label>
              <select id="whisper-backend" className="select" value={form.whisperBackend} onChange={(e) => set('whisperBackend', e.target.value as StudioSettings['whisperBackend'])}>
                <option value="auto">Automatic (use faster-whisper when installed)</option>
                <option value="faster-whisper">Require faster-whisper</option>
                <option value="none">Off — use script-synchronized timings</option>
              </select>
            </div>
          </div>

          <div className="stack-sm">
            <div className="eyebrow" style={{ marginBottom: 2 }}>Narration &amp; rendering</div>
            <div className="field">
              <label className="field-label" htmlFor="default-voice">Default Kokoro voice</label>
              <select id="default-voice" className="select" value={form.defaultVoice} onChange={(e) => set('defaultVoice', e.target.value)}>
                {[...new Set([form.defaultVoice, ...voices])].map((v) => (
                  <option key={v} value={v}>{v} {['bm_george', 'am_michael', 'am_onyx', 'bm_lewis'].includes(v) ? '· deep documentary' : ''}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="default-speed">Narration speed · {form.defaultSpeed.toFixed(2)}×</label>
              <input id="default-speed" className="range" type="range" min={0.7} max={1.3} step={0.01} value={form.defaultSpeed} onChange={(e) => set('defaultSpeed', Number(e.target.value))} />
              <div className="field-hint">0.90× is a measured, deep documentary pace. Faster speech (up to 1.30×) fits more words into a shorter runtime.</div>
            </div>
            <div className="grid-2">
              <div className="field">
                <label className="field-label" htmlFor="default-gl">Renderer backend</label>
                <select id="default-gl" className="select" value={form.defaultGl} onChange={(e) => set('defaultGl', e.target.value as GlMode)}>
                  <option value="auto">Auto (let Chromium choose)</option>
                  <option value="angle">ANGLE — Windows AMD / GPU preferred</option>
                  <option value="swangle">SwiftShader on ANGLE — CPU fallback</option>
                  <option value="vulkan">Vulkan (where supported)</option>
                  <option value="swiftshader">SwiftShader — CPU fallback</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="default-concurrency">Parallel browser tabs</label>
                <input id="default-concurrency" className="input" type="number" min={1} max={16} value={form.defaultConcurrency} onChange={(e) => set('defaultConcurrency', Math.min(16, Math.max(1, Number(e.target.value) || 1)))} />
              </div>
            </div>
            <div className="field-hint">Windows + AMD GPU: choose <strong>ANGLE</strong>. If a render fails or the driver is unstable, switch to <strong>SwiftShader on ANGLE</strong> for CPU rendering.</div>
          </div>
        </div>

        <div className="row" style={{ marginTop: 16 }}>
          <Button variant="gold" onClick={save} disabled={saving} icon="save">{saving ? 'Saving…' : 'Save settings'}</Button>
          <Button variant="outline" onClick={test} disabled={testing} icon="refresh">{testing ? 'Testing…' : 'Test connections'}</Button>
        </div>

        <hr className="divider" />

        <div className="eyebrow" style={{ marginBottom: 10 }}>Service status</div>
        <div className="grid-2">
          {capRow('FFmpeg', Boolean(health?.ffmpeg.available), health?.ffmpeg.detail || 'Checking…')}
          {capRow('Remotion browser', Boolean(health?.browser.available), health?.browser.detail || 'Checking…')}
          {capRow('Kokoro TTS', Boolean(health?.kokoro.available), health?.kokoro.detail || 'Checking…')}
          {capRow('Whisper', Boolean(health?.whisper.available), health?.whisper.detail || 'Checking…')}
          {capRow('Ollama (optional LLM)', Boolean(health?.ollama.available), health?.ollama.detail || 'Checking…')}
          {capRow('FFmpeg path', Boolean(health?.ffmpeg.available), health?.ffmpeg.url || '—')}
        </div>

        <hr className="divider" />
        <div className="eyebrow" style={{ marginBottom: 10 }}>Starting local services (free)</div>
        <div className="stack-sm">
          <div className="field-hint"><strong>Windows:</strong> double-click <code>start-kokoro.bat</code> to start Kokoro narration. Ollama is optional for script writing.</div>
          <code className="code-line">start-kokoro.bat
start-chronomyst.bat</code>
          <div className="field-hint"><strong>Linux / macOS:</strong></div>
          <code className="code-line">.venv/bin/python tools/kokoro_server.py
npm run dev</code>
          <div className="field-hint"><strong>Optional local LLM (Ollama):</strong> install from ollama.com, then run <code>ollama pull qwen2.5:7b</code>. Without Ollama, the built-in research writer and curated fact-checks work fully offline.</div>
          <div className="field-hint">Data folder: <code>data/</code> in the project. Projects autosave with a backup copy. No API keys are required.</div>
        </div>
      </div>
    </div>
  );
};
