# -*- coding: utf-8 -*-
"""
诡秘之主 - 序列途径介绍网页
Lord of the Mysteries
作者: 小泡泡 🐱
"""
import os
import io
import sys

# 修复Windows控制台UTF-8输出
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# 导入数据库
from flask import Flask, render_template_string, send_file, jsonify, request, session, redirect, url_for, flash
from database import db, Pathway, Sequence, Background, User
from functools import wraps
import json
import datetime

app = Flask(__name__)

# 密钥配置：优先读取环境变量，避免把生产密钥写进代码
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY') or 'gmzz_dev_secret_key_change_me'

# 数据库配置
DB_PATH = os.path.join(os.path.dirname(__file__), 'data', 'gmzz.db')
app.config['SQLALCHEMY_DATABASE_URI'] = f'sqlite:///{DB_PATH}'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# 初始化数据库
db.init_app(app)

# 登录装饰器
def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return redirect(url_for('login_page'))
        return f(*args, **kwargs)
    return decorated_function


# ============================================
# 认证路由 - 登录/注册/用户中心
# ============================================

@app.route('/login')
def login_page():
    return '''<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>登录</title>
<style>
body{font-family:Microsoft YaHei;background:linear-gradient(135deg,#1a1a2e,#16213e);min-height:100vh;display:flex;align-items:center;justify-content:center;color:#fff}
.box{background:rgba(255,255,255,0.1);padding:40px;border-radius:20px;width:350px;text-align:center;border:1px solid #4facfe}
h1{color:#4facfe;margin-bottom:30px}
input{width:100%;padding:12px;margin:10px 0;border-radius:8px;border:1px solid #333;background:#0f3460;color:#fff}
.btn{width:100%;padding:12px;background:#4facfe;border:none;border-radius:8px;color:#1a1a2e;font-weight:bold;cursor:pointer}
a{color:#4facfe;text-decoration:none}
</style></head>
<body>
<div class="box"><h1>登录</h1>
<form method="POST" action="/login">
<input type="text" name="username" placeholder="用户名" required>
<input type="password" name="password" placeholder="密码" required>
<button type="submit" class="btn">登录</button>
</form>
<p style="margin-top:20px"><a href="/register">注册账号</a> | <a href="/">返回首页</a></p>
</div></body></html>'''

@app.route('/register')
def register_page():
    return '''<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>注册</title>
<style>
body{font-family:Microsoft YaHei;background:linear-gradient(135deg,#1a1a2e,#16213e);min-height:100vh;display:flex;align-items:center;justify-content:center;color:#fff}
.box{background:rgba(255,255,255,0.1);padding:40px;border-radius:20px;width:350px;text-align:center;border:1px solid #4facfe}
h1{color:#4facfe;margin-bottom:30px}
input{width:100%;padding:12px;margin:10px 0;border-radius:8px;border:1px solid #333;background:#0f3460;color:#fff}
.btn{width:100%;padding:12px;background:#4facfe;border:none;border-radius:8px;color:#1a1a2e;font-weight:bold;cursor:pointer}
a{color:#4facfe;text-decoration:none}
</style></head>
<body>
<div class="box"><h1>注册</h1>
<form method="POST" action="/register">
<input type="text" name="username" placeholder="用户名(至少3字符)" required minlength="3">
<input type="password" name="password" placeholder="密码(至少6字符)" required minlength="6">
<input type="password" name="confirm_password" placeholder="确认密码" required>
<button type="submit" class="btn">注册</button>
</form>
<p style="margin-top:20px"><a href="/login">登录账号</a> | <a href="/">返回首页</a></p>
</div></body></html>'''

@app.route('/login', methods=['POST'])
def login():
    username = request.form.get('username')
    password = request.form.get('password')
    with app.app_context():
        user = User.query.filter_by(username=username).first()
        if user and user.check_password(password):
            session['user_id'] = user.id
            session['username'] = user.username
            session['role'] = user.role
            if user.role == 'admin':
                return redirect(url_for('admin_page'))
            return redirect(url_for('user_page'))
    return '<html><body><script>alert("用户名或密码错误");location.href="/login";</script></body></html>'

@app.route('/register', methods=['POST'])
def register():
    username = request.form.get('username')
    password = request.form.get('password')
    confirm = request.form.get('confirm_password')
    if password != confirm:
        return '<html><body><script>alert("两次密码不一致");location.href="/register";</script></body></html>'
    with app.app_context():
        if User.query.filter_by(username=username).first():
            return '<html><body><script>alert("用户名已存在");location.href="/register";</script></body></html>'
        user = User(username=username, role='user')
        user.set_password(password)
        db.session.add(user)
        db.session.commit()
    return '<html><body><script>alert("注册成功！请登录");location.href="/login";</script></body></html>'

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('index'))

@app.route('/user')
@login_required
def user_page():
    # 管理员跳转后台
    if session.get('role') == 'admin':
        return redirect(url_for('admin_page'))
    return f'''<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>用户中心</title>
<style>
body{{font-family:Microsoft YaHei;background:linear-gradient(135deg,#1a1a2e,#16213e);color:#fff}}
.header{{background:#0f3460;padding:20px;display:flex;justify-content:space-between;align-items:center}}
.header h1{{color:#4facfe}}
.container{{max-width:800px;margin:50px auto;padding:20px}}
.card{{background:rgba(255,255,255,0.05);padding:30px;border-radius:12px;margin:20px 0;border:1px solid rgba(79,172,254,0.3)}}
h2{{color:#4facfe;margin-bottom:20px}}
input{{width:100%;padding:12px;margin:10px 0;border-radius:8px;border:1px solid #333;background:#0f3460;color:#fff}}
.btn{{padding:12px 24px;background:#4facfe;border:none;border-radius:8px;color:#1a1a2e;font-weight:bold;cursor:pointer}}
a{{color:#4facfe;text-decoration:none}}
</style></head>
<body>
<div class="header"><h1>用户中心</h1><div><span>欢迎, {session.get('username','')}</span> | <a href="/">返回首页</a> | <a href="/logout">退出</a></div></div>
<div class="container">
<div class="card"><h2>个人信息</h2><p>用户名: {session.get('username','')}</p><p>角色: 普通用户</p></div>
<div class="card"><h2>修改密码</h2>
<form method="POST" action="/user/change-password">
<input type="password" name="current_password" placeholder="当前密码" required>
<input type="password" name="new_password" placeholder="新密码(至少6字符)" required minlength="6">
<input type="password" name="confirm_password" placeholder="确认新密码" required>
<button type="submit" class="btn">修改密码</button>
</form></div>
</div></body></html>'''

@app.route('/user/change-password', methods=['POST'])
@login_required
def change_password():
    cur = request.form.get('current_password')
    new = request.form.get('new_password')
    con = request.form.get('confirm_password')
    if new != con:
        return '<html><body><script>alert("两次密码不一致");history.back();</script></body></html>'
    with app.app_context():
        user = User.query.get(session['user_id'])
        if not user.check_password(cur):
            return '<html><body><script>alert("当前密码错误");history.back();</script></body></html>'
        user.set_password(new)
        db.session.commit()
    return '<html><body><script>alert("密码修改成功");location.href="/user";</script></body></html>'

def admin_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return redirect(url_for('login_page'))
        if session.get('role') != 'admin':
            return redirect(url_for('user_page'))
        return f(*args, **kwargs)
    return decorated_function

# 首次运行时创建数据库表
with app.app_context():
    db.create_all()
    # 创建默认管理员账号
    admin = User.query.filter_by(username='admin').first()
    if not admin:
        admin = User(username='admin', role='admin')
        admin.set_password('123456kl;\'')
        db.session.add(admin)
        db.session.commit()
        print("✅ 默认管理员账号已创建: admin / 123456kl;'")

# 配置
app.config['EXPORT_DIR'] = os.path.join(os.path.dirname(__file__), 'exports')
os.makedirs(app.config['EXPORT_DIR'], exist_ok=True)


# 数据加载函数 - 从数据库读取
def load_data():
    """从数据库加载所有数据"""
    data = {'背景设定': {}, '途径': []}
    
    # 加载背景
    bg = Background.query.first()
    if bg:
        data['背景设定'] = bg.to_dict()
    
    # 加载途径
    for p in Pathway.query.all():
        data['途径'].append(p.to_dict())
    
    return data


# 应用启动时加载数据到内存
with app.app_context():
    DATA = load_data()

# 获取所有途径名称列表
PATHWAY_LIST = [p['名称'] for p in DATA['途径']]

# 生成Markdown内容
def generate_markdown():
    bg = DATA['背景设定']
    paths = DATA['途径']
    
    md = f"""# 🔮 诡秘之主 - 序列途径大全

> 作者: 小泡泡 🐱  
> 更新时间: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M')}

---

## 📖 世界背景

### 🌍 世界观
{bg['世界观']}

### 📜 历史背景
{bg['历史背景']}

### 🧪 魔药体系
{bg['魔药体系']}

### 👥 重要组织
{bg['重要组织']}

---

## 🛤️ 序列途径汇总

> 共 **{len(paths)}** 条途径

"""
    
    for p in paths:
        md += f"""
### {p['名称']}
- **别名**: {p['别名']}
- **英文**: {p['英文']}
- **象征物**: {p['象征物']}
- **特点**: {p['特点']}
"""
        if p.get('相关人物'):
            md += f"- **相关人物**: {p['相关人物']}\n"
        
        md += "\n**序列能力:**\n\n"
        md += "| 序列 | 名称 | 能力 |\n"
        md += "|:---:|:---:|:---|\n"
        for s in p['序列']:
            md += f"| {s['序号']} | {s['名称']} | {s['能力']} |\n"
        md += "\n---\n"
    
    return md

# 生成打印版HTML
def generate_print_html():
    bg = DATA['背景设定']
    paths = DATA['途径']
    
    html = f'''<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>诡秘之主 - 序列途径大全</title>
    <style>
        @page {{ size: A4; margin: 12mm; }}
        * {{ font-family: "Microsoft YaHei", "SimSun", "Arial Unicode MS", sans-serif !important; }}
        body {{ 
            font-size: 9pt; 
            line-height: 1.5;
            max-width: 190mm;
            margin: 0 auto;
            color: #000 !important;
            background: #fff !important;
        }}
        h1 {{ text-align: center; font-size: 16pt; margin-bottom: 5pt; color: #000 !important; }}
        .subtitle {{ text-align: center; color: #666 !important; margin-bottom: 10pt; font-size: 8pt; }}
        h2 {{ border-bottom: 1px solid #333; padding-bottom: 3pt; margin-top: 12pt; font-size: 12pt; color: #000 !important; }}
        h3 {{ margin-top: 8pt; color: #333 !important; font-size: 10pt; }}
        p {{ margin: 4pt 0; color: #000 !important; }}
        table {{ width: 100%; border-collapse: collapse; margin: 6pt 0; font-size: 8pt; }}
        th, td {{ border: 1px solid #888; padding: 4pt; text-align: left; }}
        th {{ background: #eee !important; color: #000 !important; }}
        td {{ color: #000 !important; }}
        .path-section {{ page-break-inside: avoid; margin-bottom: 8pt; }}
        .meta {{ color: #555 !important; font-size: 8pt; }}
        .ability-text {{ color: #000 !important; font-size: 8pt; }}
        strong {{ color: #000 !important; }}
    </style>
</head>
<body>
    <h1>诡秘之主 - 序列途径大全</h1>
    <p class="subtitle">作者: 小泡泡 | 更新时间: {datetime.datetime.now().strftime('%Y-%m-%d')}</p>
    
    <h2>世界背景</h2>
    <h3>世界观</h3><p>{bg['世界观']}</p>
    <h3>历史背景</h3><p>{bg['历史背景']}</p>
    <h3>魔药体系</h3><p>{bg['魔药体系']}</p>
    <h3>重要组织</h3><p>{bg['重要组织']}</p>
    
    <h2>序列途径 (共{len(paths)}条)</h2>
'''
    
    for p in paths:
        html += f'''
    <div class="path-section">
    <h3>{p['名称']}</h3>
    <p class="meta">别名: {p['别名']} | 英文: {p['英文']} | 象征物: {p['象征物']}</p>
    <p><strong>特点:</strong> {p['特点']}</p>
'''
        if p.get('相关人物'):
            html += f'<p><strong>相关人物:</strong> {p["相关人物"]}</p>\n'
        
        html += '''    <table>
        <tr><th>序列</th><th>名称</th><th>能力</th></tr>
'''
        for s in p['序列']:
            html += f'        <tr><td>{s["序号"]}</td><td>{s["名称"]}</td><td>{s["能力"]}</td></tr>\n'
        html += '''    </table>
    </div>
'''
    
    html += '''
</body>
</html>'''
    return html

# 精美的HTML模板（现有网页）
WEB_HTML = '''<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>🔮 诡秘之主 - 序列途径大全</title>
    <style>
        :root {
            --bg-primary: #0d0d1a;
            --bg-secondary: #1a1a2e;
            --bg-card: rgba(255,255,255,0.03);
            --text-primary: #e8e8e8;
            --text-secondary: #8892b0;
            --accent: #64ffda;
            --accent-hover: #4facfe;
            --border: rgba(79,172,254,0.2);
        }
        
        * { margin: 0; padding: 0; box-sizing: border-box; }
        
        body {
            font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
            background: linear-gradient(135deg, var(--bg-primary) 0%, var(--bg-secondary) 50%, #16213e 100%);
            min-height: 100vh;
            color: var(--text-primary);
            line-height: 1.6;
        }
        
        body::before {
            content: '';
            position: fixed;
            top: 0; left: 0; right: 0; bottom: 0;
            background: 
                radial-gradient(ellipse at 20% 20%, rgba(79,172,254,0.1) 0%, transparent 50%),
                radial-gradient(ellipse at 80% 80%, rgba(100,255,218,0.08) 0%, transparent 50%);
            pointer-events: none;
            z-index: 0;
        }
        
        .container { max-width: 1400px; margin: 0 auto; padding: 20px; position: relative; z-index: 1; }
        
        header {
            text-align: center;
            padding: 50px 0;
            position: relative;
        }
        
        header::after {
            content: '';
            position: absolute;
            bottom: 0;
            left: 50%;
            transform: translateX(-50%);
            width: 200px;
            height: 1px;
            background: linear-gradient(90deg, transparent, var(--accent), transparent);
        }
        
        h1 {
            font-size: 3.5em;
            background: linear-gradient(90deg, var(--accent) 0%, var(--accent-hover) 50%, var(--accent) 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            margin-bottom: 15px;
            letter-spacing: 5px;
        }
        
        .subtitle { font-size: 1.3em; color: var(--text-secondary); margin-bottom: 10px; }
        .author { font-size: 1em; color: var(--accent); opacity: 0.8; }
        
        /* 导出按钮 */
        .export-bar {
            display: flex;
            justify-content: center;
            gap: 15px;
            margin-bottom: 30px;
            flex-wrap: wrap;
        }
        
        .export-btn {
            padding: 12px 25px;
            background: linear-gradient(135deg, var(--accent-hover), var(--accent));
            border: none;
            border-radius: 25px;
            color: var(--bg-primary);
            font-size: 1em;
            font-weight: bold;
            cursor: pointer;
            transition: all 0.3s ease;
            display: flex;
            align-items: center;
            gap: 8px;
        }
        
        .export-btn:hover {
            transform: translateY(-3px);
            box-shadow: 0 8px 25px rgba(79,172,254,0.4);
        }
        
        .export-btn.secondary {
            background: var(--bg-card);
            border: 1px solid var(--border);
            color: var(--text-primary);
        }
        
        /* 二级导航 */
        .nav-section { margin: 30px 0 40px; }
        
        .main-nav {
            display: flex;
            justify-content: center;
            gap: 15px;
            flex-wrap: wrap;
        }
        
        .main-nav-item {
            padding: 12px 30px;
            background: var(--bg-card);
            border: 1px solid var(--border);
            border-radius: 30px;
            cursor: pointer;
            transition: all 0.3s ease;
            color: var(--text-primary);
            font-size: 1.1em;
        }
        
        .main-nav-item:hover, .main-nav-item.active {
            background: linear-gradient(135deg, var(--accent-hover), var(--accent));
            color: var(--bg-primary);
            transform: translateY(-3px);
            box-shadow: 0 8px 25px rgba(79,172,254,0.3);
        }
        
        .sub-nav {
            display: none;
            margin-top: 20px;
            padding: 20px;
            background: rgba(0,0,0,0.2);
            border-radius: 20px;
            border: 1px solid var(--border);
        }
        
        .sub-nav.show { display: block; animation: slideDown 0.3s ease; }
        
        @keyframes slideDown {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
        }
        
        .sub-nav-title {
            color: var(--text-secondary);
            font-size: 0.9em;
            margin-bottom: 15px;
            text-align: center;
        }
        
        .sub-nav-tabs {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            justify-content: center;
        }
        
        .sub-nav-tab {
            padding: 8px 16px;
            background: rgba(255,255,255,0.05);
            border: 1px solid var(--border);
            border-radius: 20px;
            cursor: pointer;
            transition: all 0.3s ease;
            color: var(--text-primary);
            font-size: 0.9em;
        }
        
        .sub-nav-tab:hover {
            background: rgba(79,172,254,0.2);
            border-color: var(--accent-hover);
        }
        
        .background-section {
            background: var(--bg-card);
            border: 1px solid var(--border);
            border-radius: 25px;
            padding: 40px;
            margin-bottom: 40px;
            backdrop-filter: blur(10px);
        }
        
        .section-title {
            color: var(--accent);
            font-size: 2em;
            margin-bottom: 30px;
            display: flex;
            align-items: center;
            gap: 15px;
        }
        
        .section-title::before { content: '◆'; font-size: 0.6em; }
        
        .bg-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 25px; }
        
        .bg-card {
            background: rgba(0,0,0,0.3);
            padding: 25px;
            border-radius: 15px;
            border-left: 4px solid var(--accent-hover);
        }
        
        .bg-card h3 { color: var(--accent); margin-bottom: 12px; font-size: 1.2em; }
        
        .path-card {
            background: var(--bg-card);
            border: 1px solid var(--border);
            border-radius: 20px;
            padding: 25px;
            margin-bottom: 25px;
            backdrop-filter: blur(10px);
            animation: fadeIn 0.6s ease;
        }
        
        @keyframes fadeIn { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
        
        .path-header {
            display: flex;
            align-items: center;
            gap: 20px;
            margin-bottom: 20px;
            padding-bottom: 20px;
            border-bottom: 1px solid var(--border);
        }
        
        .path-icon {
            width: 60px;
            height: 60px;
            border-radius: 15px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 2em;
            flex-shrink: 0;
            background: linear-gradient(135deg, var(--accent-hover), var(--accent));
            color: var(--bg-primary);
        }
        
        .path-title h2 { font-size: 1.5em; margin-bottom: 5px; }
        .path-title .english { font-size: 0.9em; color: var(--text-secondary); font-style: italic; }
        
        .path-meta { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 20px; }
        
        .meta-item {
            background: rgba(0,0,0,0.3);
            padding: 10px 15px;
            border-radius: 8px;
            flex: 1;
            min-width: 150px;
        }
        
        .meta-item .label { font-size: 0.8em; color: var(--text-secondary); margin-bottom: 3px; }
        .meta-item .value { font-size: 0.9em; color: var(--text-primary); }
        
        .sequence-title { color: var(--accent); font-size: 1.2em; margin: 20px 0 15px; }
        
        .sequence-flow {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            justify-content: center;
            margin: 15px 0;
        }
        
        .sequence-item {
            padding: 8px 14px;
            background: rgba(79,172,254,0.1);
            border: 1px solid var(--border);
            border-radius: 10px;
            text-align: center;
            min-width: 75px;
            transition: all 0.3s ease;
            cursor: pointer;
        }
        
        .sequence-item:hover {
            background: rgba(79,172,254,0.2);
            transform: scale(1.05);
        }
        
        .sequence-item.god {
            background: linear-gradient(135deg, var(--accent-hover), var(--accent));
            color: var(--bg-primary);
        }
        
        .seq-num { font-size: 0.7em; color: var(--accent); margin-bottom: 3px; }
        .sequence-item.god .seq-num { color: var(--bg-primary); }
        .seq-name { font-size: 0.85em; font-weight: bold; }
        
        .sequence-detail {
            display: none;
            background: rgba(0,0,0,0.3);
            border-radius: 12px;
            padding: 15px;
            margin-top: 12px;
        }
        
        .sequence-detail.show { display: block; animation: slideDown 0.3s ease; }
        
        .sequence-detail h5 { color: var(--accent); margin-bottom: 10px; font-size: 0.95em; }
        .ability-text { color: var(--text-primary); font-size: 0.9em; line-height: 1.7; white-space: pre-line; }
        
        /* 详情区块样式 */
        .detail-section { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border); }
        .detail-section:first-of-type { margin-top: 0; padding-top: 0; border-top: none; }
        .detail-label { color: var(--accent); font-size: 0.85em; font-weight: bold; margin-bottom: 5px; }
        .detail-text { color: var(--text-secondary); font-size: 0.85em; line-height: 1.6; white-space: pre-line; }
        
        footer { text-align: center; padding: 40px; color: var(--text-secondary); border-top: 1px solid var(--border); margin-top: 50px; }
        
        .back-to-top {
            position: fixed;
            bottom: 30px;
            right: 30px;
            width: 50px;
            height: 50px;
            background: linear-gradient(135deg, var(--accent-hover), var(--accent));
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            box-shadow: 0 5px 20px rgba(79,172,254,0.4);
            font-size: 1.3em;
            color: var(--bg-primary);
            z-index: 100;
        }
        
        /* 用户导航 */
        .user-nav { position: absolute; top: 20px; right: 30px; display: flex; gap: 10px; }
        .nav-link { padding: 8px 20px; background: rgba(79,172,254,0.15); color: #4facfe; text-decoration: none; border-radius: 20px; border: 1px solid #4facfe; transition: all 0.3s; }
        .nav-link:hover { background: #4facfe; color: #1a1a2e; }
        
        /* 用户下拉菜单 */
        .user-dropdown { position: relative; display: inline-block; }
        .user-name-btn { padding: 8px 16px; background: rgba(79,172,254,0.15); color: #4facfe; text-decoration: none; border-radius: 20px; border: 1px solid #4facfe; cursor: pointer; font-weight: 500; transition: all 0.3s; }
        .user-name-btn:hover, .user-name-btn.active { background: #4facfe; color: #1a1a2e; }
        .dropdown-menu { display: none; position: absolute; top: 100%; right: 0; background: #1a1a2e; border: 1px solid #4facfe; border-radius: 10px; min-width: 140px; margin-top: 8px; overflow: hidden; z-index: 1000; box-shadow: 0 8px 25px rgba(0,0,0,0.4); }
        .dropdown-menu.show { display: block; }
        .dropdown-item { display: block; padding: 12px 20px; color: #fff; text-decoration: none; transition: all 0.3s; }
        .dropdown-item:hover { background: rgba(79,172,254,0.2); color: #4facfe; }

        .back-to-top:hover { transform: translateY(-3px); }
        
        /* 消息提示 */
        .toast {
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            padding: 15px 30px;
            background: linear-gradient(135deg, var(--accent-hover), var(--accent));
            color: var(--bg-primary);
            border-radius: 25px;
            font-weight: bold;
            z-index: 1000;
            display: none;
            animation: fadeIn 0.3s ease;
        }
        
        .toast.show { display: block; }
        
        @media (max-width: 768px) {
            h1 { font-size: 2.2em; }
            .path-header { flex-direction: column; text-align: center; }
            .sequence-item { min-width: 60px; padding: 6px 10px; }
        }
    </style>
</head>
<body>
    <div class="toast" id="toast"></div>
    
    <div class="container">
        <header>
            <h1>🔮 诡秘之主</h1>
            <p class="subtitle">Lord of the Mysteries - 序列途径大全</p>
            <p class="author">by 小泡泡 🐱</p>
            <div class="user-nav" id="userNav">
                <a href="/login" class="nav-link" id="loginBtn">登录</a>
            </div>
        </header>
        
        <!-- 二级导航 -->
        <nav class="nav-section">
            <div class="main-nav">
                <div class="main-nav-item" onclick="showSection('background')" id="nav-bg">📖 世界背景</div>
                <div class="main-nav-item" onclick="showSection('paths')" id="nav-paths">🛤️ 途径</div>
            </div>
            
            <div class="sub-nav" id="sub-nav-paths">
                <div class="sub-nav-title">选择要查看的途径</div>
                <div class="sub-nav-tabs">
                    {% for p in pathways %}
                    <a href="#path-{{p}}" class="sub-nav-tab">{{p}}</a>
                    {% endfor %}
                </div>
            </div>
        </nav>
        
        <!-- 世界背景 -->
        <section class="background-section" id="section-background">
            <h2 class="section-title">📖 世界背景</h2>
            <div class="bg-grid">
                <div class="bg-card"><h3>🌍 世界观</h3><p>{{background.世界观}}</p></div>
                <div class="bg-card"><h3>📜 历史背景</h3><p>{{background.历史背景}}</p></div>
                <div class="bg-card"><h3>🧪 魔药体系</h3><p>{{background.魔药体系}}</p></div>
                <div class="bg-card"><h3>👥 重要组织</h3><p>{{background.重要组织}}</p></div>
            </div>
        </section>
        
        <!-- 途径列表 -->
        <main id="section-paths" style="display: none;">
            {% for p in paths %}
            <div class="path-card" id="path-{{p.名称}}">
                <div class="path-header">
                    <div class="path-icon" style="background: linear-gradient(135deg, {{p.颜色}}, {{p.颜色}}99);">✦</div>
                    <div class="path-title">
                        <h2>{{p.名称}}</h2>
                        <span class="english">{{p.英文}} · {{p.别名}}</span>
                    </div>
                </div>
                
                <div class="path-meta">
                    {% if p.神话生物形态 %}
                    <div class="meta-item" style="flex:3;">
                        <div class="label">🐉 神话生物形态</div>
                        <div class="value">{{p.神话生物形态}}</div>
                    </div>
                    {% endif %}
                    <div class="meta-item"><div class="label">象征物</div><div class="value">{{p.象征物}}</div></div>
                    <div class="meta-item" style="flex:2;"><div class="label">特点</div><div class="value">{{p.特点}}</div></div>
                    {% if p.相关人物 %}<div class="meta-item" style="flex:2;"><div class="label">相关人物</div><div class="value">{{p.相关人物}}</div></div>{% endif %}
                </div>
                
                <h3 class="sequence-title">序列递进 (序列9 → 序列0)</h3>
                <div class="sequence-flow">
                    {% for s in p.序列 %}
                    <div class="sequence-item {% if s.序号 == 0 %}god{% endif %}" onclick="toggleSeq(this, {{loop.index0}})">
                        <div class="seq-num">序列{{s.序号}}</div>
                        <div class="seq-name">{{s.名称}}</div>
                    </div>
                    {% endfor %}
                </div>
                
                <div class="sequence-details">
                {% for s in p.序列 %}
                <div class="sequence-detail" data-index="{{loop.index0}}">
                    <h5>📋 {{s.名称}} (序列{{s.序号}})</h5>
                    
                    <div class="detail-section">
                        <div class="detail-label">💫 能力</div>
                        <p class="ability-text">{{s.能力}}</p>
                    </div>
                    
                    {% if s.主材料 %}
                    <div class="detail-section">
                        <div class="detail-label">🧪 主材料</div>
                        <p class="detail-text">{{s.主材料}}</p>
                    </div>
                    {% endif %}
                    
                    {% if s.辅助材料 %}
                    <div class="detail-section">
                        <div class="detail-label">🧬 辅助材料</div>
                        <p class="detail-text">{{s.辅助材料}}</p>
                    </div>
                    {% endif %}
                    
                    {% if s.魔药外观 %}
                    <div class="detail-section">
                        <div class="detail-label">🔮 魔药外观</div>
                        <p class="detail-text">{{s.魔药外观}}</p>
                    </div>
                    {% endif %}
                    
                    {% if s.晋升仪式 %}
                    <div class="detail-section">
                        <div class="detail-label">🎭 晋升仪式</div>
                        <p class="detail-text">{{s.晋升仪式}}</p>
                    </div>
                    {% endif %}
                    
                    {% if s.扮演守则 %}
                    <div class="detail-section">
                        <div class="detail-label">📜 扮演守则</div>
                        <p class="detail-text">{{s.扮演守则}}</p>
                    </div>
                    {% endif %}
                    
                    {% if s.非凡特性外观 %}
                    <div class="detail-section">
                        <div class="detail-label">✨ 非凡特性外观</div>
                        <p class="detail-text">{{s.非凡特性外观}}</p>
                    </div>
                    {% endif %}
                </div>
                {% endfor %}
                </div>
            </div>
            {% endfor %}
        </main>
        
        <footer>
            <p>© 2024 诡秘之主序列大全 | 作者: 小泡泡 🐱</p>
            <p>基于爱潜水的乌贼《诡秘之主》设定</p>
        </footer>
    </div>
    
    <a href="#" class="back-to-top">↑</a>
    
    <script>
        let currentSection = 'background';
        
        function showToast(msg) {
            const toast = document.getElementById('toast');
            toast.textContent = msg;
            toast.classList.add('show');
            setTimeout(() => toast.classList.remove('show'), 3000);
        }
        
        function showSection(section) {
            currentSection = section;
            document.getElementById('nav-bg').classList.toggle('active', section === 'background');
            document.getElementById('nav-paths').classList.toggle('active', section === 'paths');
            document.getElementById('sub-nav-paths').classList.toggle('show', section === 'paths');
            document.getElementById('section-background').style.display = section === 'background' ? 'block' : 'none';
            document.getElementById('section-paths').style.display = section === 'paths' ? 'block' : 'none';
            window.scrollTo({top: 300, behavior: 'smooth'});
        }
        
        function toggleSeq(item, index) {
            const pathCard = item.closest('.path-card');
            const details = pathCard.querySelectorAll('.sequence-detail');
            details.forEach(d => d.classList.remove('show'));
            if (details[index]) details[index].classList.add('show');
        }
        
        // 下载Markdown文件
        function downloadMarkdown() {
            window.open('/download/md', '_blank');
        }
        
        // 打印/导出PDF - 使用浏览器打印功能
        function printPage() {
            window.open('/print', '_blank');
        }
        
        // URL hash 导航
        if (window.location.hash) {
            const target = window.location.hash.substring(1);
            if (target === 'background') {
                showSection('background');
            } else {
                showSection('paths');
                setTimeout(() => {
                    const el = document.getElementById('path-' + target);
                    if (el) el.scrollIntoView({behavior: 'smooth'});
                }, 100);
            }
        }
        
        
        // 用户下拉菜单
        function updateUserNav() {
            fetch('/api/user/status').then(r=>r.json()).then(data=>{
                const nav = document.getElementById('userNav');
                if (data.logged_in) {
                    nav.innerHTML = '<div class="user-dropdown"><span class="user-name-btn" onclick="toggleDropdown()">' + data.username + '</span><div class="dropdown-menu" id="dropdownMenu"><a href="/user" class="dropdown-item">用户中心</a><a href="/download/md" target="_blank" class="dropdown-item">下载</a><a href="/print" target="_blank" class="dropdown-item">打印</a><a href="/logout" class="dropdown-item">登出</a></div></div>';
                } else {
                    nav.innerHTML = '<a href="/login" class="nav-link">登录</a>';
                }
            });
        }
        
        function toggleDropdown() {
            document.getElementById('dropdownMenu').classList.toggle('show');
        }
        
        document.addEventListener('click', function(e) {
            if (!e.target.closest('.user-dropdown')) {
                const dropdown = document.getElementById('dropdownMenu');
                if (dropdown) dropdown.classList.remove('show');
            }
        });
        
        updateUserNav();

        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function(e) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if(target) {
                    showSection('paths');
                    setTimeout(() => target.scrollIntoView({behavior: 'smooth'}), 100);
                }
            });
        });
    </script>
</body>
</html>'''

@app.route('/')
def index():
    return render_template_string(WEB_HTML, 
        paths=DATA['途径'], 
        background=DATA['背景设定'],
        pathways=PATHWAY_LIST)

# API: 导出Markdown到服务器
@app.route('/api/export-md', methods=['POST'])
def export_md():
    try:
        md_content = generate_markdown()
        timestamp = datetime.datetime.now().strftime('%Y%m%d_%H%M%S')
        filename = f'诡秘之主_序列途径_{timestamp}.md'
        filepath = os.path.join(app.config['EXPORT_DIR'], filename)
        
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(md_content)
        
        return jsonify({'success': True, 'filename': filename, 'path': filepath})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

# 下载Markdown文件
# 下载页面（显示美化页面）
@app.route('/download/md')
@login_required
def download_md_page():
    return """<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>下载 - 诡秘之主</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Microsoft YaHei', sans-serif;
            background: linear-gradient(135deg, #1a1a2e, #16213e);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #fff;
        }
        .card {
            background: rgba(255,255,255,0.1);
            backdrop-filter: blur(20px);
            border-radius: 24px;
            padding: 50px;
            text-align: center;
            border: 1px solid rgba(79,172,254,0.3);
            box-shadow: 0 25px 50px rgba(0,0,0,0.3);
            max-width: 500px;
        }
        .icon { font-size: 80px; margin-bottom: 20px; }
        h1 { color: #4facfe; font-size: 28px; margin-bottom: 15px; }
        p { color: #aaa; font-size: 16px; margin-bottom: 30px; }
        .info { background: rgba(79,172,254,0.15); border-radius: 12px; padding: 20px; margin-bottom: 30px; }
        .info span { display: block; color: #4facfe; font-size: 14px; margin: 8px 0; }
        .btn {
            display: inline-block;
            padding: 15px 40px;
            background: linear-gradient(135deg, #4facfe, #00f2fe);
            color: #1a1a2e;
            text-decoration: none;
            border-radius: 30px;
            font-weight: bold;
            font-size: 16px;
            margin: 10px;
        }
    </style>
</head>
<body>
    <div class="card">
        <div class="icon">📥</div>
        <h1>诡秘之主 - 序列途径</h1>
        <p>22条途径 · 220个序列详细数据</p>
        <div class="info">
            <span>📖 途径介绍与序列详情</span>
            <span>🧪 魔药配方与材料</span>
            <span>✨ 神话生物形态描述</span>
            <span>📝 扮演守则与非特性外观</span>
        </div>
        <a href="/api/download/md-file" class="btn">⬇️ 点击下载 Markdown</a>
    </div>
</body>
</html>"""

# 实际下载API
@app.route('/api/download/md-file')
@login_required
def download_md_file():
    try:
        md_content = generate_markdown()
        from flask import make_response
        response = make_response(md_content)
        response.headers['Content-Type'] = 'text/markdown; charset=utf-8'
        response.headers['Content-Disposition'] = 'attachment; filename=lord_of_mysteries.md'
        return response
    except Exception as e:
        return 'Error: ' + str(e), 500

@app.route('/print')
@login_required
def print_page():
    bg = DATA['背景设定']
    paths = DATA['途径']
    
    html = f'''<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>诡秘之主 - 序列途径大全</title>
    <style>
        @page {{ size: A4; margin: 10mm; }}
        
        * {{ box-sizing: border-box; }}
        
        body {{
            font-family: "Microsoft YaHei", "PingFang SC", sans-serif;
            font-size: 9pt;
            line-height: 1.5;
            color: #1a1a2e;
            background: #fff;
            padding: 20px;
            max-width: 210mm;
            margin: 0 auto;
        }}
        
        header {{
            text-align: center;
            padding: 20px 0;
            border-bottom: 2px solid #4facfe;
            margin-bottom: 20px;
        }}
        
        h1 {{
            font-size: 20pt;
            background: linear-gradient(90deg, #4facfe, #00f2fe);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            margin: 0 0 8px 0;
        }}
        
        .subtitle {{
            color: #666;
            font-size: 9pt;
        }}
        
        h2 {{
            color: #4facfe;
            font-size: 14pt;
            border-bottom: 1px solid #ddd;
            padding-bottom: 5px;
            margin: 20px 0 12px 0;
        }}
        
        h3 {{
            color: #333;
            font-size: 11pt;
            margin: 12px 0 6px 0;
        }}
        
        p {{
            margin: 4px 0;
            color: #444;
        }}
        
        .path-card {{
            background: linear-gradient(135deg, #f8f9fa, #fff);
            border: 1px solid #e0e0e0;
            border-radius: 12px;
            padding: 15px;
            margin-bottom: 15px;
            page-break-inside: avoid;
        }}
        
        .path-header {{
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 10px;
            padding-bottom: 10px;
            border-bottom: 1px solid #eee;
        }}
        
        .path-icon {{
            width: 40px;
            height: 40px;
            border-radius: 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 18px;
            background: linear-gradient(135deg, #4facfe, #00f2fe);
            color: white;
        }}
        
        .path-title h2 {{
            font-size: 13pt;
            margin: 0;
            border: none;
            padding: 0;
            color: #1a1a2e;
        }}
        
        .english {{
            color: #888;
            font-size: 8pt;
            font-style: italic;
        }}
        
        .path-meta {{
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            margin-bottom: 10px;
        }}
        
        .meta-item {{
            background: #f5f5f5;
            padding: 6px 10px;
            border-radius: 6px;
            font-size: 8pt;
        }}
        
        .meta-item .label {{ color: #888; }}
        
        table {{
            width: 100%;
            border-collapse: collapse;
            margin: 8px 0;
            font-size: 8pt;
        }}
        
        th, td {{
            border: 1px solid #ddd;
            padding: 6px 8px;
            text-align: left;
        }}
        
        th {{
            background: linear-gradient(135deg, #4facfe, #00f2fe);
            color: white;
            font-weight: bold;
        }}
        
        .seq-high {{ background: #e3f2fd; }}
        .seq-mid {{ background: #f3e5f5; }}
        .seq-low {{ background: #ffebee; }}
        .seq-god {{ background: linear-gradient(135deg, #4facfe, #00f2fe); color: white; }}
        
        .print-btn {{
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 25px;
            background: linear-gradient(135deg, #4facfe, #00f2fe);
            color: white;
            border: none;
            border-radius: 25px;
            font-size: 14px;
            cursor: pointer;
            box-shadow: 0 4px 15px rgba(79,172,254,0.4);
            z-index: 1000;
        }}
        
        .print-btn:hover {{
            transform: translateY(-2px);
        }}
        
        .bg-grid {{
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 15px;
        }}
        
        .bg-card {{
            background: #f8f9fa;
            padding: 15px;
            border-radius: 10px;
            border-left: 4px solid #4facfe;
        }}
        
        .bg-card h3 {{
            color: #4facfe;
            margin-top: 0;
        }}
        
        footer {{
            text-align: center;
            padding: 20px;
            color: #888;
            font-size: 8pt;
            border-top: 1px solid #eee;
            margin-top: 20px;
        }}
        
        @media print {{
            .print-btn {{ display: none; }}
            body {{ padding: 0; }}
            .path-card {{ box-shadow: none; }}
        }}
    </style>
</head>
<body>
    <button class="print-btn" onclick="window.print()">🖨️ 打印 / 另存为PDF</button>
    
    <header>
        <h1>🔮 诡秘之主</h1>
        <p class="subtitle">序列途径大全 | 作者: 小泡泡 | 更新: {datetime.datetime.now().strftime('%Y-%m-%d')}</p>
    </header>
    
    <h2>📖 世界背景</h2>
    <div class="bg-grid">
        <div class="bg-card"><h3>🌍 世界观</h3><p>{bg['世界观']}</p></div>
        <div class="bg-card"><h3>📜 历史背景</h3><p>{bg['历史背景']}</p></div>
        <div class="bg-card"><h3>🧪 魔药体系</h3><p>{bg['魔药体系']}</p></div>
        <div class="bg-card"><h3>👥 重要组织</h3><p>{bg['重要组织']}</p></div>
    </div>
    
    <h2>🛤️ 序列途径 (共{len(paths)}条)</h2>
'''
    
    for i, p in enumerate(paths):
        colors = ['#e3f2fd', '#f3e5f5', '#fff3e0', '#e8f5e9', '#fce4ec', '#e0f7fa', '#f9fbe7', '#efebe9', '#e8eaf6', '#fbe9e7', '#e0f2f1', '#fff8e1', '#ef9a9a', '#ce93d8', '#90caf9', '#80cbc4']
        color = colors[i % len(colors)]
        
        html += f'''
    <div class="path-card">
        <div class="path-header">
            <div class="path-icon">✦</div>
            <div class="path-title">
                <h2>{p['名称']}</h2>
                <span class="english">{p['英文']} · {p['别名']}</span>
            </div>
        </div>
        
        <div class="path-meta">
            <div class="meta-item"><span class="label">象征物:</span> {p['象征物']}</div>
            <div class="meta-item" style="flex:2;"><span class="label">特点:</span> {p['特点']}</div>
'''
        if p.get('相关人物'):
            html += f'            <div class="meta-item" style="flex:2;"><span class="label">相关人物:</span> {p["相关人物"]}</div>\n'
        
        html += '''        </div>
        
        <table>
            <tr><th>序列</th><th>名称</th><th>能力</th></tr>
'''
        for s in p['序列']:
            seq_class = 'seq-god' if s['序号'] == 0 else 'seq-high' if s['序号'] >= 7 else 'seq-mid' if s['序号'] >= 4 else 'seq-low'
            html += f'            <tr class="{seq_class}"><td>{s["序号"]}</td><td>{s["名称"]}</td><td>{s["能力"]}</td></tr>\n'
        html += '''        </table>
    </div>
'''
    
    html += '''
    <footer>
        <p>诡秘之主 - 序列途径大全 | 基于爱潜水的乌贼《诡秘之主》设定</p>
    </footer>
</body>
</html>'''
    return html

# 获取导出文件列表
@app.route('/api/exports')
def list_exports():
    try:
        files = []
        for f in os.listdir(app.config['EXPORT_DIR']):
            if f.endswith('.md'):
                filepath = os.path.join(app.config['EXPORT_DIR'], f)
                files.append({
                    'name': f,
                    'size': os.path.getsize(filepath),
                    'time': datetime.datetime.fromtimestamp(os.path.getmtime(filepath)).strftime('%Y-%m-%d %H:%M:%S')
                })
        return jsonify({'success': True, 'files': sorted(files, key=lambda x: x['time'], reverse=True)})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

# 下载导出文件
@app.route('/download/')
def download_file(filename):
    filepath = os.path.join(app.config['EXPORT_DIR'], filename)
    if os.path.exists(filepath):
        return send_file(filepath, as_attachment=True)
    return 'File not found', 404

# 下载PDF
@app.route('/download/pdf')
def download_pdf():
    try:
        from xhtml2pdf import pisa
        from io import BytesIO
        
        html_content = generate_print_html()
        
        # 创建PDF
        pdf_buffer = BytesIO()
        pisa_status = pisa.CreatePDF(html_content, dest=pdf_buffer)
        
        if pisa_status.err:
            return 'PDF生成错误', 500
        
        pdf_buffer.seek(0)
        return send_file(
            pdf_buffer,
            mimetype='application/pdf',
            as_attachment=True,
            download_name='诡秘之主_序列途径.pdf'
        )
    except Exception as e:
        return f'PDF生成错误: {str(e)}', 500


# ============================================
# 管理员后台 API
# ============================================

@app.route('/admin')
@admin_required
def admin_page():
    """管理员后台首页"""
    return '''
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>管理员后台 - 诡秘之主</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: "Microsoft YaHei", sans-serif; background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); min-height: 100vh; color: #fff; }
        .header { background: linear-gradient(135deg, #0f3460, #16213e); padding: 20px; border-bottom: 2px solid #4facfe; }
        .header h1 { color: #4facfe; font-size: 24px; }
        .container { max-width: 1400px; margin: 0 auto; padding: 20px; }
        .nav { display: flex; gap: 10px; margin: 20px 0; flex-wrap: wrap; }
        .nav-btn { padding: 12px 24px; background: #0f3460; border: 1px solid #4facfe; border-radius: 8px; color: #4facfe; cursor: pointer; transition: all 0.3s; }
        .nav-btn:hover, .nav-btn.active { background: #4facfe; color: #1a1a2e; }
        .section { display: none; background: rgba(255,255,255,0.05); border-radius: 12px; padding: 20px; margin-top: 20px; }
        .section.show { display: block; }
        .card { background: rgba(0,0,0,0.3); border-radius: 8px; padding: 15px; margin: 10px 0; border: 1px solid #333; }
        .card h3 { color: #4facfe; margin-bottom: 10px; }
        .form-group { margin: 15px 0; }
        .form-group label { display: block; margin-bottom: 5px; color: #aaa; }
        .form-group input, .form-group textarea, .form-group select { width: 100%; padding: 10px; background: #0f3460; border: 1px solid #333; border-radius: 5px; color: #fff; }
        .btn { padding: 10px 20px; background: #4facfe; border: none; border-radius: 5px; color: #1a1a2e; cursor: pointer; font-weight: bold; }
        .btn:hover { opacity: 0.9; }
        .btn-danger { background: #e74c3c; }
        .btn-success { background: #27ae60; }
        .btn-warning { background: #f39c12; }
        table { width: 100%; border-collapse: collapse; margin-top: 15px; }
        th, td { padding: 12px; text-align: left; border-bottom: 1px solid #333; }
        th { background: #0f3460; color: #4facfe; }
        tr:hover { background: rgba(79,172,254,0.1); }
        .badge { padding: 3px 8px; border-radius: 12px; font-size: 12px; }
        .badge-success { background: #27ae60; }
        .badge-warning { background: #f39c12; }
        .actions { display: flex; gap: 5px; }
        .actions button { padding: 5px 10px; font-size: 12px; }
        .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin: 20px 0; }
        .stat-card { background: rgba(0,0,0,0.3); border-radius: 12px; padding: 20px; text-align: center; border: 1px solid #333; }
        .stat-card .num { font-size: 36px; color: #4facfe; font-weight: bold; }
        .stat-card .label { color: #aaa; margin-top: 5px; }
        .modal { display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); z-index: 1000; }
        .modal.show { display: flex; align-items: center; justify-content: center; }
        .modal-content { background: #1a1a2e; border-radius: 12px; padding: 30px; max-width: 600px; width: 90%; max-height: 80vh; overflow-y: auto; border: 1px solid #4facfe; }
        .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
        .modal-header h2 { color: #4facfe; }
        .close { background: none; border: none; color: #fff; font-size: 24px; cursor: pointer; }
        .backup-list { max-height: 300px; overflow-y: auto; }
        .backup-item { display: flex; justify-content: space-between; align-items: center; padding: 10px; background: rgba(0,0,0,0.3); margin: 5px 0; border-radius: 5px; }
    </style>
</head>
<body>
    <div class="header">
        <h1>🔮 管理员后台 - 诡秘之主</h1>
    </div>
    <div class="container">
        <div class="nav">
            <button class="nav-btn" onclick="location.href='/'">🏠 网站首页</button>
            <button class="nav-btn active" onclick="showSection('dashboard')">📊 数据概览</button>
            <button class="nav-btn" onclick="showSection('pathways')">🛤️ 途径管理</button>
            <button class="nav-btn" onclick="showSection('sequences')">📋 序列管理</button>
            <button class="nav-btn" onclick="showSection('backup')">💾 备份与恢复</button>
            <button class="nav-btn" onclick="showSection('password')">🔐 修改密码</button>
        </div>
        
        <!-- 修改密码 -->
        <div id="password" class="section">
            <h2>🔐 修改密码</h2>
            <div class="card">
                <div class="form-group">
                    <label>新密码</label>
                    <input type="password" id="admin-new-password" placeholder="至少6个字符">
                </div>
                <div class="form-group">
                    <label>确认新密码</label>
                    <input type="password" id="admin-confirm-password" placeholder="确认新密码">
                </div>
                <button class="btn" onclick="changeAdminPassword()">修改密码</button>
            </div>
        </div>
        
        <!-- 数据概览 -->
        <div id="dashboard" class="section show">
            <h2>📊 数据概览</h2>
            <div class="stats" id="stats"></div>
        </div>
        
        <!-- 途径管理 -->
        <div id="pathways" class="section">
            <h2>🛤️ 途径管理</h2>
            <button class="btn btn-success" onclick="openPathwayModal()">➕ 添加途径</button>
            <div id="pathway-list"></div>
        </div>
        
        <!-- 序列管理 -->
        <div id="sequences" class="section">
            <h2>📋 序列管理</h2>
            <div class="form-group">
                <label>选择途径:</label>
                <select id="seq-pathway-select" onchange="loadSequences()"></select>
            </div>
            <button class="btn btn-success" onclick="openSequenceModal()">➕ 添加序列</button>
            <div id="sequence-list"></div>
        </div>
        
        <!-- 备份与恢复 -->
        <div id="backup" class="section">
            <h2>💾 备份与恢复</h2>
            <div style="display: flex; gap: 15px; margin: 20px 0; flex-wrap: wrap;">
                <button class="btn btn-success" onclick="createBackup()">📦 创建备份</button>
                <label class="btn btn-warning">
                    📂 从文件恢复 <input type="file" id="restore-file" style="display:none" onchange="restoreBackup(this)">
                </label>
            </div>
            <h3>备份历史</h3>
            <div class="backup-list" id="backup-list"></div>
        </div>
    </div>
    
    <!-- 途径编辑弹窗 -->
    <div id="pathway-modal" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h2 id="pathway-modal-title">添加途径</h2>
                <button class="close" onclick="closePathwayModal()">×</button>
            </div>
            <form id="pathway-form">
                <input type="hidden" id="pathway-id">
                <div class="form-group">
                    <label>途径名称</label>
                    <input type="text" id="pathway-name" required>
                </div>
                <div class="form-group">
                    <label>英文名</label>
                    <input type="text" id="pathway-english">
                </div>
                <div class="form-group">
                    <label>别名</label>
                    <input type="text" id="pathway-alias">
                </div>
                <div class="form-group">
                    <label>象征物</label>
                    <input type="text" id="pathway-symbol">
                </div>
                <div class="form-group">
                    <label>特点</label>
                    <textarea id="pathway-feature" rows="3"></textarea>
                </div>
                <div class="form-group">
                    <label>神话生物形态</label>
                    <textarea id="pathway-myth" rows="2"></textarea>
                </div>
                <div class="form-group">
                    <label>颜色</label>
                    <input type="text" id="pathway-color" value="#4facfe">
                </div>
                <button type="submit" class="btn">保存</button>
            </form>
        </div>
    </div>
    
    <!-- 序列编辑弹窗 -->
    <div id="sequence-modal" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h2 id="sequence-modal-title">添加序列</h2>
                <button class="close" onclick="closeSequenceModal()">×</button>
            </div>
            <form id="sequence-form">
                <input type="hidden" id="sequence-id">
                <div class="form-group">
                    <label>序列号 (0-9)</label>
                    <input type="number" id="sequence-num" min="0" max="9" required>
                </div>
                <div class="form-group">
                    <label>序列名称</label>
                    <input type="text" id="sequence-name" required>
                </div>
                <div class="form-group">
                    <label>能力</label>
                    <textarea id="sequence-ability" rows="4"></textarea>
                </div>
                <div class="form-group">
                    <label>主材料</label>
                    <input type="text" id="sequence-main">
                </div>
                <div class="form-group">
                    <label>辅助材料</label>
                    <input type="text" id="sequence-aux">
                </div>
                <div class="form-group">
                    <label>魔药外观</label>
                    <input type="text" id="sequence-potion">
                </div>
                <div class="form-group">
                    <label>晋升仪式</label>
                    <input type="text" id="sequence-ritual">
                </div>
                <div class="form-group">
                    <label>非凡特性外观</label>
                    <input type="text" id="sequence-feature">
                </div>
                <button type="submit" class="btn">保存</button>
            </form>
        </div>
    </div>
    
    <script>
        let currentPathwayId = null;
        
        function showSection(id) {
            document.querySelectorAll('.section').forEach(s => s.classList.remove('show'));
            document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            document.getElementById(id).classList.add('show');
            event.target.classList.add('active');
            
            if(id === 'dashboard') loadStats();
            if(id === 'pathways') loadPathways();
            if(id === 'sequences') loadPathwaySelect();
            if(id === 'backup') loadBackups();
        }
        
        // 数据概览
        async function loadStats() {
            const res = await fetch('/api/admin/stats');
            const data = await res.json();
            document.getElementById('stats').innerHTML = `
                <div class="stat-card"><div class="num">${data.pathways}</div><div class="label">途径数量</div></div>
                <div class="stat-card"><div class="num">${data.sequences}</div><div class="label">序列数量</div></div>
                <div class="stat-card"><div class="num">${data.with_materials}</div><div class="label">有材料数据</div></div>
                <div class="stat-card"><div class="num">${data.with_rituals}</div><div class="label">有仪式数据</div></div>
            `;
        }
        
        // 途径管理
        async function loadPathways() {
            const res = await fetch('/api/admin/pathways');
            const pathways = await res.json();
            document.getElementById('pathway-list').innerHTML = `
                <table>
                    <thead><tr><th>名称</th><th>英文</th><th>别名</th><th>序列数</th><th>操作</th></tr></thead>
                    <tbody>${pathways.map(p => `
                        <tr>
                            <td>${p.name}</td>
                            <td>${p.english || '-'}</td>
                            <td>${p.alias || '-'}</td>
                            <td>${p.sequence_count}</td>
                            <td class="actions">
                                <button class="btn" onclick="editPathway(${p.id})">编辑</button>
                                <button class="btn btn-danger" onclick="deletePathway(${p.id})">删除</button>
                            </td>
                        </tr>
                    `).join('')}</tbody>
                </table>
            `;
        }
        
        function openPathwayModal(id = null) {
            document.getElementById('pathway-modal').classList.add('show');
            document.getElementById('pathway-modal-title').textContent = id ? '编辑途径' : '添加途径';
            if (id) {
                fetch('/api/admin/pathway/' + id).then(r => r.json()).then(p => {
                    document.getElementById('pathway-id').value = p.id;
                    document.getElementById('pathway-name').value = p.name;
                    document.getElementById('pathway-english').value = p.english || '';
                    document.getElementById('pathway-alias').value = p.alias || '';
                    document.getElementById('pathway-symbol').value = p.symbol || '';
                    document.getElementById('pathway-feature').value = p.feature || '';
                    document.getElementById('pathway-myth').value = p.myth_form || '';
                    document.getElementById('pathway-color').value = p.color || '#4facfe';
                });
            } else {
                document.getElementById('pathway-form').reset();
                document.getElementById('pathway-id').value = '';
            }
        }
        
        function closePathwayModal() {
            document.getElementById('pathway-modal').classList.remove('show');
        }
        
        document.getElementById('pathway-form').onsubmit = async (e) => {
            e.preventDefault();
            const id = document.getElementById('pathway-id').value;
            const data = {
                name: document.getElementById('pathway-name').value,
                english: document.getElementById('pathway-english').value,
                alias: document.getElementById('pathway-alias').value,
                symbol: document.getElementById('pathway-symbol').value,
                feature: document.getElementById('pathway-feature').value,
                myth_form: document.getElementById('pathway-myth').value,
                color: document.getElementById('pathway-color').value
            };
            const method = id ? 'PUT' : 'POST';
            const url = id ? '/api/admin/pathway/' + id : '/api/admin/pathways';
            await fetch(url, { method, headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data) });
            closePathwayModal();
            loadPathways();
        };
        
        async function editPathway(id) { openPathwayModal(id); }
        
        async function deletePathway(id) {
            if(confirm('确定删除此途径？所有关联的序列也会被删除！')) {
                await fetch('/api/admin/pathway/' + id, { method: 'DELETE' });
                loadPathways();
            }
        }
        
        // 序列管理
        async function loadPathwaySelect() {
            const res = await fetch('/api/admin/pathways');
            const pathways = await res.json();
            document.getElementById('seq-pathway-select').innerHTML = pathways.map(p => 
                `<option value="${p.id}">${p.name}</option>`
            ).join('');
            loadSequences();
        }
        
        async function loadSequences() {
            const id = document.getElementById('seq-pathway-select').value;
            currentPathwayId = id;
            const res = await fetch('/api/admin/pathway/' + id + '/sequences');
            const sequences = await res.json();
            document.getElementById('sequence-list').innerHTML = `
                <table>
                    <thead><tr><th>序列号</th><th>名称</th><th>主材料</th><th>操作</th></tr></thead>
                    <tbody>${sequences.sort((a,b) => b.seq_num - a.seq_num).map(s => `
                        <tr>
                            <td>序列${s.seq_num}</td>
                            <td>${s.name}</td>
                            <td>${s.main_material || '-'}</td>
                            <td class="actions">
                                <button class="btn" onclick="editSequence(${s.id})">编辑</button>
                                <button class="btn btn-danger" onclick="deleteSequence(${s.id})">删除</button>
                            </td>
                        </tr>
                    `).join('')}</tbody>
                </table>
            `;
        }
        
        function openSequenceModal(id = null) {
            document.getElementById('sequence-modal').classList.add('show');
            document.getElementById('sequence-modal-title').textContent = id ? '编辑序列' : '添加序列';
            if (id) {
                fetch('/api/admin/sequence/' + id).then(r => r.json()).then(s => {
                    document.getElementById('sequence-id').value = s.id;
                    document.getElementById('sequence-num').value = s.seq_num;
                    document.getElementById('sequence-name').value = s.name;
                    document.getElementById('sequence-ability').value = s.ability || '';
                    document.getElementById('sequence-main').value = s.main_material || '';
                    document.getElementById('sequence-aux').value = s.aux_material || '';
                    document.getElementById('sequence-potion').value = s.potion_look || '';
                    document.getElementById('sequence-ritual').value = s.ritual || '';
                    document.getElementById('sequence-feature').value = s.feature_look || '';
                });
            } else {
                document.getElementById('sequence-form').reset();
                document.getElementById('sequence-id').value = '';
            }
        }
        
        function closeSequenceModal() {
            document.getElementById('sequence-modal').classList.remove('show');
        }
        
        document.getElementById('sequence-form').onsubmit = async (e) => {
            e.preventDefault();
            const id = document.getElementById('sequence-id').value;
            const data = {
                pathway_id: currentPathwayId,
                seq_num: parseInt(document.getElementById('sequence-num').value),
                name: document.getElementById('sequence-name').value,
                ability: document.getElementById('sequence-ability').value,
                main_material: document.getElementById('sequence-main').value,
                aux_material: document.getElementById('sequence-aux').value,
                potion_look: document.getElementById('sequence-potion').value,
                ritual: document.getElementById('sequence-ritual').value,
                feature_look: document.getElementById('sequence-feature').value
            };
            const method = id ? 'PUT' : 'POST';
            const url = id ? '/api/admin/sequence/' + id : '/api/admin/sequences';
            await fetch(url, { method, headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data) });
            closeSequenceModal();
            loadSequences();
        };
        
        async function editSequence(id) { openSequenceModal(id); }
        
        async function deleteSequence(id) {
            if(confirm('确定删除此序列？')) {
                await fetch('/api/admin/sequence/' + id, { method: 'DELETE' });
                loadSequences();
            }
        }
        
        // 备份与恢复
        async function createBackup() {
            const res = await fetch('/api/admin/backup', { method: 'POST' });
            const data = await res.json();
            alert(data.message);
            loadBackups();
        }
        
        async function loadBackups() {
            const res = await fetch('/api/admin/backups');
            const backups = await res.json();
            document.getElementById('backup-list').innerHTML = backups.map(b => `
                <div class="backup-item">
                    <span>${b.name} (${b.size}KB)</span>
                    <div class="actions">
                        <button class="btn" onclick="downloadBackup('${b.name}')">下载</button>
                        <button class="btn btn-warning" onclick="restoreFromBackup('${b.name}')">恢复</button>
                        <button class="btn btn-danger" onclick="deleteBackupItem('${b.name}')">删除</button>
                    </div>
                </div>
            `).join('') || '<p>暂无备份</p>';
        }
        
        async function deleteBackupItem(name) {
            if (!confirm('确定要删除这个备份吗？此操作不可恢复！')) return;
            const res = await fetch('/api/admin/backup/' + encodeURIComponent(name), {method: 'DELETE'});
            const data = await res.json();
            alert(data.message);
            if (data.success) loadBackups();
        }
        
        async function downloadBackup(name) {
            window.open('/api/admin/backup/download/' + name);
        }
        
        async function restoreFromBackup(name) {
            if(confirm('确定从此备份恢复？当前数据将被覆盖！')) {
                const res = await fetch('/api/admin/backup/restore/' + name, { method: 'POST' });
                const data = await res.json();
                alert(data.message);
                location.reload();
            }
        }
        
        async function restoreBackup(input) {
            const file = input.files[0];
            if (!file) return;
            if(confirm('确定从此文件恢复？当前数据将被覆盖！')) {
                const formData = new FormData();
                formData.append('file', file);
                const res = await fetch('/api/admin/backup/upload', { method: 'POST', body: formData });
                const data = await res.json();
                alert(data.message);
                location.reload();
            }
        }
        
        
        async function changeAdminPassword() {
            const newPwd = document.getElementById('admin-new-password').value;
            const confirmPwd = document.getElementById('admin-confirm-password').value;
            
            if (newPwd.length < 6) {
                alert('密码至少6个字符');
                return;
            }
            if (newPwd !== confirmPwd) {
                alert('两次密码不一致');
                return;
            }
            
            const res = await fetch('/api/admin/change-password', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({new_password: newPwd, confirm_password: confirmPwd})
            });
            const data = await res.json();
            alert(data.message);
            if (data.success) {
                document.getElementById('admin-new-password').value = '';
                document.getElementById('admin-confirm-password').value = '';
            }
        }
// 初始化
        loadStats();
    </script>
</body>
</html>
'''


# ============================================
# 管理员后台 API 路由
# ============================================


# 用户状态API
@app.route('/api/user/status')
def user_status():
    if 'user_id' in session:
        return jsonify({
            'logged_in': True,
            'username': session.get('username'),
            'role': session.get('role')
        })
    return jsonify({'logged_in': False})

@app.route('/api/admin/stats')
def admin_stats():
    """获取统计数据"""
    from database import Pathway, Sequence
    with app.app_context():
        pathway_count = Pathway.query.count()
        sequence_count = Sequence.query.count()
        with_materials = Sequence.query.filter(Sequence.main_material != None, Sequence.main_material != '').count()
        with_rituals = Sequence.query.filter(Sequence.ritual != None, Sequence.ritual != '').count()
        return jsonify({
            'pathways': pathway_count,
            'sequences': sequence_count,
            'with_materials': with_materials,
            'with_rituals': with_rituals
        })


@app.route('/api/admin/pathways', methods=['GET', 'POST'])
def admin_pathways():
    """获取或创建途径"""
    from database import Pathway
    with app.app_context():
        if request.method == 'POST':
            data = request.json
            pathway = Pathway(
                name=data.get('name'),
                english=data.get('english'),
                alias=data.get('alias'),
                symbol=data.get('symbol'),
                feature=data.get('feature'),
                myth_form=data.get('myth_form'),
                color=data.get('color', '#4facfe')
            )
            db.session.add(pathway)
            db.session.commit()
            return jsonify({'success': True, 'id': pathway.id})
        
        pathways = Pathway.query.all()
        return jsonify([{
            'id': p.id,
            'name': p.name,
            'english': p.english,
            'alias': p.alias,
            'symbol': p.symbol,
            'feature': p.feature,
            'myth_form': p.myth_form,
            'color': p.color,
            'sequence_count': len(p.sequences)
        } for p in pathways])


@app.route('/api/admin/pathway/<int:id>', methods=['GET', 'PUT', 'DELETE'])
def admin_pathway(id):
    """单个途径的 CRUD"""
    from database import Pathway
    with app.app_context():
        pathway = Pathway.query.get_or_404(id)
        
        if request.method == 'DELETE':
            db.session.delete(pathway)
            db.session.commit()
            return jsonify({'success': True})
        
        if request.method == 'PUT':
            data = request.json
            pathway.name = data.get('name', pathway.name)
            pathway.english = data.get('english', pathway.english)
            pathway.alias = data.get('alias', pathway.alias)
            pathway.symbol = data.get('symbol', pathway.symbol)
            pathway.feature = data.get('feature', pathway.feature)
            pathway.myth_form = data.get('myth_form', pathway.myth_form)
            pathway.color = data.get('color', pathway.color)
            db.session.commit()
            return jsonify({'success': True})
        
        return jsonify({
            'id': pathway.id,
            'name': pathway.name,
            'english': pathway.english,
            'alias': pathway.alias,
            'symbol': pathway.symbol,
            'feature': pathway.feature,
            'myth_form': pathway.myth_form,
            'color': pathway.color
        })


@app.route('/api/admin/pathway/<int:id>/sequences')
def admin_pathway_sequences(id):
    """获取途径的所有序列"""
    from database import Pathway, Sequence
    with app.app_context():
        pathway = Pathway.query.get_or_404(id)
        return jsonify([{
            'id': s.id,
            'seq_num': s.seq_num,
            'name': s.name,
            'ability': s.ability,
            'main_material': s.main_material,
            'aux_material': s.aux_material,
            'potion_look': s.potion_look,
            'ritual': s.ritual,
            'feature_look': s.feature_look
        } for s in pathway.sequences])


@app.route('/api/admin/sequences', methods=['GET', 'POST'])
def admin_sequences():
    """获取或创建序列"""
    from database import Sequence
    with app.app_context():
        if request.method == 'POST':
            data = request.json
            sequence = Sequence(
                pathway_id=data.get('pathway_id'),
                seq_num=data.get('seq_num'),
                name=data.get('name'),
                ability=data.get('ability'),
                main_material=data.get('main_material'),
                aux_material=data.get('aux_material'),
                potion_look=data.get('potion_look'),
                ritual=data.get('ritual'),
                feature_look=data.get('feature_look')
            )
            db.session.add(sequence)
            db.session.commit()
            return jsonify({'success': True, 'id': sequence.id})
        
        sequences = Sequence.query.all()
        return jsonify([{
            'id': s.id,
            'pathway_id': s.pathway_id,
            'seq_num': s.seq_num,
            'name': s.name
        } for s in sequences])


@app.route('/api/admin/sequence/<int:id>', methods=['GET', 'PUT', 'DELETE'])
def admin_sequence(id):
    """单个序列的 CRUD"""
    from database import Sequence
    with app.app_context():
        sequence = Sequence.query.get_or_404(id)
        
        if request.method == 'DELETE':
            db.session.delete(sequence)
            db.session.commit()
            return jsonify({'success': True})
        
        if request.method == 'PUT':
            data = request.json
            sequence.seq_num = data.get('seq_num', sequence.seq_num)
            sequence.name = data.get('name', sequence.name)
            sequence.ability = data.get('ability', sequence.ability)
            sequence.main_material = data.get('main_material', sequence.main_material)
            sequence.aux_material = data.get('aux_material', sequence.aux_material)
            sequence.potion_look = data.get('potion_look', sequence.potion_look)
            sequence.ritual = data.get('ritual', sequence.ritual)
            sequence.feature_look = data.get('feature_look', sequence.feature_look)
            db.session.commit()
            return jsonify({'success': True})
        
        return jsonify({
            'id': sequence.id,
            'pathway_id': sequence.pathway_id,
            'seq_num': sequence.seq_num,
            'name': sequence.name,
            'ability': sequence.ability,
            'main_material': sequence.main_material,
            'aux_material': sequence.aux_material,
            'potion_look': sequence.potion_look,
            'ritual': sequence.ritual,
            'feature_look': sequence.feature_look
        })


# 备份与恢复
BACKUP_DIR = os.path.join(os.path.dirname(__file__), 'data', 'backups')
os.makedirs(BACKUP_DIR, exist_ok=True)


@app.route('/api/admin/backup', methods=['POST'])
def create_backup():
    """创建备份"""
    from database import Pathway, Sequence, Background
    import shutil
    from datetime import datetime
    
    with app.app_context():
        # 导出数据
        data = {'背景设定': {}, '途径': []}
        bg = Background.query.first()
        if bg:
            data['背景设定'] = bg.to_dict()
        for p in Pathway.query.all():
            data['途径'].append(p.to_dict())
        
        # 保存备份文件
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        filename = f'gmzz_backup_{timestamp}.json'
        filepath = os.path.join(BACKUP_DIR, filename)
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        
        return jsonify({'success': True, 'message': f'备份已创建: {filename}'})


@app.route('/api/admin/backups')
def list_backups():
    """列出所有备份"""
    backups = []
    for f in os.listdir(BACKUP_DIR):
        if f.endswith('.json'):
            filepath = os.path.join(BACKUP_DIR, f)
            backups.append({
                'name': f,
                'size': os.path.getsize(filepath) // 1024,
                'time': datetime.datetime.fromtimestamp(os.path.getmtime(filepath)).strftime('%Y-%m-%d %H:%M:%S')
            })
    return jsonify(sorted(backups, key=lambda x: x['time'], reverse=True))


@app.route('/api/admin/backup/download/<name>')
def download_backup(name):
    """下载备份文件"""
    return send_file(os.path.join(BACKUP_DIR, name), as_attachment=True)


@app.route('/api/admin/backup/restore/<name>', methods=['POST'])
def restore_backup(name):
    """从备份恢复"""
    from database import import_from_json
    filepath = os.path.join(BACKUP_DIR, name)
    if os.path.exists(filepath):
        import_from_json(app, filepath)
        # 重新加载数据
        global DATA, PATHWAY_LIST
        DATA = load_data()
        PATHWAY_LIST = [p['名称'] for p in DATA['途径']]
        return jsonify({'success': True, 'message': '恢复成功!'})
    return jsonify({'success': False, 'message': '备份文件不存在'})


@app.route('/api/admin/backup/upload', methods=['POST'])

# 删除备份
@app.route('/api/admin/backup/<name>', methods=['DELETE'])
@admin_required
def delete_backup(name):
    """删除备份文件或目录"""
    try:
        import shutil
        backup_path = os.path.join(BACKUP_DIR, name)
        if os.path.exists(backup_path):
            if os.path.isfile(backup_path):
                os.remove(backup_path)
            else:
                shutil.rmtree(backup_path)
            return jsonify({'success': True, 'message': '删除成功'})
        return jsonify({'success': False, 'message': '备份不存在'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})


def upload_backup():
    """上传备份文件恢复"""
    from database import import_from_json
    if 'file' not in request.files:
        return jsonify({'success': False, 'message': '没有上传文件'})
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'success': False, 'message': '没有选择文件'})
    
    # 保存上传文件
    filepath = os.path.join(BACKUP_DIR, file.filename)
    file.save(filepath)
    
    # 恢复数据
    import_from_json(app, filepath)
    global DATA, PATHWAY_LIST
    DATA = load_data()
    PATHWAY_LIST = [p['名称'] for p in DATA['途径']]
    
    return jsonify({'success': True, 'message': '恢复成功!'})




# 管理员修改密码API
@app.route('/api/admin/change-password', methods=['POST'])
@admin_required
def admin_change_password():
    data = request.json
    new_password = data.get('new_password')
    confirm = data.get('confirm_password')
    
    if new_password != confirm:
        return jsonify({'success': False, 'message': '两次密码不一致'})
    if len(new_password) < 6:
        return jsonify({'success': False, 'message': '密码至少6个字符'})
    
    with app.app_context():
        user = User.query.get(session['user_id'])
        user.set_password(new_password)
        db.session.commit()
    return jsonify({'success': True, 'message': '密码修改成功'})

if __name__ == '__main__':
    # 检查并初始化数据库
    import_from_json_func = None
    
    def check_and_init_db():
        """检查数据库是否存在，如不存在则初始化"""
        global DATA, PATHWAY_LIST
        from database import Pathway
        with app.app_context():
            count = Pathway.query.count()
            if count == 0:
                print("\n📦 数据库为空，正在从JSON导入数据...")
                from database import import_from_json
                json_file = os.path.join(os.path.dirname(__file__), 'data', 'sequences.json')
                if os.path.exists(json_file):
                    import_from_json(app, json_file)
                    DATA = load_data()
                    PATHWAY_LIST = [p['名称'] for p in DATA['途径']]
                    print(f"✅ 导入完成! 共 {len(PATHWAY_LIST)} 条途径")
                else:
                    print("❌ 未找到数据文件 sequences.json")
            else:
                print(f"\n✅ 数据库已就绪! 共 {count} 条途径")
    
    check_and_init_db()
    
    print("=" * 50)
    print("🔮 诡秘之主 - 序列途径大全")
    print("=" * 50)
    print("🚀 服务已启动!")
    print("🌐 访问地址: http://127.0.0.1:5000")
    print("📂 导出目录:", app.config['EXPORT_DIR'])
    print("🗄️  数据库:", DB_PATH)
    print("=" * 50)
    app.run(debug=True, host='0.0.0.0', port=5000)