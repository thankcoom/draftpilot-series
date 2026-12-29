// An independent check on a small synthetic pool. No files, network or dependencies.
import test from 'node:test'
import assert from 'node:assert/strict'
import {lineup, pressure} from './coverage.mjs'

const pool = {
  top: ['Flex', 'T'],
  jungle: ['Flex', 'J', 'Reserve'],
  mid: ['M', 'M2'],
  bot: ['B', 'B2'],
  support: ['S', 'S2']
}

const names = [...new Set(Object.values(pool).flat())]
const bit = name => 1 << names.indexOf(name)
const mask = picks => picks.reduce((m, name) => m | bit(name), 0)
const picksFor = m => names.filter(name => m & bit(name))

// Ground truth enumerates all role-by-role choices and discards repeated names.
// It does not call the production matcher or the role-subset calculation.
let tuples = [[]]
for (const choices of Object.values(pool)) {
  tuples = tuples.flatMap(row => choices.map(choice => [...row, choice]))
}
const teams = tuples.filter(t => new Set(t).size === 5).map(mask)
const feasible = blocked => teams.some(team => (team & blocked) === 0)
const masks = Array.from({length: 2 ** names.length}, (_, i) => i)
const sizes = masks.map(m => picksFor(m).length)
const bySize = [...masks].sort((a, b) => sizes[a] - sizes[b])

test('a choice in every role can still require starting Flex twice', () => {
  const excluded = new Set(['T', 'J', 'Reserve'])
  assert.ok(Object.values(pool).every(row => row.some(name => !excluded.has(name))))
  assert.equal(feasible(mask([...excluded])), false)
  assert.equal(lineup(pool, excluded), null)
})

test('audit every set of unavailable champions against explicit five-role lineups', t => {
  assert.equal(names.length, 10)
  assert.equal(tuples.length, 48)
  assert.equal(teams.length, 40)
  let naive = 0, valid = 0, falsePositives = 0
  for (const blocked of masks) {
    const excluded = new Set(picksFor(blocked))
    const perRole = Object.values(pool).every(row => row.some(name => !excluded.has(name)))
    const possible = feasible(blocked)
    if (perRole) naive++
    if (possible) valid++
    if (perRole && !possible) falsePositives++

    const actual = lineup(pool, excluded)
    assert.equal(Boolean(actual), possible, 'assignment at mask ' + blocked)
    if (actual) {
      assert.equal(new Set(Object.values(actual)).size, 5)
      for (const [role, options] of Object.entries(pool)) {
        assert.ok(options.includes(actual[role]) && !excluded.has(actual[role]))
      }
    }
    // Try the smallest further removals first. A broken lineup needs zero bans.
    const extra = bySize.find(m => !(blocked & m) && !feasible(blocked | m))
    const {cost, example} = pressure(pool, excluded)
    assert.equal(cost, sizes[extra], 'minimum ban count at mask ' + blocked)
    assert.equal(example.length, cost)
    assert.equal(new Set(example).size, cost)
    assert.ok(example.every(name => names.includes(name) && !excluded.has(name)))
    assert.equal(feasible(blocked | mask(example)), false, 'ban example at mask ' + blocked)
  }
  assert.deepEqual([masks.length, naive, valid, falsePositives], [1024, 297, 270, 27])
  t.diagnostic(`Synthetic subsets: ${masks.length}. Per-role count: ${naive}. Valid lineups: ${valid}. False positives: ${falsePositives}.`)
})
