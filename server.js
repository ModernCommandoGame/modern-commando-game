const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
app.use(express.static(__dirname));
const players = new Map();
const rooms = new Map();
const WEAPONS = { rifle:{mag:30,damage:25,rate:180,range:42}, smg:{mag:40,damage:15,rate:95,range:28}, sniper:{mag:5,damage:80,rate:900,range:75} };
const clamp=(n,a,b)=>Number.isFinite(n)?Math.max(a,Math.min(b,n)):0;
function roomFor(id){const p=players.get(id);return p&&rooms.get(p.room);}
function makeRoom(name){if(!rooms.has(name)){const bots=[];for(let i=0;i<7;i++)bots.push({id:`bot-${name}-${i}`,name:`Enemy ${i+1}`,x:(Math.random()-.5)*55,z:(Math.random()-.5)*55,y:0,rot:Math.random()*6.28,hp:100,alive:true,respawnAt:0});rooms.set(name,{name,bots,zone:48,started:Date.now(),lastZone:Date.now()});}return rooms.get(name);}
function publicState(room){const ps=[...players.values()].filter(p=>p.room===room.name).map(p=>({id:p.id,name:p.name,x:p.x,y:p.y,z:p.z,rot:p.rot,hp:p.hp,alive:p.alive,kills:p.kills}));return {players:ps,bots:room.bots.map(b=>({id:b.id,name:b.name,x:b.x,y:b.y,z:b.z,rot:b.rot,hp:b.hp,alive:b.alive})),zone:room.zone};}
function broadcast(room){io.to(room.name).emit('state',publicState(room));}
function nearestTarget(shooter,room,yaw,pitch,range){const sx=shooter.x,sz=shooter.z,dx=-Math.sin(yaw),dz=-Math.cos(yaw);let best=null,bestDist=range;
 const candidates=[...players.values()].filter(p=>p.room===room.name&&p.id!==shooter.id&&p.alive).concat(room.bots.filter(b=>b.alive));
 for(const t of candidates){const vx=t.x-sx,vz=t.z-sz,dist=Math.hypot(vx,vz);if(dist<1||dist>bestDist)continue;const dot=(vx*dx+vz*dz)/dist;const angle=Math.acos(clamp(dot,-1,1));if(angle<0.20){best=t;bestDist=dist;}}
 return best;
}
io.on('connection',socket=>{
 socket.on('join',data=>{const name=String(data?.name||'Commando').slice(0,16);const roomName=String(data?.room||'public').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,20)||'public';const room=makeRoom(roomName);
 const p={id:socket.id,name,room:roomName,x:(Math.random()-.5)*18,y:0,z:(Math.random()-.5)*18,rot:0,hp:100,alive:true,kills:0,weapon:'rifle',ammo:30,lastShot:0,reloading:false,medkits:2};players.set(socket.id,p);socket.join(roomName);socket.data.room=roomName;socket.emit('joined',{room:roomName});socket.emit('inventory',{ammo:p.ammo,weapon:p.weapon,medkits:p.medkits,hp:p.hp});io.to(roomName).emit('message',`${name} मैच में शामिल हुआ`);broadcast(room);});
 socket.on('move',v=>{const p=players.get(socket.id);if(!p||!v||!p.alive)return;p.x=clamp(Number(v.x),-52,52);p.y=clamp(Number(v.y),0,5);p.z=clamp(Number(v.z),-52,52);p.rot=clamp(Number(v.rot),-1000,1000);});
 socket.on('select-weapon',w=>{const p=players.get(socket.id);if(!p||!WEAPONS[w])return;p.weapon=w;p.ammo=WEAPONS[w].mag;p.reloading=false;socket.emit('inventory',{ammo:p.ammo,weapon:p.weapon,hp:p.hp,medkits:p.medkits});});
 socket.on('reload',()=>{const p=players.get(socket.id);if(!p||!p.alive||p.reloading)return;const cap=WEAPONS[p.weapon].mag;if(p.ammo>=cap)return;p.reloading=true;setTimeout(()=>{if(players.get(socket.id)!==p)return;p.ammo=cap;p.reloading=false;socket.emit('inventory',{ammo:p.ammo,weapon:p.weapon,hp:p.hp,medkits:p.medkits});socket.emit('message','Reload पूरा हुआ');},1400);});
 socket.on('shoot',data=>{const p=players.get(socket.id),room=roomFor(socket.id);if(!p||!room||!p.alive||p.reloading)return;const w=WEAPONS[p.weapon],now=Date.now();if(now-p.lastShot<w.rate)return;if(p.ammo<=0){socket.emit('message','Ammo खत्म! Reload करें');return;}p.lastShot=now;p.ammo--;const yaw=clamp(Number(data?.yaw),-1000,1000);const target=nearestTarget(p,room,yaw,Number(data?.pitch)||0,w.range);let hit=false,down=false;
 if(target){target.hp-=w.damage;hit=true;if(!target.id.startsWith('bot-')){const victimSocket=io.sockets.sockets.get(target.id);if(victimSocket)victimSocket.emit('inventory',{ammo:target.ammo,weapon:target.weapon,hp:target.hp,medkits:target.medkits});}if(target.hp<=0){target.hp=0;target.alive=false;down=true;p.kills++;if(target.id.startsWith('bot-')){target.respawnAt=Date.now()+9000;}else{const victim=io.sockets.sockets.get(target.id);if(victim)victim.emit('message','आपको Knock Out किया गया! कुछ सेकंड में Respawn होगा');setTimeout(()=>{const still=players.get(target.id);if(still&&still.room===p.room){still.hp=100;still.alive=true;still.x=(Math.random()-.5)*16;still.z=(Math.random()-.5)*16;io.to(still.id).emit('respawn',{hp:100});broadcast(room);}},5000);}}}
 socket.emit('shot-result',{ammo:p.ammo,hit,down,kills:p.kills,weapon:p.weapon,targetHp:target?.hp??null});broadcast(room);
 });
 socket.on('use-medkit',()=>{const p=players.get(socket.id);if(!p||!p.alive||p.medkits<=0||p.hp>=100)return;p.medkits--;p.hp=Math.min(100,p.hp+50);socket.emit('inventory',{ammo:p.ammo,weapon:p.weapon,hp:p.hp,medkits:p.medkits});socket.emit('message','Medkit इस्तेमाल हुआ (+50 HP)');});
 socket.on('disconnect',()=>{const p=players.get(socket.id);if(p){players.delete(socket.id);const r=rooms.get(p.room);if(r)broadcast(r);io.to(p.room).emit('message',`${p.name} मैच से बाहर हो गया`);}});
});
setInterval(()=>{for(const room of rooms.values()){
 const elapsed=(Date.now()-room.started)/1000;room.zone=Math.max(10,48-elapsed*.12);
 for(const b of room.bots){if(!b.alive){if(Date.now()>b.respawnAt){b.alive=true;b.hp=100;b.x=(Math.random()-.5)*room.zone*1.5;b.z=(Math.random()-.5)*room.zone*1.5;}continue;}
 const living=[...players.values()].filter(p=>p.room===room.name&&p.alive);if(living.length){const target=living.reduce((a,p)=>Math.hypot(p.x-b.x,p.z-b.z)<Math.hypot(a.x-b.x,a.z-b.z)?p:a,living[0]);const d=Math.hypot(target.x-b.x,target.z-b.z);if(d>5&&d<35){b.x+=(target.x-b.x)/d*.09;b.z+=(target.z-b.z)/d*.09;b.rot=Math.atan2(-(target.x-b.x),-(target.z-b.z));}if(d<13&&Math.random()<.025){target.hp=Math.max(0,target.hp-5);const s=io.sockets.sockets.get(target.id);if(s)s.emit('inventory',{ammo:target.ammo,weapon:target.weapon,hp:target.hp,medkits:target.medkits});if(target.hp<=0){target.alive=false;setTimeout(()=>{if(players.has(target.id)){target.hp=100;target.alive=true;target.x=(Math.random()-.5)*14;target.z=(Math.random()-.5)*14;io.to(target.id).emit('respawn',{hp:100});}},5000);}}}}
 for(const p of players.values()){if(p.room!==room.name||!p.alive)continue;if(Math.hypot(p.x,p.z)>room.zone){p.hp=Math.max(0,p.hp-2);const s=io.sockets.sockets.get(p.id);if(s)s.emit('inventory',{ammo:p.ammo,weapon:p.weapon,hp:p.hp,medkits:p.medkits});if(p.hp<=0){p.alive=false;if(s)s.emit('message','Safe Zone के बाहर थे! Respawn होगा');setTimeout(()=>{if(players.has(p.id)){p.hp=100;p.alive=true;p.x=0;p.z=0;io.to(p.id).emit('respawn',{hp:100});}},5000);}}}
 broadcast(room);
}},250);
const PORT=process.env.PORT||3000;server.listen(PORT,'0.0.0.0',()=>console.log(`Battle Royale server running on port ${PORT}`));
