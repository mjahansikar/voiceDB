// Checks auto-clean on the 10 worst-case files. Run: node tests/worst/worst.test.js
const XLSX = require('xlsx'), fs = require('fs'), path = require('path');
global.XLSX = XLSX; global.window = global; require('../../vd-clean.js');
const D = __dirname, L = e => e;
function tables(f) {
  const wb = /\.(csv|txt)$/i.test(f) ? XLSX.read(fs.readFileSync(path.join(D, f), 'utf8'), { type: 'string', raw: true }) : XLSX.read(fs.readFileSync(path.join(D, f)), { cellDates: true }), out = [];
  wb.SheetNames.forEach(n => { const c = window.cleanSheet(wb.Sheets[n], n, L); (c.parts || [c]).forEach(t => out.push(t)) });
  return out;
}
const sum = (t, c) => Math.round(t.rows.reduce((s, r) => s + (typeof r[c] === 'number' ? r[c] : 0), 0) * 100) / 100;
const isD = v => v instanceof Date && !isNaN(v);
let pass = 0, fail = 0; const fails = [];
function check(file, what, fn) { let ok = false, got = ''; try { const r = fn(); ok = r === true; got = r === true ? '' : JSON.stringify(r) } catch (e) { got = 'error: ' + e.message }
  if (ok) pass++; else { fail++; fails.push(file + ' — ' + what + (got ? ' (got ' + got.slice(0, 160) + ')' : '')) } }
const T = {};
for (const f of fs.readdirSync(D).filter(f => /^\d\d-.*\.(xlsx|csv)$/.test(f)).sort()) T[f.slice(0, 2)] = { f, t: tables(f) };
const one = k => T[k].t[0];
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b) || a;

let t = one('01');
check('01 bank', 'columns', () => eq(t.cols, ['Date', 'Description', 'Cheque No', 'Debit', 'Credit', 'Balance']));
check('01 bank', '5 transactions (opening/closing balance removed)', () => eq(t.rows.length, 5));
check('01 bank', 'Debit total 7,850.50', () => eq(sum(t, 'Debit'), 7850.5));
check('01 bank', 'Credit total 16,250', () => eq(sum(t, 'Credit'), 16250));
check('01 bank', 'dates are real dates, 13/03 read as 13 March', () => t.rows.every(r => isD(r.Date)) && t.rows[2].Date.getMonth() === 2 && t.rows[2].Date.getDate() === 13 || t.rows.map(r => r.Date));
check('01 bank', 'Balance "CR" stays positive', () => eq(t.rows[4].Balance, 18399.5));
check('01 bank', 'Cheque No keeps leading zeros', () => eq(t.rows[3]['Cheque No'], '000123'));

t = one('02');
check('02 trial balance', '9 ledger rows (group subtotals removed)', () => eq(t.rows.length, 9));
check('02 trial balance', 'Debit = Credit = 920,000', () => eq([sum(t, 'Debit'), sum(t, 'Credit')], [920000, 920000]));
check('02 trial balance', 'group column added (Category)', () => t.cols.includes('Category') || t.cols);
check('02 trial balance', 'ENBD sits under Current Assets', () => { const r = t.rows.find(r => r.Particulars === 'ENBD'); return eq(r && r.Category, 'Current Assets') });

t = one('03');
check('03 regional', 'turned into Region, Salesman, Period, Amount', () => eq(t.cols, ['Region', 'Salesman', 'Period', 'Amount']));
check('03 regional', '18 rows (3 salesmen x 6 months)', () => eq(t.rows.length, 18));
check('03 regional', 'Amount total 261 (no subtotals counted)', () => eq(sum(t, 'Amount'), 261));
check('03 regional', 'Sara gets Region Dubai (merged cell filled)', () => eq(t.rows.find(r => r.Salesman === 'Sara').Region, 'Dubai'));

t = one('04');
check('04 hr', '4 employees', () => eq(t.rows.length, 4));
check('04 hr', 'Emp ID keeps 007', () => eq(t.rows[0]['Emp ID'], '007'));
check('04 hr', 'Mobile stays text 0501234567', () => eq(t.rows[0].Mobile, '0501234567'));
check('04 hr', 'duplicate Name renamed', () => t.cols.includes('Name (2)') || t.cols);
check('04 hr', 'empty Notes column removed', () => !t.cols.includes('Notes') || t.cols);
check('04 hr', 'all 4 joining dates are dates (ISO, serial, 14/02, 05/14)', () => t.rows.every(r => isD(r['Joining Date'])) || t.rows.map(r => r['Joining Date']));
check('04 hr', 'Salary total 32,500.50 (#N/A skipped)', () => eq(sum(t, 'Salary'), 32500.5));
check('04 hr', 'Departments unified (Sales/sales/"Sales ")', () => eq([...new Set(t.rows.map(r => r.Department))].sort(), ['HR', 'Sales']));
check('04 hr', 'NBSP and spaces trimmed', () => eq(t.rows[0].Name, 'AHMED'));

check('05 stacked', 'split into 2 tables', () => eq(T['05'].t.length, 2));
t = T['05'].t.find(x => x.cols && x.cols.includes('Date')) || {};
check('05 stacked', 'detail table has Date, Region, Amount', () => eq(t.cols, ['Date', 'Region', 'Amount']));
check('05 stacked', 'detail Amount total 500', () => eq(t.rows && sum(t, 'Amount'), 500));

t = one('06');
check('06 arabic', 'Arabic headers kept', () => eq(t.cols, ['التاريخ', 'المنطقة', 'المبلغ']));
check('06 arabic', '3 rows (Arabic total removed)', () => eq(t.rows.length, 3));
check('06 arabic', 'Arabic digits -> numbers, total 23,500.50', () => eq(sum(t, 'المبلغ'), 23500.5));
check('06 arabic', 'Arabic-digit dates -> dates', () => t.rows.every(r => isD(r['التاريخ'])) || t.rows.map(r => r['التاريخ']));

t = one('07');
check('07 pivot', 'header is Row Labels, Dubai, Sharjah (Grand Total column dropped)', () => eq(t.cols, ['Row Labels', 'Dubai', 'Sharjah']));
check('07 pivot', '2 rows (blank + Grand Total removed)', () => eq(t.rows.map(r => r['Row Labels']), ['Laptop', 'Phone']));

t = one('08');
check('08 european csv', 'semicolon columns split', () => eq(t.cols, ['Datum', 'Kunde', 'Betrag']));
check('08 european csv', '1.234,56 read as 1234.56; total 11,334.46', () => eq(sum(t, 'Betrag'), 11334.46));
check('08 european csv', 'dd.mm.yyyy dates', () => t.rows.every(r => isD(r.Datum)) && t.rows[1].Datum.getDate() === 15 || t.rows.map(r => r.Datum));

t = one('09');
check('09 inventory', 'header found below summary lines', () => eq(t.cols, ['Item Code', 'Item', 'Qty', 'Unit Price', 'Value']));
check('09 inventory', 'Qty "12 pcs" -> 12; total 49', () => eq(sum(t, 'Qty'), 49));
check('09 inventory', 'Unit Price numeric despite TBD', () => eq(sum(t, 'Unit Price'), 120));
check('09 inventory', '"100-" is -100; Value total 60', () => eq(sum(t, 'Value'), 60));
check('09 inventory', 'all 5 items kept', () => eq(t.rows.length, 5));

t = one('10');
check('10 invoices', 'columns', () => eq(t.cols, ['Invoice No', 'Date', 'Customer', 'Amount', 'VAT %', 'Status']));
check('10 invoices', '5 invoices (repeated headers/titles/page lines removed)', () => eq(t.rows.map(r => r['Invoice No']), ['INV-001', 'INV-002', 'INV-003', 'INV-004', 'INV-005']));
check('10 invoices', 'Amount total 6,250 (refund negative, page totals removed)', () => eq(sum(t, 'Amount'), 6250));
check('10 invoices', 'date+time -> dates', () => t.rows.every(r => isD(r.Date)) || t.rows.map(r => r.Date));
check('10 invoices', 'VAT % -> 0.05', () => eq(t.rows[0]['VAT %'], 0.05));

const tt = k => T[k].t, byCols = (k, c) => tt(k).find(x => JSON.stringify(x.cols) === JSON.stringify(c));
check('11 side-by-side', '3 tables found', () => eq(tt('11').length, 3));
check('11 side-by-side', 'Product/Sales table, total 9,200 (Total row removed)', () => { const x = byCols('11', ['Product', 'Sales']); return x ? eq(sum(x, 'Sales'), 9200) : tt('11').map(x => x.cols) });
check('11 side-by-side', 'Staff/Salary table has 4 people (Noor below the others)', () => { const x = byCols('11', ['Staff', 'Salary']); return x ? eq(x.rows.length, 4) : tt('11').map(x => x.cols) });
check('11 side-by-side', 'Expense/Amount table, total 14,200', () => { const x = byCols('11', ['Expense', 'Amount']); return x ? eq(sum(x, 'Amount'), 14200) : tt('11').map(x => x.cols) });
check('12 many stacked', '5 tables found', () => eq(tt('12').length, 5));
check('12 many stacked', 'January and February stay separate (Pen 10 / Pen 7)', () => eq(tt('12').filter(x => JSON.stringify(x.cols) === '["Item","Qty"]').map(x => sum(x, 'Qty')), [14, 7]));
check('12 many stacked', 'Customers keeps Sara after the blank row (3 rows)', () => { const x = byCols('12', ['Name', 'City', 'Balance']); return x ? eq(x.rows.length, 3) : tt('12').map(x => x.cols) });
check('12 many stacked', 'Supplier due dates are dates', () => { const x = byCols('12', ['Supplier', 'Due Date', 'Amount']); return x ? x.rows.every(r => isD(r['Due Date'])) || x.rows : tt('12').map(x => x.cols) });
check('12 many stacked', 'Staff leave total 8 (Total row removed)', () => { const x = byCols('12', ['Staff', 'Leave Days']); return x ? eq(sum(x, 'Leave Days'), 8) : tt('12').map(x => x.cols) });
check('13 grid', '4 tables found', () => eq(tt('13').length, 4));
check('13 grid', 'Month/Visits has 3 months', () => { const x = byCols('13', ['Month', 'Visits']); return x ? eq(x.rows.length, 3) : tt('13').map(x => x.cols) });
check('14 spacer', 'stays ONE table', () => eq(tt('14').length, 1));
check('14 spacer', '4 rows, Amount total 1,000', () => eq([one('14').rows.length, sum(one('14'), 'Amount')], [4, 1000]));
check('14 spacer', 'spacer column removed', () => eq(one('14').cols, ['Date', 'Customer', 'Amount', 'VAT']));

console.log(pass + ' passed, ' + fail + ' failed');
fails.forEach(x => console.log('  FAIL ' + x));
process.exitCode = fail ? 1 : 0;
