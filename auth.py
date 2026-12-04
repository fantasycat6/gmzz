# -*- coding: utf-8 -*-
"""
登录认证模块
"""
from flask import session, redirect, url_for, request, flash, jsonify


def init_auth_routes(app):
    """初始化认证路由"""
    
    @app.route('/login')
    def login_page():
        if 'user_id' in session:
            if session.get('role') == 'admin':
                return redirect(url_for('admin_page'))
            return redirect(url_for('user_page'))
        
        from flask import render_template_string
        return render_template_string('''<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>登录 - 诡秘之主</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: "Microsoft YaHei", sans-serif; background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); min-height: 100vh; display: flex; align-items: center; justify-content: center; color: #fff; }
        .login-box { background: rgba(255,255,255,0.1); border-radius: 20px; padding: 40px; width: 400px; backdrop-filter: blur(10px); border: 1px solid rgba(79,172,254,0.3); }
        h1 { text-align: center; color: #4facfe; margin-bottom: 30px; }
        .form-group { margin-bottom: 20px; }
        .form-group label { display: block; margin-bottom: 8px; color: #aaa; }
        .form-group input { width: 100%; padding: 12px; border-radius: 8px; border: 1px solid #333; background: #0f3460; color: #fff; font-size: 14px; }
        .btn { width: 100%; padding: 12px; background: linear-gradient(135deg, #4facfe, #00f2fe); border: none; border-radius: 8px; color: #1a1a2e; font-size: 16px; font-weight: bold; cursor: pointer; margin-top: 10px; }
        .links { text-align: center; margin-top: 20px; }
        .links a { color: #4facfe; text-decoration: none; }
        .msg { padding: 10px; border-radius: 5px; margin-bottom: 15px; text-align: center; }
    </style>
</head>
<body>
    <div class="login-box">
        <h1>登录</h1>
    ''' + ('<div class="msg">' + flash('test') + '</div>' if flash else '') + '''
        <form method="POST" action="/login">
            <div class="form-group">
                <label>用户名</label>
                <input type="text" name="username" required>
            </div>
            <div class="form-group">
                <label>密码</label>
                <input type="password" name="password" required>
            </div>
            <button type="submit" class="btn">登录</button>
        </form>
        <div class="links">
            <a href="/register">还没有账号？注册一个</a> | <a href="/">返回首页</a>
        </div>
    </div>
</body>
</html>''')


    @app.route('/register')
    def register_page():
        if 'user_id' in session:
            return redirect(url_for('index'))
        
        from flask import render_template_string
        return render_template_string('''<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>注册 - 诡秘之主</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: "Microsoft YaHei", sans-serif; background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); min-height: 100vh; display: flex; align-items: center; justify-content: center; color: #fff; }
        .login-box { background: rgba(255,255,255,0.1); border-radius: 20px; padding: 40px; width: 400px; backdrop-filter: blur(10px); border: 1px solid rgba(79,172,254,0.3); }
        h1 { text-align: center; color: #4facfe; margin-bottom: 30px; }
        .form-group { margin-bottom: 20px; }
        .form-group label { display: block; margin-bottom: 8px; color: #aaa; }
        .form-group input { width: 100%; padding: 12px; border-radius: 8px; border: 1px solid #333; background: #0f3460; color: #fff; font-size: 14px; }
        .btn { width: 100%; padding: 12px; background: linear-gradient(135deg, #4facfe, #00f2fe); border: none; border-radius: 8px; color: #1a1a2e; font-size: 16px; font-weight: bold; cursor: pointer; margin-top: 10px; }
        .links { text-align: center; margin-top: 20px; }
        .links a { color: #4facfe; text-decoration: none; }
    </style>
</head>
<body>
    <div class="login-box">
        <h1>注册</h1>
        <form method="POST" action="/register">
            <div class="form-group">
                <label>用户名</label>
                <input type="text" name="username" required minlength="3">
            </div>
            <div class="form-group">
                <label>密码</label>
                <input type="password" name="password" required minlength="6">
            </div>
            <div class="form-group">
                <label>确认密码</label>
                <input type="password" name="confirm_password" required minlength="6">
            </div>
            <button type="submit" class="btn">注册</button>
        </form>
        <div class="links">
            <a href="/login">已有账号？登录</a> | <a href="/">返回首页</a>
        </div>
    </div>
</body>
</html>''')


    @app.route('/login', methods=['POST'])
    def login():
        from database import User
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
            
            from flask import render_template_string
            return render_template_string('''<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>登录</title>
<style>body{font-family:sans-serif;background:#1a1a2e;display:flex;justify-content:center;align-items:center;height:100vh;color:#fff}.box{background:rgba(255,255,255,0.1);padding:40px;border-radius:20px;text-align:center}</style></head>
<body><div class="box"><h2 style="color:#e74c3c">用户名或密码错误</h2><p><a href="/login" style="color:#4facfe">返回登录</a></p></div></body></html>''')


    @app.route('/register', methods=['POST'])
    def register():
        from database import User, db
        username = request.form.get('username')
        password = request.form.get('password')
        confirm_password = request.form.get('confirm_password')
        
        if password != confirm_password:
            return '<html><body><script>alert("两次密码输入不一致");location.href="/register";</script></body></html>'
        if len(username) < 3 or len(password) < 6:
            return '<html><body><script>alert("用户名至少3字符，密码至少6字符");location.href="/register";</script></body></html>'
        
        with app.app_context():
            existing_user = User.query.filter_by(username=username).first()
            if existing_user:
                return '<html><body><script>alert("用户名已存在");location.href="/register";</script></body></html>'
            
            new_user = User(username=username, role='user')
            new_user.set_password(password)
            db.session.add(new_user)
            db.session.commit()
        
        return '<html><body><script>alert("注册成功！请登录");location.href="/login";</script></body></html>'


    @app.route('/logout')
    def logout():
        session.clear()
        return redirect(url_for('index'))


    @app.route('/user')
    @app.login_required
    def user_page():
        from flask import render_template_string
        return render_template_string(f'''<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>用户中心 - 诡秘之主</title>
    <style>
        * {{ margin: 0; padding: 0; box-sizing: border-box; }}
        body {{ font-family: "Microsoft YaHei", sans-serif; background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); min-height: 100vh; color: #fff; }}
        .header {{ background: linear-gradient(135deg, #0f3460, #16213e); padding: 20px; border-bottom: 2px solid #4facfe; display: flex; justify-content: space-between; align-items: center; }}
        .header h1 {{ color: #4facfe; font-size: 24px; }}
        .user-info {{ display: flex; align-items: center; gap: 15px; }}
        .user-info a {{ color: #4facfe; text-decoration: none; }}
        .container {{ max-width: 800px; margin: 50px auto; padding: 20px; }}
        .card {{ background: rgba(255,255,255,0.05); border-radius: 12px; padding: 30px; margin: 20px 0; border: 1px solid rgba(79,172,254,0.3); }}
        .card h2 {{ color: #4facfe; margin-bottom: 20px; }}
        .form-group {{ margin-bottom: 20px; }}
        .form-group label {{ display: block; margin-bottom: 8px; color: #aaa; }}
        .form-group input {{ width: 100%; padding: 12px; border-radius: 8px; border: 1px solid #333; background: #0f3460; color: #fff; font-size: 14px; }}
        .btn {{ padding: 12px 24px; background: linear-gradient(135deg, #4facfe, #00f2fe); border: none; border-radius: 8px; color: #1a1a2e; font-size: 14px; font-weight: bold; cursor: pointer; text-decoration: none; display: inline-block; }}
        .msg {{ padding: 10px; border-radius: 5px; margin-bottom: 15px; text-align: center; background: rgba(231,76,60,0.3); border: 1px solid #e74c3c; }}
    </style>
</head>
<body>
    <div class="header">
        <h1>用户中心 - 诡秘之主</h1>
        <div class="user-info">
            <span>欢迎, {session.get('username', '')}</span>
            <a href="/logout">退出登录</a>
        </div>
    </div>
    <div class="container">
        <div class="card">
            <h2>个人信息</h2>
            <p>用户名: {session.get('username', '')}</p>
            <p>角色: 普通用户</p>
        </div>
        <div class="card">
            <h2>修改密码</h2>
            <form method="POST" action="/user/change-password">
                <div class="form-group">
                    <label>当前密码</label>
                    <input type="password" name="current_password" required>
                </div>
                <div class="form-group">
                    <label>新密码</label>
                    <input type="password" name="new_password" required minlength="6">
                </div>
                <div class="form-group">
                    <label>确认新密码</label>
                    <input type="password" name="confirm_password" required minlength="6">
                </div>
                <button type="submit" class="btn">修改密码</button>
            </form>
        </div>
        <div class="card">
            <h2>下载与打印</h2>
            <p>登录后可使用以下功能：</p>
            <div style="margin-top: 15px; display: flex; gap: 15px; flex-wrap: wrap;">
                <a href="/download/md" target="_blank"><button class="btn">下载Markdown</button></a>
                <a href="/print" target="_blank"><button class="btn">打印页面</button></a>
            </div>
        </div>
        <div style="text-align: center; margin-top: 30px;">
            <a href="/"><button class="btn">返回首页</button></a>
        </div>
    </div>
</body>
</html>''')


    @app.route('/user/change-password', methods=['POST'])
    @app.login_required
    def change_password():
        from database import User, db
        current_password = request.form.get('current_password')
        new_password = request.form.get('new_password')
        confirm_password = request.form.get('confirm_password')
        
        if new_password != confirm_password:
            return '<html><body><script>alert("两次密码输入不一致");history.back();</script></body></html>'
        if len(new_password) < 6:
            return '<html><body><script>alert("密码至少6字符");history.back();</script></body></html>'
        
        with app.app_context():
            user = User.query.get(session['user_id'])
            if not user or not user.check_password(current_password):
                return '<html><body><script>alert("当前密码错误");history.back();</script></body></html>'
            user.set_password(new_password)
            db.session.commit()
        
        return '<html><body><script>alert("密码修改成功！");location.href="/user";</script></body></html>'