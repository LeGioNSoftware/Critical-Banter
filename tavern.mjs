export const classes=['Fighter','Wizard','Rogue','Cleric','Bard','Druid'];
const creatures=['goblin haberdasher','beholder with a glass eye','retired owlbear wrestler','dragon in a fake moustache','kobold wedding planner','vampire sommelier','troll bridge inspector','lich on jury duty','orcish etiquette tutor','mimic disguised as a wardrobe','dwarven fishmonger','elf with a cursed accordion','bugbear tax collector','werewolf barber','gnome pastry chef','talking dungeon door','skeleton bard','ogre magistrate','gelatinous cube in a top hat','orcish opera singer'];
const actions=[
['Deception','Convince the @ to lend you their lucky underwear. What is your cover story?'],
['Vicious Mockery','You cast Vicious Mockery on the @. What devastating insult do you deliver?'],
['Persuasion','Talk the @ into hiring you as a body double. Explain the resemblance.'],
['Performance','The @ demands a seductive ballad about soup. Sing the opening line.'],
['Animal Handling','The @ has adopted a feral goose. What highly questionable training advice do you offer?'],
['Charm Person','Charm the @ into taking you on a date. What is your opening line?'],
['Minor Illusion','Invent an illusion that convinces the @ to close the tavern early.'],
['Intimidation','Threaten the @ using only items from a picnic basket. What do you say?'],
['Sleight of Hand','The @ catches you pocketing the royal cod. Explain why it moved.'],
['Sending','Send the @ a magical message explaining why the king is now a turnip.'],
['History','Tell the @ the forgotten origin of the sacred chamber pot.'],
['Disguise Self','The @ asks for proof you are the duke. Invent an obscure royal custom.'],
['Medicine','Diagnose the @ with an embarrassing magical ailment. What is the cure?'],
['Speak with Dead','The @ wants to know who ate the funeral cake. Speak for the deceased.'],
['Athletics','Pitch the @ a new dungeon sport involving a wheel of cheese.'],
['Suggestion','Persuade the @ to officiate a marriage between two rival treasure chests.']];
const scenes=['At the Crooked Tankard, the last candle burns green.','A midnight auction is underway beneath the fish market.','A royal banquet falls silent as the soup begins to sing.','Behind the apothecary, a secret meeting has gone terribly wrong.','Rain drums on the roof of a travelling puppet theatre.','At the dungeon gates, a queue has formed for complaints.'];
export function random(n){let a=new Uint32Array(1);let limit=Math.floor(4294967296/n)*n;do{crypto.getRandomValues(a)}while(a[0]>=limit);return a[0]%n}
const pick=a=>a[random(a.length)];
const fail=m=>{throw new Error(m)};
export const points=(die,bonus,dc)=>die===1?-1:die===20?2:Number(die+bonus>=dc);
export function member(b){let name=String(b.name||'').trim();if(!name||name.length>32||!classes.includes(b.role))fail('Choose a name and a class.');return {id:crypto.randomUUID(),token:crypto.randomUUID(),name,role:b.role,score:0}}
export function advance(s,p,op,b){
const host=p.id===s.host, all=s.players,n=all.length;
const requirePhase=x=>{if(s.phase!==x)fail('The table has moved on. Refresh and try again.')};
const hostOnly=()=>{if(!host)fail('Only the host can do that.')};
if(op==='start'||op==='next'){hostOnly();requirePhase(op==='start'?'lobby':'result');if(n<2)fail('Gather at least two adventurers.');s.round++;s.phase='creature';s.scene=pick(scenes);s.answers={};s.votes={};s.rolls={};s.creature='';s.action='';s.prompt='';s.a=0;s.b=0;}
else if(op==='creature'){hostOnly();requirePhase('creature');s.creature=pick(creatures);s.a=random(11);s.phase='action'}
else if(op==='action'){hostOnly();requirePhase('action');let [label,q]=pick(actions);s.action=label;s.prompt=q.replace('@',s.creature);s.b=random(11);s.phase='write'}
else if(op==='answer'){requirePhase('write');let t=String(b.text||'').trim();if(!t||t.length>400||s.answers[p.id])fail('Enter one answer of 1–400 characters.');s.answers[p.id]={key:crypto.randomUUID(),text:t};if(Object.keys(s.answers).length===n)s.phase='vote'}
else if(op==='vote'){requirePhase('vote');let target=all.find(m=>s.answers[m.id].key===b.key);if(!target||target.id===p.id||s.votes[p.id])fail('Choose another adventurer’s answer.');s.votes[p.id]=target.id;if(Object.keys(s.votes).length===n)s.phase='roll'}
else if(op==='roll'){requirePhase('roll');if(s.rolls[p.id])fail('You already rolled.');let die=random(20)+1,bonus=Object.values(s.votes).filter(id=>id===p.id).length;let delta=points(die,bonus,s.a+s.b);s.rolls[p.id]={die,bonus,delta};p.score+=delta;if(Object.keys(s.rolls).length===n)s.phase=all.some(m=>m.score>=s.goal)?'end':'result'}
else if(op==='rematch'){hostOnly();requirePhase('end');s.phase='lobby';s.round=0;all.forEach(m=>m.score=0);s.rolls={}}
else fail('Unknown move.');
}
export function view(s,p){let phase=s.phase;let reveal=['result','end'].includes(phase);return {code:s.code,goal:s.goal,max:s.max,host:s.host,me:p.id,round:s.round,phase,scene:s.scene,creature:s.creature,action:s.action,prompt:s.prompt,a:s.a,b:s.b,players:s.players.map(({id,name,role,score})=>({id,name,role,score})),done:!!({write:s.answers,vote:s.votes,roll:s.rolls}[phase]||{})[p.id],count:Object.keys(({write:s.answers,vote:s.votes,roll:s.rolls}[phase])||{}).length,options:phase==='vote'?Object.entries(s.answers).filter(([id])=>id!==p.id).map(([,a])=>a).sort((a,b)=>a.key.localeCompare(b.key)):[],bonus:phase==='roll'?Object.values(s.votes).filter(id=>id===p.id).length:0,myRoll:phase==='roll'?s.rolls[p.id]:null,results:reveal?s.players.map(m=>({name:m.name,answer:s.answers[m.id].text,...s.rolls[m.id]})):[]}}

