#!/usr/bin/env python3
"""Joins src/ and assets/ into one self-contained index.html."""
import glob,base64,os,sys
d=os.path.dirname(os.path.abspath(__file__));r=lambda p:open(os.path.join(d,p)).read();b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
js='\n'.join(open(p).read() for p in sorted(glob.glob(d+'/src/*.js')))
T='--test' in sys.argv
if T:js+='\n'+r('test/hook.js')
a='<script type="application/octet-stream" id="geo-bin">'+b(d+'/assets/geo.bin')+'</script>\n<script type="application/json" id="geo-json">'+r('assets/geo.json')+'</script>\n'
a+='\n'.join('<script type="application/octet-stream" data-tex="%s">%s</script>'%(os.path.basename(p)[:-5],b(p)) for p in sorted(glob.glob(d+'/assets/*.webp')))
h=r('src/page.html').replace('/*CSS*/',r('src/style.css').replace('__FONT__',r('assets/comfortaa.b64').strip())).replace('/*JS*/',js).replace('<!--ASSETS-->',a)
open(d+('/test/index.html' if T else '/index.html'),'w').write(h);print('index.html',len(h)//1024,'KB')
