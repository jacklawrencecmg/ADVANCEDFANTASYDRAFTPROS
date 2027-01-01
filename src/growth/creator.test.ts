import {expect,it} from 'vitest'
import {creatorPages} from './creator'
import type {Pair} from './comparisons'

it('builds trackable publication packages and sandboxed embeds from the existing comparison',()=>{
  const pair={path:'/compare/a/b/',a:{slug:'a',name:'Name A',tradeVal:5000},b:{slug:'b',name:'Name B',tradeVal:4800}} as Pair
  const {kit,widget,media}=creatorPages(pair,{season:'2026',retrievedAt:'2026-12-29T00:00:00.000Z'})
  expect(kit.posts).toHaveLength(7)
  expect(kit.posts[0].text).toContain('utm_source=x')
  expect(kit.caption).toContain('200 point gap')
  expect(kit.iframe).toContain('sandbox="allow-popups allow-popups-to-escape-sandbox"')
  expect(kit.storyboard.reduce((sum,part)=>sum+part.seconds,0)).toBe(18)
  expect(widget).not.toContain('<script')
  expect(media).toContain('noindex')
  expect(widget).toContain('noindex')
})
