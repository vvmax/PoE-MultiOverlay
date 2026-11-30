import {test} from 'node:test'
import assert from 'node:assert/strict'
import {labLocation,labRoute,parseLabLayout} from '../ui/lab.mjs'

export const labFixture={
 difficulty:'Uber',date:'2026-11-30',rooms:[
   {id:'1',name:'estate walkways',areacode:'endgame_labyrinth_oh_start',contents:['darkshrine'],exits:{N:'2',E:'3'}},
   {id:'2',name:'mansion halls',areacode:'endgame_labyrinth_first',contents:['golden-key'],exits:{}},
   {id:'3',name:"aspirant's trial",areacode:'endgame_labyrinth_boss_1',contents:[],exits:{E:'4'}},
   {id:'4',name:'mansion halls',areacode:'endgame_labyrinth_second_#',contents:['argus'],exits:{N:'5'}},
   {id:'5',name:"aspirant's trial",areacode:'endgame_labyrinth_boss_1',contents:[],exits:{}}
 ]
}

test('Lab Compass detects repeated room names from transitions and area codes',()=>{
 const layout=parseLabLayout(JSON.stringify(labFixture))
 assert.deepEqual(labLocation(layout,[],"Aspirants' Plaza"),['plaza'])
 assert.deepEqual(labLocation(layout,[],'Mansion Halls'),['2','4'])
 assert.deepEqual(labLocation(layout,['1'],'Mansion Halls'),['2'])
 assert.deepEqual(labLocation(layout,[],'Mansion Halls','EndGame_Labyrinth_Second_01'),['4'])
 assert.deepEqual(labLocation(layout,['4'],"Aspirant's Trial",'endgame_labyrinth_boss_1'),['5'])
 assert.deepEqual(labLocation(layout,['5'],'The Coast'),[])
})

test('routes follow known exits and avoid backwards travel across Izaro',()=>{
 const layout=parseLabLayout(JSON.stringify(labFixture))
 assert.deepEqual(labRoute(layout,'plaza').map(({dir,to})=>[dir,to]),[['NW','1'],['E','3']])
 assert.deepEqual(labRoute(layout,'3').map(step=>step.to),['4','5'])
 assert.deepEqual(labRoute(layout,'2','3').map(step=>step.to),['1','3'])
 assert.deepEqual(labRoute(layout,'4','1'),[])
 assert.throws(()=>parseLabLayout('{"difficulty":"Uber","rooms":[]}'))
 const broken=structuredClone(labFixture)
 broken.rooms[0].exits.N='999'
 assert.throws(()=>parseLabLayout(JSON.stringify(broken)))
})
