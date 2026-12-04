# -*- coding: utf-8 -*-
"""
诡秘之主 - 配置中心
作者: 小泡泡 🐱
"""

# 端口配置
PORT = 5000

# 文件路径配置
import os
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

#  Paths
DATA_FILE = os.path.join(BASE_DIR, 'data', 'sequences.json')
TEMPLATES_DIR = os.path.join(BASE_DIR, 'templates')

# 服务配置
HOST = '0.0.0.0'
DEBUG = True

# UI 配置
THEME_COLORS = {
    'primary': '#4facfe',
    'secondary': '#00f2fe',
    'background': '#1a1a2e',
    'text': '#e8e8e8',
    'accent': '#64ffda'
}