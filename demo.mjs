// Fictional demonstration. No external archive required.
import {readFileSync,writeFileSync} from 'node:fs'
import './build.mjs'
export function fixture(){
 const games=[]
 for(let i=0;i<16;i++){
  const n=i<12?1:i-11
  const side=i%2,first=i%2===1?1:0
  const sample=[['Vale','Pine','Muse','Jet','Amber'],['Flint','Oak','Wave','Lake','Vale'],['Vale','Oak','Wave','Jet','Brook'],['Flint','Pine','Muse','Lake','Cove']]
  const home=i<12?sample[i%4]:['North','Trail','Crest','Rain','Light'].map(x=>x+n)
  if(n===4) home[4]='Vale'
  const away=['Stone','Forest','Wind','Wavelet','Beacon'].map(x=>x+n)
  if(i<12&&i%8===1)away.reverse()
  const team=(name,picks,k)=>({name,side:k===side?'Blue':'Red',first:k===first?1:0,win:(i%5<3)===!!k?1:0,picks,roles:picks,players:['A','B','C','D','E'].map(x=>name+' '+x),bans:['Ash','Mist','Sun','Dew','Ivy'].map(x=>x+k)})
  games.push({id:'demo-'+i,date:'2026-05-'+String(i+1).padStart(2,'0')+' 12:00:00',game:n,patch:i<8?'A':'B',split:'Spring',prior:games.slice(i-n+1).map(g=>g.id),teams:[team('Cloud9',home,0),team(i<12&&i%3===0?'Harbor':'LYON',away,1)]})
 }
 games.at(-1).teams[0].first=0
 games.at(-1).teams[1].first=1
 return games
}
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const html=read('desk.html').replace('/* DATA */',()=> 'const games='+JSON.stringify(fixture())+',sourceHash="demo-1"')
 .replace('/* SCOUT */',()=>read('scout.mjs').replace(/^export /gm,''))
 .replace('/* UI */',()=>read('desk.js'))
 .replace(/<p>Source · Tim .*?<\/p>/,'<p>All teams, results and champions in this interactive exercise are invented.</p>')
 .replaceAll('Source: Oracle’s Elixir, Tim Sevenhuysen','Source: invented training fixture')
 .replaceAll('Cloud9','Summit').replaceAll('Against C9','Against Summit').replaceAll('LYON','Delta')
 .replaceAll('LCS 2026','SIMULATION · FICTIONAL DATA').replaceAll('2026 LCS','Synthetic series').replaceAll('complete LCS games tagged season 2026','fictional practice games')
 .replace('Independent replay','Practice replay').replace('Historical series','Practice series')
 .replace('The first nine picks','Try Amber instead of Vale, then ban Flint in the lab. The first nine picks')
writeFileSync(new URL('index.html',import.meta.url),html)
