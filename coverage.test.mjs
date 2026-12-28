import test from 'node:test'
import assert from 'node:assert/strict'
import {lineup, nextGame} from './coverage.mjs'

const pool = {top:['Flex','T'], jungle:['Flex','J','Reserve'], mid:['M','M2'], bot:['B','B2'], support:['S','S2']}
const game = {blue:['Reserve','A','C','D','E'],red:['J','F','G','H','I'], bans:['T']}
test('one flex cannot cover two slots', () => {
  assert.equal(lineup(pool, new Set(['T','J','Reserve'])), null)
})
test('both teams consume picks, bans expire, matching reassigns Flex', () => {
  const {baseline,critical} = nextGame(pool,[game])
  assert.equal(baseline.top,'T')
  assert.equal(baseline.jungle,'Flex')
  assert.deepEqual(critical.sort(),['Flex','T'])
})
test('saving Reserve survives every single extra ban', () => {
  const safe = {...game,blue:['Alternative',...game.blue.slice(1)]}
  const result = nextGame(pool,[safe])
  assert.ok(result.baseline)
  assert.deepEqual(result.critical,[])
})
test('reject series reuse and bans within a game', () => {
  assert.throws(()=>nextGame(pool,[game,game]),/Illegal pick/)
  assert.throws(()=>nextGame(pool,[{...game,bans:['J']}]),/Illegal pick/)
})
test('compare single-ban witnesses with exhaustive search on small pools', () => {
  function feasible(rows, taken) {
    return !rows.length || rows[0].some(p => !taken.has(p) && feasible(rows.slice(1), new Set([...taken,p])))
  }
  for (let i=0;i<64;i++) {
    const all = Object.values(pool).flat()
    const excluded = new Set(all.filter((_,j)=>j<6 && (i & (1<<j))))
    assert.equal(Boolean(lineup(pool,excluded)), feasible(Object.values(pool), excluded))
  }
})

import {pressure,compare} from './coverage.mjs'
test('minimum ban certificate agrees with brute force for each subset of a flexible pool',()=>{
  const names=[...new Set(Object.values(pool).flat())]
  const cost=new Map()
  for(let i=(1<<names.length)-1;i>=0;i--){
    const locked=new Set(names.filter((_,j)=>i & (1<<j)))
    const answer=lineup(pool,locked)?1+Math.min(...names.flatMap((p,j)=>locked.has(p)?[]:[cost.get(i|(1<<j))])):0
    cost.set(i,answer)
    const result=pressure(pool,locked)
    assert.equal(result.cost,answer)
    assert.equal(lineup(pool,new Set([...locked,...result.example])),null)
  }
})
test('input normalizes case and rejects repeat locks',()=>{
  const lines=['A,b','a,c','m','bot','sup',...Array.from({length:4},(_,i)=>Array.from({length:i===3?9:10},(_,j)=>i+'_'+j).join(',')),'B','Z']
  assert.ok(compare(lines.join('\n'))[0].locked.has('b'))
  assert.throws(()=>compare([...lines.slice(0,-1),'0_2'].join('\n')),/locked/)
})

import {minimumBanRelief} from './coverage.mjs'
test('minimum relief never restores a champion locked by a prior game',()=>{
  const locked=new Set(['J','Reserve'])
  assert.deepEqual(minimumBanRelief(pool,locked,['Flex','T','M']),['Flex','T'])
  assert.deepEqual(minimumBanRelief(pool,locked,['M']),[])
  assert.equal(minimumBanRelief(pool,new Set([...locked,'T']),['M']),null)
  assert.throws(()=>minimumBanRelief(pool,locked,Array(6).fill('T')),/five/)
})
