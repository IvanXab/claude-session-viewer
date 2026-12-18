export interface IconDefinition {
  body: string;
  size: number;
  stroke: number;
}

export const ICONS = {
  logo: {
    body: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8"/><path d="M8 13h5"/>',
    size: 19,
    stroke: 2.1,
  },
  folder: {
    body: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    size: 15,
    stroke: 2,
  },
  search: {
    body: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    size: 15,
    stroke: 2,
  },
  x: {
    body: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    size: 14,
    stroke: 2,
  },
  chevronRight: {
    body: '<polyline points="9 6 15 12 9 18"/>',
    size: 14,
    stroke: 2.2,
  },
  arrowLeft: {
    body: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="11 6 5 12 11 18"/>',
    size: 14,
    stroke: 2,
  },
  arrowUp: {
    body: '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="6 11 12 5 18 11"/>',
    size: 17,
    stroke: 2,
  },
  check: {
    body: '<polyline points="5 12.5 10 17.5 19 7"/>',
    size: 14,
    stroke: 2.4,
  },
  alert: {
    body: '<path d="M12 3 2.5 20h19z"/><line x1="12" y1="9" x2="12" y2="14"/><circle cx="12" cy="17" r="0.6" fill="currentColor"/>',
    size: 14,
    stroke: 2,
  },
  external: {
    body: '<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    size: 13,
    stroke: 2,
  },
  terminal: {
    body: '<polyline points="5 7 10 12 5 17"/><line x1="12" y1="17" x2="19" y2="17"/>',
    size: 15,
    stroke: 2,
  },
  eye: {
    body: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
    size: 15,
    stroke: 2,
  },
  filePlus: {
    body: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><polyline points="14 3 14 8 19 8"/><line x1="12" y1="12" x2="12" y2="17"/><line x1="9.5" y1="14.5" x2="14.5" y2="14.5"/>',
    size: 15,
    stroke: 2,
  },
  filePen: {
    body: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><polyline points="14 3 14 8 19 8"/><path d="m9.5 15.5 4.8-4.8 1.7 1.7-4.8 4.8-2 .3z"/>',
    size: 15,
    stroke: 2,
  },
  fileText: {
    body: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><polyline points="14 3 14 8 19 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="13" y2="17"/>',
    size: 15,
    stroke: 2,
  },
  globe: {
    body: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z"/>',
    size: 15,
    stroke: 2,
  },
  sparkles: {
    body: '<path d="m12 3 1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    size: 15,
    stroke: 2,
  },
  message: {
    body: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    size: 15,
    stroke: 2,
  },
  layers: {
    body: '<polygon points="12 3 3 8 12 13 21 8 12 3"/><polyline points="3 12.5 12 17.5 21 12.5"/><polyline points="3 16.5 12 21.5 21 16.5"/>',
    size: 15,
    stroke: 2,
  },
  clock: {
    body: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
    size: 14,
    stroke: 2,
  },
  dollar: {
    body: '<line x1="12" y1="3" x2="12" y2="21"/><path d="M17 6.5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    size: 14,
    stroke: 2,
  },
  gitBranch: {
    body: '<circle cx="6" cy="5" r="2.2"/><circle cx="6" cy="19" r="2.2"/><circle cx="18" cy="8" r="2.2"/><path d="M6 7.2v9.6"/><path d="M18 10.2c0 4-6 3.8-11.9 6.6"/>',
    size: 14,
    stroke: 2,
  },
  sun: {
    body: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    size: 15,
    stroke: 2,
  },
  moon: {
    body: '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z"/>',
    size: 15,
    stroke: 2,
  },
  refresh: {
    body: '<polyline points="21 4 21 9 16 9"/><path d="M20.5 14a8.5 8.5 0 1 1-2-8.8L21 9"/>',
    size: 14,
    stroke: 2,
  },
  wrench: {
    body: '<path d="M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18l3 3 5.7-5.7a4.5 4.5 0 0 0 6-6L14 13l-3-3z"/>',
    size: 14,
    stroke: 2,
  },
  chevronsDown: {
    body: '<polyline points="7 8 12 13 17 8"/><polyline points="7 14 12 19 17 14"/>',
    size: 14,
    stroke: 2,
  },
  chevronsUp: {
    body: '<polyline points="7 10 12 5 17 10"/><polyline points="7 16 12 11 17 16"/>',
    size: 14,
    stroke: 2,
  },
  brain: {
    body: '<path d="M9.5 4a3 3 0 0 0-3 3 3 3 0 0 0-1.5 5.5A3 3 0 0 0 8 18a3 3 0 0 0 4 2V4.5A2 2 0 0 0 9.5 4z"/><path d="M14.5 4a3 3 0 0 1 3 3 3 3 0 0 1 1.5 5.5A3 3 0 0 1 16 18a3 3 0 0 1-4 2"/>',
    size: 15,
    stroke: 2,
  },
  fileCode: {
    body: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><polyline points="14 3 14 8 19 8"/><polyline points="10 12 8 14.5 10 17"/><polyline points="14 12 16 14.5 14 17"/>',
    size: 14,
    stroke: 2,
  },
  listTree: {
    body: '<rect x="9" y="3" width="12" height="5" rx="1"/><rect x="3" y="15" width="8" height="5" rx="1"/><path d="M15 8v4a2 2 0 0 1-2 2H7v1"/>',
    size: 15,
    stroke: 2,
  },
  question: {
    body: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 4 2c-.8.6-1.5 1-1.5 2"/><circle cx="12" cy="17" r="0.6" fill="currentColor"/>',
    size: 15,
    stroke: 2,
  },
  artifact: {
    body: '<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="9" x2="9" y2="20"/>',
    size: 15,
    stroke: 2,
  },
  image: {
    body: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-4.5-4.5L6 20"/>',
    size: 14,
    stroke: 2,
  },
  upload: {
    body: '<path d="M12 16V4"/><polyline points="7 9 12 4 17 9"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
    size: 15,
    stroke: 2,
  },
  download: {
    body: '<path d="M12 4v12"/><polyline points="7 11 12 16 17 11"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
    size: 15,
    stroke: 2,
  },
  checkSquare: {
    body: '<rect x="3" y="3" width="18" height="18" rx="3"/><polyline points="8 12.5 11 15.5 16.5 8.5"/>',
    size: 14,
    stroke: 2,
  },
  menu: {
    body: '<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/>',
    size: 20,
    stroke: 2,
  },
  copy: {
    body: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    size: 13,
    stroke: 2,
  },
} satisfies Record<string, IconDefinition>;

export type IconName = keyof typeof ICONS;
