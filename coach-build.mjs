import {readFileSync,writeFileSync} from 'node:fs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const {games,sha256}=JSON.parse(read('local/games.json'))
const data=JSON.stringify(games).replaceAll('<','\\u003c')
const html=read('desk.html').replace('/* DATA */',()=> 'const games='+data+',sourceHash='+JSON.stringify(sha256))
 .replace('/* SCOUT */',()=>read('scout.mjs').replace(/^export /gm,''))
 .replace('/* UI */',()=>read('desk.js'))
writeFileSync(new URL('coach.html',import.meta.url),html)
