/* Report / Export modal — Learning Data Export 3.1–3.3 (LH2 Product Docs, Notion 18/11/2026).
 * Đợt 1: Admin L&D xuất 1 khoá / 1 file Excel. Mở từ menu dòng Course Management hoặc màn View Learners.
 * Bộ lọc: Section ("xuất theo session", BR-EXP-09) · Enrollment Date · Department · Learning Status. Estimated cập nhật ngay.
 * N = 0 → nút Export tắt (BR-EXP-02). Hơn 2.000 dòng → "Generating file…", đóng popup vẫn tạo tiếp.
 * open({ course, code, limited, depts, statuses, total, source, period }) — period ('yyyy-mm') từ Learning Report (Đợt 2) được
 * đổi thành khoảng Enrollment Date của tháng đó để giữ tương thích. */
(function () {
  const { ICON, Modal, Button, esc, toast } = LH; const D = LHData;
  const BASE = ['In Progress', 'Completed', 'Failed', 'Access Removed', 'Closed', 'Unenrolled'];
  const NOT_ENROLLED = 'Not Enrolled';
  const SHARE = { 'In Progress': 0.42, Completed: 0.31, Failed: 0.08, 'Access Removed': 0.04, Closed: 0, Unenrolled: 0.03, 'Not Enrolled': 0.12 };
  const DEPT = { QA: 0.3, 'QC Automation': 0.14, Development: 0.28, BA: 0.08, Design: 0.04, HR: 0.03, Sales: 0.08, 'L&D': 0.05 };
  const iso = (d) => d.split('/').reverse().join('-');
  let s;
  const reset = (o = {}) => {
    let from = '', to = '';
    if (o.period) { const [y, m] = o.period.split('-'); const last = new Date(+y, +m, 0).getDate(); from = `01/${m}/${y}`; to = `${last}/${m}/${y}`; }
    s = { course: o.course || D.course.title, code: o.code || D.course.code || 'CCAR-F', limited: !!o.limited, total: o.total || 148,
      sections: [], from, to, sched: o.sched || '', end: o.end || '', today: o.today || '', depts: (o.depts || []).slice(), statuses: (o.statuses || []).slice(), source: o.source || '' };
  };
  reset();
  const opts = () => (s.limited && !s.from && !s.to ? [...BASE, NOT_ENROLLED] : BASE);
  const dateErr = () => (s.from && s.to && iso(s.from) > iso(s.to) ? 'Start date must be before end date.' : '');
  function estimate() {
    const st = s.statuses.length ? s.statuses.filter((x) => opts().includes(x)) : opts();
    let n = s.total * st.reduce((a, x) => a + (SHARE[x] || 0), 0);
    if (s.depts.length) n *= s.depts.reduce((a, d) => a + (DEPT[d] || 0), 0);
    if (s.from || s.to) n *= 0.35;
    return Math.round(n);
  }
  const multi = (key, list, sel, allLabel) => `<div class="ex-multi" data-ex-multi="${key}">
      <label class="check"><input type="checkbox" data-ex-all="${key}" ${sel.length ? '' : 'checked'}>${esc(allLabel)}</label>
      ${list.map((v, k) => `<label class="check"><input type="checkbox" data-ex-v="${key}" value="${esc(String(key === 'sections' ? k : v))}" ${sel.includes(key === 'sections' ? k : v) ? 'checked' : ''}>${esc(key === 'sections' ? `Section ${k + 1}: ${v.name}` : v)}</label>`).join('')}</div>`;
  function body() {
    const n = estimate(), err = dateErr();
    const html = `<div class="stack gap-16">
      <div class="field"><span class="field__label">Course</span><div class="input" style="display:flex;align-items:center;background:var(--bg-subtle)">${esc(s.course)}</div></div>
      <div class="field"><span class="field__label">Section</span>${multi('sections', D.course.sessions, s.sections, 'All sections')}</div>
      <div class="field"><span class="field__label">Enrollment Date</span>
        <div class="row gap-8"><input class="input" data-ex-from placeholder="dd/mm/yyyy" value="${esc(s.from)}" style="flex:1"><span class="muted">–</span><input class="input" data-ex-to placeholder="dd/mm/yyyy" value="${esc(s.to)}" style="flex:1"></div>
        ${err ? `<span class="field__error">${ICON.alert}${err}</span>` : ''}</div>
      <div class="field"><span class="field__label">Department</span>${multi('depts', D.hr.departments, s.depts, 'All departments')}</div>
      <div class="field"><span class="field__label">Learning Status</span>${multi('statuses', opts(), s.statuses, 'All statuses')}</div>
      ${n === 0 ? `<div class="estimate" style="background:var(--warning-bg);border-color:var(--warning-border);color:var(--warning-text)">${ICON.alert}No learners match the selected filters.</div>`
        : `<div class="estimate">${ICON.users}<span class="grow">Estimated: <b>${n}</b> learners</span></div>`}
    </div>`;
    return { html, disabled: !!err || n === 0, n };
  }
  function paint() {
    const m = document.getElementById('m-export'); if (!m) return;
    const y = m.querySelector('.modal__body').scrollTop;
    const b = body(); m.querySelector('.modal__body').innerHTML = b.html; m.querySelector('.modal__body').scrollTop = y;
    const btn = m.querySelector('#ex-go'); btn.disabled = b.disabled; btn.dataset.n = b.n;
  }
  function open(o = {}) {
    reset(o);
    document.getElementById('m-export')?.remove();
    document.body.insertAdjacentHTML('beforeend', Modal({ id: 'm-export', size: 'md', icon: 'download', iconTone: 'info', title: 'Export Data', body: '',
      foot: Button({ label: 'Cancel', variant: 'outline', attrs: 'data-close' }) + Button({ label: 'Export', icon: 'download', attrs: 'id="ex-go"' }) }));
    paint();
  }
  /* Ngày xuất: trang mở popup truyền "hôm nay" của prototype (Learning Report 20/11/2026) để file và màn cùng một ngày; không truyền thì lấy ngày thật */
  const tday = () => s.today || ymd(new Date());
  const today = () => tday().split('-').reverse().join('');
  document.addEventListener('click', (e) => {
    if (e.target.closest('#m-export [data-close]')) { document.getElementById('m-export')?.remove(); return; }
    const go = e.target.closest('#ex-go'); if (!go || go.disabled) return;
    const n = +go.dataset.n; const m = document.getElementById('m-export');
    /* Tên file = tên khoá (web chưa có mã khoá), bỏ ký tự không đặt được trong tên file, tối đa 100 ký tự (D-218, 30/11) */
    const name = fileOf();
    /* Prototype tải file .xlsx thật theo mẫu (3.2, 01/12); lỗi → "Couldn't export the file. Try again." */
    const model = buildModel(n, name);
    const fail = () => (LH.toastErr || toast)('Couldn\'t export the file. Try again.');
    if (n > 2000 || s.total > 2000) {
      m.querySelector('.modal__body').innerHTML = `<div class="stack gap-12" style="align-items:center;padding:24px 0;text-align:center"><div class="progress" style="width:100%"><i style="width:60%"></i></div><b>Generating file…</b><span class="t-sm muted">You can close this popup. The file keeps generating and downloads when it's ready.</span></div>`;
      go.disabled = true;
      Promise.all([LHX.download(model), new Promise((r) => setTimeout(r, 1500))]).then(() => { document.getElementById('m-export')?.remove(); toast(`Exported ${n} learners · ${name}`); }, () => { document.getElementById('m-export')?.remove(); fail(); });
    } else {
      go.disabled = true; go.innerHTML = '<span class="xv-spin" aria-hidden="true"></span>Export';
      LHX.download(model).then(() => { m.remove(); toast(`Exported ${n} learners · ${name}`); }, () => { go.disabled = false; go.innerHTML = ICON.download + 'Export'; fail(); });
    }
  });
  document.addEventListener('change', (e) => {
    const t = e.target; if (!t.closest || !t.closest('#m-export')) return;
    if (t.dataset.exAll) { s[t.dataset.exAll] = []; paint(); return; }
    if (t.dataset.exV) { const k = t.dataset.exV, v = k === 'sections' ? +t.value : t.value; s[k] = t.checked ? [...s[k], v] : s[k].filter((x) => x !== v); paint(); return; }
    if (t.matches('[data-ex-from]')) { s.from = t.value.trim(); paint(); }
    if (t.matches('[data-ex-to]')) { s.to = t.value.trim(); paint(); }
  });
  /* ---------- Nội dung file — doc Learning Data Export 3.2 (v1.3) ----------
     Sheet Learners (1 dòng / học viên, đúng bộ lọc) · Quizzes (học viên × bài thi trong phạm vi Section) · Info.
     Số liệu học viên là dữ liệu mẫu sinh cố định theo thứ tự dòng, chỉ để xem khuôn file. */
  const FAM = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đỗ', 'Bùi', 'Ngô', 'Đặng', 'Phan', 'Dương'];
  const MID = ['Thị', 'Văn', 'Minh', 'Thu', 'Hoàng', 'Ngọc', 'Quang', 'Thanh', 'Đức', 'Hải'];
  const GIV = ['Anh', 'Nam', 'Trang', 'Huy', 'Lan', 'Thịnh', 'Hà', 'Long', 'Mai', 'Tùng', 'Linh', 'Phương', 'Hiếu', 'Dũng', 'Ngân', 'Khánh', 'Sơn', 'Yến', 'Tuấn', 'Hương'];
  const plain = (x) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const rnd = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const pick = (u, w) => { const tot = w.reduce((a, [, x]) => a + x, 0); let c = 0; for (const [v, x] of w) { c += x / tot; if (u < c) return v; } return w[w.length - 1][0]; };
  const pad2 = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const addDays = (iso_, k) => { const d = new Date(iso_ + 'T00:00:00'); d.setDate(d.getDate() + k); return ymd(d); };
  const capD = (x) => (x && x > tday() ? tday() : x); // không có ngày sau ngày xuất
  const span = (a, b) => Math.max(0, Math.round((new Date(b) - new Date(a)) / 864e5));
  function buildModel(n, file) {
    const TODAY_ = tday();
    const secIdx = s.sections.length ? s.sections.slice().sort((a, b) => a - b) : D.course.sessions.map((_, k) => k);
    const allQ = []; D.course.sessions.forEach((x, k) => x.lessons.forEach(([t, name]) => { if (t === 'quiz') allQ.push({ k, sec: x.name, name, tot: /Full Test/.test(name) ? 60 : 32 }); }));
    const vids = D.course.sessions.reduce((a, x) => a + x.lessons.filter(([t]) => t === 'video').length, 0) || 1;
    const stW = (s.statuses.length ? s.statuses.filter((x) => opts().includes(x)) : opts()).map((x) => [x, SHARE[x] || 0]).filter(([, w]) => w > 0);
    const dpW = (s.depts.length ? s.depts : D.hr.departments).map((x) => [x, DEPT[x] || 0.02]);
    let from = s.from ? iso(s.from) : '2026-10-01', to = s.to ? iso(s.to) : TODAY_;
    if (to > TODAY_) to = TODAY_; if (from > to) from = to; // không có lượt đăng ký sau ngày xuất
    const overdueCourse = !!s.end && s.end < TODAY_; // đã qua End Date của khoá
    const L = [], Q = [];
    for (let i = 0; i < n; i++) {
      const name = `${FAM[i % 12]} ${MID[(i * 7) % 10]} ${GIV[(i * 3 + Math.floor(i / 12)) % 20]}`, parts = plain(name).split(' ');
      const status = pick((i * 0.6180339887) % 1, stW.length ? stW : [['In Progress', 1]]), dept = pick((i * 0.41421356 + 0.2) % 1, dpW);
      const id = `TVF${String(1021 + i * 7).padStart(4, '0')}`;
      const email = `${parts[parts.length - 1]}.${parts.slice(0, -1).join('')}@techvify.com.vn`;
      /* Dòng Not Enrolled (khoá Restricted): Progress 0, các cột còn lại trống; không có dòng ở sheet Quizzes (BR-EXP-03) */
      if (status === NOT_ENROLLED) {
        L.push([id, name, email, dept, null, status, 0, ...(s.sections.length ? [0] : []), null, null, null, null, null, null, null, null, null]);
        continue;
      }
      const enr = addDays(from, Math.floor(rnd(i, 1) * (span(from, to) + 1)));
      const prog = { Completed: 100, 'In Progress': 8 + Math.floor(rnd(i, 2) * 85), Failed: 45 + Math.floor(rnd(i, 2) * 45), 'Access Removed': 10 + Math.floor(rnd(i, 2) * 50), Closed: 30 + Math.floor(rnd(i, 2) * 50), Unenrolled: Math.floor(rnd(i, 2) * 30) }[status] || 0;
      const done = status === 'Completed' ? capD(addDays(enr, 3 + Math.floor(rnd(i, 3) * 20))) : null;
      const failed = status === 'Failed' ? capD(addDays(enr, 5 + Math.floor(rnd(i, 4) * 15))) : null;
      const removed = status === 'Access Removed' ? capD(addDays(enr, 4 + Math.floor(rnd(i, 4) * 15))) : null;
      /* Kết quả từng bài thi của cả khoá (luật 3 lượt, điểm chính thức = điểm cao nhất, BR-EXP-05).
         Completed: đạt mọi bài · Failed: bài đầu dùng hết 3 lượt không đạt · còn lại theo tiến độ. Quizzes Passed ở sheet Learners đếm từ chính kết quả này (BR-EXP-06). */
      const res = allQ.map((z, k) => {
        const failIt = status === 'Failed' && k === 0;
        const passIt = !failIt && (status === 'Completed' || rnd(i, 20 + k) < prog / 100);
        const tried = failIt || passIt || rnd(i, 40 + k) < 0.35;
        if (!tried) return { z, used: 0, sc: [], result: 'Not Attempted' };
        const need = Math.ceil(z.tot * 0.8);
        const used = failIt ? 3 : 1 + Math.floor(rnd(i, 60 + k) * 2);
        const sc = Array.from({ length: used }, (_, a) => (passIt && a === used - 1 ? need + Math.floor(rnd(i, 80 + k) * (z.tot - need + 1)) : Math.floor(z.tot * (0.35 + rnd(i, 90 + k + a) * 0.4))));
        const best = Math.max(...sc), result = best >= need ? 'Passed' : used >= 3 ? 'Failed' : `Not Passed (${3 - used} attempts left)`;
        const passed = result === 'Passed' ? [capD(addDays(enr, 1 + Math.floor(rnd(i, 70 + k) * 12))), done].filter(Boolean).sort()[0] : null;
        return { z, used, sc, best, result, passed };
      });
      const qPass = res.filter((r) => r.result === 'Passed').length;
      const lastD = [capD(addDays(enr, Math.min(span(enr, TODAY_), 1 + Math.floor(rnd(i, 5) * 25)))), done, failed, removed, ...res.map((r) => r.passed)].filter(Boolean).sort().pop(); // lần truy cập gần nhất không trước các mốc khác
      const last = `${lastD} ${pad2(8 + Math.floor(rnd(i, 6) * 10))}:${pad2(Math.floor(rnd(i, 7) * 60))}`;
      const hrs = Math.round((prog / 100) * (2 + rnd(i, 8) * 6) * 10) / 10;
      const rating = status !== 'Unenrolled' && rnd(i, 9) < (status === 'Completed' ? 0.7 : 0.25) ? 3 + Math.floor(rnd(i, 10) * 3) : null;
      const secProg = s.sections.length ? (status === 'Completed' ? 100 : Math.floor(Math.min(100, prog * (0.6 + rnd(i, 11) * 0.8)))) : undefined;
      const overdue = overdueCourse && status !== 'Completed' ? 'Yes' : null; // đã qua End Date mà chưa Completed
      L.push([id, name, email, dept, { v: enr, t: 'date' }, status, prog,
        ...(secProg === undefined ? [] : [secProg]), `${status === 'Completed' ? vids : Math.floor(prog / 100 * vids)}/${vids}`, `${qPass}/${allQ.length}`,
        done ? { v: done, t: 'date' } : null, overdue, { v: last, t: 'datetime' }, failed ? { v: failed, t: 'date' } : null, removed ? { v: removed, t: 'date' } : null, hrs, rating]);
      res.filter((r) => secIdx.includes(r.z.k)).forEach((r) => Q.push(r.used
        ? [id, name, r.z.sec, r.z.name, r.used, r.sc.map((x) => `${x}/${r.z.tot}`).join(' · '), `${r.best}/${r.z.tot}`, r.result, r.passed ? { v: r.passed, t: 'date' } : null]
        : [id, name, r.z.sec, r.z.name, 0, null, null, 'Not Attempted', null]));
    }
    const fl = (label, v) => `${label}: ${v && v.length ? v : 'All'}`;
    const filters = [fl('Section', s.sections.map((k) => `Section ${k + 1}`).join(', ')), fl('Enrollment Date', s.from || s.to ? `${s.from || '…'} – ${s.to || '…'}` : ''), fl('Department', s.depts.join(', ')), fl('Learning Status', s.statuses.join(', '))].join(' · ');
    const now = new Date();
    return {
      file,
      sheets: [
        { name: 'Learners', cols: [{ h: 'Employee ID', w: 12, t: 'text' }, { h: 'Full Name', w: 24, t: 'text' }, { h: 'Email', w: 32, t: 'text' }, { h: 'Department', w: 15, t: 'text' }, { h: 'Enrollment Date', w: 14, t: 'date' },
          { h: 'Learning Status', w: 15, t: 'text' }, { h: 'Progress (%)', w: 12, t: 'int' }, ...(s.sections.length ? [{ h: 'Progress in selected Sections (%)', w: 18, t: 'int' }] : []),
          { h: 'Videos Watched', w: 14, t: 'text' }, { h: 'Quizzes Passed', w: 14, t: 'text' }, { h: 'Completion Date', w: 15, t: 'date' }, { h: 'Overdue', w: 9, t: 'text' }, { h: 'Last Accessed', w: 17, t: 'datetime' },
          { h: 'Failed Date', w: 13, t: 'date' }, { h: 'Access Removed Date', w: 18, t: 'date' }, { h: 'Learning Hours', w: 13, t: 'dec1' }, { h: 'Course Rating', w: 12, t: 'int' }], rows: L },
        { name: 'Quizzes', cols: [{ h: 'Employee ID', w: 12, t: 'text' }, { h: 'Full Name', w: 24, t: 'text' }, { h: 'Section', w: 40, t: 'text' }, { h: 'Quiz', w: 44, t: 'text' }, { h: 'Attempts Used / 3', w: 15, t: 'int' },
          { h: 'Score per Attempt', w: 24, t: 'text' }, { h: 'Final Score', w: 11, t: 'text' }, { h: 'Result', w: 26, t: 'text' }, { h: 'Passed Date', w: 13, t: 'date' }], rows: Q },
        { name: 'Info', kind: 'kv', rows: [['Exported By', 'Nguyễn Thu Hà'], ['Exported At', { v: `${TODAY_} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`, t: 'datetime' }], ['Filters', filters], ['Course Schedule', s.sched || 'No schedule']] },
      ],
    };
  }
  const fileOf = () => `${s.course.replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim().slice(0, 100).trim()}_${today()}.xlsx`;
  /* Cho thanh DEMO xem trước file: cùng bộ lọc mặc định như lúc mở popup */
  function model(o = {}) { const keep = s; reset(o); const m = buildModel(estimate(), fileOf()); s = keep; return m; }
  window.LHExport = { open, model };
})();
