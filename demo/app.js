// shiwen demo UI 逻辑
const PRESETS = {
  '德行1': '陈仲举言为士则，行为世范，登车揽辔，有澄清天下之志。为豫章太守，至，便问徐孺子所在，欲先看之。',
  '割席': '管宁、华歆共园中锄菜，见地有片金，管挥锄与瓦石不异，华捉而掷去之。又尝同席读书，有乘轩冕过门者，宁读书如故，歆废书出观。宁割席分坐，曰：子非吾友也。',
  '周处': '周处年少时，凶强侠气，为乡里所患。又义兴水中有蛟，山中有白额虎，并皆暴犯百姓。义兴人谓为三横，而处尤剧。',
  '雪夜': '王子猷居山阴，夜大雪，眠觉，开室，命酌酒。四望皎然，因起彷徨，咏左思《招隐》诗。忽忆戴安道，时戴在剡，即便夜乘小船就之。经宿方至，造门不前而返。人问其故，王曰：吾本乘兴而行，兴尽而返，何必见戴！',
  '论语': '颜渊问仁。子曰：克己复礼为仁。一日克己复礼，天下归仁焉。为仁由己，而由人乎哉？颜渊曰：请问其目。子曰：非礼勿视，非礼勿听，非礼勿言，非礼勿动。颜渊曰：回虽不敏，请事斯语矣。',
  '滕王阁': '落霞与孤鹜齐飞，秋水共长天一色。渔舟唱晚，响穷彭蠡之滨；雁阵惊寒，声断衡阳之浦。遥襟甫畅，逸兴遄飞。爽籁发而清风生，纤歌凝而白云遏。睢园绿竹，气凌彭泽之樽；邺水朱华，光照临川之笔。',
};

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

function esc(s) { return String(s || '').replace(/[&<>]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;' })[c]); }

function render() {
  const text = $('#text-area').value.trim();
  if (!text) {
    $('#tokens').innerHTML = '<span class="hint">请输入文言文，或点上方示例按钮</span>';
    $('#stats').textContent = '—';
    return;
  }
  const opts = {
    useParticle: $('#chk-particle').checked,
    usePattern: $('#chk-pattern').checked,
  };
  const r = Shiwen.analyze(text, opts);

  // --- 逐词标注 ---
  let html = '';
  for (const t of r.tokens) {
    const isPunct = t.pos === 'x';
    if (isPunct) { html += `<span class="gloss-tok gloss-x">${esc(t.w)}</span>`; continue; }

    let tip = `${esc(t.w)}\n【词性】${esc(t.zh)} (${esc(t.en)})`;
    let extra = '';
    if (t.func) {
      tip += `\n【功能义项】${esc(t.func)}`;
      const badge = t.func.split('·')[0];
      extra = `<span class="gloss-func-badge">${esc(badge)}</span>`;
    }
    const trad = $('#chk-trad').checked ? `<span class="gloss-trad">${esc(t.w)}</span>` : '';
    html += `<span class="gloss-tok gloss-${esc(t.pos)}" title="${tip}">
      ${esc(t.w)}${extra}${trad}
      <span class="gloss-tag">${esc(t.en)}</span>
    </span>`;
  }
  $('#tokens').innerHTML = html;

  // --- 统计 ---
  $('#stats').innerHTML = `共 <b>${r.tokenCount}</b> token / <b>${r.tokens.filter(t=>t.pos!=='x').length}</b> 有效词 · 虚词带义项 <b>${r.particleCount}</b> · 句式命中 <b>${r.patterns.length}</b>`;

  // --- 句式 ---
  const pb = $('#patterns-block');
  if (r.patterns.length) {
    pb.classList.remove('hidden');
    $('#patterns').innerHTML = r.patterns.map(p =>
      `<span class="pat">${esc(p.type)}：<code>${esc(p.match)}</code></span>`
    ).join('');
  } else {
    pb.classList.add('hidden');
  }

  // --- 词性统计条 ---
  const posOrder = ['person','place','noun','verb','adj','pron','adv','prep','conj','particle','idiom','num'];
  const maxCount = Math.max(1, ...Object.values(r.posCount));
  const labels = { person:'人名', place:'地名', noun:'名词', verb:'动词', adj:'形', pron:'代', adv:'副', prep:'介', conj:'连', particle:'虚词', idiom:'成语', num:'数' };
  $('#pos-bar').innerHTML = posOrder.filter(k => r.posCount[k]).map(k =>
    `<div class="pos-row">
      <span class="pos-lbl">${labels[k]}</span>
      <span class="pos-bar-inner" style="width:${r.posCount[k]/maxCount*100}%"></span>
      <span class="pos-num">${r.posCount[k]}</span>
    </div>`
  ).join('');

  // --- JSON dump ---
  $('#json-out').textContent = JSON.stringify({ tokens: r.tokens, patterns: r.patterns, meta: r.posCount }, null, 2);
}

// 绑定
document.addEventListener('DOMContentLoaded', () => {
  $('#text-area').addEventListener('input', render);
  $('#btn-analyze').addEventListener('click', render);
  ['chk-particle','chk-pattern','chk-trad'].forEach(id => $(`#${id}`).addEventListener('change', render));
  $$('.presets button').forEach(b => b.addEventListener('click', () => {
    $('#text-area').value = PRESETS[b.dataset.preset] || '';
    render();
  }));
  render();
});
