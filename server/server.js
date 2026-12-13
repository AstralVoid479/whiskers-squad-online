'use strict';
const path=require('node:path');
const http=require('node:http');
const express=require('express');
const {Server}=require('socket.io');
const PORT=Number(process.env.PORT||3000),MAX_PLAYERS=5;
const CAT_IDS=['black','white','gray','brown','orange','toxi'];
const rooms=new Map(),app=express(),server=http.createServer(app);
const io=new Server(server,{cors:{origin:process.env.CORS_ORIGIN||'*',methods:['GET','POST']},pingInterval:10000,pingTimeout:20000,maxHttpBufferSize:2e6});
app.get('/',(_req,res)=>res.sendFile(path.join(__dirname,'..','public','game.html')));
app.get('/game',(_req,res)=>res.sendFile(path.join(__dirname,'..','public','game.html')));
app.get('/test-lobby',(_req,res)=>res.sendFile(path.join(__dirname,'..','public','test-lobby.html')));
app.use(express.static(path.join(__dirname,'..','public')));
app.use('/client',express.static(path.join(__dirname,'..','client')));
app.get('/health',(_req,res)=>res.json({ok:true,service:'whisker-squad-online-update-1-alpha',rooms:rooms.size}));
function makeCode(){const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let c;do{c=Array.from({length:6},()=>a[Math.floor(Math.random()*a.length)]).join('');}while(rooms.has(c));return c;}
function cleanName(v){return String(v||'Player').trim().replace(/[<>]/g,'').slice(0,18)||'Player';}
function cleanText(v){return String(v||'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,300);}
function freeCat(r){const used=new Set([...r.players.values()].map(p=>p.catId).filter(Boolean));return CAT_IDS.find(id=>!used.has(id))||null;}
function publicRoom(r){return{code:r.code,name:r.name,visibility:r.visibility,status:r.status,hostId:r.hostId,paused:Boolean(r.paused),toxiEnabled:Boolean(r.toxiEnabled),maxPlayers:MAX_PLAYERS,players:[...r.players.values()].map(p=>({id:p.id,name:p.name,catId:p.catId,ready:true,connected:p.connected,spectating:!p.catId}))};}
function publicServers(){return[...rooms.values()].filter(r=>r.visibility==='public'&&r.players.size>0).map(r=>({code:r.code,name:r.name,visibility:r.visibility,status:r.status,players:r.players.size,maxPlayers:MAX_PLAYERS})).sort((a,b)=>a.name.localeCompare(b.name));}
function emitServerList(){io.emit('servers:list',publicServers());}
function notify(r,text,type='info'){io.to(r.code).emit('room:notification',{text,type,at:Date.now()});}
function emitRoom(r){io.to(r.code).emit('room:state',publicRoom(r));emitServerList();}
function getRoom(s){return s.data.roomCode?rooms.get(s.data.roomCode):null;}
function err(s,message){s.emit('app:error',{message});}
function leave(s){const r=getRoom(s);if(!r)return;const p=r.players.get(s.id);if(p)r.players.delete(s.id);s.leave(r.code);s.data.roomCode=null;if(!r.players.size){rooms.delete(r.code);emitServerList();return;}if(r.hostId===s.id){r.hostId=r.players.keys().next().value;const next=r.players.get(r.hostId);notify(r,`${next?.name||'Nowy gracz'} został hostem pokoju.`);}if(p)notify(r,`${p.name} opuścił serwer.`,'leave');emitRoom(r);}
function player(s,name,r){return{id:s.id,name:cleanName(name),catId:freeCat(r),ready:true,connected:true,input:{x:0,y:0,attack:false,aimAngle:null}};}
io.on('connection',s=>{
 s.emit('server:hello',{maxPlayers:MAX_PLAYERS,catIds:CAT_IDS});
 s.on('servers:list:request',()=>s.emit('servers:list',publicServers()));
 s.on('room:create',({name,roomName,visibility}={})=>{if(getRoom(s))leave(s);const code=makeCode(),mode=visibility==='public'?'public':'private',r={code,name:cleanName(roomName||'Whiskers Squad Server'),visibility:mode,status:'playing',hostId:s.id,paused:false,toxiEnabled:false,players:new Map(),chat:[]};r.players.set(s.id,player(s,name,r));rooms.set(code,r);s.data.roomCode=code;s.join(code);s.emit('room:created',{code,playerId:s.id,catId:r.players.get(s.id).catId,visibility:mode});emitRoom(r);s.emit('chat:history',r.chat);s.emit('game:started',publicRoom(r));});
 s.on('room:join',({code,name}={})=>{if(getRoom(s))leave(s);const r=rooms.get(String(code||'').trim().toUpperCase());if(!r)return err(s,'Nie znaleziono pokoju o takim kodzie.');if(r.players.size>=MAX_PLAYERS)return err(s,'Pokój jest pełny (maksymalnie 5 graczy).');const p=player(s,name,r);if(!p.catId)return err(s,'Nie ma już wolnego kota.');r.players.set(s.id,p);s.data.roomCode=r.code;s.join(r.code);notify(r,`${p.name} dołączył do serwera.`,'join');s.emit('room:joined',{code:r.code,playerId:s.id,catId:p.catId});emitRoom(r);s.emit('chat:history',r.chat);s.emit('game:started',publicRoom(r));});
 s.on('toxi:enable',()=>{const r=getRoom(s);if(!r)return;r.toxiEnabled=true;io.to(r.code).emit('toxi:enabled');emitRoom(r);});
 s.on('player:spectate',()=>{const r=getRoom(s);if(!r)return;const p=r.players.get(s.id);if(!p)return;p.catId=null;p.input={x:0,y:0,attack:false,aimAngle:null};emitRoom(r);});
 s.on('player:unspectate',({catId:preferredCatId}={})=>{const r=getRoom(s);if(!r)return;const p=r.players.get(s.id);if(!p)return;const taken=new Set([...r.players.values()].filter(x=>x.id!==s.id).map(x=>x.catId).filter(Boolean));let catId=CAT_IDS.includes(preferredCatId)&&(!taken.has(preferredCatId))&&(preferredCatId!=='toxi'||r.toxiEnabled)?preferredCatId:null;if(!catId)catId=freeCat(r);if(!catId){p.catId=null;p.input={x:0,y:0,attack:false,aimAngle:null};err(s,'Brak wolnych postaci — pozostajesz Spectatorem.');emitRoom(r);return;}p.catId=catId;p.input={x:0,y:0,attack:false,aimAngle:null};emitRoom(r);s.emit('player:claimed',{catId});});
 s.on('player:claimCat',({catId}={})=>{const r=getRoom(s);if(!r)return;if(!CAT_IDS.includes(catId))return err(s,'Nieznana postać.');if(catId==='toxi'&&!r.toxiEnabled)return err(s,'Toxi nie została jeszcze odblokowana w tym pokoju.');const p=r.players.get(s.id);if(!p)return;const taken=[...r.players.values()].some(x=>x.id!==s.id&&x.catId===catId);if(taken)return err(s,'Ta postać jest już kontrolowana przez innego gracza.');p.catId=catId;p.input={x:0,y:0,attack:false,aimAngle:null};emitRoom(r);s.emit('player:claimed',{catId});});
 s.on('player:input',({input}={})=>{const r=getRoom(s);if(!r||r.status!=='playing'||r.paused)return;const p=r.players.get(s.id);if(!p||!p.catId)return;const x=Number(input&&input.x),y=Number(input&&input.y),a=input&&input.aimAngle;p.input={x:Number.isFinite(x)?Math.max(-1,Math.min(1,x)):0,y:Number.isFinite(y)?Math.max(-1,Math.min(1,y)):0,attack:Boolean(input&&input.attack),aimAngle:Number.isFinite(a)?a:null};io.to(r.code).emit('game:input',{playerId:s.id,catId:p.catId,input:p.input});});
 s.on('player:action',({slot,aimAngle}={})=>{const r=getRoom(s);if(!r||r.status!=='playing'||r.paused)return;const p=r.players.get(s.id);if(!p||!p.catId)return;const n=Number(slot);if(![1,2,3,4].includes(n))return;const packet={catId:p.catId,slot:n};if(Number.isFinite(aimAngle))packet.aimAngle=aimAngle;io.to(r.code).except(s.id).emit('game:action',packet);});
 s.on('game:restart',()=>{const r=getRoom(s);if(!r)return;if(r.hostId!==s.id){err(s,'Tylko host może restartować mecz.');return;}r.paused=false;io.to(r.code).emit('game:restart');notify(r,'Host zrestartował mecz.','info');emitRoom(r);});
 s.on('game:pause:set',({paused}={})=>{const r=getRoom(s);if(!r)return;if(r.hostId!==s.id){err(s,'Tylko host może pauzować grę.');return;}r.paused=Boolean(paused);io.to(r.code).emit('game:pause', {paused:r.paused,by:'host'});if(r.paused)notify(r,'Game paused by Host.','pause');emitRoom(r);});
 s.on('game:extra:action',({action}={})=>{const r=getRoom(s);if(!r)return;if(r.hostId!==s.id){err(s,'Tylko host może używać zakładki Extra.');return;}const allowed=new Set(['toggle-spawns','toggle-enemies-pause','clear-enemies','spawn-boss','heal-all','revive-all','skip-wave','reset-arena','weather-cycle']);if(!allowed.has(action))return err(s,'Nieznana komenda Extra.');io.to(r.code).emit('game:extra:action',{action,by:'host'});notify(r,`Host użył Extra: ${action}.`,'info');});
 s.on('game:world',snapshot=>{const r=getRoom(s);if(!r||r.status!=='playing'||r.hostId!==s.id||!snapshot||typeof snapshot!=='object')return;io.to(r.code).except(s.id).emit('game:world',snapshot);});
 s.on('chat:send',({text}={})=>{const r=getRoom(s);if(!r)return;const p=r.players.get(s.id);const body=cleanText(text);if(!p||!body)return;const now=Date.now();if(p.lastChatAt&&now-p.lastChatAt<500)return;p.lastChatAt=now;const msg={id:now+'-'+s.id,name:p.name,text:body,time:now};r.chat.push(msg);if(r.chat.length>80)r.chat.shift();io.to(r.code).emit('chat:message',msg);});
 s.on('room:leave',()=>leave(s));s.on('disconnect',()=>leave(s));
});
server.listen(PORT,()=>console.log(`Whiskers Squad Update 1 alpha listening on :${PORT}`));
