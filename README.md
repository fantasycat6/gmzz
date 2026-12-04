# gmzz-python

《诡秘之主》序列途径资料站的 **Python（Flask）版本**，现作为历史实现保留在 `fantasycat6/gmzz` 仓库的 `gmzz-python` 分支。

主版本已迁移到 Node.js + Cloudflare Pages/D1，仓库地址：<https://github.com/fantasycat6/gmzz>

## 运行

```bash
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python start.py
```

也可以直接执行 `start.bat`（Windows）或 `start.sh`（macOS / Linux）。默认端口 `5000`，首次启动会自动从 `data/sequences.json` 初始化 `data/gmzz.db`。

## 配置

- `SECRET_KEY`：Flask 会话签名密钥。生产环境请通过环境变量设置，不要使用代码中的开发默认值：

  ```bash
  # macOS / Linux
  export SECRET_KEY='你的随机密钥'

  # Windows PowerShell
  $env:SECRET_KEY='你的随机密钥'
  ```

- 默认管理员账号由 `app.py` 首次启动时创建，请登录后立即修改密码。
- `data/gmzz.db`、`data/backups/`、`exports/` 包含用户与运行数据，已被 `.gitignore` 排除，请勿提交。

## 目录说明

| 路径 | 说明 |
| --- | --- |
| `app.py` | Flask 主入口与页面路由 |
| `database.py` | SQLAlchemy 数据模型 |
| `auth.py` | 登录、注册、改密页面与接口 |
| `config.py` | 端口与路径配置 |
| `generate_data.py` / `add_pathways.py` | 内容数据生成与补充脚本 |
| `data/sequences.json` | 唯一内容源：背景、22 条途径 / 220 个序列 |
| `诡秘之主途径.md`、`途径详情.md` | Markdown 资料 |
| `诡秘之主：全途径一览.jpeg` | 途径一览图 |

> 本项目内容基于《诡秘之主》设定整理，仅供个人学习与非商业用途。
