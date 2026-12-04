# -*- coding: utf-8 -*-
"""
数据库模型 - 诡秘之主
使用 SQLite 数据库
"""
import os
import json
import datetime
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash

db = SQLAlchemy()


class User(db.Model):
    """用户模型"""
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    password_hash = db.Column(db.String(200), nullable=False)
    role = db.Column(db.String(20), default='user')  # 'user' or 'admin'
    created_at = db.Column(db.DateTime, default=datetime.datetime.now)
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
    
    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'role': self.role,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M') if self.created_at else ''
        }


class Pathway(db.Model):
    """途径模型"""
    __tablename__ = 'pathways'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), unique=True, nullable=False)  # 途径名称
    english = db.Column(db.String(50))  # 英文名
    alias = db.Column(db.String(50))  # 别名/序列0名
    symbol = db.Column(db.String(100))  # 象征物
    feature = db.Column(db.Text)  # 特点
    related_chars = db.Column(db.Text)  # 相关人物
    myth_form = db.Column(db.Text)  # 神话生物形态
    color = db.Column(db.String(20))  # 颜色
    
    # 关系
    sequences = db.relationship('Sequence', backref='pathway', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            '名称': self.name,
            '英文': self.english,
            '别名': self.alias,
            '象征物': self.symbol,
            '特点': self.feature,
            '相关人物': self.related_chars,
            '神话生物形态': self.myth_form,
            '颜色': self.color,
            '序列': [s.to_dict() for s in sorted(self.sequences, key=lambda x: x.seq_num, reverse=True)]
        }


class Sequence(db.Model):
    """序列模型"""
    __tablename__ = 'sequences'
    
    id = db.Column(db.Integer, primary_key=True)
    pathway_id = db.Column(db.Integer, db.ForeignKey('pathways.id'), nullable=False)
    seq_num = db.Column(db.Integer, nullable=False)  # 序列号 (0-9)
    name = db.Column(db.String(50), nullable=False)  # 序列名称
    ability = db.Column(db.Text)  # 能力描述
    main_material = db.Column(db.Text)  # 主材料
    aux_material = db.Column(db.Text)  # 辅助材料
    potion_look = db.Column(db.Text)  # 魔药外观
    ritual = db.Column(db.Text)  # 晋升仪式
    role_rules = db.Column(db.Text)  # 扮演守则
    feature_look = db.Column(db.Text)  # 非凡特性外观
    myth_form = db.Column(db.Text)  # 神话生物形态
    
    def to_dict(self):
        return {
            '序号': self.seq_num,
            '名称': self.name,
            '能力': self.ability or '',
            '主材料': self.main_material or '',
            '辅助材料': self.aux_material or '',
            '魔药外观': self.potion_look or '',
            '晋升仪式': self.ritual or '',
            '扮演守则': self.role_rules or '',
            '非凡特性外观': self.feature_look or '',
            '神话生物形态': self.myth_form or ''
        }


class Background(db.Model):
    """世界背景模型"""
    __tablename__ = 'backgrounds'
    
    id = db.Column(db.Integer, primary_key=True)
    world_view = db.Column(db.Text)  # 世界观
    history = db.Column(db.Text)  # 历史背景
    potion_system = db.Column(db.Text)  # 魔药体系
    organizations = db.Column(db.Text)  # 重要组织
    
    def to_dict(self):
        return {
            '世界观': self.world_view or '',
            '历史背景': self.history or '',
            '魔药体系': self.potion_system or '',
            '重要组织': self.organizations or ''
        }


def init_database(app):
    """初始化数据库 - 创建所有表"""
    db.init_app(app)
    with app.app_context():
        db.create_all()
    print("✅ 数据库表已创建")


def import_from_json(app, json_file):
    """从JSON文件导入数据"""
    with app.app_context():
        # 清空现有数据
        db.drop_all()
        db.create_all()
        
        with open(json_file, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        # 导入世界背景
        bg = data.get('背景设定', {})
        background = Background(
            world_view=bg.get('世界观', ''),
            history=bg.get('历史背景', ''),
            potion_system=bg.get('魔药体系', ''),
            organizations=bg.get('重要组织', '')
        )
        db.session.add(background)
        
        # 导入途径和序列
        for p in data.get('途径', []):
            pathway = Pathway(
                name=p.get('名称', ''),
                english=p.get('英文', ''),
                alias=p.get('别名', ''),
                symbol=p.get('象征物', ''),
                feature=p.get('特点', ''),
                related_chars=p.get('相关人物', ''),
                myth_form=p.get('神话生物形态', ''),
                color=p.get('颜色', '#4facfe')
            )
            db.session.add(pathway)
            db.session.flush()  # 获取ID
            
            # 导入序列
            for s in p.get('序列', []):
                seq = Sequence(
                    pathway_id=pathway.id,
                    seq_num=s.get('序号', 9),
                    name=s.get('名称', ''),
                    ability=s.get('能力', ''),
                    main_material=s.get('主材料', ''),
                    aux_material=s.get('辅助材料', ''),
                    potion_look=s.get('魔药外观', ''),
                    ritual=s.get('晋升仪式', ''),
                    role_rules=s.get('扮演守则', ''),
                    feature_look=s.get('非凡特性外观', ''),
                    myth_form=s.get('神话生物形态', '')
                )
                db.session.add(seq)
        
        db.session.commit()
        print(f"✅ 数据导入成功! 途径: {len(data.get('途径', []))} 条")