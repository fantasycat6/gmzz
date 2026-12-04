# -*- coding: utf-8 -*-
"""
诡秘之主 - 服务启动管理脚本
作者: 小泡泡 🐱
"""
import os
import sys
import io
import subprocess
import time
import socket

# 修复Windows控制台UTF-8输出
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

def clear_screen():
    os.system('cls' if os.name == 'nt' else 'clear')

def print_header():
    print("=" * 50)
    print("           🔮 诡秘之主 - 序列途径网页")
    print("=" * 50)
    print()

def check_port(port=5000):
    """检查端口是否被占用"""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.settimeout(1)
            s.connect(('127.0.0.1', port))
            return True
    except:
        return False

def get_flask_pid():
    """获取Flask进程PID"""
    try:
        if os.name == 'nt':
            result = subprocess.run(['netstat', '-ano'], capture_output=True, text=True, encoding='utf-8', errors='ignore')
            for line in result.stdout.split('\n'):
                if ':5000' in line and 'LISTENING' in line:
                    parts = line.split()
                    # PID 是最后一个字段
                    if len(parts) > 0:
                        try:
                            return int(parts[-1])
                        except:
                            pass
        return None
    except Exception as e:
        print(f"查找进程出错: {e}")
        return None

def start_server():
    """启动服务"""
    clear_screen()
    print_header()
    print("🚀 正在启动服务...")
    print()
    
    if check_port(5000):
        print("⚠️  端口 5000 已被占用!")
        pid = get_flask_pid()
        if pid:
            print(f"   进程 PID: {pid}")
            response = input("   是否停止现有进程? (y/n): ")
            if response.lower() == 'y':
                try:
                    if os.name == 'nt':
                        subprocess.run(['taskkill', '/F', '/PID', str(pid)], check=True)
                    print("✅ 已停止旧进程")
                    time.sleep(1)
                except:
                    print("❌ 停止进程失败")
                    return
            else:
                return
        else:
            return
    
    print()
    print("✅ 启动 Flask 服务...")
    print()
    
    # 启动Flask应用
    app_path = os.path.join(os.path.dirname(__file__), 'app.py')
    subprocess.Popen(
        [sys.executable, app_path],
        creationflags=subprocess.CREATE_NEW_CONSOLE if os.name == 'nt' else 0
    )
    
    print("✅ 服务已启动!")
    print()
    print("📍 访问地址: http://127.0.0.1:5000")
    print()
    input("按回车键返回主菜单...")

def stop_server():
    """停止服务"""
    clear_screen()
    print_header()
    print("⏹️  停止服务")
    print()
    
    if not check_port(5000):
        print("✅ 服务未运行")
        print()
        input("按回车键返回主菜单...")
        return
    
    # 找到占用端口的进程
    pid = get_flask_pid()
    if pid:
        try:
            print(f"尝试停止进程 (PID: {pid})...")
            # 使用 PowerShell 的 Stop-Process
            result = subprocess.run(
                ['powershell', '-Command', f'Stop-Process -Id {pid} -Force'],
                capture_output=True, text=True
            )
            # 等待一下让进程停止
            time.sleep(1)
            
            # 再次检查端口
            if not check_port(5000):
                print(f"✅ 已停止进程 (PID: {pid})")
            else:
                # 如果还开着，尝试更强力的方法
                print("进程仍在运行，尝试更强力方法...")
                # 直接杀 python 所有进程
                subprocess.run(
                    ['powershell', '-Command', 'Get-Process python* | Stop-Process -Force'],
                    capture_output=True, text=True
                )
                time.sleep(1)
                
                if not check_port(5000):
                    print("✅ 已停止所有 Python 进程")
                else:
                    print("❌ 无法停止服务")
        except Exception as e:
            print(f"❌ 停止进程失败: {e}")
    else:
        print("❌ 无法找到进程，尝试关闭所有 Python 进程...")
        try:
            subprocess.run(
                ['powershell', '-Command', 'Get-Process python* | Stop-Process -Force'],
                capture_output=True, text=True
            )
            time.sleep(1)
            if not check_port(5000):
                print("✅ 已停止所有 Python 进程")
            else:
                print("❌ 无法停止服务")
        except Exception as e:
            print(f"❌ 停止失败: {e}")
    
    print()
    input("按回车键返回主菜单...")

def check_status():
    """查看状态"""
    clear_screen()
    print_header()
    print("📊 运行状态")
    print()
    
    if check_port(5000):
        print("✅ 服务状态: 运行中")
        print()
        pid = get_flask_pid()
        if pid:
            print(f"   进程 PID: {pid}")
        print()
        print("🌐 可访问地址: http://127.0.0.1:5000")
    else:
        print("❌ 服务状态: 未运行")
    
    print()
    input("按回车键返回主菜单...")

def restart_server():
    """重启服务"""
    clear_screen()
    print_header()
    print("🔄 正在重启服务...")
    print()
    
    # 先停止
    if check_port(5000):
        pid = get_flask_pid()
        if pid:
            try:
                print(f"停止旧进程 (PID: {pid})...")
                subprocess.run(
                    ['powershell', '-Command', f'Stop-Process -Id {pid} -Force'],
                    capture_output=True, text=True
                )
                time.sleep(1)
            except:
                pass
    
    # 再启动
    print("启动新进程...")
    app_path = os.path.join(os.path.dirname(__file__), 'app.py')
    subprocess.Popen(
        [sys.executable, app_path],
        creationflags=subprocess.CREATE_NEW_CONSOLE if os.name == 'nt' else 0
    )
    
    time.sleep(2)
    
    if check_port(5000):
        print("✅ 服务重启成功!")
    else:
        print("❌ 服务启动失败")
    
    print()
    input("按回车键返回主菜单...")

def open_browser():
    """在浏览器中打开"""
    import webbrowser
    clear_screen()
    print_header()
    print("🌐 打开网页")
    print()
    
    url = "http://127.0.0.1:5000"
    
    if check_port(5000):
        webbrowser.open(url)
        print(f"✅ 已在浏览器中打开: {url}")
    else:
        print("❌ 服务未运行，请先启动服务")
    
    print()
    input("按回车键返回主菜单...")

def main_menu():
    """主菜单"""
    while True:
        clear_screen()
        print_header()
        
        # 显示当前状态
        if check_port(5000):
            pid = get_flask_pid()
            print("📊 当前状态: 🟢 运行中")
            if pid:
                print(f"   进程 PID: {pid}")
            print("   访问地址: http://127.0.0.1:5000")
        else:
            print("📊 当前状态: 🔴 未运行")
        
        print()
        print("=" * 50)
        print("   请选择操作:")
        print()
        print("   [1] 🚀 启动网页服务")
        print("   [2] ⏹️ 停止网页服务")
        print("   [3] 🔄 重启网页服务")
        print("   [4] 🌐 打开网页")
        print("   [5] 🚪 退出")
        print()
        print("=" * 50)
        print()
        
        choice = input("请输入选项 (1-5): ").strip()
        
        if choice == '1':
            start_server()
        elif choice == '2':
            stop_server()
        elif choice == '3':
            restart_server()
        elif choice == '4':
            open_browser()
        elif choice == '5':
            clear_screen()
            print("=" * 50)
            print("           再见主人！小泡泡会想你的喵～ 🐱")
            print("=" * 50)
            time.sleep(1)
            break
        else:
            print("无效选项，请重新选择！")
            time.sleep(1)

if __name__ == '__main__':
    main_menu()