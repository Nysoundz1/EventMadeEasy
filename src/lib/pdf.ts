import type { PolicyDocument } from "./policy";

export interface PdfRenderContext {
  siteUrl: string;
  email: string;
  phone: string;
  location: string;
}

const A4_WIDTH = 595;
const A4_HEIGHT = 842;
const MARGIN_X = 46;
const CONTENT_WIDTH = A4_WIDTH - MARGIN_X * 2; // 503pt
const FOOTER_SAFE_Y = 66;

/**
 * Normalizes punctuation and strips unsupported Unicode characters for Base-14 WinAnsi fonts,
 * escaping PDF string literal control characters.
 */
function sanitizePdfText(input: string): string {
  const normalized = input
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, "-")
    .replace(/\u00A9/g, "(c)")
    .replace(/\u2026/g, "...")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return normalized
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

/**
 * Estimates character width for Helvetica/Helvetica-Bold to wrap lines cleanly within box width.
 */
function estimateCharUnits(char: string): number {
  if ("ilIj.,:;|! ".includes(char)) return 0.28;
  if ("mwMW".includes(char)) return 0.84;
  if ("ABCDEFGHIJKLMNOPQRSTUVXYZ".includes(char)) return 0.68;
  return 0.52;
}

function estimateTextWidth(text: string, fontSize: number, bold = false): number {
  const factor = bold ? 1.06 : 1.0;
  let units = 0;
  for (let i = 0; i < text.length; i++) {
    units += estimateCharUnits(text[i]);
  }
  return units * fontSize * factor;
}

/**
 * Wraps raw text into lines fitting within maxWidth points.
 */
function wrapText(
  rawText: string,
  maxWidth: number,
  fontSize: number,
  bold = false
): string[] {
  const clean = rawText
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, "-")
    .replace(/\u00A9/g, "(c)")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!clean) return [];

  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (estimateTextWidth(candidate, fontSize, bold) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // Handle exceptionally long single tokens (e.g. URLs) cleanly
      if (estimateTextWidth(word, fontSize, bold) > maxWidth) {
        let chunk = "";
        for (const ch of word) {
          if (estimateTextWidth(chunk + ch, fontSize, bold) > maxWidth) {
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

/**
 * Generates an A4 portrait PDF Buffer for an EventsMadeEasy PolicyDocument
 * using pure PDF 1.4 operators and Base-14 Helvetica fonts (zero external dependencies).
 */
export function buildPolicyPdfBuffer(
  doc: PolicyDocument,
  context: PdfRenderContext
): Buffer {
  const siteUrl = context.siteUrl.replace(/\/+$/, "");
  const canonicalUrl = `${siteUrl}${doc.path}`;

  const pages: string[][] = [];
  let cmds: string[] = [];
  let cursorY = A4_HEIGHT;

  const pushText = (
    text: string,
    x: number,
    y: number,
    font: "F1" | "F2",
    size: number,
    rgb: string
  ) => {
    cmds.push(
      `BT /${font} ${size} Tf ${rgb} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${sanitizePdfText(text)}) Tj ET`
    );
  };

  const fillRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    rgb: string
  ) => {
    cmds.push(`${rgb} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  };

  const strokeRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    rgb: string,
    lineWidth = 0.75
  ) => {
    cmds.push(
      `${lineWidth.toFixed(2)} w ${rgb} RG ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`
    );
  };

  const drawLine = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    rgb: string,
    lineWidth = 0.75
  ) => {
    cmds.push(
      `${lineWidth.toFixed(2)} w ${rgb} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`
    );
  };

  const startFirstPage = () => {
    cmds = [];
    // Brand Header Banner (top 114pt)
    fillRect(0, A4_HEIGHT - 114, A4_WIDTH, 114, "0.118 0.106 0.294");
    fillRect(0, A4_HEIGHT - 117, A4_WIDTH, 3, "0.063 0.725 0.506");

    pushText(
      "EVENTS MADE EASY  |  POWERED BY NEXTGEN DIGITAL SOLUTIONS",
      MARGIN_X,
      A4_HEIGHT - 28,
      "F2",
      8.5,
      "0.647 0.706 0.988"
    );
    pushText(doc.title, MARGIN_X, A4_HEIGHT - 55, "F2", 20, "1 1 1");
    pushText(
      `Effective: ${doc.lastUpdated}   |   ${context.location}   |   ${canonicalUrl}`,
      MARGIN_X,
      A4_HEIGHT - 79,
      "F1",
      8.5,
      "0.886 0.910 0.941"
    );
    pushText(
      `Contact: ${context.email}   |   Tel: ${context.phone}`,
      MARGIN_X,
      A4_HEIGHT - 96,
      "F1",
      8.5,
      "0.796 0.835 0.882"
    );

    cursorY = A4_HEIGHT - 138;
  };

  const startNewPage = () => {
    pages.push(cmds);
    cmds = [];
    // Clean continuation header
    pushText(
      `EventsMadeEasy - ${doc.title}`,
      MARGIN_X,
      A4_HEIGHT - 36,
      "F2",
      9,
      "0.118 0.106 0.294"
    );
    const rightMeta = `Effective: ${doc.lastUpdated}`;
    const rightMetaWidth = estimateTextWidth(rightMeta, 8.5, false);
    pushText(
      rightMeta,
      A4_WIDTH - MARGIN_X - rightMetaWidth,
      A4_HEIGHT - 36,
      "F1",
      8.5,
      "0.392 0.455 0.545"
    );
    drawLine(MARGIN_X, A4_HEIGHT - 44, A4_WIDTH - MARGIN_X, A4_HEIGHT - 44, "0.886 0.910 0.941");
    cursorY = A4_HEIGHT - 68;
  };

  const ensureSpace = (neededPt: number) => {
    if (cursorY - neededPt < FOOTER_SAFE_Y) {
      startNewPage();
    }
  };

  startFirstPage();

  // Intro Subtitle
  const subtitleLines = wrapText(doc.subtitle, CONTENT_WIDTH, 10, false);
  for (const line of subtitleLines) {
    pushText(line, MARGIN_X, cursorY, "F1", 10, "0.200 0.255 0.333");
    cursorY -= 14;
  }
  cursorY -= 10;

  // Key Policy Highlights (2x2 Grid)
  const cardGap = 13;
  const cardWidth = (CONTENT_WIDTH - cardGap) / 2;
  const cardHeight = 60;
  for (let i = 0; i < doc.highlights.length; i += 2) {
    ensureSpace(cardHeight + 10);
    const rowItems = doc.highlights.slice(i, i + 2);
    const rowBottomY = cursorY - cardHeight;

    rowItems.forEach((item, colIdx) => {
      const boxX = MARGIN_X + colIdx * (cardWidth + cardGap);
      fillRect(boxX, rowBottomY, cardWidth, cardHeight, "0.973 0.980 0.988");
      strokeRect(boxX, rowBottomY, cardWidth, cardHeight, "0.886 0.910 0.941");

      pushText(
        item.label.toUpperCase(),
        boxX + 12,
        rowBottomY + cardHeight - 15,
        "F2",
        7.5,
        "0.392 0.455 0.545"
      );
      pushText(
        item.value,
        boxX + 12,
        rowBottomY + cardHeight - 30,
        "F2",
        11,
        "0.118 0.106 0.294"
      );
      const detailLines = wrapText(item.detail, cardWidth - 24, 8, false).slice(0, 2);
      detailLines.forEach((dLine, dIdx) => {
        pushText(
          dLine,
          boxX + 12,
          rowBottomY + cardHeight - 42 - dIdx * 9.5,
          "F1",
          8,
          "0.278 0.333 0.412"
        );
      });
    });

    cursorY = rowBottomY - 10;
  }

  cursorY -= 8;

  // Numbered Policy Sections
  for (let sIdx = 0; sIdx < doc.sections.length; sIdx++) {
    const section = doc.sections[sIdx];
    const summaryLines = wrapText(section.summary, CONTENT_WIDTH - 14, 9, false);
    const firstClauseLines = section.clauses[0]
      ? wrapText(section.clauses[0], CONTENT_WIDTH - 16, 9.5, false)
      : [];
    const headerPlusFirstHeight =
      22 + summaryLines.length * 12 + firstClauseLines.length * 13.5 + 14;

    ensureSpace(headerPlusFirstHeight);

    // Accent bar + Section Title + Summary
    const titleTopY = cursorY;
    fillRect(MARGIN_X, titleTopY - 12, 3, 15, "0.118 0.106 0.294");
    pushText(section.title, MARGIN_X + 10, titleTopY - 9, "F2", 12, "0.118 0.106 0.294");
    cursorY = titleTopY - 24;

    for (const sLine of summaryLines) {
      pushText(sLine, MARGIN_X + 10, cursorY, "F1", 9, "0.392 0.455 0.545");
      cursorY -= 12;
    }
    cursorY -= 6;

    // Clauses
    for (const clause of section.clauses) {
      const clauseLines = wrapText(clause, CONTENT_WIDTH - 18, 9.5, false);
      const needed = clauseLines.length * 13.5 + 6;
      ensureSpace(needed);

      // Emerald bullet square aligned cleanly with first baseline
      fillRect(MARGIN_X + 2, cursorY + 1.5, 4, 4, "0.020 0.588 0.412");

      for (const cLine of clauseLines) {
        pushText(cLine, MARGIN_X + 14, cursorY, "F1", 9.5, "0.200 0.255 0.333");
        cursorY -= 13.5;
      }
      cursorY -= 4;
    }

    cursorY -= 6;
    if (sIdx < doc.sections.length - 1) {
      drawLine(MARGIN_X, cursorY + 4, A4_WIDTH - MARGIN_X, cursorY + 4, "0.910 0.925 0.945");
      cursorY -= 12;
    }
  }

  pages.push(cmds);

  // Add running footers with final total page count
  const totalPages = pages.length;
  const finalizedStreams = pages.map((pageCmds, index) => {
    const pageNum = index + 1;
    const footerY = 30;
    const footerCommands = [...pageCmds];
    footerCommands.push(
      `0.75 w 0.820 0.851 0.886 RG ${MARGIN_X.toFixed(2)} ${(footerY + 14).toFixed(2)} m ${(A4_WIDTH - MARGIN_X).toFixed(2)} ${(footerY + 14).toFixed(2)} l S`
    );
    footerCommands.push(
      `BT /F1 8 Tf 0.392 0.455 0.545 rg 1 0 0 1 ${MARGIN_X.toFixed(2)} ${footerY.toFixed(2)} Tm (${sanitizePdfText(`EventsMadeEasy (NextGen Digital Solutions) - ${doc.navLabel} | ${canonicalUrl}`)}) Tj ET`
    );
    const pageLabel = `Page ${pageNum} of ${totalPages}`;
    const pageLabelWidth = estimateTextWidth(pageLabel, 8, false);
    footerCommands.push(
      `BT /F1 8 Tf 0.392 0.455 0.545 rg 1 0 0 1 ${(A4_WIDTH - MARGIN_X - pageLabelWidth).toFixed(2)} ${footerY.toFixed(2)} Tm (${pageLabel}) Tj ET`
    );
    return footerCommands.join("\n");
  });

  // Assemble PDF Objects:
  // 1: Catalog, 2: Pages, 3: Helvetica (/F1), 4: Helvetica-Bold (/F2),
  // 5..(5 + N*2 - 1): alternating Page and Content Stream objects
  const objects: string[] = [];
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  const pageObjectIds: number[] = [];
  const baseObjId = 5;
  for (let i = 0; i < finalizedStreams.length; i++) {
    pageObjectIds.push(baseObjId + i * 2);
  }

  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${totalPages} >>\nendobj\n`
  );
  objects.push(
    "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n"
  );
  objects.push(
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n"
  );

  for (let i = 0; i < finalizedStreams.length; i++) {
    const pageId = baseObjId + i * 2;
    const streamId = pageId + 1;
    const streamData = finalizedStreams[i];
    const streamLength = Buffer.byteLength(streamData, "latin1");

    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_WIDTH} ${A4_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${streamId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${streamId} 0 obj\n<< /Length ${streamLength} >>\nstream\n${streamData}\nendstream\nendobj\n`
    );
  }

  const header = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
  let offset = Buffer.byteLength(header, "latin1");
  const offsets: number[] = [0]; // Object 0 free entry

  for (const obj of objects) {
    offsets.push(offset);
    offset += Buffer.byteLength(obj, "latin1");
  }

  const xrefLines = [
    `xref`,
    `0 ${offsets.length}`,
    "0000000000 65535 f ",
    ...offsets
      .slice(1)
      .map((objOffset) => `${String(objOffset).padStart(10, "0")} 00000 n `),
  ];

  const trailer = [
    "trailer",
    `<< /Size ${offsets.length} /Root 1 0 R >>`,
    "startxref",
    String(offset),
    "%%EOF\n",
  ].join("\n");

  const fullPdf = header + objects.join("") + xrefLines.join("\n") + "\n" + trailer;
  return Buffer.from(fullPdf, "latin1");
}
