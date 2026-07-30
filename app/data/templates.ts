import type { FortuneTemplate } from "../types";

const imageZones = [
  { id: "photo-tl", x: 0, y: 0, width: 250, height: 250, quadrant: "topLeft" as const },
  { id: "photo-tr", x: 750, y: 0, width: 250, height: 250, quadrant: "topRight" as const },
  { id: "photo-bl", x: 0, y: 750, width: 250, height: 250, quadrant: "bottomLeft" as const },
  { id: "photo-br", x: 750, y: 750, width: 250, height: 250, quadrant: "bottomRight" as const },
];
const geometry = [
  // 각 방향을 좌/우(또는 위/아래) 두 조각으로 나눈 총 8개 색상 영역입니다.
  // 색상 영역 사이에는 흰색 마름모가 남고, 가운데 500 x 500 정사각형도 흰색으로 유지됩니다.
  { id: "north-left", label: "위 · 왼쪽", points: [250, 0, 500, 0, 250, 250] },
  { id: "north-right", label: "위 · 오른쪽", points: [500, 0, 750, 0, 750, 250] },
  { id: "east-top", label: "오른쪽 · 위", points: [1000, 250, 1000, 500, 750, 250] },
  { id: "east-bottom", label: "오른쪽 · 아래", points: [1000, 500, 1000, 750, 750, 750] },
  { id: "south-right", label: "아래 · 오른쪽", points: [750, 1000, 500, 1000, 750, 750] },
  { id: "south-left", label: "아래 · 왼쪽", points: [500, 1000, 250, 1000, 250, 750] },
  { id: "west-bottom", label: "왼쪽 · 아래", points: [0, 750, 0, 500, 250, 750] },
  { id: "west-top", label: "왼쪽 · 위", points: [0, 500, 0, 250, 250, 250] },
];
const makeColors = (colors: string[]) => geometry.map((zone, i) => ({ ...zone, defaultColor: colors[i] }));
const defaultTexts = [
  ["text-n", "오늘의 행운", 350, 112, 300, 34, 0],
  ["text-e", "한 번 더!", 800, 470, 180, 34, 90],
  ["text-s", "좋은 일이 와요", 350, 850, 300, 34, 0],
  ["text-w", "마음 가는 대로", 22, 470, 220, 32, -90],
].map(([id, text, x, y, width, fontSize, rotation]) => ({
  id: String(id), label: String(text), text: String(text), x: Number(x), y: Number(y),
  width: Number(width), fontSize: Number(fontSize), rotation: Number(rotation),
  fontFamily: "Arial", fill: "#352f2a", align: "center" as const,
  fontStyle: "bold" as const, isDefault: true,
}));
const textGuides = [
  // x/y는 각 색상 삼각형의 중심점입니다. 회전도 보내주신 완성 도안의 글자 방향을 따릅니다.
  { id: "guide-nw", label: "위 · 왼쪽", x: 355, y: 105, width: 180, rotation: -45 },
  { id: "guide-ne", label: "위 · 오른쪽", x: 645, y: 105, width: 180, rotation: 45 },
  { id: "guide-et", label: "오른쪽 · 위", x: 895, y: 355, width: 180, rotation: 45 },
  { id: "guide-eb", label: "오른쪽 · 아래", x: 895, y: 645, width: 180, rotation: -45 },
  { id: "guide-se", label: "아래 · 오른쪽", x: 645, y: 895, width: 180, rotation: -90 },
  { id: "guide-sw", label: "아래 · 왼쪽", x: 355, y: 895, width: 180, rotation: 90 },
  { id: "guide-wb", label: "왼쪽 · 아래", x: 105, y: 645, width: 180, rotation: 45 },
  { id: "guide-wt", label: "왼쪽 · 위", x: 105, y: 355, width: 180, rotation: -45 },
];

// 새 도안이나 좌표를 바꾸려면 이 데이터만 수정하면 됩니다.
export const templates: FortuneTemplate[] = [
  {
    id: "taegeuk", name: "태극기 도안", description: "태극 문양과 사괘가 들어간 기본 도안",
    width: 1000, height: 1000, paperColor: "#fffdf8",
    baseImage: "/templates/taegeuk-fortune-teller.jpg", imageZones,
    colorZones: makeColors(["#EF9299", "#EF9299", "#C53340", "#3E3AAE", "#B7DCF2", "#B7DCF2", "#3E3AAE", "#C53340"]),
    // 기본 문구는 원본 도안 이미지에 포함되어 있으므로 중복 렌더링하지 않습니다.
    textSlots: [], textGuides, kind: "fortune", photoMode: "quadrants",
  },
  {
    id: "coloring", name: "태극기 색칠놀이", description: "태극과 사괘까지 직접 칠하는 흑백 도안",
    width: 1000, height: 1000, paperColor: "#ffffff",
    baseImage: "/templates/taegeuk-coloring.jpg", imageZones,
    colorZones: makeColors(["#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]),
    textSlots: [], textGuides, showZoneGuides: true, kind: "fortune", photoMode: "quadrants",
  },
  {
    id: "blank", name: "깨끗한 화이트", description: "색을 처음부터 자유롭게 채우는 흰 도안",
    width: 1000, height: 1000, paperColor: "#ffffff", imageZones,
    colorZones: makeColors(["#F3F1EC", "#F3F1EC", "#F3F1EC", "#F3F1EC", "#FFFFFF", "#FFFFFF", "#FFFFFF", "#FFFFFF"]),
    textSlots: defaultTexts.map((slot) => ({ ...slot, fill: "#262626" })), textGuides, showZoneGuides: true, kind: "fortune", photoMode: "quadrants",
  },
  {
    id: "pinwheel-taegeuk", name: "태극 바람개비", description: "태극과 건곤감리가 포함된 기본 바람개비",
    width: 3508, height: 2480, paperColor: "#ffffff", baseImage: "/templates/taegeuk-pinwheel.png",
    imageZones: [], colorZones: [], textSlots: [], kind: "pinwheel", photoMode: "none",
  },
  {
    id: "pinwheel-clear", name: "바람개비 클리어", description: "날개 4장과 중앙 원형 사진을 선택해 만드는 도안",
    width: 3508, height: 2480, paperColor: "#ffffff", imageZones: [], colorZones: [], textSlots: [],
    kind: "pinwheel", photoMode: "slots", pinwheelClear: true,
    photoSlots: [
      { id: "free-1", label: "자유 사진 1", x: 720, y: 720, width: 720, height: 520, rotation: 0, shape: "rect", free: true },
      { id: "free-2", label: "자유 사진 2", x: 1760, y: 720, width: 720, height: 520, rotation: 0, shape: "rect", free: true },
      { id: "free-3", label: "자유 사진 3", x: 720, y: 1760, width: 720, height: 520, rotation: 0, shape: "rect", free: true },
      { id: "free-4", label: "자유 사진 4", x: 1760, y: 1760, width: 720, height: 520, rotation: 0, shape: "rect", free: true },
      { id: "center", label: "중앙 원형", x: 3010, y: 1230, width: 760, height: 760, rotation: 0, shape: "circle" },
    ],
  },
];
