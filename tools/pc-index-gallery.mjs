import fs from 'node:fs'
const groups='production epilogue water finalcheck extras network account completion wake modes verified social combat touch matrix release-check before'.split(' ')
let count=0
const sections=groups.map(g=>{
const dir='pc-'+g
if(!fs.existsSync('tmp/'+dir))return ''
const list=fs.readdirSync('tmp/'+dir).filter(f=>/\.(jpg|png)$/i.test(f)&&!/^sheet|^failure|^loading-classic/.test(f)&&!(g==='finalcheck'&&/^(loading|swim)/.test(f)))
count+=list.length
return '<h2 id="'+g+'">'+g+'</h2><section>'+list.map(f=>'<a href="'+dir+'/'+f+'"><img loading="lazy" src="'+dir+'/'+f+'">'+f+'</a>').join('')+'</section>'
}).join('')
fs.writeFileSync('tmp/pc-gallery.html','<!doctype html><meta charset=utf-8><title>Frontline • Desktop review</title><style>body{background:#101821;color:#ecd6ab;font:16px system-ui;margin:3%}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr));gap:16px}a{color:#afdbe3;margin-right:12px}img{display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#080d12}</style><h1>Frontline • '+count+' desktop and regression captures</h1><p>Historical runs include earlier defects. See epilogue for corrected Blackwake placement and extras for updated photo controls. Account data is simulated.</p>'+groups.map(g=>'<a href="#'+g+'">'+g+'</a>').join('')+sections)
console.log(count)
