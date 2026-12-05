from setuptools import setup, find_packages

setup(
    name='shiwen',
    version='0.1.0',
    description='零编译依赖的文言文（先秦至晚清）分词 / 词性标注 / 虚词功能义项 / 特殊句式检测库',
    long_description=open('README.md', encoding='utf-8').read(),
    long_description_content_type='text/markdown',
    author='shiwen contributors',
    url='https://github.com/shiwen/shiwen',
    license='Apache-2.0',
    python_requires='>=3.7',
    packages=find_packages(),
    include_package_data=True,
    package_data={
        'shiwen': ['data/*.json'],
    },
    # 依赖由 pyproject.toml 的 dependencies 字段管理，避免双写冲突
    entry_points={
        'console_scripts': [
            'shiwen = shiwen.__main__:main',
        ],
    },
    keywords=['classical-chinese', '文言文', '分词', '词性标注', '虚词', 'jieba', 'nlp'],
    classifiers=[
        'Development Status :: 3 - Alpha',
        'Intended Audience :: Developers',
        'License :: OSI Approved :: Apache Software License',
        'Programming Language :: Python :: 3',
        'Topic :: Text Processing :: Linguistic',
        'Natural Language :: Chinese (Simplified)',
        'Natural Language :: Chinese (Traditional)',
    ],
)
