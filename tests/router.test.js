import { describe, expect, it } from 'vitest'
import { ROUTES, matchRoute } from '../server/router.js'

describe('API router', () => {
  it('matches method + path', () => {
    expect(matchRoute('POST', '/api/staff/punch').handler).toBeTypeOf('function')
    expect(matchRoute('GET', '/api/me/').handler).toBeTypeOf('function')
  })
  it('extracts params', () => {
    expect(matchRoute('PATCH', '/api/owner/staff/abc-123').params).toEqual({ id: 'abc-123' })
  })
  it('405 for a known path with the wrong method, 404 otherwise', () => {
    expect(matchRoute('GET', '/api/staff/punch')).toEqual({ status: 405 })
    expect(matchRoute('GET', '/api/nope')).toEqual({ status: 404 })
    expect(matchRoute('PATCH', '/api/owner/staff/a/b')).toEqual({ status: 404 })
  })
  it('every route has a handler', () => {
    for (const [method, path, handler] of ROUTES) expect(handler, `${method} ${path}`).toBeTypeOf('function')
  })
})
