// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : Report Builder Service
// LAST EDITED : 14/08/2026   
import { pool, RowDataPacket } from '../config/db';

/********
 * MAX BUILDER ROWS
 *************************************************************/
export const MAX_BUILDER_ROWS = 5000;

/********
 * MAX BUILDER COLUMNS
 *************************************************************/
export const MAX_BUILDER_COLUMNS = 30;

/********
 * IDENT
 *************************************************************/
const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;

/********
 * SENSITIVE
 *************************************************************/
const SENSITIVE = /password|secret|token|hash|jwt|otp/i;

/********
 * FILTER OPERATORS
 *************************************************************/
export const FILTER_OPERATORS = [
  'eq',
  'ne',
  'contains',
  'startsWith',
  'endsWith',
  'gt',
  'gte',
  'lt',
  'lte',
  'isNull',
  'isNotNull',
] as const;

/********
 * FILTER OPERATOR
 *************************************************************/
export type FilterOperator = (typeof FILTER_OPERATORS)[number];

/********
 * SCHEMA SOURCE
 *************************************************************/
export interface SchemaSource {
  name: string;
  type: 'table' | 'view';
  schema: string;
}

/********
 * SCHEMA COLUMN
 *************************************************************/
export interface SchemaColumn {
  name: string;
  dataType: string;
  columnType: string;
  nullable: boolean;
}

/********
 * BUILDER FILTER
 *************************************************************/
export interface BuilderFilter {
  column: string;
  operator: FilterOperator;
  value?: string;
}

/********
 * BUILDER SORT
 *************************************************************/
export interface BuilderSort {
  column: string;
  direction: 'asc' | 'desc';
}

/********
 * BUILDER QUERY
 *************************************************************/
export interface BuilderQuery {
  table: string;
  columns: string[];
  filters?: BuilderFilter[];
  sorts?: BuilderSort[];
  page?: number;
  pageSize?: number;
}

/********
 * QUOTE ID
 *************************************************************/
function quoteId(name: string): string {
  if (!IDENT.test(name)) {
    throw new Error(`Invalid identifier: ${name}`);
  }
  return `\`${name}\``;
}

/********
 * IS OPERATOR
 *************************************************************/
function isOperator(value: string): value is FilterOperator {
  return (FILTER_OPERATORS as readonly string[]).includes(value);
}

/********
 * CELL VALUE
 *************************************************************/
function cellValue(value: unknown): string | number | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return value.toISOString();
  }
  if (typeof value === 'bigint') return Number(value);
  if (Buffer.isBuffer(value)) return value.toString('base64');
  if (typeof value === 'object') return JSON.stringify(value);
  return value as string | number;
}

/********
 * GET BUILDER CONNECTION
 *************************************************************/
export async function getBuilderConnection() {
  const [rows] = await pool.query<RowDataPacket[]>('SELECT DATABASE() AS dbName');
  const database = String(rows[0]?.dbName || process.env.DB_NAME || 'dschitfund');
  return {
    engine: 'MySQL',
    database,
    host: process.env.DB_HOST || 'localhost',
  };
}

/********
 * LIST SOURCES
 *************************************************************/
export async function listSources(): Promise<SchemaSource[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT TABLE_NAME AS name, TABLE_TYPE AS tableType, TABLE_SCHEMA AS schemaName
     FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = DATABASE()
     ORDER BY TABLE_TYPE ASC, TABLE_NAME ASC`
  );

  return rows.map((row) => ({
    name: String(row.name),
    type: String(row.tableType).toUpperCase() === 'VIEW' ? 'view' : 'table',
    schema: String(row.schemaName),
  }));
}

/********
 * RESOLVE SOURCE
 *************************************************************/
async function resolveSource(tableName: string): Promise<SchemaSource> {
  if (!IDENT.test(tableName)) {
    throw new Error('Invalid table name');
  }
  const sources = await listSources();
  const source = sources.find((item) => item.name === tableName);
  if (!source) {
    throw new Error('Table or view not found');
  }
  return source;
}

/********
 * LIST COLUMNS
 *************************************************************/
export async function listColumns(tableName: string): Promise<SchemaColumn[]> {
  const source = await resolveSource(tableName);
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT COLUMN_NAME AS name, DATA_TYPE AS dataType, COLUMN_TYPE AS columnType, IS_NULLABLE AS isNullable
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :tableName
     ORDER BY ORDINAL_POSITION ASC`,
    { tableName: source.name }
  );

  return rows
    .map((row) => ({
      name: String(row.name),
      dataType: String(row.dataType),
      columnType: String(row.columnType),
      nullable: String(row.isNullable).toUpperCase() === 'YES',
    }))
    .filter((column) => !SENSITIVE.test(column.name));
}

/********
 * BUILD WHERE
 *************************************************************/
function buildWhere(filters: BuilderFilter[] | undefined, allowed: Set<string>) {
  const clauses: string[] = [];
  const params: Record<string, string | number> = {};

  (filters || []).forEach((filter, index) => {
    if (!filter?.column || !allowed.has(filter.column) || !isOperator(filter.operator)) return;
    const columnSql = quoteId(filter.column);
    const key = `f${index}`;
    const value = filter.value ?? '';

    switch (filter.operator) {
      case 'isNull':
        clauses.push(`${columnSql} IS NULL`);
        break;
      case 'isNotNull':
        clauses.push(`${columnSql} IS NOT NULL`);
        break;
      case 'eq':
        clauses.push(`${columnSql} = :${key}`);
        params[key] = value;
        break;
      case 'ne':
        clauses.push(`${columnSql} <> :${key}`);
        params[key] = value;
        break;
      case 'contains':
        clauses.push(`${columnSql} LIKE :${key}`);
        params[key] = `%${value}%`;
        break;
      case 'startsWith':
        clauses.push(`${columnSql} LIKE :${key}`);
        params[key] = `${value}%`;
        break;
      case 'endsWith':
        clauses.push(`${columnSql} LIKE :${key}`);
        params[key] = `%${value}`;
        break;
      case 'gt':
        clauses.push(`${columnSql} > :${key}`);
        params[key] = value;
        break;
      case 'gte':
        clauses.push(`${columnSql} >= :${key}`);
        params[key] = value;
        break;
      case 'lt':
        clauses.push(`${columnSql} < :${key}`);
        params[key] = value;
        break;
      case 'lte':
        clauses.push(`${columnSql} <= :${key}`);
        params[key] = value;
        break;
      default:
        break;
    }
  });

  return {
    where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
}

/********
 * BUILD ORDER
 *************************************************************/
function buildOrder(sorts: BuilderSort[] | undefined, allowed: Set<string>): string {
  const parts = (sorts || [])
    .filter((sort) => sort?.column && allowed.has(sort.column))
    .map((sort) => `${quoteId(sort.column)} ${sort.direction === 'desc' ? 'DESC' : 'ASC'}`);
  return parts.length ? `ORDER BY ${parts.join(', ')}` : '';
}

/********
 * DESCRIBE BUILDER FILTERS
 *************************************************************/
export function describeBuilderFilters(query: BuilderQuery): string[] {
  const parts = [`Source: ${query.table}`];
  (query.filters || []).forEach((filter) => {
    if (!filter?.column || !isOperator(filter.operator)) return;
    if (filter.operator === 'isNull') parts.push(`${filter.column} is empty`);
    else if (filter.operator === 'isNotNull') parts.push(`${filter.column} is not empty`);
    else parts.push(`${filter.column} ${filter.operator} ${filter.value ?? ''}`);
  });
  (query.sorts || []).forEach((sort) => {
    if (!sort?.column) return;
    parts.push(`Sort ${sort.column} ${sort.direction === 'desc' ? 'DESC' : 'ASC'}`);
  });
  return parts;
}

/********
 * RUN BUILDER QUERY
 *************************************************************/
export async function runBuilderQuery(query: BuilderQuery): Promise<{
  columns: SchemaColumn[];
  items: Array<Record<string, string | number | null>>;
  total: number;
  page: number;
  pageSize: number;
  truncated: boolean;
}> {
  const source = await resolveSource(query.table);
  const available = await listColumns(source.name);
  const allowedAll = new Set(available.map((column) => column.name));
  const unique = [...new Set(query.columns.map((name) => String(name || '').trim()).filter(Boolean))];

  if (!unique.length) {
    throw new Error('Select at least one column');
  }
  if (unique.length > MAX_BUILDER_COLUMNS) {
    throw new Error(`A report can include at most ${MAX_BUILDER_COLUMNS} columns`);
  }
  const missing = unique.filter((name) => !allowedAll.has(name));
  if (missing.length) {
    throw new Error(`Unknown or blocked column: ${missing.join(', ')}`);
  }

  const columns = unique.map((name) => available.find((column) => column.name === name)!);
  const { where, params } = buildWhere(query.filters, allowedAll);
  const orderBy = buildOrder(query.sorts, allowedAll);

  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = Math.min(MAX_BUILDER_ROWS, Math.max(1, Number(query.pageSize) || 50));
  const offset = (page - 1) * pageSize;
  const selectList = columns.map((column) => quoteId(column.name)).join(', ');
  const fromSql = quoteId(source.name);

  const [countRows] = await pool.query<(RowDataPacket & { total: number })[]>(
    `SELECT COUNT(*) AS total FROM ${fromSql} ${where}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT ${selectList}
     FROM ${fromSql}
     ${where}
     ${orderBy}
     LIMIT :limit OFFSET :offset`,
    { ...params, limit: pageSize, offset }
  );

  const items = rows.map((row) => {
    const record: Record<string, string | number | null> = {};
    for (const column of columns) {
      record[column.name] = cellValue(row[column.name]);
    }
    return record;
  });

  return {
    columns,
    items,
    total,
    page,
    pageSize,
    truncated: total > MAX_BUILDER_ROWS,
  };
}

/********
 * RUN BUILDER EXPORT
 *************************************************************/
export async function runBuilderExport(query: BuilderQuery): Promise<{
  columns: SchemaColumn[];
  items: Array<Record<string, string | number | null>>;
  total: number;
  truncated: boolean;
}> {
  const result = await runBuilderQuery({
    ...query,
    page: 1,
    pageSize: MAX_BUILDER_ROWS,
  });
  return {
    columns: result.columns,
    items: result.items,
    total: result.total,
    truncated: result.total > MAX_BUILDER_ROWS,
  };
}
