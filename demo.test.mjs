import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './demo.mjs'
import {replay,observations,eligible} from './scout.mjs'
import {compare,lineup,pressure} from './coverage.mjs'
import {readFileSync} from 'node:fs'
test('Public demo contains only a fictional data set',()=>{
 const html=readFileSync(new URL('index.html',import.meta.url),'utf8')
 assert.doesNotMatch(html,/LOLTMNT|Cloud9|LYON|oracleselixir|local\/games/i)
 assert.match(html,/FICTIONAL DATA/)
 new Function(html.split('<script>')[1].split('</script>')[0])
 const rows=observations(fixture())
 for(const r of rows.filter(r=>r.first))assert.ok(eligible(r,r.picks[0]))
})
test('Amber saves a top option at every evidence threshold',()=>{
 for(const threshold of [1,2,3]){
 const r=replay(fixture(),'demo-15',threshold)
 const [a,b]=compare(r.scenario('Amber'))
 assert.equal(pressure(a.pool,a.locked).cost,1)
 assert.equal(pressure(b.pool,b.locked).cost,2)
 assert.ok(!lineup(a.pool,new Set([...a.locked,'Flint'])))
 assert.ok(lineup(b.pool,new Set([...b.locked,'Flint'])))
 }
})
