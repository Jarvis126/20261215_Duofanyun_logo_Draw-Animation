// 制图页交互按 Jarvis126 的规范制图参考项目适配。来源与版本见说明。
import { VIEWS, LAYERS, STEPS, viewSVG, stepSVG, stepsSheetSVG, boardSVG, heatColors } from './draw.js'
import {logoSVG,sails,circles,colors,names,mark,f,height,width,baseline} from './model.js'
const LAYER_DESC={
 grid:'15 单位主格、四等分细格、中轴与共用底线',
 base:'延伸三帆左斜边、帆顶水平线与右端垂直切线',
 circles:'每段曲线取三点，实线为上弧，虚线为下弧',
 points:'十字标示圆心，红圈标示原始路径锚点',
 handles:'显示三次曲线的控制点与方向',
 labels:'斜边角度、辅助圆半径与基线名称',
 dims:'图形宽高、帆顶长度与分段高度，单位同原稿',
 detail:'放大帆尖、转角、右弧与收口',
 overlay:'叠加原稿，并可查看右弧与辅助圆的偏差'
}
const HEAT_BINS=heatColors.map((color,i)=>({color,label:['≤ 0.05','≤ 0.2','≤ 0.5','> 0.5'][i]}))
const $ = (s, r = document) => r.querySelector(s);
const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
};

const viewOf = (id) => VIEWS.find((v) => v.id === id);
const state = {
  view: 'circle',
  layers: { ...viewOf('circle').layers },
  overlayOpacity: 0.55,
  heat: false,
  step: null,
  playing: false,
  tab: 'layers',
};

// ---------------- 渲染 ----------------

let current = { svg: '', W: 0, H: 0 };
const vb = { x: 0, y: 0, w: 1, h: 1 };

function currentSVG() {
  const v = viewOf(state.view);
  if (state.step) return stepSVG(state.step, v.theme === 'dark' ? 'dark' : 'light');
  return viewSVG(state.view, { layers: state.layers, overlayOpacity: state.overlayOpacity, heat: state.heat });
}

function render({ refit = false } = {}) {
  const svg = currentSVG();
  const m = svg.match(/width="([\d.]+)" height="([\d.]+)"/);
  const W = +m[1], H = +m[2];
  const sizeChanged = W !== current.W || H !== current.H;
  current = { svg, W, H };
  const canvas = $('#canvas');
  canvas.innerHTML = svg;
  const el = canvas.firstElementChild;
  el.removeAttribute('width');
  el.removeAttribute('height');
  el.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  if (refit || sizeChanged) fit();
  else applyVB();
  const v = viewOf(state.view);
  const vp = $('#viewport');
  vp.style.setProperty('--ar', `${W} / ${H}`);
  vp.classList.toggle('checker', !!v.pure && !state.step);
  vp.classList.toggle('dark', v.theme === 'dark');
  syncChrome();
}

function applyVB() {
  const el = $('#canvas').firstElementChild;
  if (el) el.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  const r = $('#canvas').getBoundingClientRect();
  const s = Math.min(r.width / vb.w, r.height / vb.h);
  $('#zoom-level').textContent = `${Math.round(s * 100)}%`;
}

function fit() {
  const pad = 0.02;
  vb.x = -current.W * pad; vb.y = -current.H * pad;
  vb.w = current.W * (1 + 2 * pad); vb.h = current.H * (1 + 2 * pad);
  applyVB();
}

function scaleNow() {
  const r = $('#canvas').getBoundingClientRect();
  return Math.min(r.width / vb.w, r.height / vb.h);
}

/** 以屏幕点 (cx, cy) 为中心缩放 factor 倍。 */
function zoomAt(factor, cx, cy) {
  const r = $('#canvas').getBoundingClientRect();
  const s = scaleNow();
  const minW = current.W / 14, maxW = current.W * 2.2;
  const nw = Math.min(maxW, Math.max(minW, vb.w / factor));
  const f = vb.w / nw;
  // 视口中显示区域与 viewBox 的偏移（meet 留白）
  const offX = (r.width - vb.w * s) / 2, offY = (r.height - vb.h * s) / 2;
  const px = vb.x + (cx - r.left - offX) / s;
  const py = vb.y + (cy - r.top - offY) / s;
  vb.x = px - (px - vb.x) / f;
  vb.y = py - (py - vb.y) / f;
  vb.w /= f; vb.h /= f;
  applyVB();
}

function panBy(dx, dy) {
  const s = scaleNow();
  vb.x -= dx / s; vb.y -= dy / s;
  applyVB();
}

function setupPanZoom() {
  const vp = $('#viewport');
  vp.addEventListener('wheel', (e) => {
    e.preventDefault();
    const k = e.deltaMode === 1 ? 0.05 : 0.0016;
    zoomAt(Math.exp(-e.deltaY * k * (e.ctrlKey ? 4 : 1)), e.clientX, e.clientY);
  }, { passive: false });
  const ptrs = new Map();
  let pinch = null;
  vp.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.zoom')) return;
    vp.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    vp.classList.add('dragging');
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
    }
  });
  vp.addEventListener('pointermove', (e) => {
    if (!ptrs.has(e.pointerId)) return;
    const prev = ptrs.get(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2 && pinch) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      panBy(cx - pinch.cx, cy - pinch.cy);
      zoomAt(d / pinch.d, cx, cy);
      pinch = { d, cx, cy };
    } else if (ptrs.size === 1) {
      panBy(e.clientX - prev.x, e.clientY - prev.y);
    }
  });
  const end = (e) => {
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch = null;
    if (!ptrs.size) vp.classList.remove('dragging');
  };
  vp.addEventListener('pointerup', end);
  vp.addEventListener('pointercancel', end);
  vp.addEventListener('dblclick', (e) => { if (!e.target.closest('.zoom')) fit(); });
  $('#zoom-in').addEventListener('click', () => { const r = $('#canvas').getBoundingClientRect(); zoomAt(1.35, r.left + r.width / 2, r.top + r.height / 2); });
  $('#zoom-out').addEventListener('click', () => { const r = $('#canvas').getBoundingClientRect(); zoomAt(1 / 1.35, r.left + r.width / 2, r.top + r.height / 2); });
  $('#zoom-fit').addEventListener('click', fit);
  new ResizeObserver(() => applyVB()).observe(vp);
}

// ---------------- 视图与分步 ----------------

function buildViews() {
  const nav = $('#views');
  for (const v of VIEWS) {
    nav.append(h('button', { type: 'button', role: 'tab', 'data-view': v.id, 'aria-selected': String(v.id === state.view), onclick: () => setView(v.id) }, v.name));
  }
}

function setView(id) {
  stopPlay();
  state.view = id;
  state.step = null;
  const v = viewOf(id);
  if (v.layers) state.layers = { ...v.layers };
  render({ refit: true });
  renderTab();
}

function buildSteps() {
  const box = $('#stepnums');
  STEPS.forEach((st) => box.append(h('button', { type: 'button', 'data-step': st.n, 'aria-label': `第 ${st.n} 步：${st.title}`, onclick: () => { stopPlay(); goStep(st.n); } }, String(st.n))));
  $('#step-prev').addEventListener('click', () => { stopPlay(); goStep(Math.max(1, (state.step || 1) - 1)); });
  $('#step-next').addEventListener('click', () => { stopPlay(); goStep(Math.min(STEPS.length, (state.step || 0) + 1)); });
  $('#step-play').addEventListener('click', () => (state.playing ? stopPlay() : startPlay()));
  $('#step-exit').addEventListener('click', () => { stopPlay(); exitSteps(); });
}

function goStep(n) {
  const v = viewOf(state.view);
  if (v.board || v.pure) {state.view = 'circle'; state.layers={...viewOf('circle').layers}}
  const firstEntry = state.step === null;
  state.step = n;
  render({ refit: firstEntry });
  renderTab();
}

function exitSteps() {
  stopPlay();
  state.step = null;
  render({ refit: true });
  renderTab();
}

let timer = null;
const STEP_MS = 2600;
function startPlay() {
  state.playing = true;
  goStep(state.step && state.step < STEPS.length ? state.step : 1);
  schedule();
}
function schedule() {
  clearTimeout(timer);
  restartProgress();
  timer = setTimeout(() => {
    if (!state.playing) return;
    if (state.step >= STEPS.length) { stopPlay(); return; }
    goStep(state.step + 1);
    schedule();
  }, STEP_MS);
}
function stopPlay() {
  state.playing = false;
  clearTimeout(timer);
  syncChrome();
}
function restartProgress() {
  const p = $('#progress');
  if (!p) return;
  p.classList.remove('run');
  void p.offsetWidth;
  if (state.playing && state.step < STEPS.length) p.classList.add('run');
}

function syncChrome() {
  for (const b of document.querySelectorAll('#views button')) b.setAttribute('aria-selected', String(b.dataset.view === state.view));
  for (const b of document.querySelectorAll('#stepnums button')) {
    const n = +b.dataset.step;
    b.toggleAttribute('aria-current', state.step === n);
    if (state.step === n) b.setAttribute('aria-current', 'step');
    b.classList.toggle('done', !!state.step && n < state.step);
  }
  $('#step-exit').hidden = !state.step;
  $('#step-play').textContent = state.playing ? '❚❚ 暂停' : '▶ 自动播放';
  $('#step-prev').disabled = !state.step || state.step === 1;
  $('#step-next').disabled = state.step === STEPS.length;
  const cap = $('#caption');
  if (state.step) {
    const st = STEPS[state.step - 1];
    cap.innerHTML = '';
    cap.append(h('b', {}, `第 ${st.n} 步 · ${st.title}`), st.text, h('div', { class: 'progress', id: 'progress', style: `--dur:${STEP_MS}ms` }, h('i')));
    if (state.playing) restartProgress();
  } else {
    cap.textContent = '点击数字逐步查看构建过程，或自动播放全部 6 步。';
  }
}

// ---------------- 侧栏 ----------------

function renderTab() {
  for (const b of document.querySelectorAll('#tabs button')) b.setAttribute('aria-selected', String(b.dataset.tab === state.tab));
  const body = $('#tabbody');
  body.innerHTML = '';
  body.append(...({ layers: tabLayers, spec: tabSpec, fixes: tabFixes, measure: tabMeasure }[state.tab])());
}

function tabLayers() {
  const v = viewOf(state.view);
  const locked = v.board || v.pure || !!state.step;
  const out = [];
  if (state.step) out.push(h('p', { class: 'note' }, '分步构建中，图层由每一步决定。点击“退出分步”恢复图层控制。'));
  else if (v.board) out.push(h('p', { class: 'note' }, '展示板为固定版式：左侧构建图，右侧成品、色值与规格。'));
  else if (v.pure) out.push(h('p', { class: 'note' }, '纯净 Logo：三条闭合路径、原稿渐变与高光，透明底。'));
  const list = h('div', { class: `layers${locked ? ' disabled' : ''}` });
  for (const l of LAYERS) {
    const input = h('input', { type: 'checkbox', checked: !!state.layers[l.id] && !locked, disabled: locked, 'aria-label': l.name, onchange: (e) => { state.layers[l.id] = e.target.checked; render(); renderTab(); } });
    list.append(h('div', { class: 'layer' }, h('div', { class: 'txt' }, h('b', {}, l.name), h('span', {}, LAYER_DESC[l.id])), h('label', { class: 'switch' }, input, h('i'))));
    if (l.id === 'overlay' && state.layers.overlay && !locked) list.append(overlayControls());
  }
  out.push(h('section', {}, h('h3', {}, '图层', h('small', {}, viewOf(state.view).name)), list));
  out.push(h('section', {}, h('h3', {}, '图例'), legend()));
  return out;
}

function overlayControls() {
  const out = h('output', {}, `${Math.round(state.overlayOpacity * 100)}%`);
  const range = h('input', {
    type: 'range', min: '0', max: '100', value: String(Math.round(state.overlayOpacity * 100)), 'aria-label': '原稿透明度',
    oninput: (e) => { state.overlayOpacity = e.target.value / 100; out.textContent = `${e.target.value}%`; render(); },
  });
  const heat = h('input', { type: 'checkbox', checked: state.heat, onchange: (e) => { state.heat = e.target.checked; render(); renderTab(); } });
  const box = h('div', { class: 'overlay-ctl' },
    h('div', { class: 'row' }, h('span', {}, '原稿透明度'), range, out),
    h('div', { class: 'row' }, h('label', {}, heat, '按辅助圆偏差给右弧着色')),
  );
  if (state.heat) box.append(h('div', { class: 'heat-legend' }, HEAT_BINS.map((b) => h('span', {}, h('i', { style: `background:${b.color}` }), b.label))));
  box.append(note('原稿与制图使用同一组路径。偏差着色比较原稿右弧和六个三点辅助圆。'));
  return box;
}

const note=t=>h('p',{class:'note'},t)
const section=(t,...nodes)=>h('section',{},h('h3',{},t),...nodes)
const table=rows=>h('table',{class:'kv'},h('tbody',{},...rows.map(([a,b,c])=>h('tr',{},h('td',{},a),h('td',{},b,c?h('small',{},c):null)))))
const pos=p=>p.join('，')
function legend(){
 return table([['A / B / C','后帆 / 中帆 / 前帆'],['1 / 2','右侧上半弧 / 下半弧'],['R','辅助圆半径，单位同原稿'],['红色空心圆','路径锚点'],['蓝色小方块','贝塞尔控制点'],['十字','辅助圆圆心']])
}
function tabSpec(){
 const sw=h('div',{class:'swatches'},...colors.map((c,i)=>h('div',{class:'swatch',style:'background:'+c+';color:'+(i?'#102447':'white')},h('div',{class:'n'},names[i]),h('div',{class:'hex'},c),h('div',{class:'rgb'},c.slice(1).match(/../g).map(a=>parseInt(a,16)).join(' · ')),h('button',{onclick:()=>copy(c)},'复制色值'))))
 return [section('标准色',sw),section('标志渐变',note('上方色卡用于品牌应用。标志沿用原始径向渐变，以下从渐变中心列到外缘。'),table([['后帆','#2965F7 → #97C8FE','中心 (132, 52) · 半轴 91 × 129'],['中帆','#45A4FF → #C5EDFF','中心 (115, 70.9997) · 半轴 91 × 92'],['前帆','#72D5FF → #D0F3FF','中心 (113, 113) · 半轴 98 × 128'],['高光','中帆 0.78 / 前帆 0.51','保留白色渐变描边']])),
 section('尺寸与使用',table([['原始画板','180 × 180'],['图形宽高',f(width)+' × '+f(height),'填充轮廓，不计高光描边'],['画板比例','等比缩放，保持三帆层次'],['独立图形','最小建议宽度 24 CSS px'],['组合留白','四周至少 ¼ H','H 为组合标志可见高度'],['适用背景','白底或浅色背景']]))]
}
function tabFixes(){
 return [note('后帆左斜边直达底线，三帆右弧保持不变。下列辅助圆通过每段三次曲线的起点、参数中点和终点。偏差表示曲线到该圆的径向距离。'),
 section('六段右弧',...circles.map(c=>h('div',{class:'fix'},h('div',{class:'hd'},h('b',{class:'ar'},c.id+' · '+names[c.i]+(c.k?'下弧':'上弧')),h('b',{},'R '+f(c.r,3))),h('div',{class:'why'},'圆心 ('+f(c.x,3)+', '+f(c.y,3)+')'),h('div',{class:'why'},'最大采样偏差 '+f(c.err,4)+' 个原稿单位'),h('details',{},h('summary',{style:'cursor:pointer;font-size:12px;margin-top:6px'},'锚点和控制点'),table([['起点',pos(c.s.a)],['控制点 1',pos(c.s.c)],['控制点 2',pos(c.s.d)],['终点',pos(c.s.b)]]))))),
 note('每段按参数等距取 1,001 点。打开「原稿对照」中的偏差着色，可定位圆弧与原稿差别较大的区域。')]
}
function tabMeasure(){
 return [note('坐标原点在画板左上角，向右为 x 正向，向下为 y 正向。尺寸以原始 SVG 单位表示。'),
 section('共用基准',table([['图形左、右界','约 15 / 165'],['画板中轴','x = 90'],['底线','y = '+baseline],['后帆左下角','84.7653，148.04'],['后帆底边','26.3867'],['制图网格','1u = 15，细格 3.75','1u 取图形宽度的约十分之一，仅用于读图。']])),
 ...sails.map(s=>section(s.name,table([['帆顶起点',pos(s.tip)],['帆顶末端',pos(s.shoulder)],['右侧锚点',pos(s.right)],['底部收口',pos(s.foot)],['帆高',f(baseline-s.tip[1],4)],['左斜边',f(s.angle,3)+'°','从水平正向顺时针量取首段直线。']])))]
}
const FILE_PREFIX = '多帆云';
const stamp = () => {
  const v = viewOf(state.view);
  return state.step ? `${v.file}-第${state.step}步` : v.file;
};

export function svgToPngBlob(svg, scale = 2) {
  return new Promise((resolve, reject) => {
    const m = svg.match(/width="([\d.]+)" height="([\d.]+)"/);
    const W = Math.round(+m[1] * scale), H = Math.round(+m[2] * scale);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, W, H);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG 生成失败'))), 'image/png');
    };
    img.onerror = () => reject(new Error('SVG 载入失败'));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

function save(blob, name) {
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

const EXPORTS = {
  current: { name: () => `当前视图（${viewOf(state.view).name}${state.step ? ` · 第 ${state.step} 步` : ''}）`, desc: '与画布显示完全一致，包含当前开启的图层', svg: () => currentSVG(), file: () => stamp() },
  board: { name: () => '展示板', desc: '左侧构建图，右侧成品 + 色值 + 规格（2400 × 1350）', svg: () => boardSVG(), file: () => '展示板' },
  steps: { name: () => '分步合集', desc: '6 个构建步骤的合集，每步附一句说明', svg: () => stepsSheetSVG(), file: () => '分步合集' },
  logo: { name: () => '纯净 Logo（透明底）', desc: '三条闭合路径、原稿渐变与高光', svg: () => logoSVG(), file: () => '纯净Logo' },
};

async function doExport(key, fmt) {
  const ex = EXPORTS[key];
  const svg = ex.svg();
  const base = `${FILE_PREFIX}-${ex.file()}`;
  try {
    if (fmt === 'svg') save(new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${svg}`], { type: 'image/svg+xml' }), `${base}.svg`);
    else { toast('正在生成 PNG…'); save(await svgToPngBlob(svg, 2), `${base}@2x.png`); }
    toast(`已导出 ${base}.${fmt === 'svg' ? 'svg' : 'png'}`);
  } catch (e) {
    toast(`导出失败：${e.message}`);
  }
}

function buildDownloads() {
  const rows = $('#dl-rows');
  const draw = () => {
    rows.innerHTML = '';
    for (const key of Object.keys(EXPORTS)) {
      const ex = EXPORTS[key];
      rows.append(h('div', { class: 'dl-row' },
        h('div', { class: 'txt' }, h('b', {}, ex.name()), h('span', {}, ex.desc)),
        h('button', { class: 'btn small', type: 'button', onclick: () => doExport(key, 'svg') }, 'SVG'),
        h('button', { class: 'btn small', type: 'button', onclick: () => doExport(key, 'png') }, 'PNG 2x'),
      ));
    }
  };
  const back = $('#sheet-back');
  $('#btn-download').addEventListener('click', () => { draw(); back.classList.add('open'); });
  $('#dl-close').addEventListener('click', () => back.classList.remove('open'));
  back.addEventListener('click', (e) => { if (e.target === back) back.classList.remove('open'); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') back.classList.remove('open'); });
}

// 供 scripts/export.mjs 在无头浏览器中调用，保证独立文件与网页导出逐字一致
window.__exports = {
  async files(list) {
    const out = {};
    for (const it of list) {
      const svg = it.kind === 'logo' ? logoSVG() : it.kind === 'board' ? boardSVG() : it.kind === 'steps' ? stepsSheetSVG() : viewSVG(it.kind, {});
      out[`${it.name}.svg`] = { type: 'svg', data: `<?xml version="1.0" encoding="UTF-8"?>\n${svg}` };
      const blob = await svgToPngBlob(svg, 2);
      const buf = new Uint8Array(await blob.arrayBuffer());
      let bin = '';
      for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      out[`${it.name}@2x.png`] = { type: 'png', data: btoa(bin) };
    }
    return out;
  },
};

// ---------------- 杂项 ----------------

let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast(`已复制 ${text}`); }
  catch { toast(text); }
}

function init() {
  $('#brand-mark').innerHTML = '<svg viewBox="0 0 180 180" fill="none">'+mark('badge')+'</svg>';
  buildViews();
  buildSteps();
  setupPanZoom();
  buildDownloads();
  for (const b of document.querySelectorAll('#tabs button')) b.addEventListener('click', () => { state.tab = b.dataset.tab; renderTab(); });
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input')) return;
    if (e.key === 'ArrowRight' && state.step) { stopPlay(); goStep(Math.min(STEPS.length, state.step + 1)); }
    if (e.key === 'ArrowLeft' && state.step) { stopPlay(); goStep(Math.max(1, state.step - 1)); }
  });
  render({ refit: true });
  renderTab();
}

init();
