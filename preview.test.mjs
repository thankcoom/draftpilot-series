import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
class Element {
  children=[]
  append(e){this.children.push(e);e.parentElement=this}
  replaceChildren(){this.children=[]}
  setAttribute(key,value){this[key]=value}
}
function mount(){
 const ids={}
 const html=readFileSync(new URL('./preview.html',import.meta.url),'utf8')
 new Function('document',html.split('<script>')[1].split('</script>')[0])({
  getElementById:k=>ids[k]??=new Element(),createElement:()=>new Element()
 })
 return ids
}
test('multiple bans, five-ban limit, undo and clear',()=>{
 const ui=mount()
 const [clear,undo,...picks]=ui.controls.children
 clear.onclick()
 for(const p of picks.slice(0,5))p.onclick()
 assert.equal(picks[5].disabled,true)
 assert.match(ui.counter.textContent,/^5 /)
 picks[1].onclick()
 assert.equal(picks[5].disabled,false)
 undo.onclick()
 assert.match(ui.counter.textContent,/^5 /)
 clear.onclick()
 assert.match(ui.counter.textContent,/^0 /)
 undo.onclick()
 assert.match(ui.counter.textContent,/^5 /)
})
test('blocked lineups and stale export guard',()=>{
 const ui=mount()
 ui.controls.children.find(b=>b.textContent==='Mid A').onclick()
 ui.controls.children.find(b=>b.textContent==='Mid B').onclick()
 assert.match(ui.brief.textContent,/Neither/)
 ui.data.value='bad'
 ui.data.oninput()
 ui.apply.onclick()
 assert.equal(ui.export.disabled,true)
 ui.reset.onclick()
 assert.equal(ui.export.disabled,false)
})
test('all immediate ban threats are shown even for flex picks and disappear at budget limit',()=>{
 const ui=mount()
 const [clear,undo,...picks]=ui.controls.children
 clear.onclick()
 const threats=i=>ui.cards.children[i].children.find(c=>c.textContent.startsWith('Every single ban'))
 assert.match(threats(0).textContent,/Flex/)
 assert.match(threats(0).textContent,/Top A/)
 assert.equal(threats(1),undefined)
 for(const name of ['Flex','Mid A','Bot A','Support A','Top A']) picks.find(b=>b.textContent===name).onclick()
 assert.equal(threats(0),undefined)
 assert.equal(threats(1),undefined)
 undo.onclick()
 assert.ok(threats(1))
})

test('open scenario restores saved bans including an empty selection',async()=>{
 const ui=mount()
 const scenario=ui.data.value
 for(const bans of [['Mid A','Support A'],[]]){
  ui.file.files=[{text:async()=>JSON.stringify({version:1,scenario,bans})}]
  await ui.file.onchange()
  assert.equal(ui.counter.textContent,bans.length+' / 5 banned · '+(bans.join(' + ')||'None'))
  assert.ok(ui.controls.children[1].disabled)
 }
})
test('invalid files leave the current comparison intact',async()=>{
 const ui=mount()
 const scenario=ui.data.value
 const prior=ui.counter.textContent
 for(const bans of [['Reserve'],['Flex','Flex'],['unknown'],['Flex','Mid A','Mid B','Bot A','Bot B','Top A']]){
  ui.file.files=[{text:async()=>JSON.stringify({version:1,scenario,bans})}]
  await ui.file.onchange()
  assert.match(ui.notice.textContent,/unchanged/)
  assert.equal(ui.counter.textContent,prior)
 }
})
test('saving is disabled until edits are validated',()=>{
 const ui=mount()
 ui.data.oninput()
 assert.equal(ui.save.disabled,true)
 ui.apply.onclick({type:'click'})
 assert.equal(ui.save.disabled,false)
})
