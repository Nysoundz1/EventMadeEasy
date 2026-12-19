import QRCode from "qrcode";
import { formatEventDateRange } from "@/lib/utils";
import type { EventRecord } from "@/types/database";

export type EventQrPosterMode = "register" | "onsite_checkin";

export interface EventQrPosterOptions {
  event: Pick<
    EventRecord,
    "title" | "slug" | "category" | "venue" | "start_date" | "end_date"
  >;
  eventUrl: string;
  supportPhone: string;
  supportEmail: string;
  posterMode?: EventQrPosterMode;
  ctaHeadline?: string;
  showSteps?: boolean;
}

const A4_W = 595;
const A4_H = 842;
const MARGIN = 44;
const CONTENT_W = A4_W - MARGIN * 2; // 507pt

// Base-14 Helvetica & Helvetica-Bold glyph widths in 1/1000 em units
const HELVETICA_WIDTHS: Record<string, number> = {
  " ": 278, "!": 278, '"': 355, "#": 556, $: 556, "%": 889, "&": 667, "'": 191,
  "(": 333, ")": 333, "*": 389, "+": 584, ",": 278, "-": 333, ".": 278, "/": 278,
  "0": 556, "1": 556, "2": 556, "3": 556, "4": 556, "5": 556, "6": 556, "7": 556,
  "8": 556, "9": 556, ":": 278, ";": 278, "<": 584, "=": 584, ">": 584, "?": 556,
  "@": 1015,
  A: 667, B: 667, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 500,
  K: 667, L: 556, M: 833, N: 722, O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611,
  U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611,
  "[": 278, "\\": 278, "]": 278, "^": 469, _: 556, "`": 333,
  a: 556, b: 556, c: 500, d: 556, e: 556, f: 278, g: 556, h: 556, i: 222, j: 222,
  k: 500, l: 222, m: 833, n: 556, o: 556, p: 556, q: 556, r: 333, s: 500, t: 278,
  u: 556, v: 500, w: 722, x: 500, y: 500, z: 500,
  "{": 334, "|": 260, "}": 334, "~": 584,
};

const HELVETICA_BOLD_WIDTHS: Record<string, number> = {
  " ": 278, "!": 333, '"': 474, "#": 556, $: 556, "%": 889, "&": 722, "'": 238,
  "(": 333, ")": 333, "*": 389, "+": 584, ",": 278, "-": 333, ".": 278, "/": 278,
  "0": 556, "1": 556, "2": 556, "3": 556, "4": 556, "5": 556, "6": 556, "7": 556,
  "8": 556, "9": 556, ":": 333, ";": 333, "<": 584, "=": 584, ">": 584, "?": 611,
  "@": 975,
  A: 722, B: 722, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 556,
  K: 722, L: 611, M: 833, N: 722, O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611,
  U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611,
  "[": 333, "\\": 278, "]": 333, "^": 584, _: 556, "`": 333,
  a: 556, b: 611, c: 556, d: 611, e: 556, f: 333, g: 611, h: 611, i: 278, j: 278,
  k: 556, l: 278, m: 889, n: 611, o: 611, p: 611, q: 611, r: 389, s: 556, t: 333,
  u: 611, v: 556, w: 778, x: 556, y: 556, z: 500,
  "{": 389, "|": 280, "}": 389, "~": 584,
};

function normalizeAscii(input: string): string {
  return input
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, "|")
    .replace(/\u00A9/g, "(c)")
    .replace(/\u2026/g, "...")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapePdfLiteral(input: string): string {
  return normalizeAscii(input)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function measureText(text: string, fontSize: number, bold = false): number {
  const clean = normalizeAscii(text);
  const table = bold ? HELVETICA_BOLD_WIDTHS : HELVETICA_WIDTHS;
  let units = 0;
  for (let i = 0; i < clean.length; i++) {
    units += table[clean[i]] ?? 556;
  }
  return (units / 1000) * fontSize;
}

function wrapText(
  rawText: string,
  maxWidth: number,
  fontSize: number,
  bold = false
): string[] {
  const clean = normalizeAscii(rawText);
  if (!clean) return [];

  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (measureText(candidate, fontSize, bold) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (measureText(word, fontSize, bold) > maxWidth) {
        let chunk = "";
        for (const ch of word) {
          if (measureText(chunk + ch, fontSize, bold) > maxWidth) {
            if (chunk) lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }

  if (current) lines.push(current);
  return lines;
}

function roundedRectPath(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): string {
  const k = 0.5522847498;
  const rk = r * k;
  return [
    `${(x + r).toFixed(2)} ${y.toFixed(2)} m`,
    `${(x + w - r).toFixed(2)} ${y.toFixed(2)} l`,
    `${(x + w - r + rk).toFixed(2)} ${y.toFixed(2)} ${(x + w).toFixed(2)} ${(y + r - rk).toFixed(2)} ${(x + w).toFixed(2)} ${(y + r).toFixed(2)} c`,
    `${(x + w).toFixed(2)} ${(y + h - r).toFixed(2)} l`,
    `${(x + w).toFixed(2)} ${(y + h - r + rk).toFixed(2)} ${(x + w - r + rk).toFixed(2)} ${(y + h).toFixed(2)} ${(x + w - r).toFixed(2)} ${(y + h).toFixed(2)} c`,
    `${(x + r).toFixed(2)} ${(y + h).toFixed(2)} l`,
    `${(x + r - rk).toFixed(2)} ${(y + h).toFixed(2)} ${x.toFixed(2)} ${(y + h - r + rk).toFixed(2)} ${x.toFixed(2)} ${(y + h - r).toFixed(2)} c`,
    `${x.toFixed(2)} ${(y + r).toFixed(2)} l`,
    `${x.toFixed(2)} ${(y + r - rk).toFixed(2)} ${(x + r - rk).toFixed(2)} ${y.toFixed(2)} ${(x + r).toFixed(2)} ${y.toFixed(2)} c`,
    "h",
  ].join("\n");
}

/**
 * Generates an A4 portrait print-ready vector PDF poster containing a scannable
 * high-error-correction QR code for an event's public registration page.
 */
export function buildEventQrPosterPdfBuffer(
  options: EventQrPosterOptions
): Buffer {
  const { event, eventUrl, supportPhone, supportEmail } = options;
  const posterMode: EventQrPosterMode = options.posterMode ?? "register";
  const isCheckInMode = posterMode === "onsite_checkin";
  const defaultCta = isCheckInMode
    ? "Scan at Entrance to Register & Check In"
    : "Scan to Register & Get Your Check-In Pass";
  const ctaHeadline =
    normalizeAscii(options.ctaHeadline || defaultCta) || defaultCta;
  const showSteps = options.showSteps ?? true;

  const qrData = QRCode.create(eventUrl, { errorCorrectionLevel: "H" });
  const cmds: string[] = [];

  const text = (
    str: string,
    x: number,
    y: number,
    font: "F1" | "F2",
    size: number,
    rgb: string
  ) => {
    cmds.push(
      `BT /${font} ${size} Tf ${rgb} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${escapePdfLiteral(str)}) Tj ET`
    );
  };

  const centeredText = (
    str: string,
    centerX: number,
    y: number,
    font: "F1" | "F2",
    size: number,
    rgb: string
  ) => {
    const w = measureText(str, size, font === "F2");
    text(str, centerX - w / 2, y, font, size, rgb);
  };

  const fillRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    rgb: string
  ) => {
    cmds.push(
      `${rgb} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`
    );
  };

  const fillRounded = (
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    rgb: string
  ) => {
    cmds.push(`${rgb} rg\n${roundedRectPath(x, y, w, h, r)}\nf`);
  };

  const strokeRounded = (
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    rgb: string,
    lw = 1
  ) => {
    cmds.push(
      `${lw.toFixed(2)} w ${rgb} RG\n${roundedRectPath(x, y, w, h, r)}\nS`
    );
  };

  const centerX = A4_W / 2;

  // Clean white page background with 2pt edge bleed to avoid rasterization hairlines
  fillRect(-2, -2, A4_W + 4, A4_H + 4, "1 1 1");

  // 1. Top Brand Header Banner
  const HEADER_H = 92;
  fillRect(-2, A4_H - HEADER_H, A4_W + 4, HEADER_H + 2, "0.118 0.106 0.294");
  fillRect(-2, A4_H - HEADER_H - 4, A4_W + 4, 4, "0.063 0.725 0.506");

  // Vector pin-E logo mark
  const logoX = MARGIN;
  const logoTopY = A4_H - 30;
  const scale = 0.8;
  const lx = (vx: number) => (logoX + vx * scale).toFixed(2);
  const ly = (vy: number) => (logoTopY - vy * scale).toFixed(2);

  fillRounded(
    logoX + 3.2,
    logoTopY - 27.2,
    26,
    24.8,
    12.4,
    "0.231 0.357 0.992"
  );
  fillRounded(
    logoX + 3.2,
    logoTopY - 29.6,
    5.6,
    15.6,
    2.8,
    "0.231 0.357 0.992"
  );
  cmds.push("2.6 w 1 J 1 j 1 1 1 RG");
  cmds.push(
    `${lx(24.5)} ${ly(12.7)} m ${lx(17.5)} ${ly(12.7)} l ${lx(14.5)} ${ly(15.5)} l ${lx(14.5)} ${ly(21.5)} l ${lx(17.5)} ${ly(24.3)} l ${lx(24.5)} ${ly(24.3)} l S`
  );
  cmds.push(`${lx(14.8)} ${ly(18.5)} m ${lx(23.2)} ${ly(18.5)} l S`);

  text("EventsMadeEasy", logoX + 42, A4_H - 46, "F2", 16, "1 1 1");
  text(
    "DIGITAL REGISTRATION & GATE CHECK-IN",
    logoX + 42,
    A4_H - 61,
    "F2",
    7.5,
    "0.576 0.773 0.992"
  );

  const headerBadgeText = isCheckInMode ? "ONSITE CHECK-IN" : "SCAN TO REGISTER";
  const hbW = measureText(headerBadgeText, 8.5, true) + 22;
  const hbX = A4_W - MARGIN - hbW;
  const hbY = A4_H - 58;
  fillRounded(hbX, hbY, hbW, 24, 12, "0.063 0.725 0.506");
  centeredText(
    headerBadgeText,
    hbX + hbW / 2,
    hbY + 8.5,
    "F2",
    8.5,
    "0.059 0.090 0.165"
  );

  // 2. Category Pill + Dynamic Event Title
  const catLabel = isCheckInMode
    ? `${event.category.toUpperCase()}  |  ONSITE REGISTER & CHECK-IN`
    : `${event.category.toUpperCase()}  |  EVENT PASS REGISTRATION`;
  const catW = measureText(catLabel, 8.5, true) + 28;
  fillRounded(centerX - catW / 2, 706, catW, 22, 11, "0.933 0.949 1.000");
  strokeRounded(
    centerX - catW / 2,
    706,
    catW,
    22,
    11,
    "0.780 0.824 0.996",
    0.8
  );
  centeredText(catLabel, centerX, 713.5, "F2", 8.5, "0.263 0.220 0.792");

  const oneLineWidth = measureText(event.title, 25, true);
  const titleFontSize = oneLineWidth <= CONTENT_W ? 25 : 20;
  const titleLines = wrapText(
    event.title,
    CONTENT_W,
    titleFontSize,
    true
  ).slice(0, 2);
  let titleBaselineY = titleLines.length > 1 ? 674 : 668;
  for (const line of titleLines) {
    centeredText(line, centerX, titleBaselineY, "F2", titleFontSize, "0.118 0.106 0.294");
    titleBaselineY -= titleFontSize + 4;
  }

  // 3. Date & Venue Info Strip
  const dateText = formatEventDateRange(event.start_date, event.end_date).replace(
    /\s*\u2022\s*/g,
    "  |  "
  );
  const splitX = MARGIN + 204;
  const venueMaxW = MARGIN + CONTENT_W - (splitX + 16) - 14;
  const venueLines = wrapText(event.venue, venueMaxW, 9.6, true).slice(0, 2);
  const infoH = venueLines.length > 1 ? 64 : 56;
  const infoTopY = titleLines.length > 1 ? 636 : 650;
  const infoY = infoTopY - infoH;

  fillRounded(MARGIN, infoY, CONTENT_W, infoH, 12, "0.973 0.980 0.988");
  strokeRounded(MARGIN, infoY, CONTENT_W, infoH, 12, "0.886 0.910 0.941", 1);

  cmds.push(
    `0.85 w 0.886 0.910 0.941 RG ${splitX.toFixed(2)} ${(infoY + 11).toFixed(2)} m ${splitX.toFixed(2)} ${(infoY + infoH - 11).toFixed(2)} l S`
  );

  text("DATE & TIME", MARGIN + 16, infoY + infoH - 19, "F2", 7.5, "0.392 0.455 0.545");
  text(dateText, MARGIN + 16, infoY + infoH - 37, "F2", 10.2, "0.059 0.090 0.165");

  text("VENUE", splitX + 16, infoY + infoH - 19, "F2", 7.5, "0.392 0.455 0.545");
  venueLines.forEach((vLine, idx) => {
    text(
      vLine,
      splitX + 16,
      infoY + infoH - 36 - idx * 13,
      "F2",
      9.6,
      "0.059 0.090 0.165"
    );
  });

  // 4. Hero QR Card (adapts cleanly to remaining vertical space)
  const ctaAreaBottom = showSteps ? 120 : 148;
  const maxCardBottom = ctaAreaBottom + (showSteps ? 96 : 60);
  const maxCardTop = infoY - 20;
  const availableCardSpace = maxCardTop - maxCardBottom;
  const cardSize = Math.min(352, Math.max(270, availableCardSpace));
  const cardX = centerX - cardSize / 2;
  const cardY = maxCardBottom + (availableCardSpace - cardSize) / 2;

  fillRounded(cardX, cardY, cardSize, cardSize, 18, "1 1 1");
  strokeRounded(cardX, cardY, cardSize, cardSize, 18, "0.800 0.835 0.886", 1.2);

  // Corner viewfinder brackets (keeps >= 4.5 modules of pure white quiet zone)
  const bPad = 10;
  const bLen = 24;
  const bx1 = cardX + bPad;
  const by1 = cardY + bPad;
  const bx2 = cardX + cardSize - bPad;
  const by2 = cardY + cardSize - bPad;
  cmds.push("2.5 w 1 J 0.231 0.357 0.992 RG");
  cmds.push(`${bx1} ${by2 - bLen} m ${bx1} ${by2} l ${bx1 + bLen} ${by2} l S`);
  cmds.push(`${bx2 - bLen} ${by2} m ${bx2} ${by2} l ${bx2} ${by2 - bLen} l S`);
  cmds.push(`${bx1} ${by1 + bLen} m ${bx1} ${by1} l ${bx1 + bLen} ${by1} l S`);
  cmds.push(`${bx2 - bLen} ${by1} m ${bx2} ${by1} l ${bx2} ${by1 + bLen} l S`);

  // Vector QR code modules with full >= 4-module quiet zone inside brackets
  const qrSize = cardSize * 0.76;
  const qrX = centerX - qrSize / 2;
  const qrYTop = cardY + cardSize - (cardSize - qrSize) / 2;
  const modules = qrData.modules;
  const count = modules.size;
  const cell = qrSize / count;

  // Draw all QR runs in a single nonzero-winding compound path so PDF viewers
  // rasterize the matrix without subpixel seams between adjacent rows.
  cmds.push("0.059 0.090 0.165 rg");
  const qrRects: string[] = [];
  for (let row = 0; row < count; row++) {
    let runStart = -1;
    for (let col = 0; col <= count; col++) {
      const dark = col < count ? Boolean(modules.get(row, col)) : false;
      if (dark && runStart === -1) {
        runStart = col;
      } else if (!dark && runStart !== -1) {
        const runCols = col - runStart;
        const rx = qrX + runStart * cell;
        const ry = qrYTop - (row + 1) * cell;
        const rw = runCols * cell;
        const rh = cell;
        qrRects.push(
          `${rx.toFixed(3)} ${ry.toFixed(3)} ${rw.toFixed(3)} ${rh.toFixed(3)} re`
        );
        runStart = -1;
      }
    }
  }
  if (qrRects.length > 0) {
    cmds.push(`${qrRects.join("\n")}\nf`);
  }

  // 5. CTA Headline + Optional 3-Step Guide + Direct URL Bar
  const ctaFontSize =
    measureText(ctaHeadline, 15.5, true) <= CONTENT_W ? 15.5 : 13;
  centeredText(
    ctaHeadline,
    centerX,
    showSteps ? 186 : 158,
    "F2",
    ctaFontSize,
    "0.118 0.106 0.294"
  );

  if (showSteps) {
    const steps = isCheckInMode
      ? [
          { num: "1. SCAN AT ENTRANCE", desc: "Open your phone camera" },
          { num: "2. ENTER DETAILS", desc: "New guest or phone lookup" },
          { num: "3. SHOW GREEN PASS", desc: "Show checked-in screen at gate" },
        ]
      : [
          { num: "1. SCAN QR CODE", desc: "Open your phone camera" },
          { num: "2. ENTER DETAILS", desc: "Fill name & phone number" },
          { num: "3. SHOW PASS", desc: "Fast QR check-in at gate" },
        ];
    const stepGap = 12;
    const stepW = (CONTENT_W - stepGap * 2) / 3;
    const stepY = 120;
    const stepH = 48;

    steps.forEach((step, idx) => {
      const sx = MARGIN + idx * (stepW + stepGap);
      fillRounded(sx, stepY, stepW, stepH, 10, "0.973 0.980 0.988");
      strokeRounded(sx, stepY, stepW, stepH, 10, "0.886 0.910 0.941", 0.9);
      centeredText(
        step.num,
        sx + stepW / 2,
        stepY + 28,
        "F2",
        8.5,
        "0.231 0.357 0.992"
      );
      centeredText(
        step.desc,
        sx + stepW / 2,
        stepY + 13,
        "F1",
        8.5,
        "0.278 0.333 0.412"
      );
    });
  }

  const urlBoxY = 74;
  const urlBoxH = 28;
  fillRounded(MARGIN, urlBoxY, CONTENT_W, urlBoxH, 8, "0.945 0.961 0.976");
  strokeRounded(MARGIN, urlBoxY, CONTENT_W, urlBoxH, 8, "0.850 0.882 0.922", 0.8);
  const urlFontSize = measureText(eventUrl, 9.5, true) <= CONTENT_W - 24 ? 9.5 : 8;
  centeredText(
    eventUrl,
    centerX,
    urlBoxY + 10,
    "F2",
    urlFontSize,
    "0.118 0.106 0.294"
  );

  // 6. Footer
  cmds.push(
    `0.75 w 0.886 0.910 0.941 RG ${MARGIN} 54 m ${A4_W - MARGIN} 54 l S`
  );
  text(
    "Powered by EventsMadeEasy  |  eventsmeasy.com",
    MARGIN,
    36,
    "F1",
    8.5,
    "0.392 0.455 0.545"
  );
  const rightFooter = `Support: ${supportPhone}  |  ${supportEmail}`;
  const rightFooterW = measureText(rightFooter, 8.5, false);
  text(
    rightFooter,
    A4_W - MARGIN - rightFooterW,
    36,
    "F1",
    8.5,
    "0.392 0.455 0.545"
  );

  const streamData = cmds.join("\n");
  const streamLength = Buffer.byteLength(streamData, "latin1");

  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [5 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n",
    `5 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_W} ${A4_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents 6 0 R >>\nendobj\n`,
    `6 0 obj\n<< /Length ${streamLength} >>\nstream\n${streamData}\nendstream\nendobj\n`,
  ];

  const header = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
  let offset = Buffer.byteLength(header, "latin1");
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(offset);
    offset += Buffer.byteLength(obj, "latin1");
  }

  const xref = [
    "xref",
    `0 ${offsets.length}`,
    "0000000000 65535 f ",
    ...offsets
      .slice(1)
      .map((o) => `${String(o).padStart(10, "0")} 00000 n `),
  ].join("\n");

  const trailer = [
    "trailer",
    `<< /Size ${offsets.length} /Root 1 0 R >>`,
    "startxref",
    String(offset),
    "%%EOF\n",
  ].join("\n");

  return Buffer.from(
    header + objects.join("") + xref + "\n" + trailer,
    "latin1"
  );
}
