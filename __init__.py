# -*- coding: utf-8 -*-
"""
shiwen — Python 文言文处理库（Zero-Compile, 纯 Python）
==========================================================

专为文言文（先秦至晚清）设计的轻量级分词 / 词性标注 / 虚词功能义项 / 特殊句式检测库。

相比 jieba 自带的现代汉语模型，shiwen 内置：
- 6 条 jieba 系统性误分自动修正规则（nr 含动词拆分、官名重分类、动词/介词起头拆分、形容词尾拆分、名词尾重分类、四字成语识别）
- 18 个文言高频虚词、50+ 义项的功能判定（之/其/而/以/于/焉/乃/者/也/矣/乎/哉/为/与/则/且/若/所）
- 6 类特殊句式正则检测（判断句 / 被动句 / 宾语前置 / 定语后置 / 状语后置 / 省略句）
- 繁简转换（opencc t2s / s2t）
- POS → 双语标签映射（每个 token 带英文标签 + 中文词性名）
- AI 精校覆盖钩子（支持 override 字典重写分词 / 词性 / 虚词功能）

依赖：jieba>=0.42.1, opencc-python-reimplemented>=1.0.7   （均纯 Python，pip install 无编译）

用法示例：
    import shiwen

    # 基础分析（分词 + 词性 + 虚词功能义项 + 特殊句式）
    result = shiwen.analyze('陈仲举言为士则，行为世范。')
    print(result['tokens'])   # 每个 token 含 {w, pos, en, zh, func?, ref?, def?}
    print(result['patterns']) # 特殊句式列表

    # 简繁转换
    simp = shiwen.to_simp('陳仲舉言為士則')
    trad = shiwen.to_trad('陈仲举言为士则')

    # AI 精校覆盖
    tokens = shiwen.analyze('管宁华歆共园中锄菜', overrides={
        'rewrite': [
            ['管宁', 'nr'], ['华歆', 'nr'], ['共', 'd'],
            ['园中', 's'], ['锄菜', 'v']
        ]
    })

    # 纯分词（最简 API）
    tokens = shiwen.segment('吾日三省吾身')

    # 词性标签查表
    en, zh = shiwen.pos_label('nr')   # ('person', '人名')
"""

from .core import (
    analyze, segment, pos_label, to_simp, to_trad,
    detect_patterns, fix_jieba_tokens, apply_overrides,
    POS_MAP, GUAN_MING, IDIOM_4CHAR, VERBS_AFTER_PERSON,
)

__version__ = '0.1.0'
__all__ = [
    'analyze', 'segment', 'pos_label', 'to_simp', 'to_trad',
    'detect_patterns', 'fix_jieba_tokens', 'apply_overrides',
    'POS_MAP', 'GUAN_MING', 'IDIOM_4CHAR', 'VERBS_AFTER_PERSON',
]
