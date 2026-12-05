# -*- coding: utf-8 -*-
"""CLI entry for shiwen: python -m shiwen."""
import argparse
import sys
from .core import analyze, to_simp, to_trad

def main():
    ap = argparse.ArgumentParser(prog='shiwen', description='文言文分析 CLI')
    ap.add_argument('text', nargs='?', help='待分析文本')
    ap.add_argument('--file', '-f', help='从文件读取')
    ap.add_argument('--mode', choices=['simp','trad'], default='simp', help='输出模式')
    ap.add_argument('--no-patterns', action='store_true', help='不检测句式')
    args = ap.parse_args()

    if args.file:
        with open(args.file, 'r', encoding='utf-8') as f:
            text = f.read()
    elif args.text:
        text = args.text
    else:
        ap.print_help(); return

    result = analyze(text, mode=args.mode)
    print(f'【原文】{result["simp"][:60]}...' if len(result['simp']) > 60 else f'【原文】{result["simp"]}')
    print(f'【分词+词性】({result["meta"]["token_count"]} token, {result["meta"]["particle_count"]} 虚词带义项)')
    for t in result['tokens']:
        extra = f'  func={t.get("func")}' if t.get('func') else ''
        print(f'  {t["w"]:6s}  [{t["pos"]:3s}] {t["en"]:15s} ({t["zh"]}){extra}')
    if result['patterns']:
        print('【特殊句式】')
        for p in result['patterns']:
            print(f'  {p["type"]}: {p["match"]}')

if __name__ == '__main__':
    main()
