export type Quadrant = "topLeft" | "topRight" | "bottomLeft" | "bottomRight";
export type ImageZone = { id: string; x: number; y: number; width: number; height: number; quadrant: Quadrant };
export type ColorZone = { id: string; label: string; points: number[]; defaultColor: string };
export type TextObject = {
  id: string; label: string; text: string; x: number; y: number; width: number;
  fontSize: number; fontFamily: string; fill: string; rotation: number;
  align: "left" | "center" | "right"; fontStyle: "normal" | "bold"; isDefault?: boolean;
  offsetX?: number; offsetY?: number;
};
export type TextGuide = {
  id: string; label: string; x: number; y: number; width: number; rotation: number;
};
export type PhotoSlot = {
  id: string; label: string; x: number; y: number; width: number; height: number;
  rotation: number; shape: "rect" | "circle"; free?: boolean;
};
export type FortuneTemplate = {
  id: string; name: string; description: string; width: number; height: number; paperColor: string;
  baseImage?: string; colorZones: ColorZone[]; imageZones: ImageZone[]; textSlots: TextObject[]; textGuides?: TextGuide[];
  showZoneGuides?: boolean; kind?: "fortune" | "pinwheel"; photoMode?: "quadrants" | "none" | "slots";
  photoSlots?: PhotoSlot[]; pinwheelClear?: boolean;
};
