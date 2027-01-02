// 付款截圖（Code.gs shot_）測試：模擬 Google 服務，OCR 文字按真實版面次序（商戶及人名虛構）。執行：node tools/test_shot.js
process.env.TZ = 'Asia/Hong_Kong';
const fs = require('fs'), vm = require('vm'), crypto = require('crypto'), src = fs.readFileSync(__dirname + '/../Code.gs', 'utf8');
const pad = n => String(n).padStart(2, '0');
const F = (d, p) => p.replace(/yyyy|MM|dd|HH|mm|d|M|H|m|u/g, k => ({ yyyy:d.getFullYear(), MM:pad(d.getMonth() + 1), dd:pad(d.getDate()), HH:pad(d.getHours()), mm:pad(d.getMinutes()), d:d.getDate(), M:d.getMonth() + 1, H:d.getHours(), m:d.getMinutes(), u:d.getDay() || 7 })[k]);
const e0 = { drop:0 };
function env(){
  const sheets = {}, sent = [], props = { TOKEN:'x'.repeat(20) };
  const mk = n => { const D = []; return sheets[n] = { D, appendRow:r => D.push(r.slice()), setFrozenRows(){}, getLastRow:() => D.length, getLastColumn:() => 13,
    getDataRange:() => ({ getValues:() => D.map(r => Array.from({ length:13 }, (_, i) => r[i] ?? '')) }),
    getRange:(r, c, h = 1, w = 1) => ({ getValue:() => D[r - 1]?.[c - 1] ?? '', getValues:() => Array.from({ length:h }, (_, i) => Array.from({ length:w }, (_, j) => D[r - 1 + i]?.[c - 1 + j] ?? '')),
      setValue:x => { D[r - 1][c - 1] = x; }, setValues:a => a.forEach((q, i) => q.forEach((x, j) => { D[r - 1 + i][c - 1 + j] = x; })), setNumberFormat(){ return this; },
      createTextFinder:x => ({ matchEntireCell:() => ({ findNext:() => { const i = D.findIndex((q, k) => k && String(q[0]) === x); return i < 0 ? null : { getRow:() => i + 1 }; } }) }) }) }; };
  const ss = { getSpreadsheetTimeZone:() => 'Asia/Hong_Kong', getSheetByName:n => sheets[n] || null, insertSheet:mk, getUrl:() => '' };
  const g = vm.createContext({ console, Date, SpreadsheetApp:{ getActive:() => ss }, Logger:{ log(){} }, PropertiesService:{ getScriptProperties:() => ({ getProperty:k => props[k] ?? null, setProperty:(k, v) => { props[k] = v; } }) },
    CacheService:{ getScriptCache:() => ({ get:() => null, put(){}, getAll:() => ({}), putAll(){} }) }, LockService:{ getScriptLock:() => ({ waitLock(){}, releaseLock(){} }) },
    DriveApp:{ getFileById:() => ({ setTrashed:() => { e0.drop++; } }) }, ContentService:{ createTextOutput:x => ({ setMimeType:() => x }), MimeType:{} },
    Utilities:{ formatDate:(d, z, p) => F(d, p), parseDate:s => new Date(s.replace(' ', 'T') + ':00+08:00'), DigestAlgorithm:{}, Charset:{}, computeDigest:(a, s) => crypto.createHash('md5').update(s).digest(), base64EncodeWebSafe:b => b.toString('base64url'), getUuid:() => crypto.randomUUID() } });
  vm.runInContext(src.replace(/^const /gm, 'var '), g); vm.runInContext('shotIn_ = b => { b.text = b.data; b.file = "F"; }; notify_ = t => { SENT.push(t); return true; }', Object.assign(g, { SENT:sent }));
  ['Records', 'Fixed', 'Inbox', 'Merchants', 'Trips'].forEach(n => mk(n).D.push(Array.from(g[{ Records:'REC_HEAD', Fixed:'FIX_HEAD', Inbox:'INBOX_HEAD', Merchants:'MERCH_HEAD', Trips:'TRIPS_HEAD' }[n]])));
  const post = b => JSON.parse(g.doPost({ postData:{ contents:JSON.stringify({ token:props.TOKEN, ...b }) } }));
  const H = { w:'e39d2c7de19156b0683cd93e8735f348', a:'c86e6650b4a7e3cf40ab079235b0ef99' };
  return { g, sent, I:() => sheets.Inbox.D.slice(1), R:() => sheets.Records.D.slice(1), rule:(m, mode) => sheets.Merchants.D.push([m, '日常', '餐飲', '', mode, 0, new Date()]), rec:r => sheets.Records.D.push(r),
    shot:(a, data, t = '2027-01-03-01-21-28') => post({ action:'shot', name:`/x/Screenshot_${t}-66_${H[a]}.jpg`, data }), sms:(text, at) => post({ action:'inbox', text, ts:+new Date(at + '+08:00') }), post };
}
const WX = `01:21\n< 4\n詳情\nWeChat Pay HK\n71.05G KB/S\n76\n收款成功通知\n昨天 12:07\n收款金額\n付款人\n收款時間\n詳情\nHK$ 258.00\nCHAN A* B*\n2027-01-02 12:07:43\n昨天 20:21\nWeChat Pay HK付款憑證\n付款金額\nHK$ 101.90\n商戶名稱\nDEMO FOOD LIMITED\n付款方式\n餘額\n查看交易明細\n跨境匯款升級成小程式,立即體驗\n----\n查詢賬單 8 智能客服 R\n更多功能`;
const AL = `< 通知\n2.00 5G\nKB/S\n75\n所有通知\n服務通知\n交易通知\n系統通知\n早前\nAlpha cafe limited (1)\n01/01 21:08\n付款成功\nHKD1,032.00\n付款方式\n中銀信用卡 ****1234\n支付獎勵\n4 獲得=1032 A. Point\n你最近瀏覽過的活動\n盡在活動中心 >\n||CD\nBeta_Mong Kok\n付款成功\nHKD 129.00\n付款方式\n中銀信用卡 ****1234\n訂單金額\nHKD 129.00\n01/01 18:13\n支付獎勵\n4 獲得=129 A. Point >\n你最近瀏覽過的活動\n「盡在活動中心 >\nGAMMA HK(Mira Place)\n付款成功\nHKD 79.00\n01/01 15:40\n付款方式\n中銀信用卡 ****1234\n設定`;
const SMS = (a, d = '01/01') => `中銀信用卡尾號1234於${d}在ALIPAYHK交易HKD ${a}`;
let n = 0, fail = 0; const eq = (w, a, b) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)){ fail++; console.log('✗', w, '\n  得', JSON.stringify(a), '\n  應', JSON.stringify(b)); } };
const P = (e, a, t, now = '2027-01-03T01:21:00+08:00') => { const r = e.g.parseShot_(t, a, new Date(now)); return [r.list.map(p => [p.merchant, p.amt, F(p.at, 'yyyy-MM-dd HH:mm'), p.method]), r.bad]; };
let e = env();
eq('WeChat 解析，排除收款', P(e, 'WeChat Pay', WX), [[['DEMO FOOD LIMITED', 101.9, '2027-01-02 20:21', '餘額']], 0]);
eq('AlipayHK 三種日期位置', P(e, 'AlipayHK', AL), [[['Alpha cafe limited (1)', 1032, '2027-01-01 21:08', '中銀信用卡 ****1234'], ['Beta_Mong Kok', 129, '2027-01-01 18:13', '中銀信用卡 ****1234'], ['GAMMA HK(Mira Place)', 79, '2027-01-01 15:40', '中銀信用卡 ****1234']], 0]);
eq('標籤與內容分組', P(e, 'WeChat Pay', WX.replace('付款金額\nHK$ 101.90\n商戶名稱\nDEMO FOOD LIMITED\n付款方式\n餘額', '付款金額\n商戶名稱\n付款方式\nHK$ 101.90\nDEMO FOOD\nLIMITED\n餘額')), [[['DEMO FOOD LIMITED', 101.9, '2027-01-02 20:21', '餘額']], 0]);
eq('退款不計', P(e, 'AlipayHK', AL.replace('付款成功\nHKD 129.00', '退款已到賬\nHKD 129.00'))[0].map(x => x[1]), [1032, 79]);
eq('只有人民幣 → 讀不齊', P(e, 'WeChat Pay', WX.replace('HK$ 101.90', '¥ 94.00')), [[], 1]);
eq('跨年日期', P(e, 'AlipayHK', AL.replace('01/01 21:08', '31/12 21:08'))[0][0][2], '2026-12-31 21:08');
const WX2 = `02:13\n< 4\nWeChat Pay HK\n26/12/2026 10:57\n7.00 5GT KB/S\nWeChat Pay HK付款憑證\n付款金額\nHK$ 16.34\n¥13.80\n1CNY=1.18420HKD\n標價 匯率\n商戶名稱\n示範出行\n付款方式\nUnionPay(1234)\n詳情\n跨境匯款升級成小程式,立即體驗\n26/12/2026 12:11\nWeChat Pay HK付款憑證\n付款金額\nHK$ 819.43\n¥692.00\n1CNY=1.18414HKD\nl\n70\n標價\n匯率\n商戶名稱\n示範市海鮮飲食有限公司\n付款方式\nUnionPay(1234)\n查詢賬單\n智能客服 @\n更多功能`;
const AL2 = `02:13\n< 通知\n系統通知\nDEMO CATERING (TUEN ... 2026/12/19 13:49\n付款成功\nHKD 139.00\n付款方式\n中銀信用卡 ****1234\n支付獎勵\n獲得=139 A. Point\n登 盡在活動中心 >\nक\nRide\n付款成功\nHKD 47.41\n2026/12/18 21:36\n付款方式\n中銀信用卡 ****1234\n訂單金額\nHKD 47.41\n登 盡在活動中心\nRide\n2026/12/12 04:44\n付款成功\nHKD 120.83\n付款方式\nUNIONPAY CARD ****1234\n訂單金額\nHKD 120.83`;
eq('內地付款（標價、匯率、日月年）', P(e, 'WeChat Pay', WX2), [[['示範出行', 16.34, '2026-12-26 10:57', 'UnionPay(1234)'], ['示範市海鮮飲食有限公司', 819.43, '2026-12-26 12:11', 'UnionPay(1234)']], 0]);
eq('AlipayHK 年月日、商戶與日期同行', P(e, 'AlipayHK', AL2), [[['DEMO CATERING (TUEN ...', 139, '2026-12-19 13:49', '中銀信用卡 ****1234'], ['Ride', 47.41, '2026-12-18 21:36', '中銀信用卡 ****1234'], ['Ride', 120.83, '2026-12-12 04:44', 'UNIONPAY CARD ****1234']], 0]);
eq('星期', P(e, 'WeChat Pay', WX.replace('昨天 20:21', '星期四 20:21'))[0][0][2], '2026-12-31 20:21');
eq('聊天不處理', [e.shot('w', '01:21\n陳大文\n昨天 20:21\n今晚食咩').act, e.I().length, e.sent.length], ['keep', 0, 0]);
let r = e.shot('w', WX); eq('新商戶待確認', [r.ok, r.act, r.pending, e.I().length, e.I()[0][9]], [true, 'delete', 1, 1, 'pending']);
r = e.shot('w', WX.replace('昨天 20:21', '星期六 20:21').replace('昨天 12:07', '星期六 12:07'), '2027-01-05-10-00-00'); eq('遲幾日再截不重複', [r.act, r.old, e.I().length], ['delete', 1, 1]);
r = e.post({ action:'confirmInbox', id:e.I()[0][0], section:'日常', item:'餐飲', remark:'Demo', remember:'auto' }); eq('確認並記住', [r.ok, e.R().length], [true, 1]);
r = e.shot('w', WX.replace('101.90', '55.50').replace('昨天 20:21', '昨天 21:30')); eq('第二次自動入帳', [r.auto, e.R().length, e.R()[1][4], e.R()[1][1]], [1, 2, 55.5, '2027-01-02']);
e = env(); e.rule('ALPHA CAFE LIMITED (1)', 'auto'); ['1,032.00', '129.00', '79.00'].forEach((a, i) => e.sms(SMS(a), ['2027-01-01T21:08:20', '2027-01-01T18:13:20', '2027-01-02T09:00:00'][i])); e.post({ action:'confirmInbox', id:e.I()[1][0], section:'日常', item:'餐飲', remark:'' });
r = e.shot('a', AL); eq('短訊先到：補商戶、自動、已確認不重複', [r.auto, r.pending, r.old, e.I().length, e.R().length, e.I().map(x => x[9]), e.I()[2][4]], [1, 1, 1, 3, 2, ['auto', 'confirmed', 'pending'], 'GAMMA HK(Mira Place)']);
r = e.shot('a', AL); eq('重複截圖', [r.old, e.I().length, e.R().length], [3, 3, 2]);
e = env(); e.shot('a', AL); ['1,032.00', '129.00'].forEach(a => e.sms(SMS(a), '2027-01-02T08:00:00')); eq('截圖先到：短訊併入', [e.I().length, e.I().slice(3).map(x => x[9]), e.sent.length], [5, ['merged', 'merged'], 1]);
r = e.sms(SMS('129.00') + ' ', '2027-01-02T08:30:00'); eq('同一短訊重送', r.status, 'dup'); r = e.sms(SMS('129.00', '02/01'), '2027-01-02T09:30:00'); eq('另一筆同金額不會被吞', r.status, 'pending');
const SIG = 'WeChat Pay HK: WeChat Pay HK付款憑證';
e = env(); e.sms(SIG, '2027-01-02T20:21:30'); e.shot('w', WX); eq('付款訊號併入', e.I().map(x => x[9]), ['merged', 'pending']);
e = env(); e.shot('w', WX); eq('截圖後才收到訊號', e.sms(SIG, '2027-01-02T20:21:30').status, 'merged');
e = env(); e.sms(SIG, '2027-01-02T20:21:30'); e.post({ action:'dismissInbox', id:e.I()[0][0] }); r = e.shot('w', WX); eq('已略過的訊號不再出現', [r.old, e.I().length], [1, 1]);
e = env(); e.rule('DEMO FOOD LIMITED', 'auto'); e.rec(['m1', '2027-01-02', '日常', '餐飲', 101.9, '晚飯', new Date(), '', 'HKD', 1, 101.9, '', '']); r = e.shot('w', WX); eq('已手動記帳 → 只提示', [r.auto, r.pending, e.R().length, /可能已手動記帳/.test(e.I()[0][11])], [0, 1, 1, true]);
e = env(); e.sms(SIG, '2027-01-02T20:21:30'); r = e.sms('中銀信用卡尾號1234於02/01在WECHAT PAY交易HKD 88.00', '2027-01-02T22:00:00'); eq('短訊遲到只提示', [r.status, /是同一筆/.test(e.I()[1][11])], ['pending', true]);
e = env(); e0.drop = 0; e.shot('w', WX); eq('入帳後刪 Drive 截圖', e0.drop, 1); e.shot('w', WX.replace('HK$ 101.90', '¥ 94.00')); eq('讀不齊保留 Drive 截圖', e0.drop, 1); e.shot('w', '聊天'); eq('非付款刪 Drive 截圖', e0.drop, 2);
console.log(fail ? `✗ ${fail}/${n} 項失敗` : `✓ ${n} 項全部通過`); process.exit(fail ? 1 : 0);
