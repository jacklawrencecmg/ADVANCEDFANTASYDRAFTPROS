import {it,expect} from 'vitest'
import {seat,rewind,chooseOpponent} from './Draft'
const qb={name:'A',pos:'QB',tradeVal:100}
const wr={name:'B',pos:'WR',tradeVal:95}
const log=[{team:'Team 1',isUser:false,player:qb,pick:1}]
it('uses linear and snake turns including the double pick',()=>{
  expect([8,9,10,16,17].map(i=>seat(i,8,true))).toEqual([8,8,7,1,1])
  expect(seat(9,8,false)).toBe(1)
})
it('uses superflex needs and restores subsequent picks when the user undoes a selection',()=>{
  expect(chooseOpponent([qb,wr],log,'Team 1',false)).toBe(wr)
  expect(chooseOpponent([qb,wr],log,'Team 1',true)).toBe(qb)
  expect(rewind(log,[])).toBeNull()
  const pick={team:'You',isUser:true,player:wr,pick:2}
  const next={team:'Team 2',isUser:false,player:{...qb,name:'C'},pick:3}
  expect(rewind([...log,pick,next],[])).toEqual({pick:2,available:[next.player,wr],history:log,roster:[]})
})
