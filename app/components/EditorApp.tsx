"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Circle, Group, Image as KonvaImage, Layer, Line, Rect, Stage, Text, Transformer } from "react-konva";
import useImage from "use-image";
import type Konva from "konva";
import { jsPDF } from "jspdf";
import { templates } from "../data/templates";
import type { PhotoSlot, Quadrant, TextGuide, TextObject } from "../types";

type Tab = "template" | "photo" | "colors" | "text" | "export";
type PhotoTransform = { x: number; y: number; scale: number; rotation: number; mode: "cover" | "contain" };
type SlotPhotoState = { url: string; zoom: number; offsetX: number; offsetY: number; rotation: number };
const tabs: { id: Tab; label: string; icon: string }[] = [
  { id: "template", label: "도안", icon: "▦" }, { id: "photo", label: "사진", icon: "◉" },
  { id: "colors", label: "색상", icon: "●" }, { id: "text", label: "문구", icon: "T" },
  { id: "export", label: "저장", icon: "↓" },
];
const presets = ["#E85D4A", "#F1A08B", "#E7B84B", "#86B9A6", "#4C8B75", "#5274A8", "#8A6FA8", "#352F2A", "#FFFFFF"];

function PhotoQuadrant({ src, zone }: { src?: string; zone: { x: number; y: number; width: number; height: number; quadrant: Quadrant } }) {
  const [image] = useImage(src || "");
  const crop = { topLeft: [0, 0], topRight: [500, 0], bottomLeft: [0, 500], bottomRight: [500, 500] }[zone.quadrant];
  if (!image) return null;
  return <KonvaImage image={image} x={zone.x} y={zone.y} width={zone.width} height={zone.height} crop={{ x: crop[0], y: crop[1], width: 500, height: 500 }} />;
}

function TemplateBackground({ src, width, height }: { src?: string; width: number; height: number }) {
  const [image] = useImage(src || "");
  if (!image) return null;
  return <KonvaImage image={image} width={width} height={height} listening={false} />;
}

function PinwheelClearStructure() {
  return <Group listening={false}>
    <Rect width={2480} height={2480} stroke="#777" strokeWidth={3} />
    <Rect x={2480} width={1028} height={2480} stroke="#777" strokeWidth={3} />
    <Line points={[0, 0, 1240, 1240]} stroke="#888" strokeWidth={3} dash={[14, 12]} />
    <Line points={[2480, 0, 1240, 1240]} stroke="#888" strokeWidth={3} dash={[14, 12]} />
    <Line points={[0, 2480, 1240, 1240]} stroke="#888" strokeWidth={3} dash={[14, 12]} />
    <Line points={[2480, 2480, 1240, 1240]} stroke="#888" strokeWidth={3} dash={[14, 12]} />
    <Circle x={1240} y={1240} radius={72} stroke="#555" strokeWidth={4} />
  </Group>;
}

function SlotPhoto({ slot, value, selected, onSelect, onChange }: { slot: PhotoSlot; value?: SlotPhotoState; selected: boolean; onSelect: () => void; onChange: (patch: Partial<SlotPhotoState>) => void }) {
  const [image] = useImage(value?.url || "");
  const imageRef = useRef<Konva.Image>(null);
  const transformerRef = useRef<Konva.Transformer>(null);
  const pinchRef = useRef<{ distance: number; angle: number; zoom: number; rotation: number } | null>(null);
  const cover = image ? Math.max(slot.width / image.width, slot.height / image.height) * (value?.zoom ?? 1) : 1;
  useEffect(() => {
    if (selected && imageRef.current && transformerRef.current) {
      transformerRef.current.nodes([imageRef.current]);
      transformerRef.current.getLayer()?.batchDraw();
    }
  }, [selected, image]);
  const clipFunc = (context: CanvasRenderingContext2D) => {
    if (slot.free) return;
    context.beginPath();
    if (slot.shape === "circle") context.arc(0, 0, slot.width / 2, 0, Math.PI * 2);
    else context.rect(-slot.width / 2, -slot.height / 2, slot.width, slot.height);
    context.closePath();
  };
  const handleTouchStart = (e: Konva.KonvaEventObject<TouchEvent>) => {
    const touches = e.evt.touches;
    if (touches.length !== 2 || !value) return;
    const dx = touches[1].clientX - touches[0].clientX;
    const dy = touches[1].clientY - touches[0].clientY;
    pinchRef.current = { distance: Math.hypot(dx, dy), angle: Math.atan2(dy, dx) * 180 / Math.PI, zoom: value.zoom, rotation: value.rotation };
  };
  const handleTouchMove = (e: Konva.KonvaEventObject<TouchEvent>) => {
    const touches = e.evt.touches;
    const pinch = pinchRef.current;
    if (touches.length !== 2 || !pinch) return;
    e.evt.preventDefault();
    const dx = touches[1].clientX - touches[0].clientX;
    const dy = touches[1].clientY - touches[0].clientY;
    const distance = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    onChange({ zoom: Math.max(0.35, Math.min(5, pinch.zoom * distance / pinch.distance)), rotation: pinch.rotation + angle - pinch.angle });
  };
  if (slot.free && !image) return null;
  return <>
    <Group x={slot.x} y={slot.y} rotation={slot.rotation} clipFunc={slot.free ? undefined : clipFunc} onClick={onSelect} onTap={onSelect} onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={() => { pinchRef.current = null; }}>
      {image && <KonvaImage ref={imageRef} image={image} x={value?.offsetX ?? 0} y={value?.offsetY ?? 0} offsetX={image.width / 2} offsetY={image.height / 2} scaleX={cover} scaleY={cover} rotation={value?.rotation ?? 0} draggable onDragStart={onSelect} onDragEnd={(e) => onChange({ offsetX: e.target.x(), offsetY: e.target.y() })} onTransformEnd={() => {
        const node = imageRef.current;
        if (!node || !image) return;
        const nextZoom = Math.max(0.35, Math.min(5, (value?.zoom ?? 1) * node.scaleX() / cover));
        onChange({ zoom: nextZoom, offsetX: node.x(), offsetY: node.y(), rotation: node.rotation() });
      }} />}
      {!slot.free && (slot.shape === "circle" ? <Circle radius={slot.width / 2} stroke={selected ? "#df5b45" : "#777"} strokeWidth={selected ? 12 : 5} dash={value?.url ? undefined : [16, 12]} listening={!value?.url} /> : <Rect x={-slot.width / 2} y={-slot.height / 2} width={slot.width} height={slot.height} stroke={selected ? "#df5b45" : "#777"} strokeWidth={selected ? 12 : 5} dash={value?.url ? undefined : [16, 12]} listening={!value?.url} />)}
    </Group>
    {selected && image && <Transformer ref={transformerRef} rotateEnabled enabledAnchors={["top-left", "top-right", "bottom-left", "bottom-right"]} anchorSize={28} anchorCornerRadius={14} anchorFill="#ffffff" anchorStroke="#df5b45" borderStroke="#df5b45" borderStrokeWidth={5} rotateAnchorOffset={55} keepRatio flipEnabled={false} boundBoxFunc={(oldBox, newBox) => Math.min(newBox.width, newBox.height) < 80 ? oldBox : newBox} />}
  </>;
}

export function EditorApp() {
  const [tab, setTab] = useState<Tab>("template");
  const [templateId, setTemplateId] = useState("taegeuk");
  const template = useMemo(() => templates.find((item) => item.id === templateId) ?? templates[0], [templateId]);
  const [colors, setColors] = useState<Record<string, string>>({});
  const [texts, setTexts] = useState<TextObject[]>(template.textSlots);
  const [selectedText, setSelectedText] = useState<string | null>(template.textSlots[0]?.id ?? null);
  const [textGuideVisible, setTextGuideVisible] = useState(false);
  const [textGuideOpacity, setTextGuideOpacity] = useState(1);
  const [textGuideSeen, setTextGuideSeen] = useState(false);
  const [selectedZone, setSelectedZone] = useState(template.colorZones[0]?.id ?? "");
  const [photoUrl, setPhotoUrl] = useState("");
  const [slotPhotos, setSlotPhotos] = useState<Record<string, SlotPhotoState>>({});
  const [selectedSlot, setSelectedSlot] = useState("");
  const [slotOrder, setSlotOrder] = useState<string[]>([]);
  const [photoImage] = useImage(photoUrl);
  const [compositionUrl, setCompositionUrl] = useState("");
  const [photo, setPhoto] = useState<PhotoTransform>({ x: 500, y: 500, scale: 1, rotation: 0, mode: "cover" });
  const [stageSize, setStageSize] = useState(700);
  const previewRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);

  const clearPhoto = useCallback(() => {
    setPhotoUrl((current) => {
      if (current.startsWith("blob:")) URL.revokeObjectURL(current);
      return "";
    });
    setCompositionUrl("");
    setPhoto({ x: 500, y: 500, scale: 1, rotation: 0, mode: "cover" });
  }, []);

  const resetTemplateState = useCallback((id: string) => {
    const next = templates.find((item) => item.id === id) ?? templates[0];
    if (id !== templateId) clearPhoto();
    setSlotPhotos((current) => {
      Object.values(current).forEach((item) => {
        if (item.url.startsWith("blob:")) URL.revokeObjectURL(item.url);
      });
      return {};
    });
    setSelectedSlot(next.photoSlots?.[0]?.id ?? "");
    setSlotOrder(next.photoSlots?.map((slot) => slot.id) ?? []);
    setTemplateId(id); setColors({}); setTexts(next.textSlots); setSelectedText(next.textSlots[0]?.id ?? null);
    setSelectedZone(next.colorZones[0]?.id ?? "");
  }, [clearPhoto, templateId]);

  useEffect(() => {
    const element = previewRef.current;
    if (!element) return;
    const resize = () => {
      const availableHeight = Math.max(280, window.innerHeight - 190);
      const widthByHeight = availableHeight * template.width / template.height;
      setStageSize(Math.min(element.clientWidth, widthByHeight, template.kind === "pinwheel" ? 900 : 760));
    };
    resize();
    const observer = new ResizeObserver(resize); observer.observe(element);
    return () => observer.disconnect();
  }, [template]);
  useEffect(() => {
    if (tab !== "text") { setTextGuideVisible(false); return; }
    if (textGuideSeen) return;
    setTextGuideSeen(true);
    setTextGuideVisible(true);
    setTextGuideOpacity(1);
    const timer = window.setTimeout(() => {
      const started = performance.now();
      const fade = (now: number) => {
        const progress = Math.min(1, (now - started) / 700);
        setTextGuideOpacity(1 - progress);
        if (progress < 1) requestAnimationFrame(fade);
        else setTextGuideVisible(false);
      };
      requestAnimationFrame(fade);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [tab, textGuideSeen]);

  const playTextGuide = () => {
    setTextGuideVisible(true);
    setTextGuideOpacity(1);
    const started = performance.now() + 800;
    const fade = (now: number) => {
      if (now < started) { requestAnimationFrame(fade); return; }
      const progress = Math.min(1, (now - started) / 700);
      setTextGuideOpacity(1 - progress);
      if (progress < 1) requestAnimationFrame(fade);
      else setTextGuideVisible(false);
    };
    requestAnimationFrame(fade);
  };

  const fitPhoto = useCallback((mode: "cover" | "contain") => {
    if (!photoImage) return;
    const scale = mode === "cover" ? Math.max(1000 / photoImage.width, 1000 / photoImage.height) : Math.min(1000 / photoImage.width, 1000 / photoImage.height);
    setPhoto({ x: 500, y: 500, scale, rotation: 0, mode });
  }, [photoImage]);

  useEffect(() => { if (photoImage) fitPhoto("cover"); }, [photoImage, fitPhoto]);
  useEffect(() => {
    if (!photoImage) { setCompositionUrl(""); return; }
    const canvas = document.createElement("canvas"); canvas.width = 1000; canvas.height = 1000;
    const ctx = canvas.getContext("2d"); if (!ctx) return;
    ctx.fillStyle = "#f4f1eb"; ctx.fillRect(0, 0, 1000, 1000);
    ctx.save(); ctx.translate(photo.x, photo.y); ctx.rotate(photo.rotation * Math.PI / 180); ctx.scale(photo.scale, photo.scale);
    ctx.drawImage(photoImage, -photoImage.width / 2, -photoImage.height / 2); ctx.restore();
    setCompositionUrl(canvas.toDataURL("image/png"));
  }, [photo, photoImage]);

  const colorsForTemplate = useMemo(() => Object.fromEntries(template.colorZones.map((zone) => [zone.id, colors[zone.id] ?? zone.defaultColor])), [template, colors]);
  const selected = texts.find((text) => text.id === selectedText);
  const selectedZoneData = template.colorZones.find((zone) => zone.id === selectedZone);
  const updateText = (patch: Partial<TextObject>) => setTexts((items) => items.map((item) => item.id === selectedText ? { ...item, ...patch } : item));
  const removeSelectedText = () => { setTexts((items) => items.filter((item) => item.id !== selectedText)); setSelectedText(null); };
  const addText = () => {
    const item: TextObject = { id: `text-${Date.now()}`, label: "새 문구", text: "새 문구", x: 380, y: 475, width: 240, fontSize: 42, fontFamily: "Arial", fill: "#352f2a", rotation: 0, align: "center", fontStyle: "bold" };
    setTexts((items) => [...items, item]); setSelectedText(item.id);
  };
  const addGuidedText = (guide: TextGuide) => {
    const item: TextObject = {
      id: `text-${Date.now()}`, label: guide.label, text: "새 문구", x: guide.x, y: guide.y,
      width: guide.width, fontSize: 34, fontFamily: "Arial", fill: "#352f2a",
      rotation: guide.rotation, align: "center", fontStyle: "bold",
      offsetX: guide.width / 2, offsetY: 17,
    };
    setTexts((items) => [...items, item]); setSelectedText(item.id); setTextGuideVisible(false);
  };
  const resetColors = () => setColors({});

  const setSlotPhoto = (id: string, file?: File) => {
    if (!file) return;
    setSlotPhotos((current) => {
      const old = current[id];
      if (old?.url.startsWith("blob:")) URL.revokeObjectURL(old.url);
      return { ...current, [id]: { url: URL.createObjectURL(file), zoom: 1, offsetX: 0, offsetY: 0, rotation: 0 } };
    });
    setSelectedSlot(id);
  };
  const updateSlotPhoto = (id: string, patch: Partial<SlotPhotoState>) =>
    setSlotPhotos((current) => current[id] ? { ...current, [id]: { ...current[id], ...patch } } : current);
  const removeSlotPhoto = (id: string) => setSlotPhotos((current) => {
    const next = { ...current };
    if (next[id]?.url.startsWith("blob:")) URL.revokeObjectURL(next[id].url);
    delete next[id];
    return next;
  });
  const moveSlot = (id: string, direction: "front" | "back") => setSlotOrder((current) => {
    const next = current.filter((item) => item !== id);
    return direction === "front" ? [...next, id] : [id, ...next];
  });

  const exportImage = async (format: "png" | "jpeg" | "pdf") => {
    const stage = stageRef.current; if (!stage) return;
    setSelectedText(null); setTextGuideVisible(false);
    await new Promise((resolve) => setTimeout(resolve, 40));
    const ratio = template.width / stageSize;
    const mime = format === "jpeg" ? "image/jpeg" : "image/png";
    const data = stage.toDataURL({ pixelRatio: ratio, mimeType: mime, quality: 0.95 });
    if (format === "pdf") {
      const landscape = template.width > template.height;
      const pdfWidth = landscape ? 297 : 210;
      const pdfHeight = pdfWidth * template.height / template.width;
      const pdf = new jsPDF({ orientation: landscape ? "landscape" : "portrait", unit: "mm", format: [pdfWidth, pdfHeight] });
      pdf.addImage(data, "PNG", 0, 0, pdfWidth, pdfHeight); pdf.save(`${template.id}-template.pdf`); return;
    }
    const link = document.createElement("a"); link.download = `${template.id}-template.${format === "jpeg" ? "jpg" : "png"}`; link.href = data; link.click();
  };

  const scale = stageSize / template.width;
  const stageHeight = stageSize * template.height / template.width;
  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">✦</span><div><strong>동서남북 스튜디오</strong><small>내 손으로 만드는 작은 행운</small></div></div>
        <button className="top-export" onClick={() => { setTab("export"); document.querySelector(".control-panel")?.scrollTo({ top: 0, behavior: "smooth" }); }}>내보내기 <span>↓</span></button>
      </header>
      <div className="workspace">
        <section className="preview-area">
          <div className="preview-heading"><div><span className="eyebrow">LIVE PREVIEW</span><h1>도안을 펼쳐볼까요?</h1></div><span className="size-pill">1000 × 1000 px</span></div>
          <div className="canvas-wrap" ref={previewRef}>
            <Stage ref={stageRef} width={stageSize} height={stageHeight} className="main-stage">
              <Layer scaleX={scale} scaleY={scale}>
                <Rect width={template.width} height={template.height} fill={template.paperColor} />
                <TemplateBackground src={template.baseImage} width={template.width} height={template.height} />
                {template.imageZones.map((zone) => <PhotoQuadrant key={zone.id} src={compositionUrl} zone={zone} />)}
                {template.colorZones.map((zone) => {
                  const active = tab === "colors" && selectedZone === zone.id;
                  const untouchedColoringZone = template.id === "coloring" && colors[zone.id] === undefined;
                  return <Line key={zone.id} points={zone.points} closed fill={untouchedColoringZone ? "rgba(255,255,255,0)" : colorsForTemplate[zone.id]} opacity={template.baseImage && !untouchedColoringZone ? 0.72 : 1} stroke={active ? "#24211e" : template.showZoneGuides ? "#9f9a92" : undefined} strokeWidth={active ? 6 : template.showZoneGuides ? 2 : 0} dash={active ? undefined : template.showZoneGuides ? [8, 7] : undefined} onClick={() => { setSelectedZone(zone.id); setTab("colors"); }} onTap={() => { setSelectedZone(zone.id); setTab("colors"); }} />;
                })}
                {texts.map((item) => <Text key={item.id} {...item} draggable padding={6} stroke={selectedText === item.id ? "#df5b45" : undefined} strokeWidth={selectedText === item.id ? 1 : 0} onClick={() => { setSelectedText(item.id); setTab("text"); }} onTap={() => { setSelectedText(item.id); setTab("text"); }} onDragEnd={(e) => setTexts((all) => all.map((text) => text.id === item.id ? { ...text, x: e.target.x(), y: e.target.y() } : text))} />)}
                {[...(template.photoSlots ?? [])].sort((a, b) => slotOrder.indexOf(a.id) - slotOrder.indexOf(b.id)).map((slot) => <SlotPhoto key={slot.id} slot={slot} value={slotPhotos[slot.id]} selected={selectedSlot === slot.id} onSelect={() => { setSelectedSlot(slot.id); setTab("photo"); }} onChange={(patch) => updateSlotPhoto(slot.id, patch)} />)}
                {template.pinwheelClear && <PinwheelClearStructure />}
                {textGuideVisible && template.textGuides?.map((guide) => <Text key={guide.id} text="가나다 →" x={guide.x} y={guide.y} width={guide.width} offsetX={guide.width / 2} offsetY={14} rotation={guide.rotation} align="center" fontSize={28} fontStyle="bold" fill="#111111" opacity={textGuideOpacity} listening={false} />)}
                {template.kind !== "pinwheel" && <Line points={[250, 250, 750, 250, 750, 750, 250, 750]} closed stroke="#8f8981" strokeWidth={2} dash={[8, 8]} opacity={0.62} listening={false} />}
                <Rect width={template.width} height={template.height} stroke="#bbb3a8" strokeWidth={4} listening={false} />
              </Layer>
            </Stage>
          </div>
          <p className="preview-tip">점선은 접는 선이에요. 출력한 뒤 선을 따라 차근차근 접어주세요.</p>
        </section>
        <aside className="editor">
          <nav className="desktop-tabs">{tabs.map((item) => <button key={item.id} className={tab === item.id ? "active" : ""} onClick={() => setTab(item.id)}><span>{item.icon}</span>{item.label}</button>)}</nav>
          <div className="control-panel">
            {tab === "template" && <TemplatePanel current={templateId} kind={template.kind ?? "fortune"} onSelect={resetTemplateState} />}
            {tab === "photo" && template.photoMode === "quadrants" && <PhotoPanel photoUrl={photoUrl} setPhotoUrl={setPhotoUrl} removePhoto={clearPhoto} photo={photo} setPhoto={setPhoto} image={photoImage} fitPhoto={fitPhoto} />}
            {tab === "photo" && template.photoMode === "slots" && <SlotPhotoPanel slots={template.photoSlots ?? []} photos={slotPhotos} selected={selectedSlot} onSelect={setSelectedSlot} onUpload={setSlotPhoto} onChange={updateSlotPhoto} onRemove={removeSlotPhoto} onMove={moveSlot} />}
            {tab === "photo" && template.photoMode === "none" && <EmptyPanel step="02" title="사진 없이 완성된 도안" copy="태극 바람개비는 중앙 태극과 건곤감리를 그대로 사용하는 기본 도안이에요. 사진은 클리어 도안에서 넣을 수 있어요." />}
            {tab === "colors" && template.colorZones.length > 0 && <ColorPanel template={template} colors={colorsForTemplate} selected={selectedZone} setSelected={setSelectedZone} onColor={(id, value) => setColors((current) => ({ ...current, [id]: value }))} reset={resetColors} />}
            {tab === "colors" && template.colorZones.length === 0 && <EmptyPanel step="03" title="완성된 도안 색상" copy="이 바람개비 도안은 원본 형태와 색상을 유지해요. 자유로운 꾸미기는 사진과 문구 탭을 이용해 주세요." />}
            {tab === "text" && <TextPanel texts={texts} selected={selectedText} setSelected={setSelectedText} current={selected} update={updateText} add={addText} guides={template.textGuides ?? []} guideVisible={textGuideVisible} showGuide={playTextGuide} addGuided={addGuidedText} remove={removeSelectedText} />}
            {tab === "export" && <ExportPanel exportImage={exportImage} />}
          </div>
        </aside>
      </div>
      {tab === "colors" && template.colorZones.length > 0 && <div className="mobile-quick-tools color-quick-tools">
        <div className="quick-tool-heading"><span style={{ background: colorsForTemplate[selectedZone] }} /><strong>{selectedZoneData?.label ?? "색상 영역"}</strong></div>
        <div className="quick-swatches">{presets.slice(0, 7).map((color) => <button key={color} aria-label={`${color} 적용`} className={colorsForTemplate[selectedZone]?.toLowerCase() === color.toLowerCase() ? "active" : ""} style={{ background: color }} onClick={() => setColors((current) => ({ ...current, [selectedZone]: color }))} />)}<label className="quick-color-picker" aria-label="직접 색상 선택"><input type="color" value={colorsForTemplate[selectedZone] ?? "#ffffff"} onChange={(e) => setColors((current) => ({ ...current, [selectedZone]: e.target.value }))} />＋</label></div>
      </div>}
      {tab === "text" && <div className="mobile-quick-tools text-quick-tools">
        {selected ? <><input className="quick-text-input" aria-label="문구 내용" value={selected.text} onChange={(e) => updateText({ text: e.target.value })} /><div className="quick-text-actions"><button aria-label="글자 작게" onClick={() => updateText({ fontSize: Math.max(10, selected.fontSize - 2) })}>A−</button><strong>{selected.fontSize}</strong><button aria-label="글자 크게" onClick={() => updateText({ fontSize: Math.min(160, selected.fontSize + 2) })}>A＋</button><label aria-label="글자색"><input type="color" value={selected.fill} onChange={(e) => updateText({ fill: e.target.value })} /></label><button aria-label="왼쪽으로 회전" onClick={() => updateText({ rotation: selected.rotation - 15 })}>↶</button><button aria-label="오른쪽으로 회전" onClick={() => updateText({ rotation: selected.rotation + 15 })}>↷</button><button className="quick-delete" aria-label="문구 삭제" onClick={removeSelectedText}>삭제</button></div></> : <button className="quick-add-text" onClick={addText}>＋ 새 문구 바로 추가</button>}
      </div>}
      <nav className="mobile-tabs">{tabs.map((item) => <button key={item.id} className={tab === item.id ? "active" : ""} onClick={() => setTab(item.id)}><span>{item.icon}</span>{item.label}</button>)}</nav>
    </main>
  );
}

function PanelTitle({ step, title, copy }: { step: string; title: string; copy: string }) {
  return <div className="panel-title"><span>{step}</span><div><h2>{title}</h2><p>{copy}</p></div></div>;
}
function TemplatePanel({ current, kind, onSelect }: { current: string; kind: "fortune" | "pinwheel"; onSelect: (id: string) => void }) {
  const chooseKind = (nextKind: "fortune" | "pinwheel") => {
    const first = templates.find((item) => (item.kind ?? "fortune") === nextKind);
    if (first) onSelect(first.id);
  };
  return <div><PanelTitle step="01" title="도안 고르기" copy="먼저 만들 종류를 고른 뒤 도안을 선택하세요." />
    <div className="template-kind-tabs"><button className={kind === "fortune" ? "active" : ""} onClick={() => chooseKind("fortune")}>동서남북</button><button className={kind === "pinwheel" ? "active" : ""} onClick={() => chooseKind("pinwheel")}>바람개비</button></div>
    <div className="template-list">{templates.filter((item) => (item.kind ?? "fortune") === kind).map((item) => <button key={item.id} className={`template-card ${current === item.id ? "selected" : ""}`} onClick={() => onSelect(item.id)}><span className={`template-thumb ${item.id}`} style={item.baseImage ? { backgroundImage: `url(${item.baseImage})` } : undefined}>{!item.baseImage && <><i /><i /><i /><i /></>}</span><span><strong>{item.name}</strong><small>{item.description}</small></span><b>{current === item.id ? "✓" : ""}</b></button>)}</div><div className="note-card"><span>TIP</span><p>동서남북과 바람개비는 각각 별도의 사진 위치와 출력 비율을 사용해요.</p></div></div>;
}
function PhotoPanel({ photoUrl, setPhotoUrl, removePhoto, photo, setPhoto, image, fitPhoto }: { photoUrl: string; setPhotoUrl: (s: string) => void; removePhoto: () => void; photo: PhotoTransform; setPhoto: React.Dispatch<React.SetStateAction<PhotoTransform>>; image?: HTMLImageElement; fitPhoto: (m: "cover" | "contain") => void }) {
  const size = 300;
  const handleFile = (file?: File) => { if (file) setPhotoUrl(URL.createObjectURL(file)); };
  return <div><PanelTitle step="02" title="사진 한 장 올리기" copy="사진을 움직이면 네 모서리에 자동으로 나뉘어 들어가요." />
    {!photoUrl ? <label className="upload-box"><input type="file" accept="image/*" onChange={(e) => handleFile(e.target.files?.[0])} /><span className="upload-icon">↑</span><strong>사진 선택하기</strong><small>JPG, PNG · 한 장만 올려주세요</small></label> :
      <><div className="photo-stage"><Stage width={size} height={size}><Layer scaleX={size / 1000} scaleY={size / 1000}><Rect width={1000} height={1000} fill="#eeeae3" />{image && <KonvaImage image={image} x={photo.x} y={photo.y} offsetX={image.width / 2} offsetY={image.height / 2} scaleX={photo.scale} scaleY={photo.scale} rotation={photo.rotation} draggable onDragEnd={(e) => setPhoto((p) => ({ ...p, x: e.target.x(), y: e.target.y() }))} />}<Line points={[500, 0, 500, 1000]} stroke="white" strokeWidth={4} /><Line points={[0, 500, 1000, 500]} stroke="white" strokeWidth={4} /></Layer></Stage></div>
      <div className="segmented"><button className={photo.mode === "cover" ? "active" : ""} onClick={() => fitPhoto("cover")}>채우기</button><button className={photo.mode === "contain" ? "active" : ""} onClick={() => fitPhoto("contain")}>맞추기</button></div>
      <label className="range-label"><span>확대/축소</span><input type="range" min="0.05" max="4" step="0.01" value={photo.scale} onChange={(e) => setPhoto((p) => ({ ...p, scale: Number(e.target.value) }))} /></label>
      <div className="button-row"><button onClick={() => setPhoto((p) => ({ ...p, rotation: p.rotation - 90 }))}>↶ 왼쪽 90°</button><button onClick={() => setPhoto((p) => ({ ...p, rotation: p.rotation + 90 }))}>↷ 오른쪽 90°</button></div>
      <div className="button-row"><label className="button-like"><input type="file" accept="image/*" onChange={(e) => handleFile(e.target.files?.[0])} />사진 바꾸기</label><button onClick={() => fitPhoto(photo.mode)}>처음으로</button></div></>}
      {photoUrl && <button className="remove-photo" onClick={removePhoto}>사진 제거</button>}
  </div>;
}
function EmptyPanel({ step, title, copy }: { step: string; title: string; copy: string }) {
  return <div><PanelTitle step={step} title={title} copy={copy} /><div className="empty-panel"><strong>이 도안에서는 편집하지 않아도 돼요</strong><p>{copy}</p></div></div>;
}
function SlotPhotoPanel({ slots, photos, selected, onSelect, onUpload, onChange, onRemove, onMove }: {
  slots: PhotoSlot[]; photos: Record<string, SlotPhotoState>; selected: string;
  onSelect: (id: string) => void; onUpload: (id: string, file?: File) => void;
  onChange: (id: string, patch: Partial<SlotPhotoState>) => void; onRemove: (id: string) => void;
  onMove: (id: string, direction: "front" | "back") => void;
}) {
  const activeSlot = slots.find((slot) => slot.id === selected) ?? slots[0];
  const activePhoto = activeSlot ? photos[activeSlot.id] : undefined;
  return <div><PanelTitle step="02" title="바람개비 사진 넣기" copy="자유 사진은 도안 어디든 놓을 수 있고, 중앙 사진만 원형 틀 안에 들어가요. 모두 선택 사항이에요." />
    <div className="pinwheel-hint"><strong>자유롭게 배치하세요</strong><p>자유 사진 4장은 도안 전체에서 이동·확대·축소·회전할 수 있어요. 중앙 사진만 원형 안에서 편집됩니다.</p></div>
    <div className="slot-photo-list">{slots.map((slot, index) => <div key={slot.id} className={`slot-card ${selected === slot.id ? "active" : ""}`} onClick={() => onSelect(slot.id)}>
      <span>{index + 1}</span><div><strong>{slot.label}</strong><small>{photos[slot.id] ? "사진 편집 중" : "사진 없음 · 선택 사항"}</small></div>
      <label className="slot-upload"><input type="file" accept="image/*" onChange={(e) => onUpload(slot.id, e.target.files?.[0])} />{photos[slot.id] ? "바꾸기" : "넣기"}</label>
    </div>)}</div>
    {activeSlot && activePhoto && <div className="slot-editor"><h3>{activeSlot.label} 편집</h3>
      <label className="range-label"><span>확대/축소</span><input type="range" min="0.5" max="4" step="0.02" value={activePhoto.zoom} onChange={(e) => onChange(activeSlot.id, { zoom: Number(e.target.value) })} /></label>
      <div className="button-row"><button onClick={() => onChange(activeSlot.id, { rotation: activePhoto.rotation - 15 })}>왼쪽 15°</button><button onClick={() => onChange(activeSlot.id, { rotation: activePhoto.rotation + 15 })}>오른쪽 15°</button></div>
      {activeSlot.free && <div className="button-row"><button onClick={() => onMove(activeSlot.id, "back")}>맨 뒤로</button><button onClick={() => onMove(activeSlot.id, "front")}>맨 앞으로</button></div>}
      <div className="button-row"><button onClick={() => onChange(activeSlot.id, { zoom: 1, offsetX: 0, offsetY: 0, rotation: 0 })}>처음으로</button><button className="danger" onClick={() => onRemove(activeSlot.id)}>사진 제거</button></div>
    </div>}
    <div className="print-warning"><strong>인쇄 전 확인</strong><p>접는 부분에 따라서 사진이 가려질 수 있습니다.<br />뒷면 인쇄는 지원하지 않습니다.</p></div>
  </div>;
}
function ColorPanel({ template, colors, selected, setSelected, onColor, reset }: { template: typeof templates[0]; colors: Record<string, string>; selected: string; setSelected: (s: string) => void; onColor: (id: string, v: string) => void; reset: () => void }) {
  const value = colors[selected] ?? "#ffffff";
  return <div><PanelTitle step="03" title="색 입히기" copy="바꾸고 싶은 영역을 고르고 나만의 색을 입혀보세요." /><div className="zone-grid">{template.colorZones.map((zone) => <button key={zone.id} className={selected === zone.id ? "active" : ""} onClick={() => setSelected(zone.id)}><i style={{ background: colors[zone.id] }} />{zone.label}</button>)}</div><div className="color-editor"><label>선택한 색<input type="color" value={value} onChange={(e) => onColor(selected, e.target.value)} /></label><label>HEX<input value={value.toUpperCase()} maxLength={7} onChange={(e) => /^#[0-9a-fA-F]{0,6}$/.test(e.target.value) && onColor(selected, e.target.value)} /></label><div className="swatches">{presets.map((color) => <button key={color} aria-label={color} style={{ background: color }} onClick={() => onColor(selected, color)} />)}</div></div><button className="reset-button" onClick={reset}>↺ 도안 기본 색으로 되돌리기</button></div>;
}
function TextPanel({ texts, selected, setSelected, current, update, add, guides, guideVisible, showGuide, addGuided, remove }: { texts: TextObject[]; selected: string | null; setSelected: (s: string) => void; current?: TextObject; update: (p: Partial<TextObject>) => void; add: () => void; guides: TextGuide[]; guideVisible: boolean; showGuide: () => void; addGuided: (g: TextGuide) => void; remove: () => void }) {
  return <div><PanelTitle step="04" title="문구 꾸미기" copy="접었을 때 바로 보이도록 권장 방향에서 문구를 시작해보세요." /><div className="guide-actions"><button onClick={showGuide}>{guideVisible ? "가이드 숨기기" : "↗ 방향 가이드 다시 보기"}</button></div><div className="guide-slot-grid">{guides.map((guide) => <button key={guide.id} onClick={() => addGuided(guide)}><span style={{ transform: `rotate(${guide.rotation}deg)` }}>→</span>{guide.label}</button>)}</div><button className="add-text" onClick={add}>＋ 자유 위치에 문구 추가</button><div className="text-list">{texts.map((text) => <button key={text.id} className={selected === text.id ? "active" : ""} onClick={() => setSelected(text.id)}><span>T</span><div><strong>{text.text || "빈 문구"}</strong><small>{text.isDefault ? "기본 문구" : "추가 문구"}</small></div></button>)}</div>{current && <div className="text-editor"><label>내용<textarea rows={2} value={current.text} onChange={(e) => update({ text: e.target.value })} /></label><div className="field-row"><label>글꼴<select value={current.fontFamily} onChange={(e) => update({ fontFamily: e.target.value })}><option>Arial</option><option>Georgia</option><option>Verdana</option><option>Courier New</option></select></label><label>크기<input type="number" min="10" max="160" value={current.fontSize} onChange={(e) => update({ fontSize: Number(e.target.value) })} /></label></div><div className="field-row"><label>글자색<input type="color" value={current.fill} onChange={(e) => update({ fill: e.target.value })} /></label><label>회전<input type="number" min="-180" max="180" value={current.rotation} onChange={(e) => update({ rotation: Number(e.target.value) })} /></label></div><div className="segmented triple"><button className={current.align === "left" ? "active" : ""} onClick={() => update({ align: "left" })}>왼쪽</button><button className={current.align === "center" ? "active" : ""} onClick={() => update({ align: "center" })}>가운데</button><button className={current.align === "right" ? "active" : ""} onClick={() => update({ align: "right" })}>오른쪽</button></div><div className="button-row"><button onClick={() => update({ fontStyle: current.fontStyle === "bold" ? "normal" : "bold" })}>굵게 {current.fontStyle === "bold" ? "✓" : ""}</button><button className="danger" onClick={remove}>문구 삭제</button></div></div>}</div>;
}
function ExportPanel({ exportImage }: { exportImage: (f: "png" | "jpeg" | "pdf") => void }) {
  return <div><PanelTitle step="05" title="완성본 저장하기" copy="인쇄하거나 공유하기 좋은 형식으로 내려받으세요." /><div className="export-card"><span>✓</span><div><strong>고해상도 원본</strong><small>화면 크기와 관계없이 1000 × 1000 px로 저장돼요.</small></div></div><div className="export-buttons"><button onClick={() => exportImage("png")}><span>PNG</span><div><strong>투명도 없는 고화질</strong><small>인쇄·디자인 작업에 추천</small></div><b>↓</b></button><button onClick={() => exportImage("jpeg")}><span>JPG</span><div><strong>가볍게 공유하기</strong><small>메신저·SNS에 추천</small></div><b>↓</b></button><button onClick={() => exportImage("pdf")}><span>PDF</span><div><strong>바로 인쇄하기</strong><small>정사각형 한 페이지 문서</small></div><b>↓</b></button></div><div className="print-note"><strong>인쇄 팁</strong><p>PDF를 실제 크기 100%로 인쇄하고, 정사각형 테두리를 따라 오려주세요.</p></div></div>;
}
