// Runs the auto-clean engine on tests/messy-sample.xlsx and checks the results.
// Usage: npm install && npm test
const assert = require('assert');
const path = require('path');
global.XLSX = require('xlsx');
global.window = global;
require('../vd-clean.js');

const wb = XLSX.readFile(path.join(__dirname, 'messy-sample.xlsx'), { cellDates: true });
const clean = name => window.cleanSheet(wb.Sheets[name], name, en => en);
const sum = (rows, col) => Math.round(rows.reduce((s, r) => s + (+r[col] || 0), 0) * 100) / 100;

// Sales: title rows, text numbers, (negatives), text dates, subtotals, repeated header, page footer
const sales = clean('Sales');
assert.deepStrictEqual(sales.cols, ['Date', 'Region', 'Salesman', 'Amount (AED)', 'Qty']);
assert.strictEqual(sales.rows.length, 4);
assert.strictEqual(sum(sales.rows, 'Amount (AED)'), 4450.5);
assert.ok(sales.rows[0].Date instanceof Date);

// Budget: one column per month -> Period + Amount, Total column dropped, merged Dept filled down
const budget = clean('Budget');
assert.deepStrictEqual(budget.cols, ['Dept', 'Item', 'Period', 'Amount']);
assert.strictEqual(sum(budget.rows, 'Amount'), 505);
assert.ok(budget.rows.filter(r => r.Item === 'Licenses').every(r => r.Dept === 'IT'));

// Indent: section rows -> Section column, income/expense split
const ind = clean('Indent');
assert.strictEqual(sum(ind.rows, 'Income'), 800);
assert.strictEqual(sum(ind.rows, 'Expense'), 300);
assert.strictEqual(sum(ind.rows, 'Net'), 500);

// An already clean sheet stays as it is
const ok = clean('Clean');
assert.strictEqual(ok.rows.length, 4);
assert.strictEqual(ok.rep.length, 0);

console.log('All auto-clean tests passed');
