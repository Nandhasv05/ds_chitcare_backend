// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Layout
// LAST EDITED : 14/08/2026
import fs from 'fs';
import path from 'path';
import type {
  Content,
  CustomTableLayout,
  TDocumentDefinitions,
} from 'pdfmake/interfaces';

const COMPANY_NAME = 'Dhanalakshmi Srinivasan Chit Funds';
const COMPANY_TAGLINE = 'Chit Fund Reports';

type PdfMakeApi = {
  setFonts(fonts: Record<string, Record<string, string>>): void;
  setUrlAccessPolicy(callback: (url: string) => boolean): void;
  setLocalAccessPolicy(callback: (filePath: string) => boolean): void;
  addTableLayouts(layouts: Record<string, CustomTableLayout>): void;
  createPdf(doc: TDocumentDefinitions): { getBuffer(): Promise<Buffer> };
};

// pdfmake 0.3 exports a singleton instance via CommonJS.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfMake = require('pdfmake') as PdfMakeApi;

let configured = false;
let logoDataUrl: string | null | undefined;

/********
 * RESOLVE LOGO PATH
 *************************************************************/
function resolveLogoPath(): string | null {
  const candidates = [
    path.resolve(__dirname, '../assets/DSR_Chit_Funds_Logo_transparent.png'),
    path.resolve(process.cwd(), 'src/assets/DSR_Chit_Funds_Logo_transparent.png'),
    path.resolve(process.cwd(), 'dist/assets/DSR_Chit_Funds_Logo_transparent.png'),
    path.resolve(__dirname, '../../../frontend/src/assets/DSR_Chit_Funds_Logo_transparent.png'),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

/********
 * GET LOGO DATA URL
 *************************************************************/
export function getLogoDataUrl(): string | null {
  if (logoDataUrl !== undefined) return logoDataUrl;
  const logoPath = resolveLogoPath();
  if (!logoPath) {
    logoDataUrl = null;
    return null;
  }
  const base64 = fs.readFileSync(logoPath).toString('base64');
  logoDataUrl = `data:image/png;base64,${base64}`;
  return logoDataUrl;
}

/********
 * CRYSTAL TABLE LAYOUT
 *************************************************************/
export const crystalTableLayout: CustomTableLayout = {
  hLineWidth: () => 0.35,
  vLineWidth: () => 0.35,
  hLineColor: () => '#c5c9d6',
  vLineColor: () => '#c5c9d6',
  paddingLeft: () => 3,
  paddingRight: () => 3,
  paddingTop: () => 3,
  paddingBottom: () => 3,
  fillColor: (rowIndex) => {
    if (rowIndex === 0) return '#1e3a8a';
    return rowIndex % 2 === 0 ? '#eef2ff' : '#ffffff';
  },
};

/********
 * ENSURE PDF MAKE
 *************************************************************/
function ensurePdfMake(): void {
  if (configured) return;
  pdfMake.setFonts({
    Helvetica: {
      normal: 'Helvetica',
      bold: 'Helvetica-Bold',
      italics: 'Helvetica-Oblique',
      bolditalics: 'Helvetica-BoldOblique',
    },
  });
  pdfMake.setUrlAccessPolicy(() => false);
  pdfMake.setLocalAccessPolicy((filePath) =>
    /^(Helvetica|Times-Roman|Courier)(-Bold|-Oblique|-BoldOblique|-BoldItalic|-Italic)?$/.test(filePath)
  );
  pdfMake.addTableLayouts({ crystal: crystalTableLayout });
  configured = true;
}

/********
 * FORMAT REPORT DATE
 *************************************************************/
export function formatReportDate(value?: string | Date | null): string {
  if (!value) return '-';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

/********
 * FORMAT REPORT DATE TIME
 *************************************************************/
export function formatReportDateTime(value = new Date()): string {
  return value.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/********
 * FORMAT AMOUNT
 *************************************************************/
export function formatAmount(value: number | string | null | undefined): string {
  const num = Number(value || 0);
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/********
 * FORMAT INTEGER
 *************************************************************/
export function formatInteger(value: number | string | null | undefined): string {
  return Number(value || 0).toLocaleString('en-IN');
}

/********
 * REPORT HEADER OPTIONS
 *************************************************************/
export interface ReportHeaderOptions {
  title: string;
  subtitle?: string;
  filters: string[];
}

/********
 * PRETTY REPORT TITLE
 *************************************************************/
export function prettyReportTitle(title: string): string {
  const trimmed = title.trim();
  const withoutTbl = trimmed.replace(/^tbl[_]?/i, '');
  if (withoutTbl && withoutTbl !== trimmed) {
    const started = withoutTbl.charAt(0).toUpperCase() + withoutTbl.slice(1);
    return humanizeLabel(started);
  }
  return humanizeLabel(trimmed);
}

/********
 * HUMANIZE LABEL
 *************************************************************/
export function humanizeLabel(name: string): string {
  return name
    .replace(/_/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/\bId\b/g, 'ID')
    .trim();
}

/********
 * IS DATE LIKE
 *************************************************************/
export function isDateLike(columnName: string, dataType = ''): boolean {
  const name = columnName.toLowerCase();
  const type = dataType.toLowerCase();
  return (
    type.includes('date') ||
    type.includes('time') ||
    /(date|time|created|updated|modified)$/i.test(name) ||
    name.includes('createdat') ||
    name.includes('updatedat')
  );
}

/********
 * IS NUMERIC LIKE
 *************************************************************/
export function isNumericLike(columnName: string, dataType = ''): boolean {
  const name = columnName.toLowerCase();
  const type = dataType.toLowerCase();
  return (
    type.includes('int') ||
    type.includes('decimal') ||
    type.includes('numeric') ||
    type.includes('float') ||
    type.includes('double') ||
    /^(id|.+id|code|active|status)$/i.test(name) ||
    name.endsWith('id') ||
    name === 'isactive'
  );
}

/********
 * USABLE PAGE WIDTH
 *************************************************************/
export function usablePageWidth(landscape: boolean, sideMargin: number): number {
  const pageWidth = landscape ? 841.89 : 595.28;
  return Math.floor(pageWidth - sideMargin * 2);
}

/********
 * BUILD LETTERHEAD
 *************************************************************/
export function buildLetterhead(title: string): { stack: Content[] } {
  const logo = getLogoDataUrl();
  const brand: Content[] = [];

  if (logo) {
    brand.push({
      image: logo,
      width: 40,
      height: 40,
      margin: [0, 0, 8, 0],
    });
  }

  brand.push({
    width: '*',
    stack: [
      { text: COMPANY_NAME, style: 'company' },
      { text: COMPANY_TAGLINE, style: 'tagline' },
    ],
  } as Content);

  return {
    stack: [
      {
        columns: [
          { columns: brand, width: '*' },
          {
            width: 190,
            alignment: 'right',
            stack: [
              { text: title, style: 'reportTitle' },
              { text: `Generated: ${formatReportDateTime()}`, style: 'meta' },
            ],
          },
        ],
        columnGap: 8,
      },
      {
        table: {
          widths: ['*'],
          body: [[{ text: '', border: [false, true, false, false] }]],
        },
        layout: {
          hLineWidth: (i: number) => (i === 0 ? 1.6 : 0),
          vLineWidth: () => 0,
          hLineColor: () => '#1e3a8a',
          paddingLeft: () => 0,
          paddingRight: () => 0,
          paddingTop: () => 3,
          paddingBottom: () => 0,
        },
        margin: [0, 4, 0, 0],
      },
    ],
  };
}

/********
 * BUILD REPORT FOOTER
 *************************************************************/
export function buildReportFooter(
  currentPage: number,
  pageCount: number,
  sideMargin: number
): Content {
  return {
    columns: [
      { text: COMPANY_NAME, style: 'footer', alignment: 'left' },
      { text: `Page ${currentPage} of ${pageCount}`, style: 'footer', alignment: 'right' },
    ],
    margin: [sideMargin, 4, sideMargin, 10],
  };
}

/********
 * REPORT STYLES
 *************************************************************/
export const reportStyles: TDocumentDefinitions['styles'] = {
  company: { fontSize: 13, bold: true, color: '#1e3a8a' },
  tagline: { fontSize: 8, color: '#64748b', margin: [0, 1, 0, 0] },
  reportTitle: { fontSize: 11, bold: true, color: '#1e3a8a' },
  meta: { fontSize: 8, color: '#64748b', margin: [0, 2, 0, 0] },
  subtitle: { fontSize: 9, color: '#334155' },
  filters: { fontSize: 8, color: '#475569', italics: true },
  tableHeader: { fontSize: 7, bold: true, color: '#ffffff' },
  tableCell: { fontSize: 7, color: '#1e293b' },
  totals: { fontSize: 7.5, bold: true, color: '#1e3a8a' },
  footer: { fontSize: 8, color: '#64748b' },
  note: { fontSize: 7.5, color: '#94a3b8', italics: true },
};

/********
 * BASE DOCUMENT
 *************************************************************/
export function baseDocument(
  options: ReportHeaderOptions & {
    content: Content[];
    landscape?: boolean;
  }
): TDocumentDefinitions {
  const landscape = Boolean(options.landscape);
  const side = landscape ? 16 : 22;
  const intro: Content[] = [];

  if (options.subtitle) {
    intro.push({ text: options.subtitle, style: 'subtitle', margin: [0, 0, 0, 2] });
  }
  intro.push({
    text: options.filters.length ? `Filters: ${options.filters.join('  |  ')}` : 'Filters: None',
    style: 'filters',
    margin: [0, 0, 0, 8],
  });

  // Build document
  return {
    pageSize: 'A4',
    pageOrientation: landscape ? 'landscape' : 'portrait',
    pageMargins: [side, 66, side, 30],
    defaultStyle: {
      font: 'Helvetica',
      fontSize: 8,
      color: '#1e293b',
    },
    styles: reportStyles,
    header: () => {
      const letterhead = buildLetterhead(options.title);
      return {
        margin: [side, 10, side, 0],
        stack: letterhead.stack,
      };
    },
    footer: (currentPage, pageCount) => buildReportFooter(currentPage, pageCount, side),
    info: {
      title: options.title,
      author: COMPANY_NAME,
      creator: 'DsChitFund',
    },
    content: [...intro, ...options.content],
  };
}

/********
 * RENDER PDF
 *************************************************************/
export async function renderPdf(doc: TDocumentDefinitions): Promise<Buffer> {
  ensurePdfMake();
  const pdf = pdfMake.createPdf(doc);
  return pdf.getBuffer();
}

/********
 * HEADER CELL
 *************************************************************/
export function headerCell(text: string, alignment: 'left' | 'right' | 'center' = 'left') {
  return { text, style: 'tableHeader', alignment, noWrap: false };
}

/********
 * BODY CELL
 *************************************************************/
export function bodyCell(
  text: string | number,
  alignment: 'left' | 'right' | 'center' = 'left',
  extras?: Record<string, unknown>
) {
  return { text: String(text ?? '-'), style: 'tableCell', alignment, noWrap: false, ...extras };
}
