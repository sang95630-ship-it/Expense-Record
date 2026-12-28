/* 分帳計算核對：node tools/test_split.js [組數] [種子]（需要 Playwright，先執行 build_demo.py）
   隨機產生分帳（每組付款總額 < 8,000），以另行編寫的算法核對 App 的結果：
   份額、收付守恆、最少轉帳次數（窮舉分組）、分套獨立、解說資料、WhatsApp 文字、記帳紀錄 */
const { chromium } = require('playwright'), path = require('path');
const N = Number(process.argv[2]) || 5000, SEED = Number(process.argv[3]) || 20261227;
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../demo.html')); await p.waitForTimeout(3000);
  const r = await p.evaluate(({ N, SEED }) => {
    let s = SEED; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const R = n => Math.floor(rnd() * n), fails = [], st = { n:0, maxTotal:0, minTotal:1e9, people:{}, cur:{}, mode:{ eq:0, w:0, x:0 }, split:0, suggest:0, why:0, via:0, saved:0, viaTx:0, grouped:0, pairs:0, rounded:0, maxPayDiff:0, maxGetDiff:0 };
    // 獨立計算最少轉帳：回溯窮舉「加總為 0」的最多分組，次數＝有差額人數－組數
    const minTx = v => { v = v.filter(Boolean); const memo = {};
      const f = a => { if (!a.length) return 0; const k = a.join(); if (k in memo) return memo[k]; let best = -99;
        for (let m = 0; m < 1 << (a.length - 1); m++){ let sum = a[0]; const rest = []; for (let i = 1; i < a.length; i++) if (m >> (i - 1) & 1) sum += a[i]; else rest.push(a[i]); if (sum === 0) best = Math.max(best, 1 + f(rest)); }
        return memo[k] = best; };
      return v.length ? v.length - f(v) : 0; };
    for (let t = 0; t < N; t++){
      const n = 2 + R(7), P = ['我','A','B','C','D','E','F','G'].slice(0, n), cur = rnd() < .85 ? 'HKD' : 'JPY', u = cur === 'JPY' ? 1 : 100, m = 1 + R(6), split = rnd() < .4, even = rnd() < .4; // even：每人份額為 $50 的倍數，令差額經常可分組抵銷，考驗最少次數
      let left = 7999 * u - m; const total = 1 * m * u + R(left - m * u), cuts = Array.from({ length:m }, () => .05 + rnd()), cs = cuts.reduce((a,b) => a + b, 0), few = 1 + R(3);
      const ex = cuts.map((k, i) => { const on = P.filter(() => rnd() < .7); if (!on.length) on.push(P[R(n)]);
        const T = even ? on.length * 50 * u * (1 + R(3)) : Math.max(n, rnd() < .4 ? Math.floor(total * k / cs / (10 * u)) * 10 * u : Math.floor(total * k / cs)), mode = even ? 'eq' : ['eq','eq','w','x'][R(4)], e = { id:'e' + i, desc:rnd() < .7 ? 'item' + i : '', amt:withCommas(T / u), payer:P[R(Math.min(n, few))], mode, inc:{}, w:{}, x:{}, sec:'日常', item:'餐飲', T };
        if (split) e.g = 1 + R(3);
        if (mode === 'eq') P.forEach(q => { if (!on.includes(q)) e.inc[q] = false; });
        if (mode === 'w') P.forEach(q => e.w[q] = on.includes(q) ? String(1 + R(4)) : '0');
        if (mode === 'x'){ let l = T; on.forEach((q, j) => { const v = j === on.length - 1 ? l : R(l + 1); l -= v; e.x[q] = String(v / u); }); }
        st.mode[mode]++; return e; });
      const sum = ex.reduce((a,e) => a + e.T, 0), sp = { id:'t', name:'T', date:'2026-12-27', currency:cur, fxRate:cur === 'JPY' ? .05 : 1, trip:'', status:'open', data:{ people:P, expenses:ex, done:{}, round:rnd() < .5, pairs:n > 3 && rnd() < .5 ? [[[P[1], P[2]], [P[0], P[2]], [P[1], P[0]]][R(3)], ...(n > 5 && rnd() < .5 ? [[P[4], P[3]]] : []), ...(n > 6 && rnd() < .3 ? [[P[1], P[6]]] : [])] : [], pairBook:rnd() < .7 } };
      const pm = {}; sp.data.pairs.forEach(([h, q]) => pm[q] = h); const U = q => pm[q] || q; if (sp.data.pairs.length) st.pairs++;
      const bad = k => { if (fails.length < 10) fails.push({ t, k, ex:JSON.stringify(ex) }); st.bad = (st.bad || 0) + 1; };
      if (!(sum < 8000 * u)) bad('總額超出範圍');
      const c = spCalc(sp); if (c.errs.length || c.total !== sum){ bad('支出錯誤 ' + (c.errs[0] || {}).err); continue; }
      // 1. 份額：總和＝金額；平均／份數與精確值相差少於 1 個最小單位；指定金額完全相同；未參與者為 0
      ex.forEach((e, i) => { const sh = c.per[i].share, W = P.reduce((a,q) => a + (e.mode === 'w' ? +e.w[q] : e.inc[q] === false ? 0 : 1), 0);
        if (P.reduce((a,q) => a + sh[q], 0) !== e.T) bad('份額總和');
        P.forEach(q => { const w = e.mode === 'w' ? +e.w[q] : e.inc[q] === false ? 0 : 1, exact = e.mode === 'x' ? Math.round((+e.x[q] || 0) * u) : e.T * w / W;
          if (Math.abs(sh[q] - exact) >= (e.mode === 'x' ? .5 : 1) || (exact === 0 && sh[q])) bad('份額'); }); });
      // 2–4. 每套：轉帳後各人淨額歸零、金額為正整數、次數為最少、只涉及該套的人
      const gs = [...new Set(ex.map(e => e.g || 1))]; if (c.sets.length !== gs.length) bad('套數'); if (c.split) st.split++;
      c.sets.forEach(z => { const bal = {}; P.forEach(q => bal[q] = 0);
        ex.forEach((e, i) => { if ((e.g || 1) !== z.g) return; bal[e.payer] += e.T; P.forEach(q => bal[q] -= c.per[i].share[q]); });
        Object.entries(pm).forEach(([q, h]) => { bal[h] += bal[q]; bal[q] = 0; }); if (z.tx.some(x => pm[x.from] || pm[x.to])) bad('由人找數者仍有轉帳');
        // 取整數：以轉帳結果反推各人實際收付，核對與精確淨額的差距；其後以實際收付核對次數
        const real = {}; P.forEach(q => real[q] = 0); z.tx.forEach(x => { real[x.from] -= x.amt; real[x.to] += x.amt; });
        if (sp.data.round && u > 1){ st.rounded++; const deb = P.filter(q => bal[q] < 0);
          if (z.tx.some(x => x.amt % u)) bad('未取整數');
          deb.forEach(q => { const d = Math.abs(real[q] - bal[q]); st.maxPayDiff = Math.max(st.maxPayDiff, d / u); if (d > u / 2 + 1 || real[q] > 0) bad('付款人取整'); });
          deb.forEach(a => deb.forEach(q => { if (bal[a] === bal[q] && real[a] !== real[q]) bad('同額不同付'); }));
          P.filter(q => bal[q] >= 0).forEach(q => { const d = Math.abs(real[q] - bal[q]); st.maxGetDiff = Math.max(st.maxGetDiff, d / u); if (real[q] < 0 || d > (deb.length * .5 + 1) * u + deb.length) bad('收款人差額'); });
          Object.assign(bal, real); }
        const need = minTx(P.map(q => bal[q])); if (need < P.filter(q => bal[q]).length - 1) st.grouped++; if (z.tx.length !== need) bad(`次數 ${z.tx.length} ≠ ${need}`);
        z.tx.forEach(x => { if (!Number.isInteger(x.amt) || x.amt <= 0 || x.from === x.to) bad('轉帳金額'); bal[x.from] += x.amt; bal[x.to] -= x.amt; }); if (P.some(q => bal[q])) bad('轉帳後未歸零');
        // 5. 解說：本來的收付與合併後的收付，淨額必須相同；代轉標記正確
        const w = spWhy(sp, c, z); if (!w) return; st.why++; st.saved += w.direct - z.tx.length; if (z.tx.length > w.direct) bad('合併後次數較多'); const S1 = a => a.reduce((v,x) => v + x.v, 0);
        if (w.rows.some(r => r.out.some(x => x.via))) st.via++;
        w.rows.forEach(r => { const net = r.paid - r.owe; if (S1(r.items) !== r.owe || S1(r.get) - S1(r.pay) !== net || S1(r.in) - S1(r.out) !== real[r.p]) bad('解說淨額');
          r.out.forEach(x => { const joined = ex.some((e, i) => (e.g || 1) === z.g && U(e.payer) === x.q && P.some(a => U(a) === r.p && c.per[i].share[a] > 0)); if (x.via === joined) bad('代轉標記'); if (x.via) st.viaTx++; }); });
        w.rows.forEach(r => { if (spBillItems(sp, c, z, r.p, q => q, ':', i => 'i' + i).reduce((v, x) => v + x[1], 0) !== r.owe) bad('帳單支出行加總不等於應夾'); });
        spWhyHtml(sp, c, z); });
      // 6. 拆開建議：套用後守恆、每筆都付給自己有參與的付款人
      const pl = spSplitPlan(sp, c); if (pl){ st.suggest++; const y = spClone(sp); y.data.expenses.forEach((e, i) => e.g = pl.gs[i]); const d = spCalc(y), bal = {}; P.forEach(q => bal[q] = d.sets.reduce((a,z) => a + z.pay[q], 0));
        d.tx.forEach(x => { bal[x.from] += x.amt; bal[x.to] -= x.amt; if (!ex.some((e, i) => U(e.payer) === x.to && P.some(a => U(a) === x.from && c.per[i].share[a] > 0))) bad('拆開後付給無關的人'); }); if (P.some(q => bal[q])) bad('拆開後未歸零'); if (d.tx.length !== pl.tx) bad('建議筆數'); }
      const parts = ex.map((e, i) => [...new Set(P.filter(q => c.per[i].share[q] > 0).map(U))].sort().join()); if (!!pl !== (!c.split && new Set(ex.map(e => U(e.payer))).size > 1 && new Set(parts).size > 1)) bad('建議條件');
      // 7. 清數 key 不重複、WhatsApp 每筆轉帳各一行、我的份額＝記帳紀錄
      if (new Set(c.tx.map(spTxKey)).size !== c.tx.length) bad('清數 key 重複');
      if (spText(sp, c).split('\n').filter(x => x.includes(' → ')).length !== c.tx.length) bad('WhatsApp 行數');
      if (Math.round(spRecords(sp, c).reduce((a,x) => a + x.origAmount, 0) * u) !== P.reduce((a, q) => a + ((sp.data.pairBook ? U(q) : q) === '我' ? c.owe[q] : 0), 0)) bad('記帳份額');
      st.n++; st.maxTotal = Math.max(st.maxTotal, sum / u); st.minTotal = Math.min(st.minTotal, sum / u); st.people[n] = (st.people[n] || 0) + 1; st.cur[cur] = (st.cur[cur] || 0) + 1;
    }
    return { st, fails };
  }, { N, SEED });
  console.log(JSON.stringify(r.st, null, 1)); r.fails.forEach(f => console.log('✗', f.k, '#' + f.t, f.ex));
  console.log(r.st.bad || errs.length ? `✗ ${r.st.bad || 0} 項不符 ${errs}` : `✓ ${r.st.n} 組全部相符（種子 ${SEED}）`);
  await b.close(); process.exit(r.st.bad || errs.length ? 1 : 0);
})();
