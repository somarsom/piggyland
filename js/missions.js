// Who says what, and the story. Add a mission by adding an object to MISSIONS.
import {PLACES as P} from './util.js';
import {sfx} from './audio.js';
const dist=(G,x,z)=>Math.hypot(G.pl.p.x-x,G.pl.p.z-z);
export const NPCS=[
  {id:'hamlet',name:'Hamlet',x:6.5,z:4,yaw:-2.2,fat:.75,size:1.05,pitch:1,o:{},mood:'eat',chat:['To eat, or not to eat? Silly question.','I once ate a boot. Four stars.','A fat pig is a fast thinker. A thin pig is just lunch.','Winter is coming. I have been preparing since spring. The previous spring.']},
  {id:'truffaut',name:'Old Truffaut',x:-6,z:-5.6,yaw:.9,fat:.6,size:1,pitch:.72,o:{spots:.62,spot:[.32,.27,.25],tone:[.86,.84,.86]},mood:'sit',chat:['My eyes are gone but my nose sees Tuesday.','Follow the wisps, young one. The green ones never lie.','Hold your breath near the red mushrooms. Or do not. I had a lovely afternoon.']},
  {id:'mabel',name:'Madame Mabel',x:-35,z:33.5,yaw:-2.3,fat:1.05,size:1.08,pitch:1.25,o:{spots:.31,spot:[.55,.22,.17]},mood:'idle',hat:'mushroom',shop:true,chat:['Mud today, gorgeous forever.','A muddy pig smells of nothing at all. Wolves hate that.','Truffles buy hats, darling. Hats buy respect.']},
  {id:'dumpling',name:'Mama Dumpling',x:9,z:8.6,yaw:-2.4,fat:.95,size:1.1,pitch:1.1,o:{tone:[1.06,.96,.95]},mood:'sit',chat:['Have you eaten? Eat again.','You look thin. Two hundred kilos and he calls himself a pig.','Never trust anyone who says "just a snack".']},
  {id:'rasher',name:'Rasher',x:-14.5,z:4.6,yaw:1.4,fat:.45,size:.96,pitch:.86,o:{spots:.17,spot:[.028,.022,.022]},mood:'idle',hat:'shades',chat:['You did not see me. I was never here. I am always here.','The farmer counts his pumpkins on Sundays.','I know a guy in San Porkos. Big city. Bins the size of barns.']},
  {id:'chop',name:'Speedy Chop',x:3,z:17,yaw:3.0,fat:.18,size:.94,pitch:1.3,o:{spots:.87,spot:[.42,.18,.09],tone:[1.02,.88,.80]},mood:'idle',chat:['I am not running away. I am training.','Save your puff for the straights. That is the secret.','Mud, bush, water. Three ways to lose a wolf.']},
  {id:'gammon',name:'Grandpa Gammon',x:3.2,z:-14.2,yaw:.15,fat:1.15,size:1.16,pitch:.6,o:{spots:.45,spot:[.10,.08,.08],tone:[.80,.70,.70]},mood:'sit',chat:['I built that brick house. My brothers preferred straw. We do not talk about my brothers.','In my day the wolves were bigger. And politer.','The road past the farm goes to San Porkos. They closed it after what I did there.']},
];
export const MISSIONS=[
  {id:'breakfast',title:'Breakfast of champions',giver:'hamlet',needs:[],pay:1,
    offer:['There you are! You slept through first breakfast AND second breakfast.','Look at you. I can almost see a rib. This is an emergency.','The oaks round the Sty are dropping acorns. Go and hoover up six of them before the squirrels do.'],
    done:['There it is. That beautiful wobble.','Take this truffle. It is what we use for money here, because it is the only thing we can all agree is valuable.'],
    start(G,m){m.n=0},on(G,m,e,d){if(e==='ate'&&d==='acorn'&&m.n<6)m.n++},
    tick(G,m){if(m.n>=6)return'back';m.goal=`Eat acorns under the oaks: ${m.n} of 6`;m.marks=G.pantry.items.filter(o=>o.t==='acorn'&&o.on&&dist(G,o.x,o.z)<48).slice(0,14).map(o=>({x:o.x,z:o.z,small:1}))}},
  {id:'nose',title:'A nose for trouble',giver:'truffaut',needs:['breakfast'],pay:2,
    offer:['Come closer. I smell acorn on you. Amateur food.','A real pig hunts what it cannot see. Hold Q and breathe in. The forest will show you its secrets as green smoke.','Follow the smoke, then dig. Bring me word of three truffles.'],
    done:['Three! I smelled every one of them from here.','Keep them. An old pig needs only his memories. And his dinner.'],
    start(G,m){m.n=0},on(G,m,e){if(e==='dug')m.n++},
    tick(G,m){if(m.n>=3)return'back';m.goal=`Hold Q to sniff, follow the green trail and dig up truffles: ${m.n} of 3`;m.marks=[{x:-36,z:-29,r:24,area:1}]}},
  {id:'mud',title:'Mud, sweat and tears',giver:'mabel',needs:['breakfast'],pay:1,gift:'shades',
    offer:['Darling. You are CLEAN. In public.','A clean pig smells like Sunday lunch from three hills away. Get into my wallow and roll until you are properly filthy.','Then walk past the wolf by the stones and come back alive. With mud on, keep low (hold C) and it will not smell a thing.'],
    done:['Filthy! Magnificent! Eleven out of ten.','Have these cool shades, on the house. You have the face for them. Most of it, anyway.'],
    start(G,m){m.s=0},end(G,m){m.w?.gone()},
    tick(G,m){if(m.s===0){m.goal=`Roll in the mud: ${Math.round(G.pl.mud*100)}%`;m.marks=[{x:P.wallow.x,z:P.wallow.z,r:7}];if(G.pl.mud>.95){m.s=1;m.w=G.addPred('wolf',-84,30,{range:4,temp:true});G.say('Madame Mabel','Gorgeous! Now stroll past that wolf. Slowly, darling. Hold C.')}}
      else{m.goal='Sneak to the marker beyond the wolf (hold C)';m.marks=[{x:-101,z:24,r:4}];if(dist(G,-101,24)<4.5){G.say('You','Not a sniff. I am invisible. And delicious. But mostly invisible.');return'back'}}}},
  {id:'piglets',title:'Three little problems',giver:'dumpling',needs:['nose'],pay:4,
    offer:['My babies! Pip, Squeak and Kevin! They went out to play and I counted, and then I counted again, and it was none!','One loves apples, one loves the lake and one goes wherever I told him not to.','Bring them home. And watch for wolves. They would call it a tasting menu.'],
    done:['My little sausages! No, I do not like that word. My little DARLINGS.','You are family now. Family gets four truffles and a lecture about your weight. It is too low.'],
    start(G,m){m.k=[['Pip',44,88],['Squeak',37,-44],['Kevin',98,62]].map(([n,x,z])=>({n,b:G.addPiglet(n,x,z),got:false}));m.n=0},end(G,m,ok){for(const q of m.k)if(ok){q.b.follow=null;q.b.home={x:9+Math.random()*4-2,z:11+Math.random()*3}}else q.b.gone()},
    tick(G,m){for(const q of m.k)if(!q.got&&dist(G,q.b.p.x,q.b.p.z)<3){q.got=true;m.n++;q.b.follow=true;q.b.slot=m.n;sfx.check();G.say(q.n,{Pip:'I ate eleven apples and now I am a circle.',Squeak:'The fish would not be my friend.',Kevin:'I was winning.'}[q.n]);if(m.n===2){G.addPred('wolf',G.pl.p.x+34,G.pl.p.z+14,{temp:true,hunt:true});G.addPred('wolf',G.pl.p.x+38,G.pl.p.z+8,{temp:true,hunt:true});G.tip('Wolves! Ram them with F or left click, or run for the Sty.')}}
      const left=m.k.filter(q=>!q.got);if(left.length){m.goal=`Find the piglets: ${m.n} of 3`;m.marks=left.map(q=>({x:q.b.p.x,z:q.b.p.z,r:5}))}else{m.goal='Lead the piglets back to the Sty';m.marks=[{x:8,z:9,r:7}];if(dist(G,8,9)<13)return'back'}}},
  {id:'heist',title:'The great pumpkin heist',giver:'rasher',needs:['mud','nose'],pay:5,
    offer:['Psst. Big one. You like pumpkins? Course you do. Look at you.','Farmer Giles has a whole field of them. He also has a dog and a pitchfork. Details.','Get in, eat three pumpkins, get out. When they come after you, lose them. Bushes, lake, mud. Then find me.'],
    done:['Three pumpkins and not one hole in you. You are wasted out here in the woods.','One day we do San Porkos together. Bakeries. Entire bakeries.'],
    start(G,m){m.n=0},on(G,m,e,d){if(e==='ate'&&d==='pumpkin'){m.n++;if(m.n===2)G.alarmFarm()}},
    tick(G,m){if(m.n<3){m.goal=G.onFarm?`Eat pumpkins: ${m.n} of 3`:"Go to Farmer Giles' field";m.marks=G.onFarm?G.pantry.items.filter(o=>o.t==='pumpkin'&&o.on).slice(0,30).map(o=>({x:o.x,z:o.z,small:1})):[{x:-160,z:112,r:6}]}else if(G.heat>0||G.onFarm){m.goal=G.heat?'Lose the farmer! Hide in bushes or outrun them':'Get off the farm';m.marks=[]}else return'back'}},
  {id:'race',title:'Need for swede',giver:'chop',needs:['piglets'],pay:4,
    offer:['You are big. I am fast. Shall we find out which one matters?','Round the forest and back, through every ring. First snout home wins.','Eat when your puff runs low. I will not wait. I have never waited.'],
    done:['You BEAT me? With THAT belly?','Fine. It is aerodynamic. I am putting it in my training notes.'],
    start(G,m){m.r=[[12,30],[27,56],[42,72],[72,84],[98,70],[88,40],[60,18],[30,8],[2,14]];m.i=0;m.c=3.5;m.ri=0;const n=G.npc('chop');n.race={x:n.p.x,z:n.p.z,v:0,on:false};G.pl.p.set(0,G.pl.p.y,16);G.pl.yaw=G.cam.yaw=.5},
    end(G){const n=G.npc('chop');n.race={x:3,z:17,v:7,on:true,home:true}},
    tick(G,m,dt){const n=G.npc('chop');if(m.c>0){const a=Math.ceil(m.c);m.c-=dt;G.pl.v=0;G.pl.lock=true;const b=Math.ceil(m.c);if(b!==a&&b<=3){sfx[b>0?'blip':'check']();G.flash(b>0?String(b):'Go!')}if(m.c<=0){G.pl.lock=false;n.race.on=true}m.goal='Ready';m.marks=[{x:m.r[0][0],z:m.r[0][1],r:4.5}];return}
      const T=m.r[m.ri];if(T){n.race.x=T[0];n.race.z=T[1];n.race.v=6.0+Math.sin(G.time*.5)*.5;if(Math.hypot(n.p.x-T[0],n.p.z-T[1])<3)m.ri++}else return G.fail('Speedy Chop got home first');
      const q=m.r[m.i];if(dist(G,q[0],q[1])<5.2){m.i++;sfx.check();G.pl.stam=Math.min(100,G.pl.stam+14);if(m.i>=m.r.length){n.race={x:3,z:17,v:7,on:true,home:true};return'back'}}
      const c=m.r[m.i];m.goal=`Ring ${m.i+1} of ${m.r.length}. You are ${m.i>m.ri||m.i===m.ri&&dist(G,c[0],c[1])<Math.hypot(n.p.x-c[0],n.p.z-c[1])?'first':'second'}`;m.marks=[{x:c[0],z:c[1],r:4.5}];if(m.r[m.i+1])m.marks.push({x:m.r[m.i+1][0],z:m.r[m.i+1][1],small:1})}},
  {id:'wolf',title:'Who is afraid?',giver:'gammon',needs:['heist','race'],pay:12,gift:'crown',
    offer:['Sit down. The big one is back. Fenrick. He blew down two houses in my family.','He is waiting at the den with his gang. All that eating was not greed, child. It was training.','Go there. Put your head down and hit him like a wardrobe falling downstairs. Three or four good rams will do it.'],
    done:['He RAN? Fenrick ran from a PIG?','Then the forest is yours. Wear the Crown of the Fat King. It has not fitted anyone in forty years.','And when they open that road... San Porkos will need a pig like you.'],
    start(G,m){m.s=0},end(G,m){for(const w of m.w||[])if(!w.dead)w.gone()},on(G,m,e,d){if(e==='beaten'&&d.boss)m.win=true},
    tick(G,m){if(m.s===0){m.goal='Go to the wolf den';m.marks=[{x:P.den.x,z:P.den.z,r:10}];if(dist(G,P.den.x,P.den.z)<24){m.s=1;const b=G.addPred('wolf',P.den.x+5,P.den.z+3,{temp:true,hunt:true,boss:true,size:1.75,tone:[.36,.34,.38],k:{hp:150,dmg:20,reach:2.5,r:.65,name:'Fenrick',run:7.5}});m.w=[b,G.addPred('wolf',P.den.x+9,P.den.z-5,{temp:true,hunt:true}),G.addPred('wolf',P.den.x+8,P.den.z+8,{temp:true,hunt:true})];sfx.howl();G.say('Fenrick','Well, well. Dinner delivers itself.')}}
      else{if(m.win){for(const w of m.w)if(w.state!=='flee'){w.state='flee';w.t=8}G.say('Fenrick','This is NOT how the story goes!');m.w=m.w.slice();return'back'}const b=m.w[0];if(b.state==='back'||b.state==='roam'){if(dist(G,b.p.x,b.p.z)<40)b.state='chase'}m.boss={name:'Fenrick',k:Math.max(0,b.hp/b.k.hp)};m.goal='Ram Fenrick (F or left click) until he runs';m.marks=[{x:b.p.x,z:b.p.z,small:1}]}}},
];
