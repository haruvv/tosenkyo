import sys,re
src=sys.argv[1]; out=sys.argv[2]; local=len(sys.argv)>3
p=open(src+'/page.html',encoding='utf-8').read()
p=p.replace('/*PHYSICS*/',open(src+'/physics.js',encoding='utf-8').read()).replace('/*SCENE*/',open(src+'/scene.js',encoding='utf-8').read())
if local:
    p=p.replace('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js','/node_modules/three/build/three.module.js').replace('https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js','/node_modules/cannon-es/dist/cannon-es.js').replace('https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js','/node_modules/peerjs/dist/peerjs.min.js').replace('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js','/node_modules/qrcode-generator/qrcode.js')
open(out,'w',encoding='utf-8').write(p)
