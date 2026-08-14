// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Dynamic Report
// LAST EDITED : 14/08/2026
import type { Content, TableCell } from 'pdfmake/interfaces';
import {
  baseDocument,
  bodyCell,
  formatReportDate,
  headerCell,
  humanizeLabel,
  prettyReportTitle,
  isDateLike,
  isNumericLike,
  renderPdf,
  usablePageWidth,
} from './layout';
import type { SchemaColumn } from '../services/reportBuilderService';

/********
 * DISPLAY VALUE
 *************************************************************/
function displayValue(column: SchemaColumn, value: string | number | null): string {
  if (value === null || value === undefined || value === '') return '-';
  const str = String(value);
  if (isDateLike(column.name, column.dataType) || /^\d{4}-\d{2}-\d{2}/.test(str)) {
    return formatReportDate(str);
  }
  return str;
}

/********
 * COLUMN WEIGHT
 *************************************************************/
function columnWeight(column: SchemaColumn): number {
  const name = column.name.toLowerCase();
  const type = column.dataType.toLowerCase();

  if (name === 'isactive' || name === 'active' || type === 'tinyint') return 1.1;
  if (name.endsWith('id') || name === 'id') return 1.15;
  if (name.includes('code')) return 1.3;
  if (name.includes('mobile') || name.includes('phone') || name.includes('cell')) return 1.7;
  if (isDateLike(column.name, column.dataType)) return 1.8;
  if (name.includes('name')) return 2.6;
  if (name.includes('district') || name.includes('place') || name.includes('address')) return 2.3;
  if (type.includes('decimal') || type.includes('numeric')) return 1.6;
  return 1.8;
}

/********
 * COLUMN ALIGNMENT
 *************************************************************/
function columnAlignment(column: SchemaColumn): 'left' | 'center' | 'right' {
  const name = column.name.toLowerCase();
  if (name === 'isactive' || name.endsWith('id') || name.includes('code')) return 'center';
  if (isNumericLike(column.name, column.dataType) && !name.includes('mobile') && !name.includes('phone')) {
    return 'center';
  }
  return 'left';
}

/********
 * COLUMN WIDTHS
 *************************************************************/
function columnWidths(columns: SchemaColumn[], landscape: boolean): number[] {
  const side = landscape ? 16 : 22;
  const usable = usablePageWidth(landscape, side);
  const weights = columns.map(columnWeight);
  const total = weights.reduce((sum, weight) => sum + weight, 0) || 1;
  const widths = weights.map((weight) => Math.max(28, Math.floor((weight / total) * usable)));
  const used = widths.reduce((sum, width) => sum + width, 0);
  if (widths.length) widths[widths.length - 1] += usable - used;
  return widths;
}

/********
 * BUILD DYNAMIC REPORT PDF
 *************************************************************/
export async function buildDynamicReportPdf(options: {
  title: string;
  filters: string[];
  columns: SchemaColumn[];
  items: Array<Record<string, string | number | null>>;
  total: number;
  truncated: boolean;
}): Promise<Buffer> {
  // Determine landscape orientation
  const landscape = options.columns.length > 5;
  // Calculate column widths
  const widths = columnWidths(options.columns, landscape);
  // Build header
  const header: TableCell[] = options.columns.map((column) =>
    headerCell(humanizeLabel(column.name), columnAlignment(column))
  );

  // Build body
  const body: TableCell[][] = [
    header,
    ...options.items.map((row) =>
      options.columns.map((column) =>
        bodyCell(displayValue(column, row[column.name]), columnAlignment(column))
      )
    ),
  ];

  // Build content
  const content: Content[] = [
    {
      text: `${options.items.length.toLocaleString('en-IN')} of ${options.total.toLocaleString('en-IN')} rows`,
      style: 'subtitle',
      margin: [0, 0, 0, 6],
    },
    {
      table: {
        headerRows: 1,
        keepWithHeaderRows: 1,
        dontBreakRows: true,
        widths,
        body,
      },
      layout: 'crystal',
    },
  ];

  // Add truncated message
  if (options.truncated) {
    content.push({
      text: `Showing the first ${options.items.length.toLocaleString('en-IN')} matching rows.`,
      style: 'note',
      margin: [0, 8, 0, 0],
    });
  }

  // Render PDF
  return renderPdf(
    baseDocument({
      title: prettyReportTitle(options.title),
      subtitle: 'Dynamic report',
      filters: options.filters,
      landscape,
      content,
    })
  );
}
