// Inline SVG icons (consistent 1.75px stroke, no emoji icons).
const svg = (body: string, size = 18) =>
  `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const icons = {
  home: (s = 18) => svg('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>', s),
  cards: (s = 18) => svg('<rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 6V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-2"/>', s),
  grammar: (s = 18) => svg('<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="M8 7h8"/><path d="M8 11h6"/>', s),
  write: (s = 18) => svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>', s),
  quiz: (s = 18) => svg('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="m9 11 2 2 4-4"/><path d="M8 16h8"/>', s),
  words: (s = 18) => svg('<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h10"/>', s),
  stats: (s = 18) => svg('<path d="M3 20h18"/><path d="M7 16v-5"/><path d="M12 16V7"/><path d="M17 16v-8"/>', s),
  backup: (s = 18) => svg('<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5"/><path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3"/>', s),
  volume: (s = 18) => svg('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>', s),
  sun: (s = 18) => svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>', s),
  moon: (s = 18) => svg('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>', s),
  clock: (s = 16) => svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', s),
  flame: (s = 18) => svg('<path d="M12 22c4.4 0 7-3 7-7 0-3.2-1.8-5.7-3.5-7.4-.4 1.6-1.5 2.5-2.5 2.9C13.6 7.4 12 4.3 10.5 2 7.2 4.6 5 8.6 5 14c0 4.5 2.9 8 7 8Z"/>', s),
  check: (s = 18) => svg('<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>', s),
  warn: (s = 18) => svg('<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>', s),
  xCircle: (s = 18) => svg('<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>', s),
  arrowLeft: (s = 16) => svg('<path d="m15 18-6-6 6-6"/>', s),
  arrowRight: (s = 16) => svg('<path d="m9 18 6-6-6-6"/>', s),
  search: (s = 16) => svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', s),
  download: (s = 16) => svg('<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>', s),
  upload: (s = 16) => svg('<path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M5 21h14"/>', s),
  replay: (s = 16) => svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>', s),
};

export type IconName = keyof typeof icons;
