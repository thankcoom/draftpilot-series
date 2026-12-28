export const positions=['Top','Jungle','Mid','Bot','Support']
export function observations(games){
 const index=new Map(games.map(g=>[g.id,g]))
 return games.flatMap(g=>{
  const prior=g.prior.map(id=>index.get(id))
  if(prior.some(p=>!p||p.date>=g.date)) throw Error('Invalid chronology')
  const spent=prior.flatMap(h=>h.teams.flatMap(t=>t.picks))
  if(g.teams.some(t=>t.picks.some(p=>spent.includes(p))))throw Error('Series reuse '+g.id)
  return g.teams.map((t,i)=>({...t,id:g.id,date:g.date,game:g.game,patch:g.patch,split:g.split,
    vs:g.teams[1-i].name,spent,opposingBans:g.teams[1-i].bans}))
 })
}
export function ranks(rows,get){
 const counts=new Map()
 for(const row of rows)for(const key of new Set(get(row)))if(key)counts.set(key,(counts.get(key)||0)+1)
 return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))
}
export function eligible(g,p){
 return g.first===1 && !g.spent.includes(p) && !g.bans.slice(0,3).includes(p) && !g.opposingBans.slice(0,3).includes(p)
}
export function summarize(rows){
 const first=rows.filter(r=>r.first)
 const opens=ranks(first,g=>[g.picks[0]]).map(([name,n])=>({
  name,n,available:first.filter(g=>eligible(g,name)).length
 }))
 return {opens,first:first.length,picks:ranks(rows,g=>g.picks),bans:ranks(rows,g=>g.bans),wins:rows.filter(g=>g.win).length}
}
export function replay(games,id,minGames=1){
 const g=games.find(g=>g.id===id)
 const c=g.teams.find(t=>t.name==='Cloud9'),opp=g.teams.find(t=>t!==c)
 if(!c||c.first||g.game!==4)throw Error('Expected a Cloud9 last pick in G4')
 const prior=g.prior.map(key=>games.find(t=>t.id===key))
 const nine=[...c.picks.slice(0,4),...opp.picks]
 const actual=c.picks[4],role=c.roles.indexOf(actual)
 const unavailable=new Set([...prior.flatMap(x=>x.teams.flatMap(t=>t.picks)),...nine,...c.bans,...opp.bans,actual])
 const past=games.filter(x=>x.date<prior[0].date).flatMap(x=>x.teams.filter(t=>t.name==='Cloud9'))
 const pools=positions.map((_,i)=>ranks(past,t=>[t.roles[i]]).filter(([,n])=>n>=minGames).map(([p])=>p))
 const alternatives=pools[role].filter(p=>!unavailable.has(p))
 return {pools,alternatives,actual,role,through:prior[0].date,history:past.length,
  scenario:alternative=>{
   if(!alternatives.includes(alternative))throw Error('Unavailable alternative')
   return [...pools,...prior.map(x=>x.teams.flatMap(t=>t.picks)),nine,[actual],[alternative]].map(row=>row.join(', ')).join('\n')
  }}
}
