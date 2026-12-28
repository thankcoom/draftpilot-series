import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {observations,summarize,eligible,replay} from './scout.mjs'
import {compare,pressure} from './coverage.mjs'
test('opening eligibility removes spent or first phase bans, independent of side',()=>{
 const row={first:1,side:'Red',spent:['a'],bans:['b','c','d','e'],opposingBans:['f','g','h']}
 for(const pick of 'abcdfgh')assert.equal(eligible(row,pick),false)
 assert.equal(eligible(row,'e'),true)
 assert.equal(eligible({...row,first:0},'e'),false)
})
const file=new URL('local/games.json',import.meta.url)
if(existsSync(file)){
 const {games}=JSON.parse(readFileSync(file))
 const rows=observations(games)
 test('LCS archive validates team counts and first selections',()=>{
  assert.equal(games.length,260)
  assert.equal(rows.filter(r=>r.name==='Cloud9').length,78)
  assert.equal(rows.filter(g=>g.first).length,260)
  for(const g of rows.filter(g=>g.first))assert.ok(eligible(g,g.picks[0]))
  const lyon=summarize(rows.filter(r=>r.name==='LYON'))
  assert.deepEqual(lyon.opens[0],{name:'Rumble',n:5,available:21})
  assert.equal(lyon.first,32)
 })
 test('replay pools exclude current series and later data, every branch is valid',()=>{
  for(const id of ['LOLTMNT01_462487','LOLTMNT01_468546']){
   const r=replay(games,id)
   const early=replay(games.filter(g=>g.date<r.through||g.id===id||games.find(m=>m.id===id).prior.includes(g.id)),id)
   assert.deepEqual(r.pools,early.pools)
   assert.ok(r.alternatives.length)
   for(const alt of r.alternatives){
    const plans=compare(r.scenario(alt))
    for(const p of plans)assert.equal(p.locked.size,40)
    assert.ok(plans.every(p=>pressure(p.pool,p.locked).cost>=0))
   }
  }
 })
}
if(existsSync(file))test('coach sensitivity and legal alternatives at every threshold',()=>{
 const {games}=JSON.parse(readFileSync(file))
 for(const id of ['LOLTMNT01_462487','LOLTMNT01_468546']){
  const costs=[1,2,3].map(k=>{
   const info=replay(games,id,k)
   assert.ok(info.alternatives.length)
   const [original]=compare(info.scenario(info.alternatives[0]))
   return pressure(original.pool,original.locked).cost
  })
  assert.deepEqual(costs,id.endsWith('462487')?[8,4,3]:[7,3,2])
 }
})
