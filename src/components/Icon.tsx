import React from 'react';

export type IconName =
  | 'overview'
  | 'script'
  | 'fact'
  | 'storyboard'
  | 'characters'
  | 'audio'
  | 'render'
  | 'thumbnail'
  | 'batch'
  | 'settings'
  | 'plus'
  | 'trash'
  | 'play'
  | 'download'
  | 'refresh'
  | 'check'
  | 'alert'
  | 'film'
  | 'map'
  | 'clock'
  | 'up'
  | 'down'
  | 'copy'
  | 'save'
  | 'close'
  | 'spark'
  | 'volume'
  | 'info'
  | 'external'
  | 'loader';

const PATHS: Record<IconName, React.ReactNode> = {
  overview: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
  script: <><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4" /><path d="M9 12h7M9 16h7M9 8h3" /></>,
  fact: <><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M8.5 12l2.4 2.4L15.5 9.8" /></>,
  storyboard: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M8 5v14M16 5v14M3 9h5M3 15h5M16 9h5M16 15h5" /></>,
  characters: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></>,
  audio: <><path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4" /></>,
  render: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" /><path d="M10 9.5l4 2.5-4 2.5z" fill="currentColor" stroke="none" /></>,
  thumbnail: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9.5" r="1.6" /><path d="M21 16l-5-5-4 4-2.5-2.5L3 19" /></>,
  batch: <><rect x="4" y="4" width="16" height="5" rx="1.5" /><rect x="4" y="13" width="16" height="7" rx="1.5" /><path d="M7 8.5h.01M7 16.5h.01M10 8.5h7M10 16.5h7" /></>,
  settings: <><circle cx="12" cy="12" r="3.2" /><path d="M12 2.5v3M12 18.5v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  trash: <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" /></>,
  play: <><path d="M7 4.5l12 7.5-12 7.5z" fill="currentColor" stroke="none" /></>,
  download: <><path d="M12 3v12M7 10l5 5 5-5M4 20h16" /></>,
  refresh: <><path d="M20 11a8 8 0 10-2.3 6.3M20 4v7h-7" /></>,
  check: <><path d="M4 12.5l5 5L20 6.5" /></>,
  alert: <><path d="M12 3l10 18H2z" /><path d="M12 9v5M12 17.5v.5" /></>,
  film: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" /></>,
  map: <><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" /><path d="M9 4v14M15 6v14" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.2 2" /></>,
  up: <><path d="M6 15l6-6 6 6" /></>,
  down: <><path d="M6 9l6 6 6-6" /></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2" /></>,
  save: <><path d="M5 3h11l3 3v15H5z" /><path d="M8 3v6h7V3M8 21v-7h8v7" /></>,
  close: <><path d="M6 6l12 12M18 6L6 18" /></>,
  spark: <><path d="M12 2.5l2.2 6.3 6.3 2.2-6.3 2.2L12 19.5l-2.2-6.3L3.5 11l6.3-2.2z" /><path d="M19 17l.8 2.2L22 20l-2.2.8L19 23l-.8-2.2L16 20l2.2-.8z" /></>,
  volume: <><path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z" /><path d="M15.5 9a4.5 4.5 0 010 6M18 6.5a8 8 0 010 11" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></>,
  external: <><path d="M14 4h6v6M20 4l-9 9M10 5H5a1 1 0 00-1 1v13a1 1 0 001 1h13a1 1 0 001-1v-5" /></>,
  loader: <><path d="M12 3a9 9 0 109 9" /></>,
};

export const Icon: React.FC<{ name: IconName; size?: number; style?: React.CSSProperties; className?: string }> = ({ name, size = 18, style, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} style={{ flexShrink: 0, ...style }} aria-hidden="true">
    {PATHS[name]}
  </svg>
);
