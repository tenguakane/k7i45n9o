#!/usr/bin/env python3
"""Собирает index.html и tmdb-data.js из src/. Запуск: python3 build.py   (проверка без записи: python3 build.py --check)"""
import re,sys,os
R=os.path.dirname(os.path.abspath(__file__))
def read(p):
    with open(os.path.join(R,p),encoding='utf-8',newline='') as f:return f.read()
def build():
    tpl=read('src/index.src.html')
    return re.sub(r'\{\{([\w./-]+)\}\}',lambda m:read('src/'+m.group(1)),tpl)
TMDB_HEAD='/* Лисьи Оценки: встроенные данные TMDB (постеры, годы, жанры, описания). Лежит рядом с index.html. */\n'
def build_tmdb():return TMDB_HEAD+'window.TMDB_DATA='+read('src/data/tmdb.json').strip()+';\n'
if __name__=="__main__":
    bad=[]
    for name,out in(('index.html',build()),('tmdb-data.js',build_tmdb())):
        dst=os.path.join(R,name)
        if '--check' in sys.argv:
            cur=open(dst,encoding='utf-8',newline='').read() if os.path.exists(dst) else ''
            if cur!=out:bad.append(name)
        else:
            open(dst,'w',encoding='utf-8',newline='').write(out);print("собрано",name+",",len(out)//1024,"КБ")
    if bad:print("устарело: "+", ".join(bad)+" — запустите python3 build.py и закоммитьте результат");sys.exit(1)
    if '--check' in sys.argv:print("index.html и tmdb-data.js актуальны")
