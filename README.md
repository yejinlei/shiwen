# shiwen · 文言文处理库

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](./LICENSE)
[![Python](https://img.shields.io/badge/python-3.7%2B-brightgreen.svg)](https://pypi.org/project/shiwen/)

**shiwen（诗文）** — 一个**零编译依赖**、专为文言文（先秦至晚清）设计的 Python NLP 工具包。

> 参考 [Jiayan（甲言）](https://github.com/jiaeyan/Jiayan) 的定位，但完全避开 `kenlm` 等需要 C++ 编译器的依赖，改用纯 Python 的 `jieba` + 6 条**文言文专用**的自动纠错规则，再叠加**虚词功能义项**和**特殊句式检测**。pip install 即用。

## 与 Jiayan 的定位差异

| 维度 | Jiayan（甲言） | shiwen（诗文） |
|---|---|---|
| 核心依赖 | kenlm（C++ 编译） | jieba + opencc（纯 Python） |
| 安装 | 需 C++ 编译器，Windows 常挂 | pip install 零编译 |
| 分词模型 | 自训练 KenLM 语言模型 | jieba 现代汉语 + 6 条文言文纠错规则 |
| 虚词 | 无 | 18 个文言高频虚词 / 50+ 义项（功能义项 + 判定规则） |
| 特殊句式 | 无 | 判断句/被动句/宾语前置/定语后置/状语后置（正则） |
| 繁简转换 | 无 | 内置 opencc t2s / s2t |
| AI 精校钩子 | 无 | `overrides` 字典（rewrite / idx / defs / patterns） |

## 安装

```bash
pip install shiwen
```

或从源码安装：

```bash
git clone https://github.com/shiwen/shiwen.git
cd shiwen
pip install -e .
```

## 快速开始

```python
import shiwen

# 1. 最简分词 + 词性
tokens = shiwen.segment('陈仲举言为士则，行为世范。')
for t in tokens:
    print(f"{t['w']:6s}  [{t['pos']:3s}]  {t['en']:15s} ({t['zh']})  func={t.get('func')}")

# 2. 完整分析（分词 + 词性 + 虚词功能义项 + 特殊句式）
result = shiwen.analyze('陈仲举言为士则，行为世范，有澄清天下之志。')
print(result['patterns'])  # [{'type': '判断句', ...}]

# 3. 繁简转换
print(shiwen.to_simp('陳仲舉言為士則'))
print(shiwen.to_trad('陈仲举言为士则'))

# 4. AI 精校覆盖（rewrite 完整重写）
result = shiwen.analyze('管宁华歆共园中锄菜', overrides={
    'rewrite': [
        ['管宁', 'nr'], ['华歆', 'nr'], ['共', 'd'],
        ['园中', 's'], ['锄菜', 'v'], ['，', 'x'],
        ['见', 'v'], ['地', 's'], ['有', 'v'],
    ],
    'defs': {
        '锄菜': '锄地种菜',
        '见': '看见',
    },
    'patterns': [{'type': '连动句', 'note': '锄菜→见→有'}],
})
```

## CLI 用法

```bash
# 直接分析一段文本
python -m shiwen "陈仲举言为士则，行为世范。"

# 从文件读取
python -m shiwen -f 世说新语.txt
```

## POS 双语标签映射

| jieba flag | 英文 | 中文 |
|---|---|---|
| nr | person | 人名 |
| ns | place | 地名 |
| n | noun | 名词 |
| v | verb | 动词 |
| a | adj | 形容词 |
| m | num | 数词 |
| q | quantifier | 量词 |
| p | prep | 介词 |
| c | conj | 连词 |
| d | adv | 副词 |
| r | pron | 代词 |
| f | loc / s space | 方位 / 处所 |
| u | particle | 助词 |
| y | particle | 语气词 |
| i | idiom | 成语 |
| x | punct | 标点 |

## jieba 文言文系统性误分自动修正（shiwen 核心差异化）

jieba 用现代汉语模型切文言文，典型错误有：

| 错误 | 例子 | 修正后 | 规则 |
|---|---|---|---|
| 人名+动词短语被整词当 nr | 王戎云 | 王戎/nr 云/v | 规则 2：末尾动词拆分 |
| 动词+宾语被整词当 nr | 王谓刘 | 王/nr 谓/v 刘/nr | 规则 1：内部动词拆分 |
| 动词/介词起头被整词当 nr | 问羊孚 | 问/v 羊孚/nr | 规则 6：开头动词/介词拆分 |
| 官名被误标 nr | 豫章太守 | 豫章/ns 太守/n | 规则 3：地名+官名拆分 |
| 四字成语被误标 nr | 白黑分明 | 白黑分明/vn | 规则 4：成语表 + 启发式 |
| 形容词尾拆分 | 荀君清 | 荀君/nr 清/a | 规则 5：形容词尾拆分 |

## 虚词功能义项（18 个高频虚词，50+ 义项）

之 / 其 / 而 / 以 / 于 / 焉 / 乃 / 者 / 也 / 矣 / 乎 / 哉 / 为 / 与 / 则 / 且 / 若 / 所

每个义项含：中文功能说明 + 英文标签 + 判定规则关键词。

> 例：「之」有 4 个义项——①结构助词·定语的标志（的）②结构助词·取消句子独立性③代词·指代（人或事）④动词·往、到。

## 特殊句式检测（6 类，正则匹配）

- 判断句：……者……也 / ……乃……也 / ……即……也 / ……是……也
- 被动句：为……所 / 见……于 / 受……于
- 宾语前置：唯……是…… / 何……之有 / 何……为
- 定语后置：……者
- 状语后置：……于…… / ……以……
- 感叹句 / 疑问句：句末标点

## API 完整签名

```python
shiwen.segment(text, mode='simp', overrides=None)  # -> List[Dict]
shiwen.analyze(text, mode='simp', overrides=None)  # -> Dict
shiwen.to_simp(text)                                # -> str
shiwen.to_trad(text)                                # -> str
shiwen.pos_label(flag)                              # -> (en, zh)
shiwen.fix_jieba_tokens(tokens, simp='')            # -> List[Dict]
shiwen.detect_patterns(text)                        # -> List[Dict]
shiwen.apply_overrides(tokens, simp, overrides)     # -> (List[Dict], patterns_or_None)
shiwen.POS_MAP                                      # dict
shiwen.GUAN_MING                                    # set
shiwen.IDIOM_4CHAR                                  # list
shiwen.VERBS_AFTER_PERSON                           # set
shiwen.ParticleDetector                              # 虚词词典访问
shiwen.PatternDetector                               # 句式规则访问
```

## 适用场景

- 文言文学习工具（逐词词性 + 虚词功能义项 + 悬停英文注释）
- NLP 下游预处理（RAG / 实体抽取 / 文本分类）
- 古籍整理（《世说新语》《论语》《孟子》《庄子》《资治通鉴》等）
- 教学辅助（给每则文言文自动生成词性标注练习/答案）

## License

Apache-2.0。

## Acknowledgments

- [Jiayan（甲言）](https://github.com/jiaeyan/Jiayan) — 文言文 NLP 的开山之作，shiwen 定位是它的零编译替代
- [jieba](https://github.com/fxsjy/jieba) — 中文分词
- [opencc](https://github.com/BYVoid/OpenCC) — 繁简转换

欢迎 PR：词典扩充、句式规则、词性映射、CLI 增强、RAG pipeline 示例等。
