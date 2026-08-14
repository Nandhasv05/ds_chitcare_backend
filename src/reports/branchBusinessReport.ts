// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Branch Business Report
// LAST EDITED : 14/08/2026
import type { Content, TableCell } from 'pdfmake/interfaces';
import {
  baseDocument,
  bodyCell,
  formatAmount,
  formatInteger,
  headerCell,
  renderPdf,
} from './layout';
import type { BranchBusinessRow } from '../services/reportService';

/********
 * BUILD BRANCH BUSINESS PDF
 *************************************************************/
export async function buildBranchBusinessPdf(options: {
  items: BranchBusinessRow[];
  filters: string[];
}): Promise<Buffer> {
  const totals = options.items.reduce(
    (acc, row) => {
      acc.members += Number(row.totalMembers || 0);
      acc.payable += Number(row.totalPayable || 0);
      acc.paid += Number(row.totalPaid || 0);
      acc.prevDue += Number(row.totalPrevDue || 0);
      acc.due += Number(row.totalDue || 0);
      acc.nps += Number(row.npsCount || 0);
      acc.ps += Number(row.psCount || 0);
      acc.sf += Number(row.sfCount || 0);
      return acc;
    },
    { members: 0, payable: 0, paid: 0, prevDue: 0, due: 0, nps: 0, ps: 0, sf: 0 }
  );

  const header: TableCell[] = [
    headerCell('#'),
    headerCell('Branch'),
    headerCell('Members', 'right'),
    headerCell('Payable', 'right'),
    headerCell('Paid', 'right'),
    headerCell('Prev Due', 'right'),
    headerCell('Total Due', 'right'),
    headerCell('NPS', 'right'),
    headerCell('PS', 'right'),
    headerCell('SF', 'right'),
  ];

  const body: TableCell[][] = [
    header,
    ...options.items.map((row, index) => [
      bodyCell(index + 1, 'center'),
      bodyCell(row.BranchName || 'Unassigned'),
      bodyCell(formatInteger(row.totalMembers), 'right'),
      bodyCell(formatAmount(row.totalPayable), 'right'),
      bodyCell(formatAmount(row.totalPaid), 'right'),
      bodyCell(formatAmount(row.totalPrevDue), 'right'),
      bodyCell(formatAmount(row.totalDue), 'right', { bold: true }),
      bodyCell(formatInteger(row.npsCount), 'right'),
      bodyCell(formatInteger(row.psCount), 'right'),
      bodyCell(formatInteger(row.sfCount), 'right'),
    ]),
    [
      { text: 'GRAND TOTAL', colSpan: 2, style: 'totals', alignment: 'right' },
      {},
      bodyCell(formatInteger(totals.members), 'right', { style: 'totals' }),
      bodyCell(formatAmount(totals.payable), 'right', { style: 'totals' }),
      bodyCell(formatAmount(totals.paid), 'right', { style: 'totals' }),
      bodyCell(formatAmount(totals.prevDue), 'right', { style: 'totals' }),
      bodyCell(formatAmount(totals.due), 'right', { style: 'totals' }),
      bodyCell(formatInteger(totals.nps), 'right', { style: 'totals' }),
      bodyCell(formatInteger(totals.ps), 'right', { style: 'totals' }),
      bodyCell(formatInteger(totals.sf), 'right', { style: 'totals' }),
    ],
  ];

  const content: Content[] = [
    {
      text: `${options.items.length} branch${options.items.length === 1 ? '' : 'es'}  |  Members: ${formatInteger(totals.members)}  |  Total Due: ${formatAmount(totals.due)}`,
      style: 'subtitle',
      margin: [0, 0, 0, 8],
    },
    {
      table: {
        headerRows: 1,
        keepWithHeaderRows: 1,
        widths: [24, '*', 60, 75, 75, 75, 80, 40, 40, 40],
        body,
      },
      layout: 'crystal',
    },
  ];

  return renderPdf(
    baseDocument({
      title: 'Branch Business',
      subtitle: 'Branch-wise business summary from dues list',
      filters: options.filters,
      landscape: false,
      content,
    })
  );
}
