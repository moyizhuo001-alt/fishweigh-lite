(function (root) {
  'use strict';
  function fixed(value, digits, name) {
    const text = String(value).trim();
    if (!new RegExp('^\\d+(?:\\.\\d{1,' + digits + '})?$').test(text)) throw new Error(name + '请填非负数字，最多 ' + digits + ' 位小数');
    const [whole, fraction = ''] = text.split('.');
    const n = Number(whole) * 10 ** digits + Number(fraction.padEnd(digits, '0'));
    if (!Number.isSafeInteger(n) || n > 100000000) throw new Error(name + '超出支持范围');
    return n;
  }
  function makeRecord(input) {
    const species = String(input.species || '').trim(), grade = String(input.grade || '').trim();
    if (!species || species.length > 40 || grade.length > 40) throw new Error('鱼种必填，鱼种与规格各限 40 字');
    const gross = fixed(input.gross, 1, '毛重'), tare = fixed(input.tare, 1, '皮重');
    if (gross <= tare) throw new Error('毛重必须大于皮重');
    const price = input.price === '' || input.price == null ? null : fixed(input.price, 2, '单价');
    const net = gross - tare;
    return {species, grade, gross, tare, net, price, amount: price === null ? null : Math.floor((net * price + 5) / 10)};
  }
  function summarize(records) {
    const groups = new Map();
    let gross = 0, tare = 0, net = 0, amount = 0, unpriced = 0;
    for (const r of records) {
      const key = JSON.stringify([r.species, r.grade]);
      if (!groups.has(key)) groups.set(key, {species: r.species, grade: r.grade, count: 0, net: 0, amount: 0, unpriced: 0});
      const g = groups.get(key);
      gross += r.gross; tare += r.tare; net += r.net; amount += r.amount ?? 0;
      g.count++; g.net += r.net; g.amount += r.amount ?? 0;
      if (r.price === null) { unpriced++; g.unpriced++; }
    }
    return {count: records.length, gross, tare, net, amount, unpriced, groups: [...groups.values()]};
  }
  function csvCell(v) {
    let s = String(v ?? '');
    if (/^[\s\u0000-\u001f]*[=+\-@]/.test(s) || /^[\t\r\n]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function csv(records) {
    const rows = [['桶号', '记录时间', '鱼种', '规格', '毛重(kg)', '皮重(kg)', '净重(kg)', '单价(元/kg)', '金额(元)']];
    records.forEach((r, i) => rows.push([i + 1, r.time, r.species, r.grade, (r.gross / 10).toFixed(1), (r.tare / 10).toFixed(1), (r.net / 10).toFixed(1), r.price === null ? '' : (r.price / 100).toFixed(2), r.amount === null ? '' : (r.amount / 100).toFixed(2)]));
    return '\ufeff' + rows.map(row => row.map(csvCell).join(',')).join('\r\n');
  }
  function validateBackup(data) {
    if (!data || data.version !== 1 || !Array.isArray(data.records) || data.records.length > 10000) throw new Error('备份格式不正确或超过 10000 桶');
    return data.records.map((r, i) => {
      if (!r || !Number.isSafeInteger(r.gross) || !Number.isSafeInteger(r.tare) || (r.price !== null && !Number.isSafeInteger(r.price))) throw new Error('第 ' + (i + 1) + ' 桶数据损坏');
      if (typeof r.time !== 'string' || !Number.isFinite(Date.parse(r.time))) throw new Error('记录时间无效');
      const clean = makeRecord({species: r.species, grade: r.grade, gross: (r.gross / 10).toFixed(1), tare: (r.tare / 10).toFixed(1), price: r.price === null ? '' : (r.price / 100).toFixed(2)});
      return {...clean, id: 'restored-' + i, time: new Date(r.time).toISOString()};
    });
  }
  const api = {makeRecord, summarize, csv, csvCell, validateBackup};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FishWeigh = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
