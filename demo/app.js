// shiwen demo UI 逻辑 — 支持繁·简·白 三栏对照
const PRESETS = {
  '德行1': {
    simp: '陈仲举言为士则，行为世范，登车揽辔，有澄清天下之志。为豫章太守，至，便问徐孺子所在，欲先看之。',
    baihua: '陈仲举的言论是读书人的准则，行为是世间的模范。他为官上任，就有澄清天下的志向。担任豫章太守时，一到任就问徐孺子在哪里，想要先去拜访他。',
  },
  '割席': {
    simp: '管宁、华歆共园中锄菜，见地有片金，管挥锄与瓦石不异，华捉而掷去之。又尝同席读书，有乘轩冕过门者，宁读书如故，歆废书出观。宁割席分坐，曰：子非吾友也。',
    baihua: '管宁和华歆一起在园中锄菜，看到地上有片金子，管宁依旧挥锄，看见金子就跟看见瓦石一样；华歆却捡起来又扔掉。两人又曾经同坐在一张席子上读书，有个坐着华贵车辆的官员从门前经过，管宁还像原来一样读书，华歆却放下书出去观看。管宁就割断席子和华歆分开坐，说：你不是我的朋友了。',
  },
  '周处': {
    simp: '周处年少时，凶强侠气，为乡里所患。又义兴水中有蛟，山中有白额虎，并皆暴犯百姓。义兴人谓为三横，而处尤剧。',
    baihua: '周处年轻时，为人凶横强悍，好争斗，被同乡人视为祸害。义兴的河中有条蛟龙，山上有只白额虎，一起侵犯百姓。义兴人把他们叫做三害，而周处为害最烈。',
  },
  '雪夜': {
    simp: '王子猷居山阴，夜大雪，眠觉，开室，命酌酒。四望皎然，因起彷徨，咏左思《招隐》诗。忽忆戴安道，时戴在剡，即便夜乘小船就之。经宿方至，造门不前而返。人问其故，王曰：吾本乘兴而行，兴尽而返，何必见戴！',
    baihua: '王子猷住在会稽山阴，一天夜里大雪纷飞，他一觉醒来，推开房门，命人拿酒来喝。四下望去一片洁白，于是起身徘徊，朗诵左思的《招隐》诗。忽然想起戴安道，当时戴安道住在剡县，他就连夜坐着小船去拜访。船走了一整夜才到，到了戴家门口却不进去，转身返回。有人问他原因，王子猷说：我本来是乘着兴致前去的，兴致没了自然返回，何必要见到戴安道呢！',
  },
  '论语': {
    simp: '颜渊问仁。子曰：克己复礼为仁。一日克己复礼，天下归仁焉。为仁由己，而由人乎哉？颜渊曰：请问其目。子曰：非礼勿视，非礼勿听，非礼勿言，非礼勿动。',
    baihua: '颜渊问什么是仁。孔子说：克制自己，一切都回到礼上，这就是仁。一旦做到了克己复礼，天下人就会称许你是仁人。实行仁全靠自己，难道还能靠别人吗？颜渊说：请问实行仁的具体条目。孔子说：不合礼的东西不看，不合礼的话不听，不合礼的话不说，不合礼的事不做。',
  },
  '滕王阁': {
    simp: '落霞与孤鹜齐飞，秋水共长天一色。渔舟唱晚，响穷彭蠡之滨；雁阵惊寒，声断衡阳之浦。遥襟甫畅，逸兴遄飞。爽籁发而清风生，纤歌凝而白云遏。',
    baihua: '落霞与孤单的野鸭一起飞翔，秋水和辽阔的天空连成一片。傍晚渔船上的歌声，一直传到彭蠡湖的岸边；雁阵因受寒而惊叫，叫声在衡阳的水边断续传来。远望的胸怀刚刚舒畅，超逸的兴致立即飞腾。清朗的排箫声响起，清风随之而生；柔美的歌声缭绕不散，连白云也被阻住了。',
  },
};

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

function esc(s) { return String(s || '').replace(/[&<>]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;' })[c]); }

function getPresetText() {
  // 如果是预设按钮填的，返回预设对象（有 baihua）；否则 null
  const ta = $('#text-area');
  const val = ta.value.trim();
  for (const key of Object.keys(PRESETS)) {
    if (val === PRESETS[key].simp) return PRESETS[key];
  }
  return null;
}

function render() {
  const text = $('#text-area').value.trim();
  if (!text) {
    $('#tokens').innerHTML = '<span class="hint">请输入文言文，或点上方示例按钮</span>';
    $('#stats').textContent = '—';
    $('#parallel').classList.add('hidden');
    return;
  }

  const opts = {
    useParticle: $('#chk-particle').checked,
    usePattern: $('#chk-pattern').checked,
  };
  const r = Shiwen.analyze(text, opts);
  const isParallel = $('#chk-parallel').checked;
  const preset = getPresetText();

  // --- 三栏对照 ---
  if (isParallel) {
    $('#parallel').classList.remove('hidden');
    const trad = Shiwen.to_trad(text);
    const simp = Shiwen.to_simp(text);
    const baihua = preset ? preset.baihua : '（点击上方预设故事可查看内置白话译文，自定义文本请手动输入译文）';
    $('#p-trad').innerHTML = `<p>${esc(trad).replace(/\n/g,'</p><p>')}</p>`;
    $('#p-simp').innerHTML = `<p>${esc(simp).replace(/\n/g,'</p><p>')}</p>`;
    $('#p-baihua').innerHTML = `<p class="baihua-text">${esc(baihua).replace(/\n/g,'</p><p>')}</p>`;
  } else {
    $('#parallel').classList.add('hidden');
  }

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
    html += `<span class="gloss-tok gloss-${esc(t.pos)}" title="${tip}">
      ${esc(t.w)}${extra}
      <span class="gloss-tag">${esc(t.en)}</span>
    </span>`;
  }
  $('#tokens').innerHTML = html;

  // --- 统计 ---
  $('#stats').innerHTML = `共 <b>${r.tokenCount}</b> token / <b>${r.tokens.filter(t=>t.pos!=='x').length}</b> 有效词 · 虚词带义项 <b>${r.particleCount}</b> · 句式命中 <b>${r.patterns.length}</b>${isParallel ? ' · 三栏对照开启' : ''}`;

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
  ['chk-particle','chk-pattern','chk-parallel'].forEach(id => $(`#${id}`).addEventListener('change', render));
  $$('.presets button').forEach(b => b.addEventListener('click', () => {
    const p = PRESETS[b.dataset.preset];
    $('#text-area').value = p ? p.simp : '';
    render();
  }));
  render();
});
