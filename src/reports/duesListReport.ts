// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Dues List Report
// LAST EDITED : 14/08/2026
import type { Content, TableCell } from 'pdfmake/interfaces';
import {
  baseDocument,
  bodyCell,
  formatAmount,
  formatInteger,
  formatReportDate,
  headerCell,
  renderPdf,
} from './layout';
import type { DuesReportRow } from '../services/reportService';

/********
 * MONEY FUNCTION
 *************************************************************/
function money(value: number | string | null | undefined) {
  return bodyCell(formatAmount(value), 'right');
}

/********* BUILD DUES LIST PDF *************************************************************/
export async function buildDuesListPdf(options: {
  items: DuesReportRow[];
  total: number;
  truncated: boolean;
  filters: string[];
  summary: {
    totalMembers?: number;
    totalPayable?: number;
    totalPaid?: number;
    totalDueAmount?: number;
  };
}): Promise<Buffer> {

  // Calculate totals
  const totals = options.items.reduce(
    (acc, row) => {
      acc.payable += Number(row.Payable || 0);
      acc.paid += Number(row.Paid || 0);
      acc.prevDue += Number(row.PrevDue || 0);
      acc.month0 += Number(row.Month0 || 0);
      acc.totalDue += Number(row.TotalDue || 0);
      return acc;
    },
    { payable: 0, paid: 0, prevDue: 0, month0: 0, totalDue: 0 }
  );

  // Build header
  const header: TableCell[] = [
    headerCell('#'),
    headerCell('Group'),
    headerCell('Chit No'),
    headerCell('Member Name'),
    headerCell('Enrol Date'),
    headerCell('R.Inst', 'right'),
    headerCell('P.Inst', 'right'),
    headerCell('Payable', 'right'),
    headerCell('Paid', 'right'),
    headerCell('Prev Due', 'right'),
    headerCell('Month 0', 'right'),
    headerCell('Total Due', 'right'),
    headerCell('Pos'),
    headerCell('Agent'),
  ];

  // Build body
  const body: TableCell[][] = [
    header,
    ...options.items.map((row, index) => [
      bodyCell(index + 1, 'center'),
      bodyCell(row.GroupName || '-'),
      bodyCell(row.ChitNo ?? '-', 'center'),
      bodyCell(row.PersonName || '-'),
      bodyCell(formatReportDate(row.EnrolDate)),
      bodyCell(row.RunningInstNo ?? '-', 'right'),
      bodyCell(row.PaidInst ?? '-', 'right'),
      money(row.Payable),
      money(row.Paid),
      money(row.PrevDue),
      money(row.Month0),
      bodyCell(formatAmount(row.TotalDue), 'right', { bold: true }),
      bodyCell(row.EnlPos || '-', 'center'),
      bodyCell(row.AgentName || '-'),
    ]),
    [
      { text: 'TOTAL', colSpan: 7, style: 'totals', alignment: 'right' },
      {},
      {},
      {},
      {},
      {},
      {},
      bodyCell(formatAmount(totals.payable), 'right', { style: 'totals' }),
      bodyCell(formatAmount(totals.paid), 'right', { style: 'totals' }),
      bodyCell(formatAmount(totals.prevDue), 'right', { style: 'totals' }),
      bodyCell(formatAmount(totals.month0), 'right', { style: 'totals' }),
      bodyCell(formatAmount(totals.totalDue), 'right', { style: 'totals' }),
      { text: '', colSpan: 2 },
      {},
    ],
  ];

  // Build summary line
  const summaryLine = [
    `Members: ${formatInteger(options.summary.totalMembers ?? options.total)}`,
    `Payable: ${formatAmount(options.summary.totalPayable)}`,
    `Paid: ${formatAmount(options.summary.totalPaid)}`,
    `Total Due: ${formatAmount(options.summary.totalDueAmount)}`,
  ].join('   |   ');

  // Build content
  const content: Content[] = [
    { text: summaryLine, style: 'subtitle', margin: [0, 0, 0, 8] },
    {
      table: {
        headerRows: 1,
        keepWithHeaderRows: 1,
        widths: [22, 55, 38, '*', 58, 32, 32, 58, 58, 58, 52, 62, 28, 90],
        body,
      },
      layout: 'crystal',
    },
  ];

  // Add truncated message
  if (options.truncated) {
    content.push({
      text: `Showing first ${options.items.length.toLocaleString('en-IN')} of ${options.total.toLocaleString('en-IN')} records.`,
      style: 'note',
      margin: [0, 8, 0, 0],
    });
  }

  // Render PDF
  return renderPdf(
    baseDocument({
      title: 'Branch Dues List',
      subtitle: 'Member-wise outstanding dues',
      filters: options.filters,
      landscape: true,
      content,
    })
  );
}
