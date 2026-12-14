import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TYPERT } from '../lib/typert.host.js'

test('both Typert readers require an exact session ID and turn start sequence', () => {
  const invocation = TYPERT.invocations[0]
  const request = invocation.parameters[0].codec
  for (const schema of [request.schema, request.create()]) {
    assert.equal(schema.safeParse({ sessionId: 'session', startSeq: 0 }).success, true)
    assert.equal(schema.safeParse({ sessionId: '', startSeq: 0 }).success, false)
    assert.equal(schema.safeParse({ sessionId: 'session' }).success, false)
    for (const startSeq of [-1, 0.5, 2 ** 53, '1']) {
      assert.equal(schema.safeParse({ sessionId: 'session', startSeq }).success, false)
    }
  }
  for (const schema of [invocation.result.schema, invocation.result.create()]) {
    assert.equal(schema.safeParse({ accepted: true }).success, true)
    assert.equal(schema.safeParse({ accepted: false }).success, false)
  }
})
