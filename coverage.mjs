// Each champion can fill only one role, even if multiple players practice it.
export const roles = ['top', 'jungle', 'mid', 'bot', 'support']

export function lineup(pool, excluded = new Set()) {
  const owner = new Map()
  function assign(role, seen) {
    for (const pick of pool[role]) {
      if (excluded.has(pick) || seen.has(pick)) continue
      seen.add(pick)
      if (!owner.has(pick) || assign(owner.get(pick), seen)) {
        owner.set(pick, role)
        return true
      }
    }
    return false
  }
  for (const role of roles) {
    if (!assign(role, new Set())) return null
  }
  return Object.fromEntries([...owner].map(([pick, role]) => [role, pick]))
}

export function nextGame(pool, games) {
  const locked = new Set()
  for (const {blue, red, bans = []} of games) {
    if (blue.length !== 5 || red.length !== 5) throw Error('Project both complete lineups')
    for (const pick of [...blue, ...red]) {
      if (!pick || locked.has(pick) || bans.includes(pick)) throw Error('Illegal pick: ' + pick)
      locked.add(pick)
    }
  }
  const baseline = lineup(pool, locked)
  if (!baseline) return {baseline, critical: []}
  // A ban outside this witness cannot invalidate this particular assignment.
  const critical = Object.values(baseline).filter(p => !lineup(pool, new Set([...locked, p])))
  return {baseline, critical}
}

// Hall's condition: a subset of r roles must collectively retain r champions.
// The smallest number of removals that breaks any subset is its slack + 1.
export function pressure(pool, locked = new Set()) {
  let best
  for (let mask=1; mask<32; mask++) {
    const group=roles.filter((_,i)=>mask & (1<<i))
    const available=[...new Set(group.flatMap(role=>pool[role]))].filter(p=>!locked.has(p))
    const cost=Math.max(0,available.length-group.length+1)
    if (!best || cost<best.cost || (cost===best.cost && group.length<best.group.length))
      best={group,available,cost,example:available.slice(0,cost)}
  }
  return best
}

export function compare(text) {
  const lines=text.trim().split(/\r?\n/).filter(s=>s.trim())
  if (lines.length!==11) throw Error('Expected five roles, three previous games, nine current picks and two alternatives.')
  const labels=new Map()
  const lists=lines.map((line,i)=>{
    const list=line.split(',').map(raw=>{
      const name=raw.trim().normalize('NFKC')
      if (!name) throw Error('Empty name on line '+(i+1))
      const key=name.toLowerCase()
      if(!labels.has(key)) labels.set(key,name)
      return labels.get(key)
    })
    if(new Set(list).size!==list.length) throw Error('Duplicate on line '+(i+1))
    if(i>=5 && list.length!==[10,10,10,9,1,1][i-5]) throw Error('Check pick count on line '+(i+1))
    return list
  })
  const pool=Object.fromEntries(roles.map((r,i)=>[r,lists[i]]))
  const used=lists.slice(5,9).flat()
  if (new Set(used).size!==39) throw Error('A champion was used twice across the series.')
  const choices=lists.slice(9).flat()
  if(choices[0]===choices[1]) throw Error('Choose distinct alternatives.')
  return choices.map(pick=>{
    if(used.includes(pick)) throw Error(pick+' is already locked.')
    return {pick,pool,locked:new Set([...used,pick])}
  })
}

// Counterfactual only. Never suggest undoing a pick already locked in the series.
export function minimumBanRelief(pool, locked, bans) {
  if (bans.length > 5) throw Error('At most five bans')
  if (!lineup(pool,locked)) return null
  let best = null
  for (let mask=0; mask<2**bans.length; mask++) {
    const lift=bans.filter((_,i)=>mask & (1<<i))
    if (best && best.length<=lift.length) continue
    const remaining=bans.filter((_,i)=>!(mask & (1<<i)))
    if (lineup(pool,new Set([...locked,...remaining]))) best=lift
  }
  return best
}

export function parseSession(raw) {
  if (typeof raw !== 'string' || raw.length > 65536) throw Error('Expected a small DraftPilot file.')
  let state
  try { state=JSON.parse(raw) } catch { throw Error('Cannot read this JSON file.') }
  if (state?.version!==1 || typeof state.scenario!=='string' || !Array.isArray(state.bans))
    throw Error('Unsupported DraftPilot file.')
  const {scenario,bans}=state
  const plans=compare(scenario)
  const available=new Set(Object.values(plans[0].pool).flat())
  if (bans.length>5 || new Set(bans).size!==bans.length ||
      bans.some(p=>!available.has(p)||plans.some(plan=>plan.locked.has(p))))
    throw Error('Invalid, duplicate or locked bans.')
  return {scenario,bans}
}
