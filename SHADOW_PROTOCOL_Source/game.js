/* SHADOW PROTOCOL — standalone canvas stealth vertical slice.
   Authoring: self-contained, zero external libraries/assets. */
(() => {
  'use strict';
  const W=1200,H=720,TAU=Math.PI*2;
  const canvas=document.getElementById('game'), c=canvas.getContext('2d');
  const $=id=>document.getElementById(id);
  const overlay=$('overlay'),panel=$('panel'),hud=$('hud'),toastEl=$('toast');
  const defaultMenu=panel.innerHTML;
  const keys=new Set(),touch={left:null,right:null};
  let sound=false,audio=null,last=performance.now();
  let mode='menu',kind='mission',state=null,save=loadSave(),messageTime=0,activeToast='';
  let pointer={x:600,y:355,down:false,used:false},frameCount=0;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  const rand=(a,b)=>a+Math.random()*(b-a);
  const today=()=>new Date().toISOString().slice(0,10);
  function loadSave(){try{return Object.assign({wins:0,best:null,dailyBest:{},dash:false},JSON.parse(localStorage.getItem('shadowProtocolSaveV1')||'{}'));}catch{return {wins:0,best:null,dailyBest:{},dash:false};}}
  function store(){try{localStorage.setItem('shadowProtocolSaveV1',JSON.stringify(save));}catch{}}
  function beep(freq=380,dur=.07,type='sine',vol=.04){if(!sound)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,audio.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(90,freq*.75),audio.currentTime+dur);g.gain.setValueAtTime(vol,audio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+dur);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+dur);}catch{}}
  function announce(s,dur=2){activeToast=s;messageTime=dur;toastEl.textContent=s;toastEl.classList.add('visible');}
  const walls=[{x:100,y:155,w:150,h:28},{x:364,y:70,w:190,h:38},{x:403,y:450,w:39,h:140},{x:679,y:106,w:43,h:155},{x:973,y:363,w:155,h:36},{x:1045,y:540,w:75,h:35},{x:590,y:566,w:116,h:29}];
  const defaultLamps=[{x:255,y:352,r:22,orbit:90,ang:-.83,spd:.27,len:345},{x:574,y:295,r:22,orbit:96,ang:2.19,spd:-.30,len:315},{x:875,y:475,r:22,orbit:94,ang:.53,spd:.235,len:330}];
  const patrolData=[{x:485,y:196,ax:465,ay:196,bx:575,by:183},{x:737,y:514,ax:720,ay:515,bx:868,by:540},{x:1051,y:238,ax:1051,ay:237,bx:1090,by:310},{x:862,y:168,ax:865,ay:167,bx:910,by:215}];
  function reset(level='mission'){
    kind=level; const daily=(level==='daily'), seed=Number(today().replace(/-/g,''));
    state={time:0,player:{x:110,y:511,r:13,hp:4,maxHp:4,vuln:0,shoot:0,aim:-.3,dash:0,shadow:true,foot:0}, lamps:defaultLamps.map((l,i)=>({...l,ang:l.ang+(daily?Math.sin(seed*(i+1))*.35:0),spd:l.spd*(daily?1.12:1),poly:[]})),
      enemies:patrolData.slice(0,daily?4:3).map((g,i)=>({...g,id:i,hp:2,alive:true,mode:'patrol',turn:0,angle:Math.atan2(g.by-g.ay,g.bx-g.ax),sus:0,shot:rand(.5,1),lost:0,remaining:0,flash:0,lastSeen:null,heard:null,searchTime:0,alertPulse:0})),
      shots:[],particles:[],done:false,started:performance.now(),score:0,gunFlashes:[],dashUse:0};
    updatePolys(); state.player.shadow=isShadow(state.player.x,state.player.y);
    mode='playing';overlay.hidden=true;hud.hidden=false;updateHud();
    if(level==='mission')announce('OBJECTIVE: ELIMINATE GUARDS, THEN REACH EXTRACTION',3.5);
    else announce('DAILY PATROL — NEW LIGHT PATTERNS & EXTRA GUARD',3.5);
    $('dashHint').hidden=!save.dash; $('dashButton').hidden=!save.dash || !isTouchDevice();
  }
  function isTouchDevice(){return 'ontouchstart' in window || navigator.maxTouchPoints>0;}
  function polyFor(l){
    const lx=l.x+Math.cos(l.ang)*l.orbit,ly=l.y+Math.sin(l.ang)*l.orbit;
    const dx=(l.x-lx)/l.orbit,dy=(l.y-ly)/l.orbit,pX=-dy,pY=dx;
    const r=l.r*.95,w=l.r+(l.len/(l.orbit-l.r))*l.r*.78;
    return [{x:l.x+pX*r,y:l.y+pY*r}, {x:l.x+dx*l.len+pX*w,y:l.y+dy*l.len+pY*w}, {x:l.x+dx*l.len-pX*w,y:l.y+dy*l.len-pY*w}, {x:l.x-pX*r,y:l.y-pY*r}];
  }
  function updatePolys(){for(const l of state.lamps)l.poly=polyFor(l);}
  function inPoly(x,y,p){let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if(((a.y>y)!==(b.y>y)) && x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside;}
  function isShadow(x,y){return state.lamps.some(l=>Math.hypot(l.x-x,l.y-y)<=l.r+6 || inPoly(x,y,l.poly));}
  function circleRect(x,y,r,v){const cx=clamp(x,v.x,v.x+v.w),cy=clamp(y,v.y,v.y+v.h);return (cx-x)**2+(cy-y)**2<r*r;}
  function solid(x,y,r){return x<r+17||x>W-r-17||y<r+17||y>H-r-17||walls.some(v=>circleRect(x,y,r,v))||state.lamps.some(l=>Math.hypot(l.x-x,l.y-y)<r+l.r-4);}
  function moveObj(o,x,y,r){if(!solid(x,o.y,r))o.x=x;if(!solid(o.x,y,r))o.y=y;}
  function blocked(x1,y1,x2,y2){const d=Math.hypot(x2-x1,y2-y1),n=Math.ceil(d/14);for(let i=1;i<n;i++){const x=x1+(x2-x1)*(i/n),y=y1+(y2-y1)*(i/n);if(walls.some(w=>x>=w.x&&x<=w.x+w.w&&y>=w.y&&y<=w.y+w.h))return true;}return false;}
  function addParticles(x,y,color,n=10,spd=150){for(let i=0;i<n;i++){const a=rand(0,TAU),s=rand(spd*.3,spd);state.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,age:0,life:rand(.23,.8),size:rand(2,5),color});}}
  function killGuard(g,silent=false){if(!g.alive)return;g.alive=false;state.score+=100+(silent?75:0);addParticles(g.x,g.y,silent?'#82efc3':'#f77578',18,165);beep(silent?570:220,.15,'triangle',.06);if(!state.enemies.some(e=>e.alive))announce('ALL GUARDS DOWN — REACH THE GREEN EXIT',4);else announce(silent?'SILENT TAKEDOWN +175':'GUARD NEUTRALIZED +100',1.4);}
  function takedownTarget(){if(!state.player.shadow)return null;return state.enemies.find(g=>g.alive&&Math.hypot(g.x-state.player.x,g.y-state.player.y)<51&&!blocked(state.player.x,state.player.y,g.x,g.y))||null;}
  function takeDown(){if(mode!=='playing')return;const g=takedownTarget();if(g){killGuard(g,true);}else announce('GET CLOSE TO A GUARD WHILE HIDDEN',1.1);}
  function shootPlayer(auto=false){if(mode!=='playing'||state.player.shoot>0)return;const p=state.player;
    let ang=p.aim;if(auto){const guards=state.enemies.filter(g=>g.alive&&!blocked(p.x,p.y,g.x,g.y)).sort((a,b)=>dist(p,a)-dist(p,b));if(guards.length)ang=angle(p,guards[0]);}
    p.aim=ang;p.shoot=.215;let x=p.x+Math.cos(ang)*20,y=p.y+Math.sin(ang)*20;
    state.shots.push({x,y,vx:Math.cos(ang)*750,vy:Math.sin(ang)*750,age:0,enemy:false});state.gunFlashes.push({x,y,age:0});addParticles(x,y,'#f7d37a',3,64);beep(340,.045,'sawtooth',.022);
    for(const e of state.enemies){if(!e.alive||e.mode!=='patrol'||dist(e,p)>225)continue;e.mode='investigate';e.heard={x:p.x,y:p.y};e.searchTime=0;}
  }
  function shootGuard(g,tx,ty){const a=Math.atan2(ty-g.y,tx-g.x)+rand(-.07,.07);state.shots.push({x:g.x+Math.cos(a)*17,y:g.y+Math.sin(a)*17,vx:Math.cos(a)*430,vy:Math.sin(a)*430,age:0,enemy:true});state.gunFlashes.push({x:g.x+Math.cos(a)*16,y:g.y+Math.sin(a)*16,age:0});beep(150,.075,'square',.019);}
  function guardCanSee(g,p){if(!g.alive||p.shadow)return false;const d=dist(g,p);if(d>314||blocked(g.x,g.y,p.x,p.y))return false;let a=angle(g,p)-g.angle;a=Math.atan2(Math.sin(a),Math.cos(a));return Math.abs(a)<(g.mode==='attack'?1.47:1.12);}
  function moveToward(g,target,dt,speed){if(!target)return;const dx=target.x-g.x,dy=target.y-g.y,d=Math.hypot(dx,dy);if(d<6)return;const a=Math.atan2(dy,dx);g.angle=a;moveObj(g,g.x+Math.cos(a)*speed*dt,g.y+Math.sin(a)*speed*dt,14);}
  function guardUpdate(g,dt){if(!g.alive)return;
    g.shot-=dt;g.flash=Math.max(0,g.flash-dt);g.alertPulse=Math.max(0,g.alertPulse-dt);
    const p=state.player,see=guardCanSee(g,p);
    if(see){g.sus=Math.min(.7,g.sus+dt*(g.mode==='attack'?5:2.7));if(g.sus>=.27){if(g.mode!=='attack'){g.alertPulse=1;announce('SPOTTED! GET INTO A SHADOW!',1.5);beep(650,.22,'sawtooth',.04);}g.mode='attack';g.lastSeen={x:p.x,y:p.y};g.lost=0;}}
    else{g.sus=Math.max(0,g.sus-dt*1.1);if(g.mode==='attack'){g.mode='search';g.lost=0;g.remaining=3;g.shot=Math.min(g.shot,.26);announce('SIGHT BROKEN — MOVE! THEY WILL FIRE AT YOUR LAST POSITION',2.3);}}
    if(g.mode==='attack'){
      g.angle=angle(g,p);if(g.shot<=0){shootGuard(g,p.x,p.y);g.shot=.78+Math.random()*.25;}
    } else if(g.mode==='search'){
      g.lost+=dt;g.angle=angle(g,g.lastSeen||p);
      if(g.remaining>0&&g.shot<=0){shootGuard(g,g.lastSeen.x,g.lastSeen.y);g.remaining--;g.shot=.48;}
      if(g.lost>1.15)moveToward(g,g.lastSeen,dt,56);
      if(g.lost>4.0){g.mode='investigate';g.heard=g.lastSeen;g.searchTime=0;g.remaining=0;}
    }else if(g.mode==='investigate'){
      g.searchTime+=dt;moveToward(g,g.heard,dt,63);
      if(g.searchTime>3.7){g.mode='patrol';g.heard=null;}
    }else{
      const target=g.turn?{x:g.ax,y:g.ay}:{x:g.bx,y:g.by};
      if(Math.hypot(target.x-g.x,target.y-g.y)<10)g.turn=1-g.turn;
      else moveToward(g,target,dt,55);
    }
  }
  function advanceBullet(b,dt){b.x+=b.vx*dt;b.y+=b.vy*dt;b.age+=dt;if(b.x<20||b.x>W-20||b.y<20||b.y>H-20||b.age>2.4)return false;
    if(walls.some(w=>circleRect(b.x,b.y,3,w))||state.lamps.some(l=>Math.hypot(l.x-b.x,l.y-b.y)<l.r)) {addParticles(b.x,b.y,'#ced1ce',3,40);return false;}
    if(b.enemy){const p=state.player;if(p.vuln<=0&&Math.hypot(p.x-b.x,p.y-b.y)<p.r+4){p.hp--;p.vuln=.95;addParticles(p.x,p.y,'#fd747c',14,135);beep(115,.22,'sawtooth',.065);if(p.hp<=0){lose();}else announce('HIT! BREAK LINE OF SIGHT',1.4);return false;}}
    else for(const g of state.enemies){if(g.alive&&Math.hypot(g.x-b.x,g.y-b.y)<19){g.hp--;g.flash=.12;addParticles(g.x,g.y,'#ff8588',6,110);if(g.hp<=0)killGuard(g);else beep(310,.06,'triangle',.03);return false;}}
    return true;
  }
  function dash(){if(mode!=='playing'||!save.dash||state.player.dash>0)return;let dx=0,dy=0;if(keys.has('a')||keys.has('arrowleft'))dx--;if(keys.has('d')||keys.has('arrowright'))dx++;if(keys.has('w')||keys.has('arrowup'))dy--;if(keys.has('s')||keys.has('arrowdown'))dy++;if(touch.left){dx=touch.left.dx;dy=touch.left.dy;}if(Math.hypot(dx,dy)<.1){dx=Math.cos(state.player.aim);dy=Math.sin(state.player.aim);}let d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;const p=state.player;for(let i=0;i<14;i++)moveObj(p,p.x+dx*8,p.y+dy*8,p.r);p.dash=3.3;p.vuln=Math.max(p.vuln,.25);addParticles(p.x,p.y,'#8af7d7',18,155);beep(820,.12,'sine',.04);}
  function update(dt){if(!state)return;
    if(mode==='menu'){for(const l of state.lamps)l.ang+=dt*l.spd*.4;updatePolys();return;}
    if(mode!=='playing')return;
    state.time+=dt;const p=state.player;for(const l of state.lamps)l.ang+=dt*l.spd;updatePolys();
    p.vuln=Math.max(0,p.vuln-dt);p.shoot-=dt;p.dash=Math.max(0,p.dash-dt);
    let dx=0,dy=0;if(keys.has('w')||keys.has('arrowup'))dy--;if(keys.has('s')||keys.has('arrowdown'))dy++;if(keys.has('a')||keys.has('arrowleft'))dx--;if(keys.has('d')||keys.has('arrowright'))dx++;
    if(touch.left){dx=touch.left.dx;dy=touch.left.dy;}
    const m=Math.hypot(dx,dy);if(m>.05){dx/=Math.max(1,m);dy/=Math.max(1,m);moveObj(p,p.x+dx*205*dt,p.y+dy*205*dt,p.r);p.foot+=dt;}
    const was=p.shadow;p.shadow=isShadow(p.x,p.y);
    if(was!==p.shadow){beep(p.shadow?680:275,.08,'sine',.026);if(p.shadow)announce('HIDDEN — ENEMIES LOSE SIGHT OF YOU',1.35);}
    if(pointer.used&&!touch.right)p.aim=Math.atan2(pointer.y-p.y,pointer.x-p.x);
    if(touch.right){p.aim=touch.right.aim;shootPlayer();}
    else if(pointer.down||keys.has(' '))shootPlayer(keys.has(' ')&&!pointer.down);
    for(const g of state.enemies)guardUpdate(g,dt);
    state.shots=state.shots.filter(b=>advanceBullet(b,dt));
    state.gunFlashes=state.gunFlashes.filter(f=>{f.age+=dt;return f.age<.13;});
    state.particles=state.particles.filter(o=>{o.x+=o.vx*dt;o.y+=o.vy*dt;o.age+=dt;o.vx*=Math.max(0,1-dt*2.8);o.vy*=Math.max(0,1-dt*2.8);return o.age<o.life;});
    if(!state.enemies.some(g=>g.alive)&&Math.hypot(p.x-1104,p.y-105)<47){win();}
    if(messageTime>0){messageTime-=dt;if(messageTime<=0)toastEl.classList.remove('visible');}
    if(frameCount%5===0)updateHud();
  }
  function win(){if(mode!=='playing')return;mode='won';save.wins++;save.dash=true;if(kind==='mission'){if(save.best==null||state.time<save.best)save.best=state.time;}else{const d=today();if(!save.dailyBest[d]||state.time<save.dailyBest[d])save.dailyBest[d]=state.time;}store();beep(700,.4,'triangle',.06);showEnd('win');}
  function lose(){if(mode!=='playing')return;mode='lost';beep(160,.42,'sawtooth',.07);showEnd('lost');}
  function fmt(t){const s=Math.floor(t),m=Math.floor(s/60);return `${String(m).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;}
  function updateHud(){if(!state)return;const p=state.player,sees=state.enemies.some(g=>g.alive&&g.mode==='attack'&&g.sus>.26),label=sees?'SPOTTED':p.shadow?'HIDDEN':'EXPOSED',color=sees?'#ff747c':p.shadow?'#89f4c4':'#ffcd55';$('visLabel').textContent=label;$('visLabel').style.color=color;$('visDot').style.background=color;$('visDot').style.boxShadow=`0 0 12px ${color}`;$('visHelp').textContent=sees?'Guards are firing!':p.shadow?'Guards cannot see you':'You are visible to guards';$('hearts').textContent='♥ '.repeat(p.hp)+'♡ '.repeat(p.maxHp-p.hp);$('timer').textContent=`TIME ${fmt(state.time)}`;$('missionName').textContent=kind==='daily'?'DAILY PATROL':'OPERATION BLACKOUT';const n=state.enemies.filter(g=>g.alive).length;$('objectiveText').textContent=n?`ELIMINATE ${n} GUARD${n>1?'S':''}`:'REACH EXTRACTION ↗';$('takedownPrompt').hidden=!takedownTarget();}
  function menu(){mode='menu';overlay.hidden=false;hud.hidden=true;panel.innerHTML=defaultMenu;
    const dailyButton=$('dailyButton');dailyButton.disabled=!save.dash;$('dailyLock').textContent=save.dash?'↗':'· LOCKED';
    $('progressLine').textContent=save.dash?`GHOST DASH UNLOCKED · ${save.wins} COMPLETED MISSION${save.wins===1?'':'S'} · BEST ${save.best==null?'—':fmt(save.best)}`:'Complete Operation 01 to unlock Ghost Dash and Daily Patrol.';
  }
  function showEnd(type){overlay.hidden=false;hud.hidden=true;$('takedownPrompt').hidden=true;$('dashButton').hidden=true;
    if(type==='pause'){panel.innerHTML=`<div class="panel-kicker">◈ OPERATION ON HOLD</div><h1>PAUSED.</h1><p class="lead">The lights and guards are frozen until you return.</p><div class="buttons"><button class="primary" data-action="resume">RESUME ↗</button><button class="secondary" data-action="menu">MAIN MENU</button></div><p class="controls-line">P / ESC resumes the game.</p>`;return;}
    const victory=type==='win',remain=state.enemies.filter(g=>g.alive).length;
    panel.innerHTML=`<div class="panel-kicker">${victory?'◈ MISSION COMPLETE':'◈ MISSION FAILED'}</div><h1>${victory?'OUT OF<br/><em>SIGHT.</em>':'LIGHTS<br/><em>OUT.</em>'}</h1><p class="lead">${victory?'All guards neutralized. You escaped without being pinned down.':'The guards caught you in the open. Learn the light cycle and relocate after breaking sight.'}</p><div class="rules"><div><span class="rule-icon ${victory?'green':'red'}">${victory?'★':'!'} </span><span><b>${victory?'GHOST DASH UNLOCKED':'TRY A NEW ROUTE'}</b><small>${victory?'SHIFT to dash in your next run. Daily Patrol is also unlocked.':`${remain} guard${remain===1?'':'s'} remaining · ${fmt(state.time)} survived`}</small></span></div></div><div class="buttons"><button class="primary" data-action="retry">${victory?'PLAY AGAIN':'RETRY OPERATION'} ↗</button>${save.dash?'<button class="secondary" data-action="daily">DAILY PATROL</button>':''}<button class="secondary" data-action="menu">MENU</button></div><p class="controls-line">Reference mechanic: orbiting lamps cast rotating shadows from stationary poles.</p>`;
  }
  function togglePause(){if(mode==='playing'){mode='paused';showEnd('pause');}else if(mode==='paused'){mode='playing';overlay.hidden=true;hud.hidden=false;$('dashButton').hidden=!save.dash||!isTouchDevice();}}
  function draw(){if(!state)return; c.clearRect(0,0,W,H);
    const grad=c.createLinearGradient(0,0,W,H);grad.addColorStop(0,'#e8e8e0');grad.addColorStop(1,'#d8dcdb');c.fillStyle=grad;c.fillRect(0,0,W,H);
    c.strokeStyle='#b0b6b633';c.lineWidth=1;for(let x=20;x<W;x+=50){c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke();}for(let y=15;y<H;y+=50){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}
    // The yellow illuminated fields make exposure obvious; the black wedge behind a pole is safe.
    for(const l of state.lamps){const lx=l.x+Math.cos(l.ang)*l.orbit,ly=l.y+Math.sin(l.ang)*l.orbit;
      let gr=c.createRadialGradient(lx,ly,15,l.x,l.y,305);gr.addColorStop(0,'#fff8b7ef');gr.addColorStop(.32,'#ffe65aab');gr.addColorStop(.65,'#ffe76e70');gr.addColorStop(1,'#ffdb5400');c.fillStyle=gr;c.beginPath();c.arc(l.x,l.y,315,0,TAU);c.fill();
      c.fillStyle='#ffd52d55';c.beginPath();c.arc(lx,ly,176,0,TAU);c.fill();}
    // Vision cones, transparent so the underlying light and geometry remain readable.
    for(const g of state.enemies){if(!g.alive)continue;c.save();c.translate(g.x,g.y);c.rotate(g.angle);c.beginPath();c.moveTo(0,0);c.arc(0,0,Math.min(314,250),-1.12,1.12);c.closePath();c.fillStyle=g.mode==='attack'?'#e84f4f2b':'#b6424212';c.fill();c.restore();}
    // Physical shadow of each pole, always rendered solid black for clear stealth information.
    for(const l of state.lamps){const p=l.poly;c.beginPath();c.moveTo(p[0].x,p[0].y);for(let i=1;i<p.length;i++)c.lineTo(p[i].x,p[i].y);c.closePath();c.fillStyle='#111621';c.fill();c.strokeStyle='#273446';c.lineWidth=2;c.stroke();}
    // Architectural blockers.
    for(const w of walls){c.fillStyle='#26313a60';c.fillRect(w.x+9,w.y+9,w.w,w.h);c.fillStyle='#59626b';c.fillRect(w.x,w.y,w.w,w.h);c.fillStyle='#87939c';c.fillRect(w.x+1,w.y+1,w.w-3,Math.min(w.h-2,12));c.lineWidth=3;c.strokeStyle='#303940';c.strokeRect(w.x,w.y,w.w,w.h);c.strokeStyle='#adb5bc66';c.lineWidth=1;c.beginPath();c.moveTo(w.x+7,w.y+w.h-6);c.lineTo(w.x+w.w-6,w.y+6);c.stroke();}
    // Circular rim and moving lamp mounted to each stationary pole.
    for(const l of state.lamps){const lx=l.x+Math.cos(l.ang)*l.orbit,ly=l.y+Math.sin(l.ang)*l.orbit;
      c.strokeStyle='#232a32b3';c.lineWidth=7;c.beginPath();c.arc(l.x,l.y,l.orbit,0,TAU);c.stroke();c.strokeStyle='#e2e0d855';c.lineWidth=1.6;c.beginPath();c.arc(l.x,l.y,l.orbit-5,0,TAU);c.stroke();
      c.strokeStyle='#32383f';c.lineWidth=4;c.beginPath();c.moveTo(l.x,l.y);c.lineTo(lx,ly);c.stroke();
      c.fillStyle='#0f1219';c.beginPath();c.arc(l.x+7,l.y+10,l.r+4,0,TAU);c.fill();c.fillStyle='#424951';c.beginPath();c.arc(l.x,l.y,l.r,0,TAU);c.fill();c.fillStyle='#29313a';c.beginPath();c.arc(l.x-3,l.y-4,l.r*.68,0,TAU);c.fill();c.strokeStyle='#10141b';c.lineWidth=3;c.beginPath();c.arc(l.x,l.y,l.r,0,TAU);c.stroke();
      c.save();c.translate(lx,ly);c.rotate(l.ang+Math.PI/2);c.fillStyle='#242d35';c.fillRect(-15,-22,30,24);c.fillStyle='#121924';c.fillRect(-20,-9,40,20);c.fillStyle='#ffe448';c.beginPath();c.ellipse(0,11,17,8,0,0,TAU);c.fill();c.strokeStyle='#252a32';c.lineWidth=4;c.stroke();c.restore();
    }
    // Extraction zone.
    const ready=state.enemies.every(g=>!g.alive),cx=1104,cy=105,pulse=Math.sin(state.time*4)*.5+.5;
    c.save();c.translate(cx,cy);c.fillStyle=ready?'#66f1b148':'#52627245';c.beginPath();c.arc(0,0,36,0,TAU);c.fill();c.strokeStyle=ready?'#1ecb83':'#687786';c.lineWidth=4;c.setLineDash([10,6]);c.beginPath();c.arc(0,0,29+pulse*3,0,TAU);c.stroke();c.setLineDash([]);c.fillStyle=ready?'#0e9d68':'#6c7d8b';c.beginPath();c.moveTo(0,-12);c.lineTo(11,0);c.lineTo(0,12);c.lineTo(-11,0);c.closePath();c.fill();c.restore();
    c.fillStyle=ready?'#087b56':'#5e6b74';c.font='bold 12px system-ui';c.textAlign='center';c.fillText('EXTRACT',cx,cy+57);
    // Enemy last-known-position intelligence marker.
    for(const g of state.enemies){if(!g.alive||g.mode!=='search'||!g.lastSeen)continue;const a=clamp(1-g.lost/4,0,1);c.save();c.globalAlpha=a;c.strokeStyle='#f05e4b';c.lineWidth=3;c.setLineDash([5,6]);c.beginPath();c.arc(g.lastSeen.x,g.lastSeen.y,22+Math.sin(state.time*8)*4,0,TAU);c.stroke();c.setLineDash([]);c.fillStyle='#ad3832';c.font='bold 10px system-ui';c.textAlign='center';c.fillText('LAST SEEN',g.lastSeen.x,g.lastSeen.y-31);c.restore();}
    // Guards (red silhouettes).
    for(const g of state.enemies){if(!g.alive)continue;c.save();c.translate(g.x,g.y);c.rotate(g.angle);if(g.flash>0)c.shadowBlur=22,c.shadowColor='#ffffff';
      c.fillStyle='#171b25';c.beginPath();c.ellipse(-2,5,20,16,0,0,TAU);c.fill();c.fillStyle=g.flash>0?'#ffffff':'#e7454f';c.beginPath();c.ellipse(-3,0,17,13,0,0,TAU);c.fill();c.fillStyle='#fa6769';c.beginPath();c.arc(7,0,11,0,TAU);c.fill();c.strokeStyle='#5c1d27';c.lineWidth=2;c.stroke();c.strokeStyle='#252b36';c.lineWidth=5;c.beginPath();c.moveTo(11,0);c.lineTo(27,0);c.stroke();c.restore();
      c.fillStyle='#131923';c.fillRect(g.x-18,g.y-30,36,5);c.fillStyle=g.mode==='attack'?'#ffdb68':'#eb686d';c.fillRect(g.x-18,g.y-30,36*g.hp/2,5);
      if(g.mode==='attack'||g.mode==='search'){c.fillStyle=g.mode==='attack'?'#ed414a':'#e2a54b';c.font='900 21px system-ui';c.textAlign='center';c.fillText(g.mode==='attack'?'!':'?',g.x,g.y-37);}
      else if(g.sus>.05){c.fillStyle='#ca8f27';c.font='bold 18px system-ui';c.textAlign='center';c.fillText('?',g.x,g.y-37);}
    }
    // Both friendly and hostile bullets.
    for(const b of state.shots){c.fillStyle=b.enemy?'#ec5356':'#42cba3';c.strokeStyle=b.enemy?'#ffb6a0':'#bdffe8';c.lineWidth=3;c.beginPath();c.arc(b.x,b.y,b.enemy?5:4.5,0,TAU);c.fill();c.stroke();}
    for(const f of state.gunFlashes){c.save();c.globalAlpha=1-f.age/.13;c.fillStyle='#ffda68';c.beginPath();c.arc(f.x,f.y,8+f.age*80,0,TAU);c.fill();c.restore();}
    for(const q of state.particles){c.save();c.globalAlpha=clamp(1-q.age/q.life,0,1);c.fillStyle=q.color;c.beginPath();c.arc(q.x,q.y,q.size*(1-q.age/q.life),0,TAU);c.fill();c.restore();}
    // The protagonist is visible to the human player even when invisible to AI.
    const p=state.player,sh=p.shadow;c.save();c.translate(p.x,p.y);c.rotate(p.aim);
    if(p.vuln>0&&Math.floor(p.vuln*13)%2===0)c.globalAlpha=.56;
    c.shadowColor=sh?'#68fbc9':'#fff2ac';c.shadowBlur=sh?21:9;
    c.fillStyle=sh?'#89f8cd':'#fef6de';c.beginPath();c.arc(0,0,p.r+5,0,TAU);c.fill();c.shadowBlur=0;c.fillStyle='#101b29';c.beginPath();c.arc(0,0,p.r+2,0,TAU);c.fill();
    c.fillStyle=sh?'#d6fff0':'#fff2c0';c.beginPath();c.arc(2,0,8.5,0,TAU);c.fill();c.fillStyle='#1f3442';c.fillRect(7,-3,11,6);c.fillStyle='#131a26';c.beginPath();c.arc(2,0,4.5,0,TAU);c.fill();c.restore();
    c.font='900 11px system-ui';c.textAlign='center';c.fillStyle=sh?'#c4ffe4':'#3b3630';if(sh){c.fillStyle='#8df7ce';c.fillText('YOU',p.x,p.y-25);}else c.fillText('YOU',p.x,p.y-25);
    if(!sh){c.strokeStyle='#fd5f5f';c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,23+3*Math.sin(state.time*10),0,TAU);c.stroke();}
    if(pointer.used&&mode==='playing'&&!touch.right){c.strokeStyle='#385064bb';c.lineWidth=2;c.beginPath();c.arc(pointer.x,pointer.y,9,0,TAU);c.stroke();c.beginPath();c.moveTo(pointer.x-14,pointer.y);c.lineTo(pointer.x-5,pointer.y);c.moveTo(pointer.x+5,pointer.y);c.lineTo(pointer.x+14,pointer.y);c.moveTo(pointer.x,pointer.y-14);c.lineTo(pointer.x,pointer.y-5);c.moveTo(pointer.x,pointer.y+5);c.lineTo(pointer.x,pointer.y+14);c.stroke();}
    // Touch joysticks are drawn in world space so the canvas remains one-file portable.
    for(const side of ['left','right']){const t=touch[side];if(!t)continue;c.strokeStyle=side==='left'?'#74d9bb99':'#ed9c6599';c.fillStyle='#213b4666';c.lineWidth=3;c.beginPath();c.arc(t.sx,t.sy,43,0,TAU);c.fill();c.stroke();c.fillStyle=side==='left'?'#90fbd3aa':'#ffdaa7aa';c.beginPath();c.arc(t.sx+(t.dx||0)*30,t.sy+(t.dy||0)*30,16,0,TAU);c.fill();}
    // Arena border.
    c.strokeStyle='#47555a';c.lineWidth=8;c.strokeRect(12,12,W-24,H-24);c.strokeStyle='#c6cbc0aa';c.lineWidth=2;c.strokeRect(19,19,W-38,H-38);
    if(mode==='menu'){c.fillStyle='#0d1f242e';c.fillRect(0,0,W,H);}
  }
  function showHelp(){if(mode==='playing')mode='paused';overlay.hidden=false;hud.hidden=true;panel.innerHTML=`<div class="panel-kicker">◈ FIELD MANUAL</div><h1>STAY IN<br/><em>THE DARK.</em></h1><div class="rules"><div><span class="rule-icon green">●</span><span><b>BLACK WEDGES = SAFE</b><small>Shadows rotate as each lamp travels around its pole. You remain visible to yourself.</small></span></div><div><span class="rule-icon gold">✦</span><span><b>IN LIGHT = DETECTABLE</b><small>Enemies detect you only when illuminated and inside their line of sight.</small></span></div><div><span class="rule-icon red">!</span><span><b>LAST KNOWN POSITION</b><small>After you hide, guards still fire at where they last saw you. Keep moving!</small></span></div></div><p class="lead"><b>Desktop:</b> WASD / arrow keys move; mouse aims; click or Space fires; E silent takedown from shadow; Shift dash after unlocking; P / Esc pauses.<br/><b>Touch:</b> left thumb moves; right thumb aims and fires. Dash button unlocks after victory.</p><div class="buttons"><button class="primary" data-action="${state&&mode==='paused'?'resume':'menu'}">${state&&mode==='paused'?'RESUME':'BACK TO MENU'} ↗</button></div>`;}
  panel.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b||b.disabled)return;const a=b.dataset.action||({startButton:'start',dailyButton:'daily'}[b.id]);if(a==='start')reset('mission');else if(a==='daily'&&save.dash)reset('daily');else if(a==='retry')reset(kind);else if(a==='menu')menu();else if(a==='resume'){mode='playing';overlay.hidden=true;hud.hidden=false;$('dashButton').hidden=!save.dash||!isTouchDevice();}});
  $('soundButton').addEventListener('click',()=>{sound=!sound;$('soundButton').textContent=sound?'♪ ON':'♪ OFF';if(sound)beep(660,.12);});
  $('helpButton').addEventListener('click',showHelp);
  $('dashButton').addEventListener('pointerdown',e=>{e.preventDefault();dash();});
  window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(!e.repeat){if(k==='e')takeDown();if(k==='shift')dash();if(k==='p'||k==='escape')togglePause();if(k==='r'&&['playing','won','lost'].includes(mode))reset(kind);if(k==='enter'&&mode==='menu')reset('mission');}keys.add(k);});
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur',()=>{keys.clear();pointer.down=false;if(mode==='playing')togglePause();});
  const coords=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};};
  canvas.addEventListener('pointerdown',e=>{if(mode!=='playing')return;e.preventDefault();canvas.setPointerCapture(e.pointerId);const p=coords(e);if(e.pointerType==='touch'){
    if(p.x<W*.48&&!touch.left)touch.left={id:e.pointerId,sx:p.x,sy:p.y,dx:0,dy:0};
    else if(!touch.right)touch.right={id:e.pointerId,sx:p.x,sy:p.y,dx:0,dy:0,aim:state.player.aim};
  }else{pointer.x=p.x;pointer.y=p.y;pointer.used=true;pointer.down=true;shootPlayer();}});
  canvas.addEventListener('pointermove',e=>{const p=coords(e);if(e.pointerType!=='touch'){pointer.x=p.x;pointer.y=p.y;pointer.used=true;return;}
    const side=touch.left?.id===e.pointerId?'left':touch.right?.id===e.pointerId?'right':null;if(!side)return;const t=touch[side];const vx=p.x-t.sx,vy=p.y-t.sy,d=Math.hypot(vx,vy);t.dx=vx/Math.max(52,d);t.dy=vy/Math.max(52,d);if(side==='right'&&d>9)t.aim=Math.atan2(vy,vx);
  });
  function endPointer(e){if(e.pointerType==='touch'){if(touch.left?.id===e.pointerId)touch.left=null;if(touch.right?.id===e.pointerId)touch.right=null;}else pointer.down=false;}
  canvas.addEventListener('pointerup',endPointer);canvas.addEventListener('pointercancel',endPointer);canvas.addEventListener('contextmenu',e=>e.preventDefault());
  function frame(t){const dt=clamp((t-last)/1000,0,.04);last=t;frameCount++;update(dt);draw();requestAnimationFrame(frame);}
  reset('mission');menu();requestAnimationFrame(frame);
})();
