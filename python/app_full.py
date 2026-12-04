# -*- coding: utf-8 -*-
import io, sys, json
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
from flask import Flask, render_template_string
app = Flask(__name__)

with open('data_paths.json', 'r', encoding='utf-8') as f:
    DATA = json.load(f)

HTML = '''<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>诡秘之主 - 序列途径大全</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Microsoft YaHei','PingFang SC',sans-serif;background:linear-gradient(135deg,#1a1a2e,#16213e,#0f3460);min-height:100vh;color:#e8e8e8}
.container{max-width:1200px;margin:0 auto;padding:20px}
header{text-align:center;padding:40px 0;background:linear-gradient(180deg,rgba(79,172,254,0.1),transparent);border-bottom:1px solid rgba(79,172,254,0.3);margin-bottom:30px}
h1{font-size:3em;background:linear-gradient(90deg,#4facfe,#00f2fe);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;margin-bottom:10px}
.subtitle{font-size:1.2em;color:#8892b0;margin-bottom:20px}
.author{font-size:0.9em;color:#64ffda}
.nav-section{margin-bottom:30px}
.nav-title{color:#4facfe;font-size:1.3em;margin-bottom:15px}
.nav-tabs{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-bottom:20px}
.nav-tab{padding:10px 20px;background:rgba(255,255,255,0.05);border:1px solid rgba(79,172,254,0.3);border-radius:25px;cursor:pointer;transition:all 0.3s ease;text-decoration:none;color:#e8e8e8}
.nav-tab:hover,.nav-tab.active{background:linear-gradient(90deg,#4facfe,#00f2fe);color:#1a1a2e;transform:translateY(-2px);box-shadow:0 5px 20px rgba(79,172,254,0.4)}
.background-section{background:rgba(255,255,255,0.03);border:1px solid rgba(79,172,254,0.2);border-radius:20px;padding:30px;margin-bottom:30px;backdrop-filter:blur(10px)}
.bg-title{color:#4facfe;font-size:1.8em;margin-bottom:20px;border-bottom:1px solid rgba(79,172,254,0.3);padding-bottom:10px}
.bg-content{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px}
.bg-item{background:rgba(0,0,0,0.2);padding:20px;border-radius:15px;border-left:3px solid #4facfe}
.bg-item h3{color:#64ffda;margin-bottom:10px;font-size:1.1em}
.path-card{background:rgba(255,255,255,0.03);border:1px solid rgba(79,172,254,0.2);border-radius:20px;padding:30px;margin-bottom:30px;backdrop-filter:blur(10px);animation:fadeIn 0.5s ease}
@keyframes fadeIn{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
.path-header{display:flex;align-items:center;gap:20px;margin-bottom:25px;padding-bottom:20px;border-bottom:1px solid rgba(79,172,254,0.2)}
.path-icon{width:80px;height:80px;background:linear-gradient(135deg,#4facfe,#00f2fe);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:2.5em;flex-shrink:0}
.path-title h2{font-size:2em;color:#4facfe;margin-bottom:5px}
.path-title .english{font-size:1em;color:#8892b0;font-style:italic}
.info-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:15px;margin-bottom:25px}
.info-item{background:rgba(0,0,0,0.2);padding:12px 15px;border-radius:10px;border-left:3px solid #4facfe}
.info-item .label{font-size:0.85em;color:#8892b0;margin-bottom:5px}
.info-item .value{font-size:1em;color:#e8e8e8}
.sequence-flow{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:25px 0}
.sequence-item{padding:10px 15px;background:rgba(79,172,254,0.1);border:1px solid rgba(79,172,254,0.3);border-radius:8px;text-align:center;min-width:80px;transition:all 0.3s ease}
.sequence-item:hover{background:rgba(79,172,254,0.2);transform:scale(1.05)}
.sequence-item.highlight{background:linear-gradient(135deg,#4facfe,#00f2fe);color:#1a1a2e;font-weight:bold}
.sequence-num{font-size:0.75em;color:#64ffda}
.sequence-item.highlight .sequence-num{color:#1a1a2e}
.sequence-name{font-size:0.95em;font-weight:bold}
.feature-box{background:rgba(100,255,218,0.05);border:1px solid rgba(100,255,218,0.3);border-radius:10px;padding:15px;margin-top:20px}
.feature-box h4{color:#64ffda;margin-bottom:10px}
footer{text-align:center;padding:30px;color:#8892b0;border-top:1px solid rgba(79,172,254,0.2);margin-top:50px}
.back-to-top{position:fixed;bottom:30px;right:30px;width:50px;height:50px;background:linear-gradient(135deg,#4facfe,#00f2fe);border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 5px 20px rgba(79,172,254,0.4);transition:all 0.3s ease;text-decoration:none;font-size:1.5em;color:#1a1a2e}
.back-to-top:hover{transform:translateY(-3px)}
@media(max-width:768px){h1{font-size:2em}.path-header{flex-direction:column;text-align:center}.sequence-item{min-width:60px;padding:8px 10px}}
</style></head>
<body>
<div class="container">
<header><h1>🔮 诡秘之主</h1><p class="subtitle">Lord of the Mysteries - 序列途径大全</p><p class="author">by 小泡泡 🐱</p></header>
<nav class="nav-section"><h3 class="nav-title">📚 导航</h3><div class="nav-tabs">
<a href="#background" class="nav-tab">📖 世界背景</a>
{% for p in paths %}<a href="#path-{{loop.index}}" class="nav-tab">{{p.名称}}</a>{% endfor %}
</div></nav>
<section class="background-section" id="background"><h2 class="bg-title">📖 世界背景</h2><div class="bg-content">
<div class="bg-item"><h3>🌍 世界观</h3><p>{{background.世界观}}</p></div>
<div class="bg-item"><h3>📜 历史背景</h3><p>{{background.历史背景}}</p></div>
<div class="bg-item"><h3>🧪 魔药体系</h3><p>{{background.魔药体系}}</p></div>
<div class="bg-item"><h3>👥 重要组织</h3><p>{{background.重要组织}}</p></div>
</div></section>
<main>{% for p in paths %}
<div class="path-card" id="path-{{loop.index}}">
<div class="path-header"><div class="path-icon">✦</div><div class="path-title"><h2>{{p.名称}}</h2><span class="english">{{p.英文}} · {{p.别名}}</span></div></div>
<div class="info-grid"><div class="info-item"><div class="label">象征物</div><div class="value">{{p.象征物}}</div></div>
<div class="info-item"><div class="label">特点</div><div class="value">{{p.特点}}</div></div>
{% if p.相关人物 %}<div class="info-item"><div class="label">相关人物</div><div class="value">{{p.相关人物}}</div></div>{% endif %}
</div>
<h3 style="color:#4facfe;margin:20px 0 15px;">序列递进 (序列9 → 序列0)</h3>
<div class="sequence-flow">{% for s in p.序列 %}{% if loop.index==10 %}<div class="sequence-item highlight">{% else %}<div class="sequence-item">{% endif %}
<div class="sequence-num">序列{{10-loop.index}}</div><div class="sequence-name">{{s}}</div></div>{% endfor %}
</div></div>{% endfor %}</main>
<footer><p>© 2024 诡秘之主序列大全 | 作者: 小泡泡 🐱</p><p>基于爱潜水的乌贼《诡秘之主》设定</p></footer>
</div><a href="#" class="back-to-top">↑</a></body></html>'''

@app.route('/')
def index():
    return render_template_string(HTML, paths=DATA['途径'], background=DATA['背景设定'])

if __name__ == '__main__':
    print('='*50)
    print('🔮 诡秘之主 - 序列途径大全')
    print('='*50)
    print('🚀 服务已启动!')
    print('🌐 访问地址: http://127.0.0.1:5000')
    print('='*50)
    app.run(debug=True, host='0.0.0.0', port=5000)