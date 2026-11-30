import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseItem,matchStats,tradeBase,tradeQuery,checkMap,parseLog,parseRates,inventory,inventoryValue,regexFor} from '../ui/domain.mjs'

export const weapon=`Item Class: Bows
Rarity: Rare
Ash Branch
Spine Bow
--------
Physical Damage: 18-36 (augmented)
Elemental Damage: 10-22 (augmented), 10-22 (augmented)
Attacks per Second: 1.50 (augmented)
--------
Item Level: 75
--------
{ Prefix Modifier "Healthy" (Tier: 2) }
+42(40-49) to maximum Life
{ Suffix Modifier "of Skill" (Tier: 3) }
18(16-20)% increased Attack Speed`
export const mapItem=`Item Class: Maps
Rarity: Rare
Hex March
Cemetery Map
--------
Map Tier: 10
--------
Players cannot Regenerate Life, Mana or Energy Shield
Monsters have 110% increased Critical Hit Chance
--------
Item Quantity: +76% (augmented)
Monster Pack Size: +25% (augmented)
--------`

test('English advanced item copy, range normalization and DPS',()=>{
 const item=parseItem(weapon.replaceAll('\n','\r\n'))
 assert.equal(item.base,'Spine Bow')
 assert.equal(item.pdps,40.5)
 assert.equal(item.edps,48)
 assert.deepEqual(item.mods.map(row=>[row.text,row.tier]),[['+42 to maximum Life',2],['18% increased Attack Speed',3]])
 const [life]=matchStats(item,[{id:'explicit',entries:[{id:'explicit.life',text:'# to maximum Life'}]}])
 assert.equal(life.id,'explicit.life')
 assert.deepEqual(tradeQuery(item,[life]).query.stats[0].filters,[{id:'explicit.life',value:{min:42}}])
 assert.equal(parseItem('unrelated log'),null)
})
test('combination warnings attach to matching modifiers',()=>{
 const map=parseItem(mapItem)
 assert.equal(map.kind,'map')
 assert.equal(map.fields['Monster Pack Size'],'+25% (augmented)')
 assert.deepEqual(tradeQuery(map).query.filters.map_filters.filters.map_tier,{min:10,max:10})
 const result=checkMap(map,[{pattern:'critical && cannot regenerate',level:'danger',reason:'test'}])
 assert.equal(result.status,'danger')
 assert.deepEqual(result.rows.map(row=>row.level),['danger','danger'])
})
test('Client.txt instance, zone and trading coordinates',()=>{
 const head='2026/11/30 14:08:26 123 [INFO Client 42] '
 assert.equal(parseLog(head+'You have entered The Twilight Strand.').name,'The Twilight Strand')
 assert.equal(parseLog(head+'Generating level 75 area "MapWorldsCrypt" with seed 1234').seed,'1234')
 const trade=parseLog(head+'@From <Guild> Exile: Hi, I would like to buy your Glass Shank listed for 2 divine in Standard (stash tab "Trade"; position: left 2, top 4)')
 assert.deepEqual([trade.type,trade.player,trade.item,trade.price,trade.league,trade.tab,trade.x,trade.y],['trade','Exile','Glass Shank','2 divine','Standard','Trade',2,4])
 assert.equal(parseLog(head+'@From Exile: Hi friend'),null)
 const bulk=parseLog(head+"@From Exile: Hi, I'd like to buy your 5 Divine Orb for my 500 Chaos Orb in Standard.")
 assert.deepEqual([bulk.item,bulk.price,bulk.league],['5 Divine Orb','500 Chaos Orb','Standard'])
})
test('currency market conversion and unpriced stock',()=>{
 const core={primary:'chaos',rates:{divine:.005},items:[{id:'chaos',name:'Chaos Orb'},{id:'divine',name:'Divine Orb'}]}
 const rates=parseRates({data:{core,items:[{id:'exalted',name:'Exalted Orb'}],lines:[{id:'exalted',primaryValue:4},{id:'divine',primaryValue:200}]}})
 assert.equal(rates.find(row=>row.id==='chaos').chaos,1)
 assert.equal(rates.find(row=>row.id==='divine').divine,1)
 assert.equal(rates.find(row=>row.id==='exalted').divine,.02)
 const fragments=parseRates({kind:'Fragment',data:{core,lines:[{id:'fragment',primaryValue:20}]}})
 assert.deepEqual(fragments.map(row=>[row.id,row.divine]),[['fragment',.1]])
 assert.deepEqual(parseRates({data:{core:{primary:'chaos',items:[]},lines:[]}}),[])
 assert.deepEqual(inventoryValue(inventory('Exalted Orb; 30\nUnknown; 2'),rates),{total:.6,unknown:['Unknown']})
 assert.throws(()=>inventory('Unknown; -3'))
})
test('search strings escape regex operators',()=>{
 assert.equal(regexFor(['+Fire','Life','!Reflect']),'"\\+Fire|Life" !"Reflect"')
})

test('magic base names and Path of Building modifiers',()=>{
 const magic=parseItem('Item Class: Bows\nRarity: Magic\nHeavy Spine Bow of the Pugilist')
 const base=tradeBase(magic,[{entries:[{type:'Bow'},{type:'Spine Bow'}]}])
 assert.equal(tradeQuery(magic,[],base).query.type,'Spine Bow')
 const pob=parseItem('Rarity: RARE\nAsh Nail\nTwo-Stone Ring\nImplicits: 1\n+16% to Fire and Cold Resistances\n{crafted}+42 to maximum Life')
 assert.deepEqual(pob.mods.map(mod=>mod.type),['implicit','crafted'])
})
