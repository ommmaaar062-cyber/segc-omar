import React from 'react';

// Professional inline SVG icon set (Lucide-style, hand-drawn paths).
// 24x24 viewBox, stroke=currentColor, round caps/joins. No emoji anywhere.
const PATHS = {
  home: <><path d="m3 10.5 9-7.5 9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M9.5 21v-6h5v6" /></>,
  'graduation-cap': <><path d="M2.5 9.5 12 5l9.5 4.5L12 14 2.5 9.5Z" /><path d="M6.5 11.5V16c0 1.7 2.5 3 5.5 3s5.5-1.3 5.5-3v-4.5" /><path d="M21.5 9.5V15" /></>,
  'book-open': <><path d="M12 6c-1.5-1.6-4-2.5-8-2.5v15c4 0 6.5.9 8 2.5 1.5-1.6 4-2.5 8-2.5v-15c-4 0-6.5.9-8 2.5Z" /><path d="M12 6v15" /></>,
  books: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14Z" /><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" /></>,
  mic: <><rect x="9" y="2.5" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0" /><path d="M12 17.5V21" /><path d="M8.5 21h7" /></>,
  'clipboard-check': <><rect x="5" y="4" width="14" height="17.5" rx="2" /><path d="M9 4.5V3h6v1.5" /><path d="m9 13.5 2 2 4-4.5" /></>,
  landmark: <><path d="m3 9 9-6 9 6" /><path d="M4 21h16" /><path d="M6 21v-9M10 21v-9M14 21v-9M18 21v-9" /><path d="M3 12h18" /></>,
  sparkles: <><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5" /><path d="M16 5a3.5 3.5 0 0 1 0 6.6" /><path d="M17.5 15.3c2 .7 3.4 2.3 4 4.7" /></>,
  bookmark: <path d="M6.5 3.5h11V21L12 16.5 6.5 21v-17.5Z" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4.5 21c.9-3.8 4-5.5 7.5-5.5s6.6 1.7 7.5 5.5" /></>,
  settings: <><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" /></>,
  download: <><path d="M12 3v12" /><path d="m7 10.5 5 5 5-5" /><path d="M4 21h16" /></>,
  smartphone: <><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18.5h2" /></>,
  moon: <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19" /></>,
  x: <path d="M5 5l14 14M19 5L5 19" />,
  check: <path d="m4.5 12.5 5 5 10-11" />,
  'check-circle': <><circle cx="12" cy="12" r="9" /><path d="m8.5 12.5 2.5 2.5 4.5-5.5" /></>,
  'x-circle': <><circle cx="12" cy="12" r="9" /><path d="m9 9 6 6M15 9l-6 6" /></>,
  heart: <path d="M12 20.5S3.5 15.5 3.5 9.3A4.6 4.6 0 0 1 12 6a4.6 4.6 0 0 1 8.5 3.3c0 6.2-8.5 11.2-8.5 11.2Z" />,
  flag: <><path d="M5 21.5v-17" /><path d="M5 4.5c4-2 7 2 12 0v8c-5 2-8-2-12 0" /></>,
  lock: <><rect x="4.5" y="10.5" width="15" height="10" rx="2" /><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" /><circle cx="12" cy="15.5" r="1.4" /></>,
  'trending-up': <><path d="m3 17 6-6 4 4 8-8" /><path d="M15 7h6v6" /></>,
  'shopping-cart': <><circle cx="9.5" cy="20" r="1.6" /><circle cx="17.5" cy="20" r="1.6" /><path d="M2.5 3.5h2l2.6 12.5a1.5 1.5 0 0 0 1.5 1.2h8.9a1.5 1.5 0 0 0 1.5-1.2L20.5 7H6" /></>,
  receipt: <><path d="M5.5 3h13v18l-2.2-1.6L14.1 21l-2.1-1.6L9.9 21l-2.2-1.6L5.5 21V3Z" /><path d="M9 8h6M9 12h6" /></>,
  building: <><rect x="5" y="3" width="14" height="18" rx="1" /><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2" /><path d="M10.5 21v-3h3v3" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20.5 20.5-4.8-4.8" /></>,
  upload: <><path d="M12 15V3" /><path d="m7 7.5 5-5 5 5" /><path d="M4 21h16" /></>,
  file: <><path d="M6 2.5h8L19 7.5v14H6v-19Z" /><path d="M14 2.5v5h5" /></>,
  'message-circle': <path d="M21 12a8.5 8.5 0 0 1-12.4 7.5L3.5 21l1.6-4.9A8.5 8.5 0 1 1 21 12Z" />,
  share: <><circle cx="6" cy="12" r="2.8" /><circle cx="17.5" cy="5.5" r="2.8" /><circle cx="17.5" cy="18.5" r="2.8" /><path d="m8.6 10.6 6.3-3.8M8.6 13.4l6.3 3.8" /></>,
  trash: <><path d="M4 6.5h16" /><path d="M9.5 6V3.5h5V6" /><path d="M6 6.5 7 21h10l1-14.5" /><path d="M10 11v6M14 11v6" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  'chevron-left': <path d="m14.5 5-7 7 7 7" />,
  'chevron-right': <path d="m9.5 5 7 7-7 7" />,
  timer: <><circle cx="12" cy="13.5" r="7.5" /><path d="M12 9.5v4l3 2" /><path d="M9.5 2.5h5" /></>,
  'arrow-up-right': <><path d="M6 18 18 6" /><path d="M9 6h9v9" /></>,
  edit: <><path d="M16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1 1-4L16.5 4.5Z" /></>,
  award: <><circle cx="12" cy="9" r="5.5" /><path d="m8.8 13.5-2 7.5 5.2-3 5.2 3-2-7.5" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="16" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  layers: <><path d="m12 3 9.5 5L12 13 2.5 8 12 3Z" /><path d="m2.5 13 9.5 5 9.5-5" /></>,
  bell: <><path d="M6 9.5a6 6 0 0 1 12 0c0 4 1.5 5.5 1.5 5.5h-15S6 13.5 6 9.5Z" /><path d="M10 19a2.2 2.2 0 0 0 4 0" /><path d="M12 3.5v1" /></>,
  'bell-ring': <><path d="M6 9.5a6 6 0 0 1 12 0c0 4 1.5 5.5 1.5 5.5h-15S6 13.5 6 9.5Z" /><path d="M10 19a2.2 2.2 0 0 0 4 0" /><path d="M4 4.5C3 6 2.5 7.8 2.5 9.5M20 4.5c1 1.5 1.5 3.3 1.5 5" /></>,
  'alarm-clock': <><circle cx="12" cy="13.5" r="7" /><path d="M12 10v3.5l2.5 1.5" /><path d="m5.5 3.5-2 2.5M18.5 3.5l2 2.5" /><path d="m7 20-1.5 2M17 20l1.5 2" /></>,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5.5" /><circle cx="12" cy="12" r="2" /></>,
  notebook: <><path d="M6 3.5h13v17H6z" /><path d="M6 3.5v17" /><path d="M3.5 7h5M3.5 12h5M3.5 17h5" /><path d="M11 8.5h5M11 12.5h5" /></>,
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />,
  pin: <><path d="M9 3.5h6l-.8 6 3.3 3.5H6.5L9.8 9.5 9 3.5Z" /><path d="M12 13v7.5" /></>,
  printer: <><path d="M7 8V3.5h10V8" /><rect x="4" y="8" width="16" height="8" rx="2" /><path d="M7 13.5h10v7H7z" /><circle cx="17.2" cy="11" r=".9" fill="currentColor" stroke="none" /></>,
  copy: <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>,
  'rotate-ccw': <><path d="M3.5 8.5A9 9 0 1 1 3 13.5" /><path d="M3 3.5v5h5" /></>,
  calculator: <><rect x="5" y="2.5" width="14" height="19" rx="2.5" /><path d="M8.5 6.5h7" /><path d="M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h.01M15.5 18h.01" strokeWidth={2.6} /></>,
  chart: <><path d="M4 3.5v16a1.5 1.5 0 0 0 1.5 1.5H21" /><path d="M8 17v-5M12.5 17V8M17 17v-8" /></>,
  pomodoro: <><circle cx="12" cy="13.5" r="7.5" /><path d="M12 9.5v4l3 2" /><path d="M9.5 2.5h5" /><path d="M12 2.5v3.5" /></>,
  thesis: <><path d="M5 3.5h11L19.5 7v13.5H5v-17Z" /><path d="M16 3.5V7h3.5" /><path d="M8.5 11h7M8.5 14.5h7M8.5 18h4" /></>,
  scan: <><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16" /><path d="M4 12h16" /></>,
  camera: <><path d="M4 8.5h2.5l2-2.5h7l2 2.5H20a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 20.5H4A1.5 1.5 0 0 1 2.5 19v-9A1.5 1.5 0 0 1 4 8.5Z" /><circle cx="12" cy="13.5" r="3.5" /></>,
  image: <><rect x="3" y="4.5" width="18" height="15" rx="2" /><circle cx="9" cy="10" r="1.8" /><path d="m4.5 17.5 4.5-4 3.5 3 3-2.5 4 3.5" /></>,
  accessibility: <><circle cx="12" cy="4.8" r="2" /><path d="M4 9.5c2.7.8 5.3 1.2 8 1.2s5.3-.4 8-1.2" /><path d="M12 10.7v4.8" /><path d="m12 15.5-3.2 5.5M12 15.5l3.2 5.5" /></>,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3.2" /></>,
  volume: <><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5H4Z" /><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /></>,
  contrast: <><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" stroke="none" /></>,
  type: <><path d="M5 6V4.5h14V6" /><path d="M12 4.5v15" /><path d="M9 19.5h6" /></>,
  play: <path d="M7 4.5v15l13-7.5-13-7.5Z" />,
  pause: <><path d="M8 4.5v15M16 4.5v15" strokeWidth={2.6} /></>,
  flame: <path d="M12 21.5c-4 0-6.5-2.6-6.5-6.2 0-2.8 1.7-4.9 3.2-6.8.4 1.2 1.1 2.1 2.1 2.7C10.5 8 11.5 4.8 14.5 2.5c-.3 3.4 1 5.3 2.3 7.2 1 1.5 1.7 3.2 1.7 5.6 0 3.6-2.5 6.2-6.5 6.2Z" />,
  'arrow-up': <><path d="M12 20V4.5" /><path d="m5.5 11 6.5-6.5L18.5 11" /></>,
  'arrow-down': <><path d="M12 4v15.5" /><path d="m5.5 13 6.5 6.5 6.5-6.5" /></>,
  'rotate-cw': <><path d="M20.5 8.5A9 9 0 1 0 21 13.5" /><path d="M21 3.5v5h-5" /></>,
  trophy: <><path d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0V4Z" /><path d="M7.5 5.5H4a3.5 3.5 0 0 0 3.6 3.5M16.5 5.5H20a3.5 3.5 0 0 1-3.6 3.5" /><path d="M12 14v3.5" /><path d="M8.5 20.5h7M9.8 17.5h4.4l.7 3H9.1l.7-3Z" /></>,
  coins: <><circle cx="9" cy="9" r="6" /><path d="M9 5.8v6.4M6.9 7.6c.5-.7 1.2-1 2.1-1 1.2 0 2 .7 2 1.6 0 2.2-4.1 1.2-4.1 3.3 0 .9.9 1.6 2.1 1.6.9 0 1.6-.4 2.1-1.1" /><path d="M14.8 5.2a6 6 0 1 1-6 9.6" /></>,
  crown: <><path d="m3.5 8 4.5 4L12 5l4 7 4.5-4-1.7 10.5H5.2L3.5 8Z" /><path d="M5.5 21h13" /></>,
  star: <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z" />,
  'list-checks': <><path d="m3.5 6 1.8 1.8L8.5 4.5" /><path d="m3.5 12 1.8 1.8 3.2-3.3" /><path d="m3.5 18 1.8 1.8 3.2-3.3" /><path d="M12 6.5h8.5M12 12.5h8.5M12 18.5h8.5" /></>,
  medal: <><circle cx="12" cy="14.5" r="5.5" /><path d="m12 11.8.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3.9-1.8Z" /><path d="m8.8 10-3.3-6.5h4L12 8l2.5-4.5h4L15.2 10" /></>,
  send: <><path d="M21 3 10.5 13.5" /><path d="M21 3 14 21l-3.5-7.5L3 10Z" /></>,
  'file-text': <><path d="M6 2.5h8L19 7.5V21a.5.5 0 0 1-.5.5h-12A.5.5 0 0 1 6 21Z" /><path d="M14 2.5v5h5" /><path d="M9 13h6M9 17h6" /></>,
  gift: <><rect x="3.5" y="8" width="17" height="4" rx="1" /><path d="M5.5 12v9h13v-9" /><path d="M12 8v13" /><path d="M12 8c-4 0-5-1.2-5-2.8C7 3.4 8.6 2.5 10 3.2c1.6.8 2 2.8 2 4.8Z" /><path d="M12 8c4 0 5-1.2 5-2.8 0-1.8-1.6-2.7-3-2C12.4 4 12 6 12 8Z" /></>,
  lightbulb: <><path d="M9.5 18.5h5M10.5 21.5h3" /><path d="M12 3a6.5 6.5 0 0 1 3.7 11.8c-.6.5-1 1.2-1.2 2.2h-5c-.2-1-.6-1.7-1.2-2.2A6.5 6.5 0 0 1 12 3Z" /></>,
  facebook: <path d="M18 2.5h-3a5 5 0 0 0-5 5v3H7v4h3v7h4v-7h3l1-4h-4V7.5a1 1 0 0 1 1-1h3Z" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5" /><path d="M12 7.8h.01" strokeWidth={2.8} /></>,
  tasbih: (
    <>
      <g fill="currentColor" stroke="none">
        <circle cx="12" cy="3.6" r="1.45" /><circle cx="15.5" cy="4.5" r="1.45" />
        <circle cx="18" cy="7" r="1.45" /><circle cx="18.9" cy="10.5" r="1.45" />
        <circle cx="18" cy="14" r="1.45" /><circle cx="15.5" cy="16.5" r="1.45" />
        <circle cx="12" cy="17.4" r="1.6" /><circle cx="8.5" cy="16.5" r="1.45" />
        <circle cx="6" cy="14" r="1.45" /><circle cx="5.1" cy="10.5" r="1.45" />
        <circle cx="6" cy="7" r="1.45" /><circle cx="8.5" cy="4.5" r="1.45" />
      </g>
      <path d="M12 19v1.6" />
      <path d="M9.8 22.2 12 20.6l2.2 1.6" />
    </>
  ),
};

export function Icon({ name, size = 20, className = '', strokeWidth = 1.9, variant = 'line' }) {
  const duotone = variant === 'duotone';
  return (
    <svg
      className={`icon ${duotone ? 'icon-duotone' : ''} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {duotone && (
        <>
          <rect x="2.5" y="2.5" width="19" height="19" rx="6" fill="currentColor" opacity="0.14" stroke="none" />
          <circle cx="17.5" cy="6.5" r="3.2" fill="currentColor" opacity="0.16" stroke="none" />
        </>
      )}
      {PATHS[name] || PATHS['book-open']}
    </svg>
  );
}

// Premium gradient tile wrapping an icon: rounded square, soft shadow,
// top highlight. Tones are defined in styles.css (.tone-*).
export function IconTile({ name, tone = 'blue', size = 38, iconSize, className = '' }) {
  return (
    <span
      className={`icon-tile tone-${tone} ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <Icon name={name} size={iconSize || Math.round(size * 0.56)} strokeWidth={2} />
    </span>
  );
}

export const ICON_NAMES = Object.keys(PATHS);
export default Icon;
