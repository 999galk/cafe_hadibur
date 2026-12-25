import * as logout from './api/auth/logout.js'
import * as otpRequest from './api/auth/otp/request.js'
import * as otpVerify from './api/auth/otp/verify.js'
import * as me from './api/me.js'
import * as events from './api/owner/events.js'
import * as rotateQr from './api/owner/rotate-qr.js'
import * as staffById from './api/owner/staff/by-id.js'
import * as staffList from './api/owner/staff/index.js'
import * as summary from './api/owner/summary.js'
import * as staffLogin from './api/staff/login.js'
import * as staffLogout from './api/staff/logout.js'
import * as lookup from './api/staff/lookup.js'
import * as staffMe from './api/staff/me.js'
import * as punch from './api/staff/punch.js'
import * as redeem from './api/staff/redeem.js'
import * as undo from './api/staff/undo.js'

// [method, path pattern (":name" = param), handler(context)]
export const ROUTES = [
  ['POST', '/api/auth/otp/request', otpRequest.onRequestPost],
  ['POST', '/api/auth/otp/verify', otpVerify.onRequestPost],
  ['POST', '/api/auth/logout', logout.onRequestPost],
  ['GET', '/api/me', me.onRequestGet],
  ['PATCH', '/api/me', me.onRequestPatch],
  ['DELETE', '/api/me', me.onRequestDelete],
  ['POST', '/api/staff/login', staffLogin.onRequestPost],
  ['POST', '/api/staff/logout', staffLogout.onRequestPost],
  ['GET', '/api/staff/me', staffMe.onRequestGet],
  ['GET', '/api/staff/lookup', lookup.onRequestGet],
  ['POST', '/api/staff/punch', punch.onRequestPost],
  ['POST', '/api/staff/redeem', redeem.onRequestPost],
  ['POST', '/api/staff/undo', undo.onRequestPost],
  ['GET', '/api/owner/staff', staffList.onRequestGet],
  ['POST', '/api/owner/staff', staffList.onRequestPost],
  ['PATCH', '/api/owner/staff/:id', staffById.onRequestPatch],
  ['GET', '/api/owner/events', events.onRequestGet],
  ['GET', '/api/owner/summary', summary.onRequestGet],
  ['POST', '/api/owner/rotate-qr', rotateQr.onRequestPost],
]

function matchPath(pattern, pathname) {
  const want = pattern.split('/')
  const got = pathname.replace(/\/+$/, '').split('/')
  if (want.length !== got.length) return null
  const params = {}
  for (let i = 0; i < want.length; i++) {
    if (want[i].startsWith(':')) params[want[i].slice(1)] = decodeURIComponent(got[i])
    else if (want[i] !== got[i]) return null
  }
  return params
}

// { handler, params } | { status: 404 | 405 }
export function matchRoute(method, pathname, routes = ROUTES) {
  let pathMatched = false
  for (const [m, pattern, handler] of routes) {
    const params = matchPath(pattern, pathname)
    if (!params) continue
    pathMatched = true
    if (m === method) return { handler, params }
  }
  return { status: pathMatched ? 405 : 404 }
}
