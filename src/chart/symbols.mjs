export const SYMBOL_VIEWBOX = "0 0 32 32";

export const SYMBOL_PARTS = {
  wreck: [
    { tag: "path", d: "M4 25 L8.5 17 L22 8.5 L28 10.5 L26 15.5 L10 25.5 Z", dashed: true },
    { tag: "path", d: "M19 11.5 L19 4.5 M16.5 5 L21.5 5" },
  ],
  beacon: [
    { tag: "path", d: "M16 4 L16 24" },
    { tag: "path", d: "M11 24 L21 24" },
    { tag: "circle", cx: 16, cy: 27, r: 2 },
  ],
  buoy: [
    { tag: "path", d: "M8 21 A8 8 0 0 1 24 21 Z" },
    { tag: "path", d: "M16 21 L16 24" },
    { tag: "circle", cx: 16, cy: 27, r: 2 },
  ],
  light: [
    { tag: "circle", cx: 14, cy: 25, r: 2 },
    { tag: "path", d: "M14 23 C9 15 13 7 22 4 C20 11 20 18 14 23 Z" },
  ],
};

export const SYMBOL_NAMES = {
  wreck: "Wreck that covers and uncovers (INT 1 K 21, dashed hull outline)",
  beacon: "Beacon (INT 1 Q, stem with ring at its base)",
  buoy: "Buoy, spherical (INT 1 Q, dome over its mooring ring)",
  light: "Light (INT 1 P, teardrop flare from a point)",
};

export const ABBREVIATIONS = {
  PD: "Position doubtful (INT 1 B 8)",
  ED: "Existence doubtful (INT 1 I 1)",
  Wk: "Wreck (INT 1 K 20, K 21)",
};
