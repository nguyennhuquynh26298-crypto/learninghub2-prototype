/* Mẫu file Excel dùng chung (01/12/2026) — Learning Report (doc Learning Report 3.5) và Learning Data Export (doc Learning Data Export 3.2).
 * Một mô tả file → 2 đầu ra cùng nội dung: tải file .xlsx thật (ExcelJS, chỉ nạp khi cần) và xem trước kiểu Excel trên trình duyệt.
 *
 * model = { file, sheets: [sheet] }
 * sheet bảng: { name, cols: [{ h, w, t }], rows: [[cell]], total?: [cell] }
 * sheet Info: { name, kind: 'kv', rows: [[tên, cell]] }
 * cell = giá trị thô | null (ô trống) | { v, t } (đổi kiểu riêng ô đó, vd cột Value của sheet KPIs)
 * t: 'text' | 'int' | 'pct' (lưu 0.661, hiện 66.1%) | 'dec1' | 'dec2' | 'date' ('yyyy-mm-dd') | 'datetime' ('yyyy-mm-dd hh:mm')
 *
 * Khuôn trình bày (mọi file xuất của LearningHub): Calibri 11 · dòng tiêu đề đậm nền xanh nhạt, cố định khi cuộn · viền mảnh xám ·
 * số căn phải, chữ căn trái · ô số là số thật (định dạng #,##0 / 0.0% / 0.0 / 0.00), ngày là ngày thật dd/mm/yyyy · dòng Total đậm nền xám, kẻ trên. */
(function () {
  const LIB = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
  const SRI = 'sha512-dlPw+ytv/6JyepmelABrgeYgHI0O+frEwgfnPdXDTOIZz+eDgfW07QXG02/O8COfivBdGNINy+Vex+lYmJ5rxw==';
  const FMT = { int: '#,##0', pct: '0.0%', dec1: '0.0', dec2: '0.00', date: 'dd/mm/yyyy', datetime: 'dd/mm/yyyy hh:mm' };
  const C = { head: 'FFEEF0FE', headText: 'FF2B3AB5', line: 'FFD9DCE3', total: 'FFF3F4F6', text: 'FF1F2937' };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const cellOf = (x, t) => (x && typeof x === 'object' ? { v: x.v, t: x.t || t } : { v: x, t });
  const isNum = (t) => ['int', 'pct', 'dec1', 'dec2'].includes(t);
  const toDate = (s) => { const [d, h = '00:00'] = String(s).split(' '); const [y, m, dd] = d.split('-').map(Number); const [hh, mi] = h.split(':').map(Number); return new Date(Date.UTC(y, m - 1, dd, hh, mi)); };
  const pad = (n) => String(n).padStart(2, '0');

  /* Hiện giống Excel: #,##0 có dấu phẩy; 0.0 / 0.00 không có; % một chữ số */
  function show({ v, t }) {
    if (v == null || v === '') return '';
    if (t === 'int') return Math.round(v).toLocaleString('en-US');
    if (t === 'pct') return (v * 100).toFixed(1) + '%';
    if (t === 'dec1') return v.toFixed(1);
    if (t === 'dec2') return v.toFixed(2);
    if (t === 'date' || t === 'datetime') { const d = toDate(v); return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}${t === 'datetime' ? ` ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` : ''}`; }
    return String(v);
  }

  /* ---------- Tải file .xlsx thật ---------- */
  let libP = null;
  const load = () => libP || (libP = new Promise((ok, fail) => {
    if (window.ExcelJS) return ok();
    const s = document.createElement('script'); s.src = LIB; s.integrity = SRI; s.crossOrigin = 'anonymous'; s.referrerPolicy = 'no-referrer';
    s.onload = () => ok(); s.onerror = () => { libP = null; fail(new Error('load')); }; document.head.appendChild(s);
  }));

  async function download(model) {
    await load();
    const wb = new ExcelJS.Workbook(); wb.creator = 'LearningHub'; wb.created = new Date();
    const thin = { style: 'thin', color: { argb: C.line } }, box = { top: thin, left: thin, bottom: thin, right: thin };
    const put = (cell, c) => {
      if (c.v == null || c.v === '') cell.value = null;
      else cell.value = c.t === 'date' || c.t === 'datetime' ? toDate(c.v) : c.v;
      if (FMT[c.t]) cell.numFmt = FMT[c.t];
      cell.font = { name: 'Calibri', size: 11, color: { argb: C.text } };
      cell.alignment = { vertical: 'middle', horizontal: isNum(c.t) || c.t === 'date' || c.t === 'datetime' ? 'right' : 'left', wrapText: false };
      cell.border = box;
    };
    model.sheets.forEach((sh) => {
      const ws = wb.addWorksheet(sh.name, { views: [{ state: 'frozen', ySplit: sh.kind === 'kv' ? 0 : 1 }] });
      if (sh.kind === 'kv') {
        ws.columns = [{ width: 18 }, { width: 70 }];
        sh.rows.forEach(([k, x], i) => {
          const r = ws.getRow(i + 1);
          put(r.getCell(1), { v: k, t: 'text' }); r.getCell(1).font = { name: 'Calibri', size: 11, bold: true, color: { argb: C.headText } }; r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.head } };
          put(r.getCell(2), cellOf(x, 'text'));
        });
        return;
      }
      ws.columns = sh.cols.map((c) => ({ width: c.w }));
      const hr = ws.getRow(1); hr.height = 22;
      sh.cols.forEach((c, j) => {
        const cell = hr.getCell(j + 1); cell.value = c.h; cell.border = box;
        cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: C.headText } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.head } };
        cell.alignment = { vertical: 'middle', horizontal: isNum(c.t) ? 'right' : 'left' };
      });
      sh.rows.forEach((row, i) => { const r = ws.getRow(i + 2); row.forEach((x, j) => put(r.getCell(j + 1), cellOf(x, sh.cols[j].t))); });
      if (sh.total) {
        const r = ws.getRow(sh.rows.length + 2);
        sh.total.forEach((x, j) => {
          const cell = r.getCell(j + 1); put(cell, cellOf(x, sh.cols[j].t));
          cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: C.text } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.total } };
          cell.border = { ...box, top: { style: 'medium', color: { argb: 'FF9CA3AF' } } };
        });
      }
    });
    const buf = await wb.xlsx.writeBuffer();
    const url = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    const a = document.createElement('a'); a.href = url; a.download = model.file; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /* ---------- Xem trước kiểu Excel ---------- */
  const colName = (j) => { let s = ''; for (j += 1; j > 0; j = Math.floor((j - 1) / 26)) s = String.fromCharCode(65 + ((j - 1) % 26)) + s; return s; };
  const MAX_ROWS = 200;
  function sheetHTML(sh) {
    if (sh.kind === 'kv') {
      return `<table class="xv__grid"><colgroup><col class="xv__rn"><col style="width:150px"><col style="width:520px"></colgroup>
        <thead><tr><th class="xv__corner"></th><th>A</th><th>B</th></tr></thead><tbody>${sh.rows.map(([k, x], i) => `<tr><th>${i + 1}</th><td class="xv__k">${esc(k)}</td><td>${esc(show(cellOf(x, 'text')))}</td></tr>`).join('')}</tbody></table>`;
    }
    const rows = sh.rows.slice(0, MAX_ROWS);
    const td = (x, c, cls = '') => { const k = cellOf(x, c.t); return `<td class="${isNum(k.t) || k.t === 'date' || k.t === 'datetime' ? 'is-num' : ''} ${cls}">${esc(show(k))}</td>`; };
    return `<table class="xv__grid"><colgroup><col class="xv__rn">${sh.cols.map((c) => `<col style="width:${Math.round(c.w * 7 + 12)}px">`).join('')}</colgroup>
      <thead><tr><th class="xv__corner"></th>${sh.cols.map((_, j) => `<th>${colName(j)}</th>`).join('')}</tr></thead>
      <tbody><tr class="xv__h"><th>1</th>${sh.cols.map((c) => `<td class="${isNum(c.t) ? 'is-num' : ''}">${esc(c.h)}</td>`).join('')}</tr>
      ${rows.map((row, i) => `<tr><th>${i + 2}</th>${row.map((x, j) => td(x, sh.cols[j])).join('')}</tr>`).join('')}
      ${sh.total ? `<tr class="xv__t"><th>${sh.rows.length + 2}</th>${sh.total.map((x, j) => td(x, sh.cols[j])).join('')}</tr>` : ''}</tbody></table>
      ${sh.rows.length > MAX_ROWS ? `<div class="xv__more">Preview shows the first ${MAX_ROWS} of ${sh.rows.length.toLocaleString('en-US')} rows. The file has every row.</div>` : ''}`;
  }
  function previewHTML(model, at = 0) {
    return `<div class="xv" data-xv><div class="xv__file"><span class="xv__ic" aria-hidden="true">X</span><b>${esc(model.file)}</b><span class="xv__meta">${model.sheets.length} sheets</span></div>
      ${model.sheets.map((sh, i) => `<div class="xv__sheet" role="tabpanel" id="xv-p${i}" aria-label="${esc(sh.name)}"${i === at ? '' : ' hidden'}>${sheetHTML(sh)}</div>`).join('')}
      <div class="xv__tabs" role="tablist" aria-label="Sheets">${model.sheets.map((sh, i) => `<button type="button" role="tab" aria-selected="${i === at}" aria-controls="xv-p${i}" data-xv-tab="${i}">${esc(sh.name)}</button>`).join('')}</div></div>`;
  }

  const CSS = `
.xv{border:1px solid #d9dce3;border-radius:12px;overflow:hidden;background:#fff;font:13px/1.35 Calibri,'Segoe UI',Inter,sans-serif;color:#1f2937}
.xv__file{display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid #d9dce3;background:#f8f9fb}
.xv__ic{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:5px;background:#107c41;color:#fff;font:700 12px/1 Inter,sans-serif}
.xv__file b{font:600 13px/1.3 Inter,sans-serif}.xv__meta{margin-left:auto;color:#6b7280;font:12px Inter,sans-serif}
.xv__sheet{overflow:auto;max-height:min(56vh,520px)}
.xv__grid{border-collapse:collapse;table-layout:fixed;min-width:100%}
.xv__grid col.xv__rn{width:40px}
.xv__grid th{position:sticky;top:0;z-index:2;background:#f3f4f6;color:#6b7280;font:500 11px/1 Inter,sans-serif;text-align:center;height:22px;border:1px solid #e5e7eb}
.xv__grid tbody th{position:sticky;left:0;z-index:1;top:auto}
.xv__grid thead th.xv__corner{left:0;z-index:3}
.xv__grid td{height:24px;padding:0 8px;border:1px solid #e5e7eb;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.xv__grid td.is-num{text-align:right;font-variant-numeric:tabular-nums}
.xv__grid tr.xv__h td{position:sticky;top:22px;z-index:1;background:#eef0fe;color:#2b3ab5;font-weight:700;border-color:#d9dce3}
.xv__grid tr.xv__h th{top:22px;z-index:2}
.xv__grid tr.xv__t td{background:#f3f4f6;font-weight:700;border-top:2px solid #9ca3af}
.xv__grid td.xv__k{background:#eef0fe;color:#2b3ab5;font-weight:700}
.xv__more{padding:8px 14px;color:#6b7280;font:12px Inter,sans-serif;border-top:1px solid #e5e7eb}
.xv__tabs{display:flex;gap:2px;padding:0 8px;border-top:1px solid #d9dce3;background:#f3f4f6}
.xv__tabs button{padding:7px 16px;border:0;border-bottom:3px solid transparent;background:none;color:#4b5563;font:500 12px/1.2 Inter,sans-serif;cursor:pointer}
.xv__tabs button[aria-selected="true"]{background:#fff;color:#107c41;border-bottom-color:#107c41;font-weight:600}
.xv__tabs button:focus-visible{outline:2px solid #5163ff;outline-offset:-2px}
.xv-spin{display:inline-block;width:14px;height:14px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:xvspin .7s linear infinite;vertical-align:-2px;margin-right:6px}
@keyframes xvspin{to{transform:rotate(360deg)}}`;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-xv-tab]'); if (!b) return;
    const root = b.closest('[data-xv]'), i = +b.dataset.xvTab;
    root.querySelectorAll('[data-xv-tab]').forEach((x) => x.setAttribute('aria-selected', String(+x.dataset.xvTab === i)));
    root.querySelectorAll('.xv__sheet').forEach((p, k) => { p.hidden = k !== i; });
  });
  document.addEventListener('keydown', (e) => { // ← → giữa các sheet
    const b = e.target.closest && e.target.closest('[data-xv-tab]'); if (!b || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const tabs = [...b.parentElement.children], n = (tabs.indexOf(b) + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
    tabs[n].click(); tabs[n].focus(); e.preventDefault();
  });

  /* Popup xem trước (chỉ có trên thanh DEMO của prototype; sản phẩm thật bấm Export là tải file) */
  function openPreview(model, { onClose } = {}) {
    const { Modal, ICON, toast } = LH;
    document.getElementById('m-xlsx')?.remove();
    document.body.insertAdjacentHTML('beforeend', Modal({ id: 'm-xlsx', size: 'xl', icon: 'download', iconTone: 'info', title: 'Excel file preview',
      desc: 'Same content as the downloaded file.', body: previewHTML(model),
      foot: `<button type="button" class="btn-cta btn-cta--outline" data-close>Close</button><button type="button" class="btn-cta" data-xv-dl>${ICON.download}Download .xlsx</button>` }));
    const m = document.getElementById('m-xlsx');
    m.addEventListener('click', async (e) => {
      const dl = e.target.closest('[data-xv-dl]');
      if (dl) {
        if (dl.disabled) return; dl.disabled = true; const html = dl.innerHTML; dl.innerHTML = '<span class="xv-spin" aria-hidden="true"></span>Download .xlsx';
        try { await download(model); toast(`${model.file} downloaded`); } catch (_) { (LH.toastErr || toast)('Couldn\'t export the file. Try again.'); }
        dl.disabled = false; dl.innerHTML = html; return;
      }
      if (e.target.closest('[data-close]') || e.target === m) { m.remove(); if (onClose) onClose(); }
    });
    const esc_ = (e) => { if (e.key === 'Escape' && document.getElementById('m-xlsx')) { m.remove(); document.removeEventListener('keydown', esc_); if (onClose) onClose(); } };
    document.addEventListener('keydown', esc_);
  }

  window.LHX = { download, previewHTML, openPreview, show };
})();
