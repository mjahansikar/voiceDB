// Misheard-name tests for vd-match.js. Run: node tests/match.test.js
global.localStorage = { _: {}, getItem(k) { return this._[k] || null }, setItem(k, v) { this._[k] = String(v) } };
require('../vd-match.js'); const M = globalThis.VDM;
const names = ['Al Zubair Trading LLC', 'Mohammed Rafiq', 'Ahmed Hassan', 'Fatima Noor', 'Khalid Saeed', 'Qasim Ali', 'Ras Al Khaimah Branch',
  'Al Barakah Tower 1', 'Al Barakah Tower 2', 'Zainab Khan', 'Joseph Thomas', 'Rajesh Kumar', 'Priya Sharma', 'Abdul Basit', 'Abdullah Faisal', 'Sheikh Zayed Road Shop'];
const regions = ['Dubai', 'Sharjah', 'Abu Dhabi', 'Ajman'];
const rows = names.map((n, i) => ({ Customer: n, Region: regions[i % 4], Amount: 100 + i }));
const idx = M.index(rows, ['Customer', 'Region', 'Amount'], { Customer: 'text', Region: 'cat', Amount: 'num' });
const skip = new Set(['top', 'show', 'total', 'sum', 'average', 'avg', 'by', 'of', 'the', 'for', 'and', 'me', 'all', 'pivot', 'month', 'year', 'report', 'full',
  'how', 'many', 'much', 'what', 'is', 'who', 'whose', 'highest', 'lowest', 'max', 'min', 'only', 'in', 'from', 'chart', 'pie', 'bar', 'line', 'list',
  'sabse', 'jyada', 'kiski', 'hai', 'ka', 'ki', 'ke', 'customer', 'region', 'amount', 'sales', 'revenue', 'salary', 'give', 'details', 'detail']);
let pass = 0, fail = 0;
function want(heard, val) {
  const r = M.find(heard, idx, { skip }), got = r.best ? r.best.val : r.amb ? 'ASK: ' + r.amb.map(x => x.val).join(' / ') : 'nothing';
  const ok = val instanceof RegExp ? val.test(got) : got === val;
  ok ? pass++ : fail++; console.log((ok ? 'ok   ' : 'FAIL ') + JSON.stringify(heard).padEnd(42) + ' -> ' + got + (ok ? '' : '   (wanted ' + val + ')'));
}
console.log('--- misheard names (English) ---');
want('jubair', 'Al Zubair Trading LLC'); want('jubai', 'Al Zubair Trading LLC'); want('al jubair', 'Al Zubair Trading LLC');
want('zuber', 'Al Zubair Trading LLC'); want('show sales of al jubai', 'Al Zubair Trading LLC'); want('total amount for zubair trading', 'Al Zubair Trading LLC');
want('muhammad rafik', 'Mohammed Rafiq'); want('mohamad rafiq', 'Mohammed Rafiq'); want('ahmad hasan', 'Ahmed Hassan'); want('fathima', 'Fatima Noor');
want('kasim', 'Qasim Ali'); want('khaled said', 'Khalid Saeed'); want('ras al khema', 'Ras Al Khaimah Branch'); want('zenab', 'Zainab Khan');
want('josef thomas', 'Joseph Thomas'); want('rajes kumar', 'Rajesh Kumar'); want('priya', 'Priya Sharma'); want('abdul basith', 'Abdul Basit');
want('shaikh zaid road', 'Sheikh Zayed Road Shop'); want('dubay', 'Dubai'); want('sharja', 'Sharjah'); want('ajmaan', 'Ajman');
console.log('--- Hindi and Arabic script ---');
want('अल ज़ुबैर', 'Al Zubair Trading LLC'); want('अल जुबैर', 'Al Zubair Trading LLC'); want('मोहम्मद रफ़ीक', 'Mohammed Rafiq'); want('फातिमा', 'Fatima Noor');
want('الزبير', 'Al Zubair Trading LLC'); want('محمد رفيق', 'Mohammed Rafiq'); want('دبي', 'Dubai'); want('राजेश', 'Rajesh Kumar');
console.log('--- two values fit: must ask, not guess ---');
want('barka tower', /^ASK: .*Tower 1.*Tower 2|^ASK: .*Tower 2.*Tower 1/); want('al barakah tower 2', 'Al Barakah Tower 2');
console.log('--- normal commands must NOT match a name ---');
for (const q of ['top 10 amount', 'total sales by region', 'show all', 'pivot region by month', 'average salary', 'sabse jyada salary kiski hai', 'full report', 'how many customers', 'give me details', 'as pie chart', 'compare months', 'what is the trend'])
  want(q, 'nothing');
console.log('--- question words and short words are not names ---');
const idx2 = M.index([{ A: 'Electricity & Water Chrgs [Office]' }, { A: 'Electricity & Water Charges [Bldg]' }, { A: 'Farm Expenses - Al Dhaid' }, { A: 'Profit - Wakala Retail Deposit - SIB' }, { A: 'Ali Store' }], ['A'], { A: 'text' });
const w2 = (q, want) => { const r = M.find(q, idx2, {}), got = r.best ? r.best.val : r.amb ? 'ASK ' + r.amb.length : 'nothing', ok = got === want; ok ? pass++ : fail++; console.log((ok ? 'ok   ' : 'FAIL ') + JSON.stringify(q).padEnd(42) + ' -> ' + got + (ok ? '' : '   (wanted ' + want + ')')) };
w2('how much did we spend on electricity', 'ASK 2'); w2('टोटल खर्च का इलेक्ट्रिसिटी में कितना खर्च हुआ', 'ASK 2'); w2('electricity office', 'Electricity & Water Chrgs [Office]');
w2('did', 'nothing'); w2('total kharch', 'nothing'); w2('ali', 'Ali Store'); w2('al dhaid farm', 'Farm Expenses - Al Dhaid');
const idx3 = M.index([{ S: 'Direct Income', G: 'Buildings Income' }, { S: 'Direct Expenses', G: 'Direct Expenses' }, { S: 'Indirect Income', G: 'Other Income' }], ['S', 'G'], { S: 'text', G: 'text' });
const w3 = (q, want) => { const r = M.find(q, idx3, { skip: new Set(['expense', 'expenses', 'income', 'percent']) }), got = r.best ? r.best.val : r.amb ? 'ASK ' + r.amb.map(x => x.val).join(' / ') : 'nothing', ok = got === want; ok ? pass++ : fail++; console.log((ok ? 'ok   ' : 'FAIL ') + JSON.stringify(q).padEnd(42) + ' -> ' + got + (ok ? '' : '   (wanted ' + want + ')')) };
w3('direct expenses ka kitna percent hai', 'Direct Expenses'); w3('direct income', 'Direct Income'); w3('direct', 'ASK Direct Income / Direct Expenses');
console.log('--- learning: after the user picks once, the same mishearing goes straight through ---');
M.remember('barka tower', 'Customer', 'Al Barakah Tower 1'); want('barka tower', 'Al Barakah Tower 1');
console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exitCode = fail ? 1 : 0;
