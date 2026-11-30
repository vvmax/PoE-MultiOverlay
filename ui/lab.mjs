export const labDirections={NW:'↖',N:'↑',NE:'↗',W:'←',C:'◇',E:'→',SW:'↙',S:'↓',SE:'↘'}
const directions=Object.keys(labDirections)
const trial="aspirant's trial"
const normalize=name=>name.trim().toLowerCase().replace(/’/g,"'").replace(/^aspirants' plaza$/,"aspirant's plaza")
const title=name=>name.replace(/\b[a-z]/g,letter=>letter.toUpperCase()).replace(/'S\b/g,"'s")
const invalid=()=>Error('Не удалось прочитать раскладку Lab Compass.')

export function parseLabLayout(text){
  if(text.length>250000)throw invalid()
  const data=JSON.parse(text.replace(/^\uFEFF/,''))
  if(!Array.isArray(data?.rooms)||!data.rooms.length||data.rooms.length>100||
    !['Normal','Cruel','Merciless','Uber'].includes(data.difficulty)||
    typeof data.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(data.date))throw invalid()
  const rooms=data.rooms.map(raw=>{
    const {id,name,areacode,contents,exits}=raw||{}
    if((typeof id!=='string'&&typeof id!=='number')||!/^\d{1,6}$/.test(String(id))||
      typeof name!=='string'||!name.trim()||name.length>100||
      !Array.isArray(contents)||contents.some(value=>typeof value!=='string')||
      !exits||typeof exits!=='object'||Array.isArray(exits))throw invalid()
    return {id:String(id),name:title(name.trim()),area:typeof areacode==='string'?areacode.toLowerCase():'',
      contents,exits:Object.entries(exits).filter(([dir])=>directions.includes(dir)).map(([dir,id])=>({dir,to:String(id)}))}
  })
  const byId=new Map(rooms.map(room=>[room.id,room]))
  if(byId.size!==rooms.length||rooms.some(room=>room.exits.some(exit=>exit.to!==room.id&&!byId.has(exit.to))))throw invalid()
  for(const room of rooms){
    for(const exit of [...room.exits]){
      const next=byId.get(exit.to)
      if(exit.dir==='C'||next===room||normalize(room.name)===trial||next.exits.some(edge=>edge.to===room.id&&edge.dir!=='C'))continue
      next.exits.push({dir:'',to:room.id})
    }
  }
  rooms.unshift({id:'plaza',name:"Aspirants' Plaza",area:'labyrinth_airlock',contents:[],exits:[{dir:'NW',to:rooms[0].id}]})
  return {date:data.date,difficulty:data.difficulty,rooms}
}

export function labLocation(layout,previousIds,zone,area=''){
  const rooms=layout?.rooms||[]
  const matching=rooms.filter(room=>normalize(room.name)===normalize(zone))
  if(!matching.length)return []
  const reachable=new Set(rooms.filter(room=>previousIds.includes(room.id)).flatMap(room=>room.exits.map(exit=>exit.to)))
  const adjacent=matching.filter(room=>reachable.has(room.id))
  const code=area.toLowerCase()
  const exact=matching.filter(room=>room.area&&(room.area===code||(room.area.endsWith('#')&&code.startsWith(room.area.slice(0,-1)))))
  const adjacentExact=exact.filter(room=>reachable.has(room.id))
  const previous=matching.filter(room=>previousIds.includes(room.id))
  const candidates=[adjacentExact,exact,adjacent,previous,matching].find(group=>group.length)
  return candidates.map(room=>room.id)
}

export function labRoute(layout,startId,goalId){
  const byId=new Map(layout.rooms.map(room=>[room.id,room]))
  const start=byId.get(startId)
  if(!start)return []
  const nextTrial=room=>normalize(room.name)===trial&&room.id!==startId
  const queue=[{room:start,steps:[]}]
  const visited=new Set([startId])
  for(let index=0;index<queue.length;index++){
    const {room,steps}=queue[index]
    if(goalId?room.id===goalId:nextTrial(room))return steps
    const exits=room.exits.filter(exit=>exit.dir&&exit.dir!=='C').concat(room.exits.filter(exit=>!exit.dir))
    for(const exit of exits){
      if(visited.has(exit.to))continue
      visited.add(exit.to)
      const next=byId.get(exit.to)
      queue.push({room:next,steps:[...steps,{...exit,name:next.name}]})
    }
  }
  return []
}
