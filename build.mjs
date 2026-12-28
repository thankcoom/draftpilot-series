import {readFileSync,writeFileSync} from 'node:fs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const html=read('preview.template').replace('/* CORE */',read('coverage.mjs').replace(/^export /gm,''))
writeFileSync(new URL('preview.html',import.meta.url),html)
