import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Volume2,VolumeX,Swords,Trophy,Flame,Timer,Target,Shield,ChevronLeft,ChevronRight,Maximize,BookOpen,Check} from 'lucide-react';
import {Button} from '@/components/ui/button';
import intro from '@/assets/intro-bg.jpg.asset.json';
import {Arena,type MatchStats} from '@/game/Arena';
import {ARENAS,BOSS,ROSTER,MODES,combosFor,finishersFor,inputLabel,type FighterDef,type GameMode,type ArenaDef} from '@/game/data';
import {fighterSprite,skinClass,warmFighter} from '@/game/sprites';
import {arenaImage,warmScenery} from '@/game/scenery';
import {warmFinisherEffects} from '@/game/finisher-effects';
import {sfx,setMuted,sceneMusic} from '@/game/sfx';
import {Globe,Users} from 'lucide-react';
import {cleanName,ONLINE_STAGES} from '@/game/online';
import {joinQueue,joinPrivate,openRoom,type Match,type NetLink} from '@/game/netplay';
import {dayKey,dailyGoals,completedBy,loadProgress,saveProgress,claim,type DailyProgress} from '@/game/daily';

type Screen='intro'|'menu'|'select'|'vs'|'fight'|'result'|'moves'|'lobby';
interface Battle {enemy:FighterDef;arena:ArenaDef;difficulty:number;stage:string;challenge:string;net?:NetLink}
const first = ROSTER[0];
const icons=[Swords,Trophy,Shield,Flame,Timer,Target,Globe,Users];
const byId=(id?:string|null)=>ROSTER.find(f=>f.id===id);
const emptyStats:MatchStats={rounds:'0 — 0',damage:0,hits:0,bestCombo:0,remainingHealth:100,time:0};
export function FightGame(){
 const [screen,setScreen]=useState<Screen>('intro');const [mode,setMode]=useState<GameMode>('quick');
 const [player,setPlayer]=useState<FighterDef|undefined>(first);const [battles,setBattles]=useState<Battle[]>([]);const [step,setStep]=useState(0);
 const [muted,setM]=useState(false);const [won,setWon]=useState(false);const [stats,setStats]=useState(emptyStats);const [carry,setCarry]=useState(100);const [points,setPoints]=useState(0);
 const battle=battles[step];
 const [today]=useState(dayKey);const goals=dailyGoals(today);const [daily,setDaily]=useState<DailyProgress>({day:today,done:[],claimed:[],koins:0});
 useEffect(()=>{setDaily(loadProgress(today));},[today]);
 const updDaily=(p:DailyProgress)=>{setDaily(p);saveProgress(p);};
 useEffect(()=>{warmScenery(ARENAS);if(first)void warmFighter(first);},[]);
 useEffect(()=>{if(battle&&player){void warmFighter(player);void warmFighter(battle.enemy);void arenaImage(battle.arena).decode().catch(()=>{});}},[battle,player]);
 useEffect(()=>{if(screen==='intro')return;sceneMusic(screen==='fight'?(battle?.enemy.boss||battle?.stage==='FINAL BOSS'?'boss':'fight'):screen==='result'?(won?'victory':'defeat'):screen==='select'||screen==='moves'||screen==='vs'||screen==='lobby'?'select':'menu');},[screen,won,battle]);
 const mute=()=>setM(m=>{setMuted(!m);return !m;});
 const enter=()=>{sfx.unlock();sfx.gong();setScreen('menu');};
 useEffect(()=>{const h=(e:KeyboardEvent)=>{if(screen==='intro' && (e.key==='Enter'||e.key===' '))enter();if(e.key.toLowerCase()==='m')mute();};window.addEventListener('keydown',h);return()=>window.removeEventListener('keydown',h);},[screen]);
 const [name,setName]=useState('');const [joinCode,setJoinCode]=useState('');const [searching,setSearching]=useState(false);const [netErr,setNetErr]=useState('');const [cup,setCup]=useState(0);
 const cancelRef=useRef<(()=>void)|null>(null);const roomRef=useRef<(()=>void)|null>(null);const screenRef=useRef(screen);screenRef.current=screen;
 useEffect(()=>{setName(localStorage.getItem('kortal-name')??'');},[]);
 useEffect(()=>()=>{cancelRef.current?.();roomRef.current?.();},[]);
 const saveName=(v:string)=>{const n=cleanName(v);setName(n);localStorage.setItem('kortal-name',n);};
 const stopSearch=()=>{cancelRef.current?.();cancelRef.current=null;setSearching(false);};
 const botFight=(f:FighterDef,stage:number)=>{const foes=ROSTER.filter(x=>!x.boss&&x.id!==f.id);const enemy=foes[Math.floor(Math.random()*foes.length)]??f;
  setBattles([{enemy,arena:ARENAS[(stage*3)%ARENAS.length]!,difficulty:Math.min(.85,.4+stage*.05),stage:`ONLINE ${stage+1} / ${ONLINE_STAGES} · VS ${enemy.name}_BOT`,challenge:'NO PLAYER FOUND · BOT'}]);setStep(0);setScreen('vs');};
 async function matched(m:Match,f:FighterDef,stage:number){
  cancelRef.current=null;const foe=byId(m.foe.fighterId);if(!foe){setSearching(false);setNetErr('Opponent fighter unknown');return;}
  const room=openRoom(m,()=>{});roomRef.current=room.close;
  const ok=await Promise.race([room.ready.then(()=>true),new Promise<boolean>(r=>setTimeout(()=>r(false),10000))]);
  setSearching(false);if(!ok){room.close();setNetErr('Opponent did not connect. Try again.');return;}
  await Promise.all([warmFighter(f),warmFighter(foe)]).catch(()=>{});
  const arena=ARENAS[m.arena%ARENAS.length]!;void arenaImage(arena).decode().catch(()=>{});
  setPlayer(f);setBattles([{enemy:foe,arena,difficulty:.5,stage:mode==='online'?`LIVE ${stage+1} / ${ONLINE_STAGES} · VS ${m.foe.name}`:`PRIVATE · VS ${m.foe.name}`,challenge:'LIVE PLAYER',net:room.link}]);setStep(0);setCarry(100);setScreen('fight');sfx.confirm();
 }
 function search(f:FighterDef,stage:number){
  stopSearch();setNetErr('');setPlayer(f);setSearching(true);setScreen('lobby');const me={name,fighterId:f.id};
  if(mode==='duel'){cancelRef.current=joinPrivate(joinCode,me,m=>void matched(m,f,stage));return;}
  const cancel=joinQueue(me,m=>{clearTimeout(t);void matched(m,f,stage);});
  const t=setTimeout(()=>{if(cancelRef.current===stopper){stopSearch();botFight(f,stage);}},25000);
  const stopper=()=>{clearTimeout(t);cancel();};cancelRef.current=stopper;
 }
 async function start(f:FighterDef){
  if(mode==='online'){setCup(0);search(f,0);return;}
  if(mode==='duel'){search(f,0);return;}
  const foes=ROSTER.filter(x=>x.id!==f.id && !x.boss);const count=mode==='tournament'?16:mode==='competition'?8:mode==='survival'?30:1;
  const list:Battle[]=Array.from({length:count},(_,i)=>{const enemy=mode==='tournament'&&i===15?BOSS:foes[(i*7+Math.floor(Math.random()*foes.length))%foes.length];const arena=ARENAS[i%ARENAS.length];if(!enemy||!arena)throw new Error('Missing battle');return{enemy,arena,difficulty:mode==='training'?0:Math.min(.85,.28+i*.035),stage:mode==='tournament'?i===15?'FINAL BOSS':`STAGE ${i+1} / 16`:mode==='competition'?`LEAGUE MATCH ${i+1} / 8`:mode==='survival'?`WAVE ${i+1}`:mode==='timeattack'?'TIME ATTACK':'ROUND ONE',challenge:mode==='competition'?['STANDARD RULES','60 SECOND ROUNDS','HEAVYWEIGHT RIVAL','30 SECOND BLITZ'][i%4]??'':mode==='survival'?'PERSISTENT HEALTH':''};});
  setPlayer(f);setBattles(list);setStep(0);setCarry(100);setPoints(0);setScreen('vs');sfx.confirm();
 }
 function ended(w:boolean,s:MatchStats){setWon(w);setStats(s);if(player){const ids=completedBy(goals,w,s,player.id,mode).filter(i=>!daily.done.includes(i));if(ids.length)updDaily({...daily,done:[...daily.done,...ids]});}if(w){setPoints(p=>p+1000+s.remainingHealth*10+s.bestCombo*100);if(mode==='survival')setCarry(Math.max(15,s.remainingHealth));}
  roomRef.current?.();roomRef.current=null;if(mode==='online')setCup(c=>w?c+1:c);
  setScreen('result');}
 const next=()=>{if(mode==='online'&&player){if(won&&cup<ONLINE_STAGES)search(player,cup);else{setCup(0);search(player,0);}return;}if(mode==='duel'){setScreen('lobby');return;}if(won && step+1<battles.length){setStep(s=>s+1);setScreen('vs');}else setScreen('vs');};
 const fullScreen=()=>{if(!document.fullscreenElement)void document.documentElement.requestFullscreen?.().catch(()=>{});else void document.exitFullscreen?.();};
 return <main className={`game-app screen-${screen}`}>
  {screen!=='fight'&&<><img className="world-background" src={intro.url} width={1920} height={1088} alt="Ember temple beneath a burning moon"/><div className="world-shade"/><div className="ember-field" aria-hidden="true">{Array.from({length:12},(_,i)=><i key={i}/>)}</div></>}
  <header className="game-header"><a href="#" className="brand" onClick={e=>{e.preventDefault();if(screen!=='intro')setScreen('menu');}}><Flame/><span>KORTAL<span className="brand-secondary">MOMBAT</span></span></a><div className="header-right"><span className="edition">THE ASCENSION UPDATE</span><Button variant="ghost" size="icon" title={muted?'Enable sound':'Mute sound'} aria-label={muted?'Enable sound':'Mute sound'} onClick={mute}>{muted?<VolumeX/>:<Volume2/>}</Button><Button variant="ghost" size="icon" aria-label="Fullscreen" title="Fullscreen" onClick={fullScreen}><Maximize/></Button></div></header>
  {screen==='intro'&&<section className="intro-screen"><div className="intro-rule"><span/> <Flame/> <span/></div><p className="eyebrow intro-kicker">THE THRONE AWAITS</p><h1 className="game-title">KORTAL<span>MOMBAT</span></h1><p className="intro-subtitle">FORGED IN FIRE. CROWNED IN COMBAT.</p><Button variant="game" className="enter-button" onClick={enter}>ENTER THE TOURNAMENT <ArrowRight/></Button><div className="intro-roster"><span>{ROSTER.length} WARRIORS</span><i/><span>6 GAME MODES</span><i/><span>ONE THRONE</span></div><div className="intro-bottom"><span>THE ASCENSION • V2.0</span><span>THE LEGEND CONTINUES</span></div></section>}
  {screen==='menu'&&<section className="menu-screen"><div className="section-heading"><div><p className="eyebrow">YOUR NEXT CHAPTER</p><h1>CHOOSE YOUR BATTLE</h1></div><Button variant="ghost" onClick={()=>setScreen('moves')}><BookOpen/>MOVE ARCHIVE</Button></div><div className="mode-grid">{MODES.map((m,i)=>{const Icon=icons[i]??Swords;return <Button variant="ghost" key={m.id} className={`mode-card mode-${m.id}`} onClick={()=>{setMode(m.id);setNetErr('');setScreen(m.id==='online'||m.id==='duel'?'lobby':'select');sfx.select();}}><span className="mode-number">0{i+1}</span><Icon className="mode-icon"/><span className="mode-tag">{m.tag}</span><strong>{m.name}</strong><span className="mode-detail">{m.detail}</span><span className="mode-arrow"><ArrowRight/></span></Button>;})}</div><div className="daily-panel" aria-label="Daily challenges"><div className="daily-head"><span>DAILY CHALLENGES</span><span className="daily-koins">{daily.koins} KOINS</span></div>{goals.map(g=>{const done=daily.done.includes(g.id),got=daily.claimed.includes(g.id);return <div key={g.id} className={`daily-goal${done?' is-done':''}`}><span className="daily-check">{done?<Check/>:null}</span><span className="daily-label">{g.label}</span>{done&&!got?<Button variant="game" size="sm" onClick={()=>{updDaily(claim(daily,goals,g.id));sfx.confirm();}}>CLAIM +{g.reward}</Button>:<span className="daily-reward">{got?'CLAIMED':`+${g.reward}`}</span>}</div>;})}</div><footer className="menu-footer"><span><span className="status-dot"/> ALL FIGHTERS UNLOCKED</span><span>{ROSTER.length} WARRIORS · {ARENAS.length} ARENAS</span></footer></section>}
  {screen==='lobby'&&<section className="lobby-screen"><Button variant="ghost" className="back-link" onClick={()=>{stopSearch();setScreen('menu');}}><ArrowLeft/>MAIN MENU</Button><p className="eyebrow">{mode==='online'?'LIVE ONLINE CUP':'PRIVATE LOBBY'}</p><h1>{searching?'SEARCHING…':mode==='online'?'FIGHT REAL PLAYERS':'DUEL A FRIEND LIVE'}</h1>
   {searching?<><p className="lobby-note">{mode==='online'?`Stage ${cup+1} / ${ONLINE_STAGES} · Looking for a live opponent. If nobody is found in 25 seconds, you fight a bot.`:`Waiting for your friend in room ${joinCode}. They must enter the same code.`}</p><div className="lobby-actions">{mode==='online'&&player&&<Button variant="outline" onClick={()=>{stopSearch();botFight(player,cup);}}>FIGHT A BOT NOW</Button>}<Button variant="ghost" onClick={stopSearch}>CANCEL</Button></div></>:<>
   <p className="lobby-note">{mode==='online'?`Each player runs their own ${ONLINE_STAGES}-stage cup and gets paired live with other players searching right now.`:'Both of you enter the same room code, then fight each other live.'}</p>
   <label className="lobby-field"><span>YOUR NAME</span><input value={name} maxLength={14} placeholder="WARRIOR NAME" onChange={e=>saveName(e.target.value)}/></label>
   {mode==='duel'&&<label className="lobby-field"><span>ROOM CODE</span><div className="lobby-join"><input value={joinCode} maxLength={6} placeholder="CODE" aria-label="Room code" onChange={e=>setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''))}/><Button variant="ghost" onClick={()=>setJoinCode(Math.random().toString(36).slice(2,7).toUpperCase())}>NEW CODE</Button></div></label>}
   <Button variant="game" disabled={!name||(mode==='duel'&&joinCode.length<4)} onClick={()=>setScreen('select')}>CHOOSE FIGHTER<ArrowRight/></Button></>}
   {netErr&&<p className="lobby-error" role="alert">{netErr}</p>}</section>}
  {(screen==='select'||screen==='moves')&&<FighterSelect mode={mode} archive={screen==='moves'} onBack={()=>setScreen('menu')} onPick={start}/>}
  {screen==='vs'&&battle&&player&&<Versus player={player} battle={battle} step={step} total={battles.length} onDone={()=>setScreen('fight')}/>}
  {screen==='fight'&&battle&&player&&<Arena onFinisher={()=>sceneMusic('finish')} key={battle.stage} net={battle.net} p1={battle.net?.role==='guest'?battle.enemy:player} p2={battle.net?.role==='guest'?player:battle.enemy} arena={battle.arena} difficulty={battle.difficulty} stage={battle.stage} challenge={battle.challenge} training={mode==='training'} initialHealth={mode==='survival'?carry:100} roundSeconds={mode==='timeattack'||battle.challenge==='30 SECOND BLITZ'?30:battle.challenge==='60 SECOND ROUNDS'?60:99} onEnd={ended} onQuit={()=>setScreen('menu')}/>}
  {screen==='result'&&player&&battle&&<section className="result-screen"><p className="eyebrow">{won?'A VICTORY FOR THE AGES':'THE BATTLE IS NOT OVER'}</p><div className="victory-fighter"><Portrait fighter={won?player:battle.enemy} pose="victory"/></div><h1>{stats.rounds.startsWith('DRAW')?'DRAW':won?'VICTORY':'DEFEATED'}</h1><h2>{won?player.name:battle.enemy.name} WINS</h2><p className="result-rounds">{stats.rounds} <span>FINAL SCORE</span></p><div className="result-stats"><Stat value={stats.damage} label="DAMAGE DEALT"/><Stat value={stats.hits} label="HITS LANDED"/><Stat value={stats.bestCombo} label="BEST COMBO"/><Stat value={`${stats.time}s`} label="FIGHT TIME"/></div>{mode==='competition'&&<p className="league-score">{points} POINTS · {points>=8000?'CHAMPION':points>=4000?'GOLD':points>=2000?'SILVER':'BRONZE'}</p>}{won&&battles.length>1&&step+1===battles.length&&<p className="eyebrow">{mode==='tournament'?'THE EMPEROR HAS FALLEN · TOURNAMENT CHAMPION':'CAMPAIGN COMPLETE'}</p>}<div className="result-actions"><Button variant="game" onClick={next}>{mode==='online'?won&&cup<ONLINE_STAGES?'NEXT LIVE OPPONENT':'NEW CUP':mode==='duel'?'BACK TO LOBBY':won&&step+1<battles.length?'NEXT CHALLENGER':'REMATCH'}<ArrowRight/></Button><Button variant="outline" onClick={()=>setScreen('menu')}>MAIN MENU</Button></div></section>}
 </main>;
}
function Portrait({fighter,pose='idle'}:{fighter:FighterDef;pose?:'idle'|'victory'}){return <img src={fighterSprite(fighter,pose)} className={`fighter-portrait ${skinClass(fighter)}`} alt={fighter.name} draggable={false}/>;}
function Stat({value,label}:{value:string|number;label:string}){return <div><strong>{value}</strong><span>{label}</span></div>;}
function FighterSelect({mode,archive,onBack,onPick}:{mode:GameMode;archive:boolean;onBack:()=>void;onPick:(f:FighterDef)=>void}){
 const [rosterPage,setRosterPage]=useState(0);const [movePage,setMovePage]=useState(0);const [selected,setSelected]=useState(0);const [query,setQuery]=useState('');const [tab,setTab]=useState<'specials'|'combos'|'finishers'>('specials');const fighter=ROSTER[selected]??first;
 useEffect(()=>{if(fighter)void warmFighter(fighter);},[fighter]);
 if(!fighter)return null;
 const visible=ROSTER.filter(f=>`${f.name} ${f.title}`.toLowerCase().includes(query.toLowerCase()));
 const pageCount=Math.max(1,Math.ceil(visible.length/8));const page=Math.min(rosterPage,pageCount-1);const moves=tab==='specials'?fighter.specials.map(s=>({name:s.name,input:inputLabel(s.input),advantage:''})):tab==='combos'?combosFor(fighter).map(c=>({name:c.name,input:c.input.join(' › '),advantage:c.advantage})):finishersFor(fighter).map(f=>({name:f.name,input:String(f.index+1).padStart(2,'0'),advantage:''}));
 return <section className="select-screen"><div className="section-heading"><div><Button variant="ghost" className="back-link" onClick={onBack}><ArrowLeft/>MAIN MENU</Button><p className="eyebrow">{archive?'THE MOVE ARCHIVE':MODES.find(m=>m.id===mode)?.name}</p><h1>{archive?'KNOW YOUR WARRIOR':'CHOOSE YOUR FIGHTER'}</h1></div><div className="roster-count">{ROSTER.length}<span>WARRIORS</span></div></div><div className="selection-layout"><div className="roster-section"><div className="roster-toolbar"><span>ALL WARRIORS <small>{visible.length}</small></span><input aria-label="Search fighters" placeholder="Search warriors…" value={query} onChange={e=>{setQuery(e.target.value);setRosterPage(0);}}/></div><div className="roster-grid">{visible.slice(page*8,page*8+8).map(f=><Button key={f.id} variant="ghost" className="fighter-tile" data-active={fighter.id===f.id} onClick={()=>{setSelected(ROSTER.indexOf(f));setMovePage(0);sfx.select();}}><Portrait fighter={f}/><span>{f.name}</span>{f.id===fighter.id&&<Check className="selected-check"/>}</Button>)}</div><Pager page={page} total={pageCount} onChange={setRosterPage} label="Fighters"/></div><aside className="fighter-detail"><div className="fighter-showcase"><span className="fighter-index">{String(selected+1).padStart(2,'0')} / {ROSTER.length}</span><Portrait fighter={fighter}/><div className="fighter-name"><h2>{fighter.name}</h2><p>{fighter.title}</p></div></div><div className="fighter-attributes"><Stat value={fighter.hp} label="VITALITY"/><Stat value={Math.round(fighter.power*100)} label="POWER"/><Stat value={Math.round(fighter.speed*10)} label="AGILITY"/></div><span className="variant-label">{fighter.skinId?`${fighter.skinId.toUpperCase()} SKIN VARIANT`:""}</span><div className="move-tabs">{(['specials','combos','finishers'] as const).map(t=><Button variant="ghost" key={t} data-active={tab===t} onClick={()=>{setTab(t);setMovePage(0);}}>{t.toUpperCase()} {t!=='specials'&&<small>20</small>}</Button>)}</div><div className="move-list">{moves.slice(movePage*2,movePage*2+2).map(m=><div key={m.name}><span>{m.name}</span><kbd>{m.input}{m.advantage&&<small className="combo-advantage">{m.advantage}</small>}</kbd></div>)}</div><Pager page={movePage} total={Math.max(1,Math.ceil(moves.length/2))} onChange={setMovePage} label="Moves"/>{!archive&&<Button variant="game" className="fighter-confirm" onClick={()=>onPick(fighter)}>FIGHT AS {fighter.name}<ChevronRight/></Button>}</aside></div></section>;
}
function Versus({player,battle,step,total,onDone}:{player:FighterDef;battle:Battle;step:number;total:number;onDone:()=>void}){
 const [ready,setReady]=useState(false);
 useEffect(()=>{let active=true;sfx.gong();void Promise.all([warmFighter(player),warmFighter(battle.enemy),warmFinisherEffects(),arenaImage(battle.arena).decode().catch(()=>{})]).then(()=>{if(active)setReady(true);});return()=>{active=false;};},[player,battle]);
 useEffect(()=>{if(!ready)return;const id=setTimeout(onDone,650);return()=>clearTimeout(id);},[ready,onDone]);
 return <section className="versus-screen"><p className="eyebrow">{battle.stage} · {battle.arena.name}</p>{total>1&&<div className="stage-progress">{Array.from({length:total},(_,i)=><i key={i} data-active={i<=step}/>)}</div>}<div className="versus-line"><div><Portrait fighter={player}/><h2>{player.name}</h2><span>{player.title}</span></div><strong>VS</strong><div><Portrait fighter={battle.enemy}/><h2>{battle.enemy.name}</h2><span>{battle.enemy.title}</span></div></div><Button variant="game" disabled={!ready} onClick={onDone}>ENTER THE ARENA <Swords/></Button></section>;
}

function Pager({page,total,onChange,label}:{page:number;total:number;onChange:(p:number)=>void;label:string}){return <nav className="game-pager" aria-label={`${label} pages`}><Button variant="ghost" size="icon" aria-label={`Previous ${label.toLowerCase()}`} disabled={page===0} onClick={()=>onChange(page-1)}><ChevronLeft/></Button><span>{page+1} / {total}</span><Button variant="ghost" size="icon" aria-label={`Next ${label.toLowerCase()}`} disabled={page+1>=total} onClick={()=>onChange(page+1)}><ChevronRight/></Button></nav>;}
