/* SPDX-License-Identifier: MIT */
'use strict';
const C = FishWeigh, $ = id => document.getElementById(id), form = $('weigh-form');
const fields = form.elements, key = 'fishweigh-lite-v1';
let records = [], editing = null, storageBroken = false;
const money = n => (n / 100).toFixed(2), weight = n => (n / 10).toFixed(1);
const message = text => { $('status').textContent = text; };
function warn(text) { $('storage-warning').hidden = false; $('storage-warning').textContent = text; }
try {
  const raw = localStorage.getItem(key);
  if (raw) records = C.validateBackup(JSON.parse(raw));
} catch (error) {
  storageBroken = true;
  warn('无法读取本机数据。为避免覆盖旧记录，本次暂停自动保存。请先备份新记录，并检查浏览器存储设置。' + error.message);
}
function persist() {
  if (storageBroken) return;
  try { localStorage.setItem(key, JSON.stringify({version: 1, records})); }
  catch { storageBroken = true; warn('本机保存失败，当前记录仅在本页面内存中。关闭页面前请导出 JSON 备份。'); }
}
function cell(row, text) { const el = document.createElement('td'); el.textContent = text; row.append(el); return el; }
function render() {
  const s = C.summarize(records);
  $('total-count').textContent = s.count + ' 桶'; $('total-net').textContent = weight(s.net) + ' kg';
  $('total-amount').textContent = '¥ ' + money(s.amount); $('total-unpriced').textContent = s.unpriced + ' 桶';
  $('next-number').textContent = 'NO. ' + String(records.length + 1).padStart(3, '0');
  $('empty').hidden = records.length > 0; $('undo').disabled = !records.length || editing !== null;
  const fragment = document.createDocumentFragment();
  records.forEach((r, i) => {
    const tr = document.createElement('tr');
    cell(tr, String(i + 1).padStart(3, '0'));
    const fish = cell(tr, r.species), small = document.createElement('small'); small.textContent = r.grade || '未分规格'; fish.append(small);
    cell(tr, weight(r.gross)); cell(tr, weight(r.tare)); cell(tr, weight(r.net));
    cell(tr, r.price === null ? '待补' : money(r.price)); cell(tr, r.amount === null ? '—' : money(r.amount));
    const actions = cell(tr, ''); actions.className = 'actions';
    for (const [label, handler] of [['修改', () => edit(i)], ['删除', () => remove(i)]]) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('aria-label', label + '第 ' + (i + 1) + ' 桶'); b.onclick = handler; actions.append(b);
    }
    fragment.append(tr);
  });
  $('records').replaceChildren(fragment);
  const groups = document.createDocumentFragment();
  for (const g of s.groups) {
    const card = document.createElement('article'); card.className = 'group';
    const title = document.createElement('h3'); title.textContent = g.species + (g.grade ? ' · ' + g.grade : ''); card.append(title);
    for (const line of [g.count + ' 桶 · ' + weight(g.net) + ' kg', '已计价 ¥ ' + money(g.amount) + (g.unpriced ? ' · ' + g.unpriced + ' 桶待补价' : '')]) {
      const p = document.createElement('p'); p.textContent = line; card.append(p);
    }
    groups.append(card);
  }
  if (!s.count) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = '开始记桶后，按鱼种和规格自动归类。'; groups.append(p); }
  $('groups').replaceChildren(groups);
}
function preview() {
  try { const r = C.makeRecord({species: fields.species.value || '预览', gross: fields.gross.value, tare: fields.tare.value, price: fields.price.value}); $('net-preview').textContent = weight(r.net); }
  catch { $('net-preview').textContent = '—'; }
}
function finishEdit() { editing = null; $('form-title').textContent = '记下一桶'; $('save-button').textContent = '确认并记下一桶 ↵'; $('cancel-edit').hidden = true; fields.gross.value = ''; preview(); }
function edit(i) {
  const r = records[i]; editing = i;
  fields.species.value = r.species; fields.grade.value = r.grade; fields.gross.value = weight(r.gross); fields.tare.value = weight(r.tare); fields.price.value = r.price === null ? '' : money(r.price);
  $('form-title').textContent = '修改第 ' + (i + 1) + ' 桶'; $('save-button').textContent = '保存修改'; $('cancel-edit').hidden = false;
  preview(); render(); fields.gross.focus(); form.scrollIntoView({behavior: 'smooth', block: 'center'});
}
function remove(i) {
  if (!confirm('删除第 ' + (i + 1) + ' 桶？后续桶号会顺延。删除后无法撤销，请确认。')) return;
  records.splice(i, 1); finishEdit(); persist(); render(); message('已删除记录。');
}
form.addEventListener('input', preview);
form.onsubmit = e => {
  e.preventDefault();
  try {
    if (records.length >= 10000 && editing === null) throw new Error('单场最多支持 10000 桶，请先备份再新开一场');
    const r = C.makeRecord(Object.fromEntries(new FormData(form)));
    if (editing !== null) records[editing] = {...records[editing], ...r};
    else records.push({...r, id: String(Date.now()) + '-' + records.length, time: new Date().toISOString()});
    const wasEdit = editing !== null;
    finishEdit(); persist(); render(); message(wasEdit ? '修改已保存。' : '第 ' + records.length + ' 桶已记录。'); fields.gross.focus();
  } catch (error) { message(error.message); }
};
$('cancel-edit').onclick = () => { finishEdit(); render(); };
$('undo').onclick = () => { if (!records.length || !confirm('移除上一桶记录？此操作无法恢复。')) return; records.pop(); persist(); render(); message('已撤销上一桶。'); };
function download(name, body, type) {
  const url = URL.createObjectURL(new Blob([body], {type}));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const stamp = () => new Date().toISOString().replace(/[:.]/g, '-');
$('export-csv').onclick = () => { if (!records.length) return message('请先添加记录。'); download('鱼亦称-' + stamp() + '.csv', C.csv(records), 'text/csv;charset=utf-8'); };
$('backup').onclick = () => download('fishweigh-' + stamp() + '.json', JSON.stringify({version: 1, exportedAt: new Date().toISOString(), records}, null, 2), 'application/json');
$('restore').onclick = () => $('backup-file').click();
$('backup-file').onchange = async e => {
  const file = e.target.files[0]; if (!file) return;
  try {
    if (file.size > 10000000) throw new Error('备份文件超过 10MB');
    const imported = C.validateBackup(JSON.parse(await file.text()));
    if (!confirm('将用备份中的 ' + imported.length + ' 桶替换当前 ' + records.length + ' 桶。请先备份当前记录。继续恢复？')) return;
    records = imported; finishEdit(); persist(); render(); message('已恢复 ' + imported.length + ' 桶。');
  } catch (error) { message('恢复失败，原记录未更改。' + error.message); }
  finally { e.target.value = ''; }
};
$('clear').onclick = () => { if (!records.length) return; if (!confirm('新开一场将清空当前全部记录。请先导出 JSON 备份。确认清空？')) return; records = []; finishEdit(); persist(); render(); message('已新开一场。'); };
$('print').onclick = () => { if (!records.length) return message('请先添加记录。'); window.print(); };
$('today').textContent = new Date().toLocaleDateString('zh-CN', {year: 'numeric', month: 'long', day: 'numeric'});
render();
