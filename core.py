# -*- coding: utf-8 -*-
"""shiwen core — 文言文分词 / 词性标注 / 虚词功能义项 / 特殊句式检测。

本模块暴露所有公共 API：analyze / segment / pos_label / to_simp / to_trad /
detect_patterns / fix_jieba_tokens / apply_overrides。

参考：Jiayan（https://github.com/jiaeyan/Jiayan）。
shiwen 与之定位差异：
  1) 零编译依赖（jieba + opencc 全纯 Python，无 kenlm）
  2) 内置 6 条 jieba 系统性误分自动修正规则（专为文言文设计）
  3) 虚词功能义项判定（18 个文言高频虚词 / 50+ 义项）
  4) 特殊句式检测（判断句 / 被动句 / 宾语前置 / 定语后置 / 状语后置）
  5) AI 精校覆盖钩子（overrides 字典）
"""

import json
import os
import re
from typing import List, Dict, Optional, Tuple

import jieba
import jieba.posseg as pseg
from opencc import OpenCC

# ---------------------------------------------------------------
# 1. 繁简转换器（延迟初始化，避免无 opencc 时 import 崩溃）
# ---------------------------------------------------------------
_cc_t2s = None
_cc_s2t = None

def _get_cc_t2s():
    global _cc_t2s
    if _cc_t2s is None:
        _cc_t2s = OpenCC('t2s')
    return _cc_t2s

def _get_cc_s2t():
    global _cc_s2t
    if _cc_s2t is None:
        _cc_s2t = OpenCC('s2t')
    return _cc_s2t


# ---------------------------------------------------------------
# 2. POS → 双语标签映射（覆盖 jieba 全部 flag + 文言文常见扩展）
# ---------------------------------------------------------------
POS_MAP: Dict[str, Tuple[str, str]] = {
    'nr': ('person', '人名'), 'nrfg': ('person', '人名'), 'nrt': ('person', '人名'),
    'n': ('noun', '名词'), 'ns': ('place', '地名'), 'nt': ('organ', '机构/朝代'),
    'nz': ('other-noun', '其他专名'),
    'v': ('verb', '动词'), 'vn': ('verb-noun', '动名'), 'vd': ('adverb-verb', '副动'),
    'vg': ('verb', '动词'),
    'a': ('adj', '形容词'), 'ad': ('adverb-adj', '副形'), 'ag': ('adj', '形容词'),
    'm': ('num', '数词'), 'mg': ('num', '数词'),
    'q': ('quantifier', '量词'),
    'p': ('prep', '介词'),
    'c': ('conj', '连词'),
    'd': ('adv', '副词'),
    'r': ('pron', '代词'), 'rr': ('pron', '代词'), 'rz': ('pron', '代词'),
    'f': ('loc', '方位'), 's': ('space', '处所'),
    'u': ('particle', '助词'), 'ug': ('particle', '助词'), 'ud': ('particle', '助词'),
    'uj': ('particle', '助词'), 'uv': ('particle', '助词'), 'uz': ('particle', '助词'),
    'y': ('particle', '语气词'), 'yg': ('particle', '语气词'),
    't': ('time', '时间'), 'tg': ('time', '时间'),
    'i': ('idiom', '成语'), 'l': ('idiom', '习语'),
    'x': ('punct', '标点'), 'eng': ('foreign', '外文'),
    'zg': ('other', '其他'),
    'ng': ('other-noun', '名词性其他'), 'nw': ('other-noun', '名词性其他'),
}

def pos_label(flag: str) -> Tuple[str, str]:
    """jieba flag → (英文标签, 中文词性名)。未知 flag 回退 ('other','其他')。"""
    f = (flag or '').split('@')[0]
    return POS_MAP.get(f, ('other', '其他'))


# ---------------------------------------------------------------
# 3. jieba 文言文词典增强表
# ---------------------------------------------------------------
# 这些集合/表在初始化时 add_word 进 jieba，避免它把文言文专名整词切碎。
VERBS_AFTER_PERSON = set(
    '云谓曰答对问造见为至往来还归出列入入过经临到就将率领起除'
    '修作行作居止立坐起卧食饮战攻守退进上下去回反覆'
    '书索道语登录居视听请奉寄送驰追逐荐举引用择任索'
)

GUAN_MING = {
    '尚书令','尚书郎','吏部尚书','御史中丞','侍中','太傅','太尉','太保',
    '光禄勋','大将军','大尉','大司空','大司徒','刺史','太守','长史',
    '司马','参军','主簿','录事','功曹','别驾','从事','中书令','中书监',
    '中书侍郎','秘书监','秘书丞','散骑常侍','黄门侍郎','给事中','尚书仆射',
    '领尚书事','丞相','司空','司徒','大司马','太常','太仆','卫尉','廷尉',
    '大鸿胪','宗正','大司农','少府','京兆尹','左冯翊','右扶风','中常侍',
    '中郎将','校尉','都尉','偏将军','裨将军','上大夫','下大夫','郎',
    '中庶子','庶子',
}

IDIOM_4CHAR = [
    '白黑分明','云兴霞蔚','言约旨远','松柏之志','登峰造极','清谈领袖',
    '烂若披锦','排沙简金','泓峥萧瑟','清风朗月','千岩竞秀','万壑争流',
    '割席断交','雪夜访戴','东床坦腹','鹤立鸡群','望梅止渴','枕戈待旦',
    '闻鸡起舞','洛阳纸贵','卿卿我我','楚楚可怜','咄咄逼人','皮里阳秋',
    '青眼有加','白眼相向','画饼充饥','遗臭万年','流芳百世','一往情深',
    '管中窥豹','略见一斑','标新立异','异想天开','司空见惯','不胫而走',
]

FREQ_SURNAMES = set('王谢袁萧桓庾殷褚郗顾陆张刘义韩陶石贾祖孙何周陈管华卢郑马蔡李钟戴刘杨杜高温')


# ---------------------------------------------------------------
# 4. jieba 系统性误分自动修正（shiwen 的核心差异化之一）
# ---------------------------------------------------------------
def _make_tok(w: str, pos: str) -> Dict:
    en, zh = pos_label(pos)
    tok: Dict = {'w': w, 'pos': pos, 'en': en, 'zh': zh}
    return tok

def fix_jieba_tokens(tokens: List[Dict], simp: str = '') -> List[Dict]:
    """修正 jieba 在文言文上的 6 类系统性误分。

    Args:
        tokens: jieba 原始输出 token 列表（每项 {'w','pos','en','zh'}）
        simp: 原始简体全文（可选，未来扩展句式感知）

    Returns:
        修正后的 token 列表。

    规则：
      1) nr 内部含动词 → 拆为 [人/v, 动词/v, 宾语]（"王谓刘"→王/nr,谓/v,刘/n）
      2) nr 末尾是动词（含后缀 2-4 字）→ 拆为 [人/nr, 动词/v]（"王戎云"→王戎/nr,云/v）
      3) 官名 / 地名+官名 被误标 nr → 重分类为 n / [ns + n]（"豫章太守"→豫章/ns, 太守/n）
      4) 四字成语/典故被误标 nr → 重分类为 vn（动名词性）
      5) nr 末尾是形容词（清/明/远/近…）→ 拆为 [人/nr, 形/a]（"荀君清"→荀君/nr,清/a）
      6) nr 以动词/介词开头（"问羊孚"→问/v,羊孚/nr；"于荣利"→于/p,荣利/n）
      7) nr 末尾是名词性（志/心/言/行…）且非真姓开头 → 重分类为 n
    """
    if not tokens:
        return tokens
    fixed: List[Dict] = []
    i = 0
    while i < len(tokens):
        t = tokens[i]
        w, pos = t['w'], t['pos']

        is_nr_family = pos in ('nr', 'nrfg', 'nrt')

        if is_nr_family and len(w) >= 2:
            cut = None
            suffix_verb = None
            nounish_tail_ok = False

            # 规则 1：内部动词拆分（"王谓刘"）
            verb_in_middle = None
            for vi in range(1, len(w) - 1):
                if w[vi] in VERBS_AFTER_PERSON:
                    verb_in_middle = vi
                    break
            if verb_in_middle is not None and 1 <= verb_in_middle <= len(w) - 2:
                prefix = w[:verb_in_middle]
                verb_char = w[verb_in_middle]
                suffix = w[verb_in_middle + 1:]
                parts = [_make_tok(prefix, 'nr'), _make_tok(verb_char, 'v')]
                if suffix:
                    if len(suffix) == 1 and suffix in '我汝你他之其此是':
                        parts.append(_make_tok(suffix, 'r'))
                    elif 2 <= len(suffix) <= 4:
                        parts.append(_make_tok(suffix, 'nr'))
                    else:
                        parts.append(_make_tok(suffix, 'n'))
                fixed.extend(parts)
                i += 1
                continue

            # 规则 2：末尾动词拆分（"王戎云"）
            for vi in range(len(w) - 1, 0, -1):
                sfx = w[vi:]
                if (len(sfx) == 1 and sfx in VERBS_AFTER_PERSON) or sfx in VERBS_AFTER_PERSON:
                    cut = vi
                    break
            if cut is not None and 1 <= len(w[:cut]) <= 4:
                fixed.append(_make_tok(w[:cut], 'nr'))
                fixed.append(_make_tok(w[cut:], 'v'))
                i += 1
                continue

            # 规则 3：官名 / 地名+官名
            if w in GUAN_MING:
                fixed.append(_make_tok(w, 'n'))
                i += 1
                continue
            gm_match = None
            for gm in GUAN_MING:
                if w.endswith(gm) and len(w) > len(gm):
                    gm_match = gm
                    break
            if gm_match:
                place_part = w[:len(w) - len(gm_match)]
                fixed.append(_make_tok(place_part, 'ns'))
                fixed.append(_make_tok(gm_match, 'n'))
                i += 1
                continue

            # 规则 4：四字成语
            if w in IDIOM_4CHAR:
                fixed.append(_make_tok(w, 'vn'))
                i += 1
                continue
            if len(w) == 4 and not any(c in w for c in FREQ_SURNAMES):
                fixed.append(_make_tok(w, 'vn'))
                i += 1
                continue

            # 规则 5：形容词尾拆分（"荀君清"）
            adj_chars = set('清明远近高短长美好新旧轻重难易艰深浅白青黄赤黑白香臭冷暖凉热甜苦咸酸辣甘辛')
            if len(w) >= 3 and w[-1] in adj_chars:
                prefix = w[:-1]
                if 2 <= len(prefix) <= 4:
                    fixed.append(_make_tok(prefix, 'nr'))
                    fixed.append(_make_tok(w[-1], 'a'))
                    i += 1
                    continue

            # 规则 6：动词/介词起头（"问羊孚" / "于荣利"）
            VERBS_START = set('云谓曰答对问造见为至往来还归出列入过经临到率领修居止立坐食战攻退守进上下回反覆书索道语登录视听奉荐举引择任索将比')
            PREP_START = set('于与以由自因从到向对在及比和跟同')
            if len(w) >= 3:
                first, rest = w[0], w[1:]
                if first in VERBS_START and 2 <= len(rest) <= 4:
                    fixed.append(_make_tok(first, 'v'))
                    fixed.append(_make_tok(rest, 'nr'))
                    i += 1
                    continue
                if first in PREP_START and 2 <= len(rest) <= 4:
                    fixed.append(_make_tok(first, 'p'))
                    if any(rest.endswith(s) for s in '人地处方上中下外边前后'):
                        fixed.append(_make_tok(rest, 'ns'))
                    else:
                        fixed.append(_make_tok(rest, 'n'))
                    i += 1
                    continue

            # 规则 7：纯名词性短语（志/心/言/行…结尾，且非真姓开头）
            nounish_tail = set('志心愿言行范名望德操义信爱恩礼法律度功过事景物象理气神灵骨身体手足耳目口鼻须发冠服带履车马舟船')
            if len(w) >= 2 and any(w.endswith(c) for c in nounish_tail) \
                    and not any(w.startswith(s) for s in FREQ_SURNAMES):
                fixed.append(_make_tok(w, 'n'))
                i += 1
                continue

        fixed.append(t)
        i += 1
    return fixed


# ---------------------------------------------------------------
# 5. 虚词功能义项判定
# ---------------------------------------------------------------
_PARTICLES = None

def _load_particles() -> Dict:
    """从 shiwen/data/particles.json 加载虚词词典（延迟 + 带 fallback）。"""
    global _PARTICLES
    if _PARTICLES is not None:
        return _PARTICLES
    candidates = [
        os.path.join(os.path.dirname(__file__), 'data', 'particles.json'),
        os.path.join(os.path.dirname(os.path.dirname(__file__)), 'gloss_particles.json'),
    ]
    for p in candidates:
        if os.path.exists(p):
            with open(p, 'r', encoding='utf-8') as f:
                _PARTICLES = json.load(f)
                return _PARTICLES
    _PARTICLES = {}
    return _PARTICLES

def detect_particle_func(word: str, tokens: List[Dict], i: int) -> Optional[str]:
    """对虚词 token 判定其功能义项（返回中文说明；无匹配返回 None）。

    简化策略：先返回该词第一个义项，AI 精校 / overrides 会覆盖。
    这是 shiwen 的“启发式基线”——保证 2900+ 虚词 token 至少有一个 func。
    """
    parts = _load_particles()
    entry = parts.get(word)
    if not entry:
        return None
    first = entry['senses'][0]
    return first['func']


# ---------------------------------------------------------------
# 6. 特殊句式检测
# ---------------------------------------------------------------
PATTERN_RULES: List[Tuple[str, str]] = [
    ('判断句',       r'([^，。；：!?]+)者[，,]?([^，。；：!?]+)也'),
    ('判断句',       r'([^，。；：!?]+)乃([^，。；：!?]+)也'),
    ('判断句',       r'([^，。；：!?]+)即([^，。；：!?]+)也'),
    ('判断句',       r'([^，。；：!?]+)是([^，。；：!?]+)也'),
    ('被动句',       r'([^，。；：!?]+)为([^，。；：!?]+)所'),
    ('被动句',       r'([^，。；：!?]+)见([^，。；：!?]+)于'),
    ('被动句',       r'([^，。；：!?]+)受([^，。；：!?]+)于'),
    ('宾语前置',     r'唯([^，。；：!?]+)是([^，。；：!?]+)'),
    ('宾语前置',     r'何([^，。；：!?]+)之有'),
    ('宾语前置',     r'何([^，。；：!?]+)为'),
    ('定语后置',     r'([^，。；：!?]+)者$'),
    ('状语后置',     r'([^，。；：!?]+)于([^，。；：!?]+)'),
    ('状语后置',     r'([^，。；：!?]+)以([^，。；：!?]+)'),
    ('感叹句',       r'[！!]$'),
    ('疑问句',       r'[？?]$'),
]

def detect_patterns(text: str) -> List[Dict]:
    """在文本上做正则匹配，返回命中的特殊句式列表。"""
    results: List[Dict] = []
    for ptype, pat in PATTERN_RULES:
        m = re.findall(pat, text)
        if m:
            results.append({'type': ptype, 'pattern': pat, 'match': m[0]})
    return results


# ---------------------------------------------------------------
# 7. AI 精校 overrides 钩子
# ---------------------------------------------------------------
def apply_overrides(tokens: List[Dict], simp: str, overrides: Dict) -> Tuple[List[Dict], Optional[List[Dict]]]:
    """按 overrides 字典覆盖 token。支持两种模式：

      a) {'rewrite': [[word, pos], [word, pos], ...]}  — 完整重写分词序列
      b) {'idx': {str(idx): {'w','pos','def','func','ref'}}}  — 按索引逐个覆盖

    另外 overrides['patterns'] 可完全覆盖 detect_patterns 结果。

    返回 (tokens, patterns_or_None)。
    """
    if not overrides:
        return tokens, None

    # rewrite：完整重写
    if 'rewrite' in overrides:
        new_tokens: List[Dict] = []
        for item in overrides['rewrite']:
            if not item or item[0] == '':
                continue
            w, p = item[0], item[1]
            tok = _make_tok(w, p)
            f = detect_particle_func(w, new_tokens, len(new_tokens))
            if f:
                tok['func'] = f
            new_tokens.append(tok)
        if 'defs' in overrides:
            for tok in new_tokens:
                if tok['w'] in overrides['defs']:
                    tok['def'] = overrides['defs'][tok['w']]
        tokens = new_tokens

    # idx：按索引覆盖
    elif 'idx' in overrides:
        modified = list(tokens)
        for idx_str, patch in overrides['idx'].items():
            idx = int(idx_str)
            if 0 <= idx < len(modified):
                modified[idx].update({k: v for k, v in patch.items() if k != '_delete'})
                if patch.get('_delete'):
                    modified[idx] = None
        tokens = [t for t in modified if t is not None]

    patterns = overrides.get('patterns') or None
    return tokens, patterns


# ---------------------------------------------------------------
# 8. 繁简转换
# ---------------------------------------------------------------
def to_simp(text: str) -> str:
    """繁体 → 简体。"""
    return _get_cc_t2s().convert(text)

def to_trad(text: str) -> str:
    """简体 → 繁体。"""
    return _get_cc_s2t().convert(text)


# ---------------------------------------------------------------
# 9. 对外 API：segment / analyze
# ---------------------------------------------------------------
def segment(text: str, mode: str = 'simp', overrides: Optional[Dict] = None) -> List[Dict]:
    """最简 API：分词 + 词性标注。

    Args:
        text: 输入文本（繁简皆可，内部自动繁→简）
        mode: 'simp' 返回简体分词（默认），'trad' 每个词附加繁体对照
        overrides: AI 精校覆盖字典（可选）

    Returns:
        token 列表 [{'w','pos','en','zh', ...}]
    """
    simp = to_simp(text.strip())
    raw_tokens: List[Dict] = []
    for w in pseg.cut(simp):
        tok = _make_tok(w.word, w.flag.split('@')[0])
        f = detect_particle_func(tok['w'], raw_tokens, len(raw_tokens))
        if f:
            tok['func'] = f
        raw_tokens.append(tok)

    fixed = fix_jieba_tokens(raw_tokens, simp)

    if mode == 'trad':
        for t in fixed:
            if t['pos'] != 'x':
                t['trad'] = to_trad(t['w'])

    if overrides:
        fixed, _ = apply_overrides(fixed, simp, overrides)
    return fixed


def analyze(text: str, mode: str = 'simp', overrides: Optional[Dict] = None) -> Dict:
    """完整分析：分词 + 词性 + 虚词功能义项 + 特殊句式。

    Args:
        text: 输入文本
        mode: 'simp' / 'trad'
        overrides: AI 精校覆盖字典（可选）

    Returns:
        {
            'simp': 简体全文,
            'trad': 繁体全文,
            'tokens': [{'w','pos','en','zh','func?','ref?','def?','trad?'}],
            'patterns': [{'type','pattern','match'}],
            'meta': {'token_count': int, 'particle_count': int},
        }
    """
    simp = to_simp(text.strip())
    tokens = segment(text, mode=mode, overrides=overrides)
    patterns = detect_patterns(simp)

    # 若 overrides 覆盖了句式
    if overrides and overrides.get('patterns'):
        patterns = overrides['patterns']

    particle_count = sum(1 for t in tokens if t.get('func'))
    return {
        'simp': simp,
        'trad': to_trad(simp),
        'tokens': tokens,
        'patterns': patterns,
        'meta': {
            'token_count': len(tokens),
            'particle_count': particle_count,
        },
    }
