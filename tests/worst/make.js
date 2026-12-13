// Builds 10 deliberately broken workbooks that imitate real exports. Run: node tests/worst/make.js
const XLSX = require('xlsx'), path = require('path'), fs = require('fs');
const D = __dirname;
function save(name, aoa, merges, opts) {
  const wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(aoa, opts || {});
  if (merges) ws['!merges'] = merges.map(([r0, c0, r1, c1]) => ({ s: { r: r0, c: c0 }, e: { r: r1, c: c1 } }));
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1'); XLSX.writeFile(wb, path.join(D, name));
}
// 1 bank statement: account info block, opening/closing balance, CR suffix, cheque numbers with leading zeros, disclaimer
save('01-bank-statement.xlsx', [
  ['Emirates Bank PJSC'], ['Account Statement'], ['Account No:', '1012345678'], ['Period:', '01/03/2026 - 31/03/2026'], [],
  ['Date', 'Description', 'Cheque No', 'Debit', 'Credit', 'Balance'],
  ['', 'Opening Balance', '', '', '', '10,000.00 CR'],
  ['02/03/2026', 'Salary March', '', '', '15,000.00', '25,000.00 CR'],
  ['05/03/2026', 'DEWA bill', '', '850.50', '', '24,149.50 CR'],
  ['13/03/2026', 'ATM withdrawal', '', '2,000.00', '', '22,149.50 CR'],
  ['20/03/2026', 'Cheque paid', '000123', '5,000.00', '', '17,149.50 CR'],
  ['28/03/2026', 'Transfer from Ali', '', '', '1,250.00', '18,399.50 CR'],
  ['', 'Closing Balance', '', '', '', '18,399.50 CR'],
  ['This is a computer generated statement and does not require a signature.']]);
// 2 Tally-style trial balance: indented groups with their own subtotals, 3 levels, Grand Total
save('02-trial-balance.xlsx', [
  ['ABC Trading LLC'], ['Trial Balance'], ['1-Apr-2025 to 31-Mar-2026'], [],
  ['Particulars', 'Debit', 'Credit'],
  ['Capital Account', '', '500,000.00'], ['   Partner A Capital', '', '300,000.00'], ['   Partner B Capital', '', '200,000.00'],
  ['Current Assets', '185,000.00', ''], ['   Cash-in-Hand', '15,000.00', ''], ['   Bank Accounts', '120,000.00', ''],
  ['      ENBD', '70,000.00', ''], ['      ADCB', '50,000.00', ''], ['   Sundry Debtors', '50,000.00', ''],
  ['Sales Accounts', '', '420,000.00'], ['   Local Sales', '', '420,000.00'],
  ['Indirect Expenses', '735,000.00', ''], ['   Rent', '135,000.00', ''], ['   Salaries', '600,000.00', ''],
  ['Grand Total', '920,000.00', '920,000.00']]);
// 3 regional sales: merged title, two-row header (Q1/Q2 over months), merged region cells, region subtotals
save('03-regional-sales.xlsx', [
  ['Regional Sales 2026'],
  ['Region', 'Salesman', 'Q1', '', '', 'Q2', '', ''],
  ['', '', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
  ['Dubai', 'Ali', 10, 20, 30, 40, 50, 60], ['', 'Sara', 5, 5, 5, 5, 5, 5],
  ['Dubai Total', '', 15, 25, 35, 45, 55, 65],
  ['Sharjah', 'Omar', 1, 2, 3, 4, 5, 6], ['Sharjah Total', '', 1, 2, 3, 4, 5, 6],
  ['Grand Total', '', 16, 27, 38, 49, 60, 71]],
  [[0, 0, 0, 7], [1, 0, 2, 0], [1, 1, 2, 1], [1, 2, 1, 4], [1, 5, 1, 7], [3, 0, 4, 0]]);
// 4 HR list: duplicate headers, NBSP, CAPS, leading-zero IDs and phones, mixed date formats + serial, case-different departments, #N/A
save('04-hr-list.xlsx', [
  ['EMPLOYEE MASTER LIST'],
  ['Emp ID', 'Name', 'Name', 'Department', 'Joining Date', 'Mobile', 'Salary', 'Notes'],
  ['007', '  AHMED ', 'Ali', 'Sales', '2021-05-01', '0501234567', 'AED 12,000.00', ''],
  ['008', 'Sara', 'Khan ', 'HR', 44500, '0559876543', '9,500', ''],
  [],
  ['009', 'Omar', 'Saeed', 'sales', '14/02/2022', '050 111 2222', '11,000.50', ''],
  ['010', 'Fatima', 'Noor', 'Sales ', '05/14/2021', '+971501112233', '#N/A', '']]);
// 5 two tables stacked in one sheet: a summary block, then the detail block
save('05-stacked-tables.xlsx', [
  ['Summary'], ['Region', 'Total'], ['Dubai', 300], ['Sharjah', 200], [],
  ['Details'], ['Date', 'Region', 'Amount'],
  ['01/01/2026', 'Dubai', 100], ['02/01/2026', 'Dubai', 200], ['03/01/2026', 'Sharjah', 200]]);
// 6 Arabic: Arabic headers, Arabic-Indic digits and separators, Arabic total row
save('06-arabic.xlsx', [
  ['تقرير المبيعات'], ['التاريخ', 'المنطقة', 'المبلغ'],
  ['٠٥/٠١/٢٠٢٦', 'دبي', '١٢٬٥٠٠'], ['١٠/٠١/٢٠٢٦', 'الشارقة', '٨٬٠٠٠٫٥٠'], ['١٥/٠٢/٢٠٢٦', 'دبي', '٣٬٠٠٠'],
  ['الإجمالي', '', '٢٣٬٥٠٠٫٥٠']]);
// 7 pasted Excel pivot table: "Sum of", "Row Labels", (blank), Grand Total row and column
save('07-pivot-export.xlsx', [
  ['Sum of Amount', 'Column Labels'], ['Row Labels', 'Dubai', 'Sharjah', 'Grand Total'],
  ['Laptop', 100, 50, 150], ['Phone', 30, '', 30], ['(blank)', '', '', ''], ['Grand Total', 130, 50, 180]]);
// 8 European CSV: semicolons, dd.mm.yyyy, 1.234,56
fs.writeFileSync(path.join(D, '08-european.csv'), 'Datum;Kunde;Betrag\n01.02.2026;Müller;1.234,56\n15.02.2026;Schmidt;99,90\n28.02.2026;Weber;10.000,00\n');
// 9 inventory: summary lines above header, units in numbers, N/A, TBD, #REF!, trailing minus
save('09-inventory.xlsx', [
  ['Total items: 5'], ['Total value: 12,345'], [],
  ['Item Code', 'Item', 'Qty', 'Unit Price', 'Value'],
  ['A-001', 'Cable', '12 pcs', '5.00', '60'], ['A-002', 'Rice', '5 kg', '20', '100'],
  ['A-003', 'Paint', 'N/A', '45', '#REF!'], ['A-004', 'Gloves', '30 pcs', 'TBD', ''],
  ['A-005', 'Return', '2 pcs', '50', '100-']]);
// 10 invoice register printed to Excel: title + header repeated per page, Page Total, Page x of y, Continued, times in dates, (refunds), %
const head = ['Invoice No', 'Date', 'Customer', 'Amount', 'VAT %', 'Status'];
const page = (rows, p) => [['Invoice Register'], head, ...rows, ['', '', 'Page Total', rows.reduce((s, r) => s + parseFloat(String(r[3]).replace(/[(),]/g, '')) * (/\(/.test(r[3]) ? -1 : 1), 0).toFixed(2), '', ''], ['Page ' + p + ' of 2'], p === 1 ? ['Continued...'] : []];
save('10-invoice-register.xlsx', [
  ['Invoice Register'], ['Printed on 14/12/2026 by admin'], [], head,
  ['INV-001', '2026-01-05 14:32', 'Ali Trading', '1,200.00', '5%', 'Paid'],
  ['INV-002', '2026-01-09 09:10', 'Noor LLC', '3,450.00', '5%', 'Unpaid'],
  ['INV-003', '2026-01-12 16:45', 'Ali Trading', '(1,200.00)', '5%', 'Refund'],
  ['', '', 'Page Total', '3,450.00', '', ''], ['Page 1 of 2'], ['Continued...'],
  ...page([['INV-004', '2026-02-01 10:00', 'Gulf Co', '800.00', '0%', 'Paid'], ['INV-005', '2026-02-15 11:20', 'Noor LLC', '2,000.00', '5%', 'Paid']], 2).filter(r => r.length)]);
// 11 three tables side by side, one title across the top
save('11-side-by-side.xlsx', [
  ['Branch Report December 2026'], [],
  ['Product', 'Sales', '', 'Staff', 'Salary', '', 'Expense', 'Amount'],
  ['Laptop', 5000, '', 'Ali', 9000, '', 'Rent', 12000],
  ['Phone', 3000, '', 'Sara', 8500, '', 'DEWA', 1800],
  ['Tablet', 1200, '', 'Omar', 7000, '', 'Internet', 400],
  ['Total', 9200, '', '', '', '', 'Total', 14200],
  ['', '', '', 'Noor', 6500]], [[0, 0, 0, 7]]);
// 12 five tables one below another, titles, uneven gaps, a blank row inside table 3
save('12-many-stacked.xlsx', [
  ['January'], ['Item', 'Qty'], ['Pen', 10], ['Book', 4], [],
  ['February'], ['Item', 'Qty'], ['Pen', 7], [], [],
  ['Customers'], ['Name', 'City', 'Balance'], ['Ali', 'Dubai', 500], ['Noor', 'Ajman', 250], [], ['Sara', 'Dubai', 125],
  [], ['Notes for March'], [],
  ['Supplier', 'Due Date', 'Amount'], ['Gulf Co', '05/03/2026', 900], ['Star LLC', '20/03/2026', 1100], [], [], [],
  ['Staff', 'Leave Days'], ['Ali', 3], ['Omar', 5], ['Total', 8]]);
// 13 a 2 x 2 grid of tables
save('13-grid.xlsx', [
  ['Region', 'Q1', '', 'Product', 'Units'], ['Dubai', 100, '', 'A', 7], ['Sharjah', 80, '', 'B', 9], [],
  ['Month', 'Visits', '', 'Agent', 'Calls'], ['Jan', 300, '', 'Ali', 41], ['Feb', 280, '', 'Sara', 38], ['Mar', 310]]);
// 14 ONE table with an empty spacer column and a blank row in the middle (must stay one table)
save('14-spacer-column.xlsx', [
  ['Date', 'Customer', '', 'Amount', 'VAT'], ['01/01/2026', 'Ali', '', 100, 5], ['02/01/2026', 'Noor', '', 200, 10], [],
  ['03/01/2026', 'Sara', '', 300, 15], ['04/01/2026', 'Omar', '', 400, 20]]);
console.log('made', fs.readdirSync(D).filter(f => /^\d\d-/.test(f)).length, 'files');
