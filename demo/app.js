// shiwen demo UI 逻辑 — 文言批注 + 繁·简·白 三栏对照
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
  const ta = $('#text-area');
  const val = ta.value.trim();
  for (const key of Object.keys(PRESETS)) {
    if (val === PRESETS[key].simp) return PRESETS[key];
  }
  return null;
}

// 渲染带词性标注的 token 串
function renderAnnotated(tokens, form) {
  let html = '';
  for (const t of tokens) {
    const display = form === 'trad' ? t.trad : (form === 'simp' ? t.simp : t.w);
    const isPunct = t.pos === 'x';
    if (isPunct) { html += `<span class="gloss-tok gloss-x">${esc(display)}</span>`; continue; }

    // 检查是否需要加注释图标
    const wordKey = t.w; // 用分词形式查
    const hasNoteIcon = Shiwen.NOTE_WORDS.has(wordKey) || Shiwen.NOTE_ENTRIES.has(wordKey);
    const hasGlossCard = Shiwen.NOTE_ENTRIES.has(wordKey); // 能弹出深层讲解卡

    let tip = `${esc(display)}\n【词性】${esc(t.zh)} (${esc(t.en)})`;
    let extra = '';
    if (t.func) {
      tip += `\n【功能义项】${esc(t.func)}`;
      const badge = t.func.split('·')[0];
      extra = `<span class="gloss-func-badge">${esc(badge)}</span>`;
    }
    // 注释图标
    let iconHtml = '';
    if (hasGlossCard) {
      iconHtml = `<button class="note-icon" data-note="${esc(wordKey)}" title="点击查看完整讲解">ⓘ</button>`;
    } else if (hasNoteIcon) {
      // 虚词但没有单独卡，标记一下
      iconHtml = `<span class="note-icon-dim" title="悬停看功能义项">ⓘ</span>`;
    }

    html += `<span class="gloss-tok gloss-${esc(t.pos)}${hasGlossCard?' has-gloss':''}" title="${tip}">
      ${esc(display)}${extra}${iconHtml}
      <span class="gloss-tag">${esc(t.en)}</span>
    </span>`;
  }
  return html;
}

// 白话栏：每句先放白话译文，下面列出本句虚词的白话译义提示
function renderBaihuaAnnotated(text, tokens) {
  // 把文本按标点分句，再按分句过滤出该句的虚词
  const sentences = text.split(/(?<=[，。；！？、])/u).filter(s => s.trim());
  const lines = [];
  let tokenIdx = 0;

  for (const sent of sentences) {
    // 找这个分句对应的 token range
    const sentEnd = sent.trim();
    while (tokenIdx < tokens.length) {
      const t = tokens[tokenIdx];
      if (t.pos === 'x' || sent.includes(t.w) || sent.includes(t.trad) || sent.includes(t.simp)) break;
      tokenIdx++;
    }
    // 收集本句虚词
    const sentEndIdx = tokenIdx; // 粗略
    const partInSent = [];
    // 更精确：遍历 token，只要 token.w 在 sent 里就收集
    for (const t of tokens) {
      if (t.func && (sent.includes(t.w) || sent.includes(t.trad) || sent.includes(t.simp))) {
        partInSent.push(t);
      }
    }

    let line = `<p>${esc(sentEnd)}</p>`;
    if (partInSent.length) {
      line += `<div class="bh-particle-hint">`;
      partInSent.forEach(t => {
        const bh = t.baihua || '（无实义）';
        line += `<span class="bh-ph"><b>${esc(t.trad)}</b><sub>${esc(t.func.split('·')[0])}</sub> → <b class="bh-bai">${esc(bh)}</b></span>`;
      });
      line += `</div>`;
    }
    lines.push(line);
  }
  return lines.join('');
}

function render() {
  const text = $('#text-area').value.trim();
  if (!text) {
    $('#tokens').innerHTML = '<span class="hint">请输入文言文，或点上方示例按钮</span>';
    $('#stats').textContent = '—';
    $('#parallel').classList.add('hidden');
    return;
  }

  const useAnnotation = $('#chk-annotation').checked;
  const usePattern = true;
  const isParallel = $('#chk-parallel').checked;
  const preset = getPresetText();

  const r = Shiwen.analyze(text, { useParticle: useAnnotation, usePattern });

  // --- 三栏对照 ---
  if (isParallel) {
    $('#parallel').classList.remove('hidden');
    if (useAnnotation) {
      // 繁/简 栏：带词性标注 token 串
      $('#p-trad').innerHTML = renderAnnotated(r.tokens, 'trad');
      $('#p-simp').innerHTML = renderAnnotated(r.tokens, 'simp');
    } else {
      // 不带注释：纯文本
      $('#p-trad').innerHTML = `<p>${esc(Shiwen.to_trad(text)).replace(/\n/g,'</p><p>')}</p>`;
      $('#p-simp').innerHTML = `<p>${esc(Shiwen.to_simp(text)).replace(/\n/g,'</p><p>')}</p>`;
    }
    // 白话栏：总是有译文 + 虚词白话译义提示
    const baihua = preset ? preset.baihua : '（点击上方预设故事可查看内置白话译文，自定义文本请手动输入译文）';
    if (useAnnotation && preset) {
      $('#p-baihua').innerHTML = renderBaihuaAnnotated(baihua, r.tokens);
    } else {
      $('#p-baihua').innerHTML = `<p>${esc(baihua).replace(/\n/g,'</p><p>')}</p>`;
    }
  } else {
    $('#parallel').classList.add('hidden');
  }

  // --- 逐词标注（主面板） ---
  if (useAnnotation) {
    $('#tokens').innerHTML = renderAnnotated(r.tokens, 'simp');
  } else {
    $('#tokens').innerHTML = `<p>${esc(text).replace(/\n/g,'</p><p>')}</p>`;
  }

  // --- 统计 ---
  $('#stats').innerHTML = `共 <b>${r.tokenCount}</b> token / <b>${r.tokens.filter(t=>t.pos!=='x').length}</b> 有效词 · 虚词 <b>${r.particleCount}</b> · 句式 <b>${r.patterns.length}</b>`;

  // --- 句式 ---
  const pb = $('#patterns-block');
  if (r.patterns.length) {
    pb.classList.remove('hidden');
    $('#patterns').innerHTML = r.patterns.map(p =>
      `<span class="pat">${esc(p.type)}：<code>${esc(p.match)}</code></span>`
    ).join('');
  } else { pb.classList.add('hidden'); }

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

// 绑定 gloss modal 交互
function showGlossCard(key) {
  const entry = Shiwen.GLOSS_ENTRIES[key];
  if (!entry) return;
  $('#gc-icon').textContent = entry.icon || key;
  $('#gc-title').textContent = entry.title;
  $('#gc-cat').textContent = entry.category;

  // 渲染 levels
  const html = entry.levels.map(l => `
    <div class="gc-level">
      <div class="gc-lv-tag">${esc(l.tag)}</div>
      <div class="gc-lv-body">
        <div class="gc-lv-head">${esc(l.head)}</div>
        <div class="gc-lv-desc">${l.body}</div>
      </div>
    </div>
  `).join('');
  $('#gc-body').innerHTML = html;
  $('#gc-tip').textContent = entry.tip || '';

  $('#gloss-modal').classList.remove('hidden');
}
function hideGlossCard() {
  $('#gloss-modal').classList.add('hidden');
}

// 绑定
document.addEventListener('DOMContentLoaded', () => {
  $('#text-area').addEventListener('input', render);
  $('#btn-analyze').addEventListener('click', render);
  ['chk-annotation','chk-parallel'].forEach(id => $(`#${id}`).addEventListener('change', render));
  $$('.presets button').forEach(b => b.addEventListener('click', () => {
    const p = PRESETS[b.dataset.preset];
    $('#text-area').value = p ? p.simp : '';
    render();
  }));

  // gloss modal 交互
  $(document).addEventListener('click', (e) => {
    if (e.target.classList.contains('note-icon')) {
      e.stopPropagation();
      showGlossCard(e.target.dataset.note);
    }
    if (e.target === $('#gc-close') || e.target.classList.contains('gloss-modal')) {
      hideGlossCard();
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideGlossCard(); });

  render();
});
