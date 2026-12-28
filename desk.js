const el=id=>document.getElementById(id)
function put(parent,tag,text,cls=''){
 const element=document.createElement(tag)
 element.className=cls
 element.textContent=text
 parent.append(element)
 return element
}
function setOptions(select,values){
 select.replaceChildren()
 for(const value of values)put(select,'option',value)
}
const rows=observations(games),sorted=items=>[...new Set(items)].sort()
const filters={}
for(const [label,values] of Object.entries({
 Opponent:sorted(rows.map(t=>t.name)).filter(x=>x!=='Cloud9'),
 Stage:['All stages','Lock-In','Spring','Summer'],
 Patch:['All patches',...sorted(games.map(g=>g.patch))],
 Series:['All games','Game 1','Game 2','Game 3+','Game 4+'],
 Matchup:['All rivals','vs Cloud9']
})){
 const sel=put(put(el('filters'),'label',label),'select','')
 sel.name=label
 setOptions(sel,values)
 filters[label]=sel
 sel.onchange=()=>{el('find').value='';render()}
}
filters.Opponent.value='LYON'
put(el('filters'),'button','Reset').onclick=()=>{
 for(const s of Object.values(filters))s.selectedIndex=0
 filters.Opponent.value='LYON'
 el('find').value=''
 render()
}
let subset=[],summary=''
const notes=new Map()
let selected=''
function render(){
 const [team,stage,patch,series,vs]=Object.values(filters).map(s=>s.value)
 const key=[team,stage,patch,series,vs].join(' / ')
 if(selected)notes.set(selected,el('notes').value)
 selected=key
 el('notes').value=notes.get(key)||''
 subset=rows.filter(g=>g.name===team&&(stage==='All stages'||stage===g.split)&&(patch==='All patches'||patch===g.patch)
   &&(series==='All games'||(series.includes('+')?g.game>=Number(series[5]):g.game===Number(series[5])))
   &&(vs==='All rivals'||g.vs==='Cloud9'))
 const {opens,first,picks,bans,wins}=summarize(subset)
 const n=subset.length,head=subset.filter(r=>r.vs==='Cloud9')
 el('heading').textContent='Scout '+team
 el('period').textContent=n?subset[0].date.slice(0,10)+' — '+subset.at(-1).date.slice(0,10)+'   ·   '+key.split(' / ').slice(1).join('   /   '):'No games match these filters. Broaden the selection.'
 const metrics=el('metrics')
 metrics.replaceChildren()
 for(const [label,value,caption] of [['Games',n,'of '+games.length+' league games'],['Record',wins+'–'+(n-wins),'wins / losses'],['First pick',first,'drafts with priority'],['Against C9',head.length,head.filter(r=>r.win).length+' wins by '+team]]){
  const card=put(metrics,'article','')
  put(card,'small',label)
  put(card,'div',value,'number')
  put(card,'p',caption,'hint')
 }
 const lead=opens[0]
 el('question').textContent=lead?'Is '+lead.name+' worth a first-phase ban?':'No first-pick sample'
 el('finding').textContent=lead?team+' opened with '+lead.name+' in '+lead.n+' of '+first+' first-pick drafts. After removing earlier series locks and the first three bans per team, it was available in '+lead.available+'. Compare denying it with preparing a trade.':'Try another stage or patch. No estimate is available.'
 el('warning').textContent=first<10?'Thin sample · fewer than ten first-pick drafts.':'Click a champion to check the underlying match log.'
 const roleBox=el('roles')
 roleBox.replaceChildren()
 positions.forEach((role,i)=>{
   const top=ranks(subset,g=>[g.roles[i]])[0]
   const line=put(roleBox,'div','','row')
   put(line,'span',role)
   put(line,'strong',top?top[0]+' · '+top[1]+'/'+n:'—')
 })
 el('ranks').replaceChildren()
 for(const [name,list,total,cls,caption] of [
  ['Picks',picks,n,'','Share of games'],
  ['Bans',bans,n,'ban','Issued by '+team+' · all phases'],
  ['First selections',opens.map(o=>[o.name,o.n,o.available]),first,'open','Count / available first-pick drafts']
 ]){
  const box=put(el('ranks'),'article','')
  put(box,'h2',name)
  put(box,'p',caption,'hint')
  if(!list.length)put(box,'p','No observations')
  for(const [pick,count,den=total] of list.slice(0,6)){
   const line=put(box,'div','','row')
   const b=put(line,'button',pick,'chip')
   b.onclick=()=>{el('find').value=pick;log();el('review').scrollIntoView({behavior:'smooth'})}
   put(line,'span',count+'/'+den+' · '+Math.round(100*count/den)+'%')
   put(put(box,'div','','meter '+cls),'i','').style.width=(100*count/den)+'%'
  }
 }
 summary=[key,el('period').textContent,'Record '+wins+'–'+(n-wins),el('finding').textContent,el('warning').textContent,roleBox.innerText,el('ranks').innerText].join('\n')
 log()
}
function log(){
 const q=el('find').value.trim().toLowerCase()
 const results=subset.filter(g=>[g.id,...g.bans,...g.picks,...g.players].some(x=>x.toLowerCase().includes(q)))
 el('matched').textContent=results.length+' of '+subset.length+' games · Search filters this table only. ★ = first selection. Hover picks for player assignments.'
 el('log').replaceChildren()
 for(const g of results.slice().reverse()){
  const tr=put(el('log'),'tr','')
  for(const text of [g.date.slice(0,10)+' · G'+g.game,g.patch,g.vs,g.side,g.win?'W':'L',(g.first?'★ ':'')+g.picks.join('  ·  '),g.bans.map(b=>b||'—').join('  ·  '),g.id]){
   const td=put(tr,'td',text,text==='W'?'green':text==='L'?'gold':'')
   td.title=g.players.map((p,i)=>p+' · '+g.roles[i]).join('\n')
  }
 }
}
el('find').oninput=log
el('download').onclick=()=>{
 const body=['DraftPilot • 2026 LCS',summary,'Coach notes',el('notes').value,'All filtered game IDs',subset.map(g=>g.id).join(', '),'Source: Oracle’s Elixir, Tim Sevenhuysen · '+sourceHash].join('\n\n')
 const a=document.createElement('a')
 a.download='draftpilot-scout.txt'
 a.href=URL.createObjectURL(new Blob([body],{type:'text/plain'}))
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
const matches=games.filter(g=>g.game===4&&g.teams.some(t=>t.name==='Cloud9'&&!t.first))
setOptions(el('match'),matches.map(g=>g.date.slice(0,10)+' · vs '+g.teams.find(t=>t.name!=='Cloud9').name))
function prepare(){
 const game=matches[el('match').selectedIndex]
 const replayInfo=replay(games,game.id,Number(el('threshold').value))
 setOptions(el('alt'),replayInfo.alternatives)
 el('context').textContent='Actual last pick · '+replayInfo.actual+' ('+positions[replayInfo.role]+'). Pool built from '+replayInfo.history+' Cloud9 games before '+replayInfo.through+'. No future games used. Availability is inferred from team history, not player proficiency.'
 const proof=el('evidence')
 proof.replaceChildren()
 for(const key of [...game.prior,game.id]){
  const g=games.find(m=>m.id===key)
  const tr=put(proof,'div','','row pair')
  put(tr,'small','G'+g.game)
  for(const t of g.teams.slice().sort((a,b)=>a.name==='Cloud9'?-1:1)) put(tr,'span',t.name+' · '+t.picks.join(', '))
 }
 el('launch').onclick=()=>{
  const scenario=replayInfo.scenario(el('alt').value)
  location.href='preview.html#'+encodeURIComponent(JSON.stringify({version:1,scenario,bans:[]}))
 }
}
el('threshold').onchange=prepare
el('match').onchange=prepare
el('method').textContent=games.length+' complete LCS games tagged season 2026. Each game is counted once. First pick uses the source flag independently of map side. Ranked by count, ties alphabetically. A blank ban is treated as no recorded ban. Game 3+ groups games 3–5. Replays have separate controls.'
prepare()
render()
