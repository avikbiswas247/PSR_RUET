export interface SelectedListParticipant {
  full_name: string;
  department?: string;
  selected_photo_urls?: string[] | null;
}

export type ParticipationTargetKind = "event" | "exhibition";

const width = 1200;
const margin = 72;
const columnGap = 24;
const cardWidth = (width - margin * 2 - columnGap) / 2;
const cardHeight = 128;

function escapeXml(value: string) {
  const entities: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&apos;",
  };
  return value.replace(/[&<>"']/g, (character) => entities[character]);
}

function wrapText(value: string, maxCharacters: number) {
  const words = value.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [""];

  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? line + " " + word : word;
    if (line && next.length > maxCharacters) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function svgText(value: string, x: number, y: number, size: number, color: string, weight = 400, anchor = "start", letterSpacing = 0) {
  return '<text x="' + x + '" y="' + y + '" fill="' + color + '" font-family="Arial, Helvetica, sans-serif" font-size="' + size + '" font-weight="' + weight + '" text-anchor="' + anchor + '" letter-spacing="' + letterSpacing + '">' + escapeXml(value) + "</text>";
}

export function buildSelectedListSvg(
  title: string,
  targetKind: ParticipationTargetKind,
  participants: SelectedListParticipant[],
  psrLogoDataUrl: string,
) {
  const kindLabel = targetKind === "event" ? "Event" : "Exhibition";
  const titleLines = wrapText(title, 34);
  const titleStartY = 326;
  const titleLineHeight = 62;
  const typeY = titleStartY + titleLines.length * titleLineHeight + 20;
  const countY = typeY + 48;
  const dividerY = countY + 42;
  const cardsTopBase = dividerY + 36;
  const rowCount = Math.ceil(participants.length / 2);
  const listHeight = rowCount * cardHeight;
  const height = Math.max(1500, cardsTopBase + listHeight + 150);
  const cardsTop = cardsTopBase + Math.max(0, (height - 150 - cardsTopBase - listHeight) / 2);
  const selectedLabel = participants.length === 1 ? "1 participant selected" : participants.length + " participants selected";

  const cards = participants.map((participant, index) => {
    const column = index % 2;
    const row = Math.floor(index / 2);
    const x = margin + column * (cardWidth + columnGap);
    const y = cardsTop + row * cardHeight;
    const nameLines = wrapText(participant.full_name || "Participant", 25);
    const visibleNameLines = nameLines.slice(0, 2);
    if (nameLines.length > 2) visibleNameLines[1] = visibleNameLines[1].slice(0, 22) + "…";
    const nameY = y + (visibleNameLines.length > 1 ? 48 : 58);
    const nameMarkup = visibleNameLines.map((line, lineIndex) => svgText(line, x + 74, nameY + lineIndex * 27, 22, "#f5f2ee", 700)).join("");
    const departmentY = y + 105;
    const photoCount = (participant.selected_photo_urls || []).length;
    const photosLabel = photoCount === 1 ? "SELECTED PHOTO" : "SELECTED PHOTOS";

    return '<g><rect x="' + x + '" y="' + y + '" width="' + cardWidth + '" height="' + (cardHeight - 12) + '" rx="18" fill="#141311" stroke="#35271e" stroke-width="2"/>' +
      '<circle cx="' + (x + 35) + '" cy="' + (y + 38) + '" r="18" fill="#2e1c11"/>' +
      svgText(String(index + 1).padStart(2, "0"), x + 35, y + 43, 12, "#ff7417", 700, "middle", 1) +
      nameMarkup +
      svgText(participant.department || "PSR community", x + 74, departmentY, 13, "#aaa49e", 400) +
      svgText(String(photoCount), x + cardWidth - 27, y + 51, 25, "#ff7417", 700, "end") +
      svgText(photosLabel, x + cardWidth - 27, y + 74, 9, "#aaa49e", 700, "end", 1) +
      "</g>";
  }).join("");

  const titleMarkup = titleLines.map((line, index) =>
    svgText(line, width / 2, titleStartY + index * titleLineHeight, 48, "#f5f2ee", 700, "middle", -1)
  ).join("");

  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + " " + height + '">' +
    '<defs><linearGradient id="background" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#11100f"/><stop offset="1" stop-color="#080808"/></linearGradient></defs>' +
    '<rect width="100%" height="100%" fill="url(#background)"/>' +
    '<rect x="0" y="0" width="' + width + '" height="12" fill="#ff7417"/>' +
    '<circle cx="1060" cy="170" r="112" fill="none" stroke="#332015" stroke-width="2"/>' +
    '<circle cx="1060" cy="170" r="82" fill="none" stroke="#241b15" stroke-width="2"/>' +
    '<image href="' + escapeXml(psrLogoDataUrl) + '" x="' + (width - 480) / 2 + '" y="44" width="480" height="174" preserveAspectRatio="xMidYMid meet"/>' +
    svgText("SELECTED PARTICIPANTS", width / 2, 274, 13, "#ff7417", 700, "middle", 3) +
    titleMarkup +
    svgText(kindLabel.toUpperCase(), width / 2, typeY, 15, "#ff7417", 700, "middle", 2) +
    svgText(selectedLabel, width / 2, countY, 16, "#c9c4be", 400, "middle") +
    '<line x1="' + margin + '" y1="' + dividerY + '" x2="' + (width - margin) + '" y2="' + dividerY + '" stroke="#ff7417" stroke-width="2"/>' +
    cards +
    svgText("PHOTOGRAPHIC SOCIETY OF RUET", width / 2, height - 60, 12, "#8f8983", 700, "middle", 2) +
    "</svg>";
}

export async function downloadSelectedList(
  title: string,
  targetKind: ParticipationTargetKind,
  participants: SelectedListParticipant[],
  psrLogoDataUrl: string,
) {
  const svg = buildSelectedListSvg(title, targetKind, participants, psrLogoDataUrl);
  const svgUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const raster = new Image();
      raster.onload = () => resolve(raster);
      raster.onerror = () => reject(new Error("Unable to render the selected list image."));
      raster.src = svgUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = image.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not prepare the PNG image.");
    context.drawImage(image, 0, 0);

    const png = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Unable to create the PNG image.")), "image/png");
    });
    const pngUrl = URL.createObjectURL(png);
    const anchor = document.createElement("a");
    const filename = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || targetKind;
    anchor.href = pngUrl;
    anchor.download = filename + "-" + targetKind + "-selected.png";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
