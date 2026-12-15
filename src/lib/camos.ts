export type Hex = `#${string}`;

/** Controls for the blob pattern (shader mode 7). */
type BlobParams = {
  /** How much fine noise breaks up the blob edges. */
  detail: number;
  /** Square block size for a digital look. 0 turns blocks off. */
  block: number;
  /** Threshold for the darkest blobs. Higher means fewer. */
  darkThreshold: number;
  /** Palette level (1 deep to 4 bright) for the base and the three blob layers. */
  levels: readonly [number, number, number, number];
};

export type Camo = {
  id: string;
  name: string;
  seed: number;
  /** Pattern scale as drawn on the Camo Set tiles (218×150). Each surface zooms from this. */
  scale: number;
  palette: { bg: Hex; deep: Hex; mid: Hex; light: Hex; bright: Hex };
  /** Accent for camo-tinted UI, such as the role line. Becomes the --tint CSS variable. */
  tint: Hex;
  /** Has patches pale enough that header text needs a dark gradient behind it. */
  light?: boolean;
  /** Locks the camo until the visitor completes this. */
  challenge?: Challenge;
} & ({ pattern: "tiger" } | { pattern: "blob"; blob: BlobParams } | { pattern: "gold" });

type Challenge = {
  /** Shown under the locked tile. Keep it to two lines at 72px. */
  task: string;
  /** Shown on the unlock toast. */
  done: string;
};

const ground = "#050506";

/**
 * Every camo, in the order of the design's Camo Set (MkH5x), with Gold last.
 * Tints for Blue Tiger, Red Tiger and Autumn come from the design. The others are
 * derived: the camo's signature colour mixed 40% towards white.
 */
export const camos = [
  {
    id: "desert",
    name: "Desert",
    pattern: "blob",
    seed: 6,
    scale: 0.95,
    palette: { bg: ground, deep: "#4b4226", mid: "#8a7a40", light: "#b3a05a", bright: "#d2c488" },
    blob: { detail: 0.75, block: 0, darkThreshold: 0.76, levels: [2, 4, 3, 1] },
    tint: "#d1c69c",
    light: true,
  },
  {
    id: "arctic",
    name: "Arctic",
    pattern: "blob",
    seed: 11,
    scale: 0.8,
    palette: { bg: ground, deep: "#1d1e20", mid: "#7b7f85", light: "#b4b8be", bright: "#e4e6ea" },
    blob: { detail: 0.7, block: 0, darkThreshold: 0.9, levels: [3, 4, 2, 1] },
    tint: "#d2d4d8",
    light: true,
  },
  {
    id: "woodland",
    name: "Woodland",
    pattern: "blob",
    seed: 15,
    scale: 0.5,
    palette: { bg: ground, deep: "#101210", mid: "#2a3620", light: "#4b4030", bright: "#55663a" },
    blob: { detail: 0.35, block: 0, darkThreshold: 0.76, levels: [2, 4, 3, 1] },
    tint: "#99a389",
  },
  {
    id: "digital",
    name: "Digital",
    pattern: "blob",
    seed: 21,
    scale: 0.65,
    palette: { bg: ground, deep: "#151517", mid: "#2b2d31", light: "#43464c", bright: "#5d6168" },
    blob: { detail: 0.6, block: 4, darkThreshold: 0.76, levels: [2, 4, 3, 1] },
    tint: "#9ea0a4",
  },
  {
    id: "urban",
    name: "Urban",
    pattern: "blob",
    seed: 27,
    scale: 0.55,
    palette: { bg: ground, deep: "#151516", mid: "#6e1d22", light: "#4b4e53", bright: "#8c8f95" },
    blob: { detail: 0.35, block: 0, darkThreshold: 0.8, levels: [3, 4, 2, 1] },
    tint: "#a8777a",
    light: true,
  },
  {
    id: "blue-tiger",
    name: "Blue Tiger",
    pattern: "tiger",
    seed: 4,
    scale: 0.5,
    palette: { bg: ground, deep: "#141d33", mid: "#1e2f55", light: "#34558a", bright: "#4f7fb5" },
    tint: "#8fa9d6",
    challenge: { task: "Enter the Konami code", done: "You entered the Konami code." },
  },
  {
    id: "red-tiger",
    name: "Red Tiger",
    pattern: "tiger",
    seed: 9,
    scale: 0.5,
    palette: { bg: ground, deep: "#2a181b", mid: "#752c30", light: "#a83d3f", bright: "#cf5252" },
    tint: "#e58a86",
    challenge: { task: "Do a 360 on the compass", done: "You spun the compass all the way round." },
  },
  {
    id: "autumn",
    name: "Autumn",
    pattern: "blob",
    seed: 4,
    scale: 0.5,
    palette: { bg: ground, deep: "#1d1c1c", mid: "#5c4631", light: "#b5622e", bright: "#a8972f" },
    blob: { detail: 0.35, block: 0, darkThreshold: 0.76, levels: [2, 4, 3, 1] },
    tint: "#d9a05b",
    challenge: { task: "View every project", done: "You viewed every portfolio project." },
  },
  {
    // Header Experiment 20 Gold (fi1XN). The palette runs shadow, deep gold, gold, shine.
    id: "gold",
    name: "Gold",
    pattern: "gold",
    seed: 4,
    // Pixels per unit of zoom for the shader's pattern size: 900px across the header at zoom 2.
    scale: 450,
    palette: { bg: ground, deep: "#7d6620", mid: "#b0922f", light: "#dcc35f", bright: "#f7ebac" },
    tint: "#eadb9f",
    light: true,
    challenge: { task: "Unlock every camo", done: "You unlocked every camo." },
  },
] as const satisfies readonly Camo[];

export type SiteCamo = (typeof camos)[number];
export type CamoId = SiteCamo["id"];
export type LockedCamoId = Extract<SiteCamo, { challenge: Challenge }>["id"];

/** Unlocks by itself once every other locked camo is unlocked. */
export const FINAL_CAMO = "gold" satisfies LockedCamoId;

/** Camos unlocked by something the visitor does on the page. */
export type ChallengeCamoId = Exclude<LockedCamoId, typeof FINAL_CAMO>;

export const starterCamoIds = camos.flatMap((camo) => ("challenge" in camo ? [] : [camo.id]));
