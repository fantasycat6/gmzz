# -*- coding: utf-8 -*-
"""Simple app"""
import json
from flask import Flask, render_template

app = Flask(__name__)

@app.route('/')
def index():
    return "Hello! 诡秘之主"

if __name__ == '__main__':
    app.run(debug=True, port=5000)