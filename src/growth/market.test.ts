import {expect,it} from 'vitest'
import {snapshot,movements} from './market'
import {MODEL_ID} from '../afdp-value-intelligence'
const provider={source:'test',season:'2026',retrievedAt:'2026-11-21T00:00:00.000Z'}
const player={name:'Sample',pos:'RB',valuationStatus:'projection estimate',valuationModel:MODEL_ID,tradeVal:500,seasonEvidence:{name:'Sample',id:'1',pos:'RB',team:'NE',age:23,injury:null,projection:{ppr:150,std:135}}}
const now=Date.parse(provider.retrievedAt)
it('requires complete dated observations and rejects corrupted sources',()=>{
  expect(()=>snapshot([player,player],'PPR',provider,now)).toThrow()
  expect(()=>snapshot([{...player,tradeVal:NaN}],'PPR',provider,now)).toThrow()
  expect(()=>snapshot([player],'PPR',provider,now+8*86400000)).toThrow()
})
it('never backfills missing dates or crosses formats, models, seasons or sources',()=>{
  const current=snapshot([player],'PPR',provider,now)
  const prior=snapshot([{...player,tradeVal:475}],'PPR',{...provider,retrievedAt:'2026-11-14T00:00:00.000Z'},now)
  expect(movements(current,[prior],7)?.[0].delta).toBe(25)
  expect(movements(current,[prior],30)).toBeNull()
  expect(movements(current,[prior,prior],7)).toBeNull()
  for(const key of ['context','model','season','source'])expect(movements(current,[{...prior,[key]:'other'}],7)).toBeNull()
})
