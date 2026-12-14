const papers = [
  ['Time series', 'ICLR 2027 Submission', 'TS-CAN: Time Series Forecasting via the Clifford Geometric Product', 'https://openreview.net/forum?id=ruus1Sc1Uq'],
  ['Vision', 'Pattern Recognition 2027 · Online', 'Fuse Any Focus: Multi-focus Image Fusion via Focal Plane Segmentation', 'https://www.sciencedirect.com/science/article/pii/S0031320326022181'],
  ['Time series', 'Neural Networks 2027 · Online', 'UniVQ: Vector Quantization is Effective for Unified Time Series Forecasting', 'https://www.sciencedirect.com/science/article/pii/S0893608026011597'],
  ['Vision', 'Neural Networks 2027 · Online', 'Vision Transformers Need Zoomer: Efficient ViT with Categorical Attention Prior-Guided Zoom Adapter', 'https://www.sciencedirect.com/science/article/pii/S089360802600972X'],
  ['Time series', 'EMNLP 2025', 'TS-CLIP: Time Series Understanding by CLIP'],
  ['Vision', 'CVPR Workshop 2025', 'POLO: Pose Estimation with One-Stage Location-sensitive Coding'],
  ['Time series', 'IEEE TCE 2025', 'TBformer: Multi-Scale Transformer With Time-Behavior Attention for Multi-Modal Customer Churn Prediction', 'https://ieeexplore.ieee.org/document/10976249'],
  ['Vision', 'Computers and Electronics in Agriculture 2024', 'POLO: Pose Estimation with One-Stage Location-Sensitive Coding', 'https://doi.org/10.1016/j.compag.2024.109384'],
  ['Vision', 'IET Image Processing 2022', 'FishNet: Fish Visual Recognition with One Stage Multi-task Learning', 'https://doi.org/10.1049/ipr2.12556'],
  ['Vision', 'Mobile Information Systems 2022', 'YOLOv5-based Vehicle Detection Method for High-resolution UAV Images', 'https://doi.org/10.1155/2022/1828848'],
  ['Time series', 'Time series', 'TimeVQGAN: Universal Time-series Vector Quantized Generative Adversarial Networks'],
  ['Time series', 'Signal, Image and Video Processing', 'AutoDS: A De-Stationary Transformer Method for Lithium-Ion Battery Remaining Useful Life Prediction']
];

const filters = document.querySelectorAll('#filters button');
const language = document.querySelector('#language');
const translated = document.querySelectorAll('[data-zh]');
for (const element of translated) element.dataset.en = element.textContent;
let topic = 'All';
function render() {
  const list = document.querySelector('#list');
  list.replaceChildren();
  for (const [area, venue, title, url] of papers) {
    if (topic !== 'All' && topic !== area) continue;
    const link = document.createElement('a');
    link.href = url || 'https://scholar.google.com/scholar?q=' + encodeURIComponent(title);
    const label = document.createElement('small');
    label.textContent = document.documentElement.lang === 'zh-CN'
      ? venue.replace('Submission', '投稿').replace('Online', '已上线').replace('Time series', '时间序列')
      : venue;
    const arrow = document.createElement('span');
    arrow.textContent = '↗';
    link.append(label, title, arrow);
    list.append(link);
  }
  for (const button of filters) button.setAttribute('aria-pressed', button.dataset.en === topic);
}
for (const button of filters) {
  button.onclick = () => {
    topic = button.dataset.en;
    render();
  };
}
function setLanguage(lang) {
  const chinese = lang === 'zh-CN';
  document.documentElement.lang = lang;
  language.textContent = chinese ? 'English' : '中文';
  language.lang = chinese ? 'en' : 'zh-CN';
  for (const element of translated) element.textContent = chinese ? element.dataset.zh : element.dataset.en;
  for (const intro of document.querySelectorAll('article p')) intro.hidden = intro.lang !== lang;
  render();
}
language.onclick = () => {
  setLanguage(language.lang);
  try { localStorage.setItem('language', document.documentElement.lang); } catch { /* Storage disabled */ }
};
let initialLanguage = 'en';
try { if (localStorage.getItem('language') === 'zh-CN') initialLanguage = 'zh-CN'; } catch { /* Storage disabled */ }
setLanguage(initialLanguage);

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
function draw(time) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  ctx.clearRect(0, 0, width, height);
  const phase = time / 2600;
  const start = innerWidth > 800 ? 0.19 : 0;
  for (let row = 0; row < 64; row++) {
    const depth = row / 64;
    ctx.beginPath();
    ctx.strokeStyle = `hsla(${218 - depth * 65},95%,68%,${0.25 + depth * 0.55})`;
    for (let i = 0; i <= 240; i++) {
      const x = i / 240;
      const envelope = Math.sin(Math.PI * x) ** 2;
      const wave = Math.sin(12*x + phase + depth*4) + 0.4*Math.cos(21*x - phase + depth*6);
      const y = 0.35 + depth*0.32 + envelope*wave*0.21;
      ctx.lineTo(width*(start + x*(1-start)), height*y);
    }
    ctx.stroke();
  }
  if (!reduced.matches) frame = requestAnimationFrame(draw);
}
let frame;
function resize() {
  cancelAnimationFrame(frame);
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = canvas.clientWidth * scale;
  canvas.height = canvas.clientHeight * scale;
  ctx.scale(scale, scale);
  draw(0);
}
new ResizeObserver(resize).observe(canvas);
reduced.addEventListener('change', resize);
