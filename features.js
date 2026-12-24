// Loaded with the app shell. All plan quantities come from the unlocked app.
function purchaseUnits(k){
 const u=unit(k)
 if(u==='fl oz')return [['gal',halfGal*2],['fl oz',scale(k)],['mL',1]]
 if(u==='eggs')return [['eggs',1],['dozen',12]]
 if(u==='each')return [['each',scale(k)]]
 if(k==='oil')return [['mL',pack[k][1]/500],['g',1]]
 return u==='lb'?[['lb',lb],['oz',oz],['g',1]]:[['oz',oz],['g',1],['lb',lb]]
}
function askPurchase(k,box){
 if(!box.checked)return cart(k,false)
 box.checked=false
 const o=needList()[k]
 if(!o?.num)return
 const units=purchaseUnits(k),index=unit(k)==='g'&&k!=='oil'?1:0
 const value=roundAmt(o.num*o.size*pack[k][0]/units[index][1])
 const choices=units.map(([label],i)=>'<option value="'+i+'" '+(i===index?'selected':'')+'>'+label+'</option>').join('')
 const quick=k==='mi'?'<div class="tabs">'+[0.5,1,2].map((n,i)=>'<button type="button" class="soft" onclick="this.form.elements.amount.value='+n+';this.form.elements.measure.value=0;purchasePreview(this.form)">'+['½ gallon','1 gallon','2 gallons'][i]+'</button>').join('')+'</div>':''
 pop(foodLabel(k),'<p>Suggested <b>'+o.buy+'</b> · In pantry '+displayQty(k,o.onHand)+'</p><form data-k="'+k+'" oninput="purchasePreview(this)" onsubmit="event.preventDefault();confirmPurchase(this)"><label>Amount purchased<div class="qtyline"><input name="amount" type="number" min="0.0001" max="100000" step="any" inputmode="decimal" required value="'+value+'" onfocus="this.select()"><select aria-label="Purchase unit" name="measure">'+choices+'</select></div></label>'+quick+'<p class="mint" role="status"></p><button type="submit" class="primary wide">Add to pantry</button></form>')
 purchasePreview(modal.querySelector('form'))
}
function purchasePreview(f){
 const k=f.dataset.k,n=Number(f.elements.amount.value),q=n*purchaseUnits(k)[f.elements.measure.value][1],v=(balance()[k]||0)+q
 const whole=['each','eggs'].includes(unit(k))
 const ok=n>0&&n<=100000&&Number.isFinite(q)&&(!whole||Number.isInteger(q/scale(k)))
 f.querySelector('[type=submit]').disabled=!ok
 f.querySelector('p').textContent=ok?'After purchase · '+displayQty(k,v):whole?'Enter a positive whole item count.':'Enter a positive quantity.'
 return ok?q:0
}
function confirmPurchase(f){
 if(f.dataset.saved)return
 const k=f.dataset.k,q=purchasePreview(f)
 if(!q||!needList()[k]?.num)return
 f.dataset.saved='1'
 record('buy',{[k]:q},cartKey());save();modal.close();foodView()
 msg('Added '+displayQty(k,q)+' · '+foodLabel(k))
}
const runDates=Array.from({length:365},(_,i)=>{
 const d=new Date(Date.UTC(2027,0,i+1)),month=d.getUTCMonth(),num=d.getUTCDate()
 return {i,key:d.toISOString().slice(0,10),month,num,target:(month+1)*100+num}
})
const miles=n=>(n/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
const runSum=rows=>rows.reduce((a,r)=>a+r.target,0)
function runToday(){const k=dateKey();return runDates.find(r=>r.key>=k)||runDates[364]}
let runIndex
function showRun(i){runIndex=i;runView()}
function runMonth(m){showRun(runDates.find(r=>r.month===m).i)}
function logRun(i){
 const r=runDates[i]
 if(!r||r.key>dateKey())return
 if(!Array.isArray(S.runs2027))S.runs2027=[]
 S.runs2027[i]=!S.runs2027[i];save();showRun(i)
}
function runView(){
 const r=runDates[runIndex]||runToday(),today=dateKey(),done=x=>S.runs2027?.[x.i]===true
 const rows=runDates.filter(x=>x.month===r.month),all=runDates.filter(done),monthDone=rows.filter(done)
 const monthNames='January February March April May June July August September October November December'.split(' ')
 const action=r.key>today?'<span>Upcoming · Available on '+monthNames[r.month]+' '+r.num+'</span>':btn(done(r)?'✓ Completed · Undo':'Mark run complete','logRun('+r.i+')',done(r)?'soft':'primary')
 const days=rows.map(x=>'<button class="runCell '+(done(x)?'ran ':'')+(x.i===r.i?'chosen':'')+'" aria-label="'+pretty(x.key)+', '+miles(x.target)+' miles'+(done(x)?', completed':'')+'" aria-pressed="'+(x.i===r.i)+'" onclick="showRun('+x.i+')">'+(done(x)?'✓ ':'')+x.num+'<small>'+miles(x.target)+'</small></button>').join('')
 main.innerHTML='<div class="spread space"><h2>Run the Date</h2>'+btn(today<'2027'?'Start date':today>'2027-12-31'?'Final date':'Today','showRun(runToday().i)','soft')+'</div><section class="hero"><div class="cap">'+pretty(r.key)+'</div><h1>'+miles(r.target)+' <span>miles</span></h1><div class="flex">'+action+'</div></section><div class="cols"><section class="box"><div class="spread"><select aria-label="Month" onchange="runMonth(+this.value)">'+monthNames.map((name,i)=>'<option value="'+i+'" '+(r.month===i?'selected':'')+'>'+name+'</option>').join('')+'</select><b class="mint">'+monthDone.length+' / '+rows.length+' days</b></div><p class="space">'+miles(runSum(monthDone))+' / '+miles(runSum(rows))+' mi</p><div class="runGrid">'+[...'SMTWTFS'].map(s=>'<small>'+s+'</small>').join('')+'<span style="display:contents"></span>'+'<i></i>'.repeat(new Date(rows[0].key).getUTCDay())+days+'</div><small class="space">Tap a date to preview its target or correct a past run.</small></section><aside class="box"><h2>2027 progress</h2><p class="space mint">'+all.length+' / 365 days</p><div class="line"><div style="width:'+100*all.length/365+'%"></div></div><b>'+miles(runSum(all))+' / '+miles(runSum(runDates))+' mi</b><small class="space">Each completed date counts once at its target mileage. Your run log stays on this device across 75 Hard attempts.</small></aside></div>'
}
function installFeatures(){
 enableSwipes();trackScroll()
 const originalGo=go
 photoList=attemptPhotos
 gallery=attemptGallery
 go=i=>{expandDock();if(i===4)photoScope=0;if(i===6)runIndex=undefined;originalGo(i)}
 const originalRender=render,originalShopping=shopping,originalPantry=pantryView
 shopping=()=>originalShopping().replaceAll('cart(this.dataset.k,this.checked)','askPurchase(this.dataset.k,this)').replace('Check a purchase to add the full amount to Pantry.','Check an item to confirm how much you bought.').replace('Buying a different size? Adjust your count in Pantry.','Partial purchases stay on the list until covered.')
 pantryView=()=>{originalPantry();main.innerHTML=main.innerHTML.replace('Purchases add full packs.','Purchases add the quantity you confirmed.')}
 render=()=>{
 if(tab!==6)originalRender()
 else {releaseGallery();runView()}
 drawDock()
 }
 render()
}

// 0 = current, -1 = all archives, positive = one archived attempt.
let photoScope=0
function choosePhotos(scope){
 photoScope=scope
 focusPhoto=0
 single=false
 gallery()
}
function attemptPhotos(){
 const rows=(days,a)=>days.map((d,i)=>({d,a,n:i+1})).filter(p=>p.d.photo)
 if(photoScope===0)return rows(timeline(),S.past.length+1).reverse()
 return S.past.flatMap((a,i)=>photoScope===-1||photoScope===i+1?rows(a.days,i+1):[]).reverse()
}
function attemptGallery(){
releaseGallery();photos=photoList();focusPhoto=Math.max(0,Math.min(focusPhoto,photos.length-1))
const past=photoScope!==0
let add=past?'':day()&&!S.finished&&day().date>=dateKey()?btn(day().photo?'View or replace today’s photo':'Add today’s photo','detail(5)','primary'):!day()?btn('Start challenge','begin()','primary'):''
const switcher='<div class="tabs" role="group" aria-label="Photo attempts">'+['Current','Past attempts'].map((label,i)=>'<button aria-pressed="'+(past===!!i)+'" class="'+(past===!!i?'primary':'soft')+'" onclick="choosePhotos('+(-i)+')">'+label+'</button>').join('')+'</div>'
const picker=past&&S.past.length?'<select style="width:100%" aria-label="Archived attempt" onchange="choosePhotos(+this.value)"><option value="-1">All past attempts</option>'+S.past.map((a,i)=>'<option value="'+(i+1)+'" '+(photoScope===i+1?'selected':'')+'>Attempt '+(i+1)+(a.days.length?' · '+pretty(a.days[0].date):'')+'</option>').reverse().join('')+'</select>':''
let title='<div class="spread wrap"><h2>Progress photos</h2>'+add+'</div>'+switcher+picker+'<p class="muted space">Saved on this device · '+photos.length+(photos.length===1?' photo':' photos')+'</p>'
if(!photos.length){
 const hint=past?(S.past.length?'No saved photos in this selection.':'Archived photos will appear here when you finish or restart an attempt and archive it.'):'Add a photo from the daily checklist to see it here.'
 main.innerHTML=title+'<section class="box"><h3>'+(past?'No archived photos':'No photos in this attempt')+'</h3><p class="copy">'+hint+'</p></section>';return
}
let controls='<div class="tabs">'+btn('Grid','single=false;gallery()',single?'':'primary')+btn('Single','showOne(focusPhoto)',single?'primary':'')+'</div>'
let label=p=>'<b>Day '+p.n+'</b><small>'+pretty(p.d.date)+' · Attempt '+p.a+'</small>'
let p=photos[focusPhoto]
main.innerHTML=title+controls+(single?'<section class="box portrait"><div class="spread">'+label(p)+'</div><div class="frame" id="picture">Loading…</div><div class="spread"><button '+(focusPhoto===0?'disabled':'')+' onclick="movePhoto(-1)">Newer</button><span>'+(focusPhoto+1)+' / '+photos.length+'</span><button '+(focusPhoto===photos.length-1?'disabled':'')+' onclick="movePhoto(1)">Older</button></div>'+btn('Replace photo','editPicture(photos[focusPhoto].d)')+btn('Delete photo','removePicture()')+'</section>':'<div class="album">'+photos.map((p,i)=>btn('<div class="frame" id="pic'+i+'">Loading…</div>'+label(p),'showOne('+i+')','thumb')).join('')+'</div>')
if(single){let el=$('#picture'),x,y;loadPic(el,p)
el.ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY}
el.ontouchend=e=>{let t=e.changedTouches[0],dx=x-t.clientX;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(y-t.clientY))movePhoto(Math.sign(dx))}}
else photos.forEach((p,i)=>loadPic($('#pic'+i),p))}

const destinations=[
 ['Today',0,[]],
 ['Training',1,[['Workouts',1],['Run the Date',6]]],
 ['Nutrition',3,[['Meals',3,0],['Recipes',3,1],['Groceries',3,2],['Pantry',5]]],
 ['Progress',4,[['Photos',4],['History',2]]]
]
const dockIcons=[
 'M2 10.7Q2 10 3 9L10.6 2.7Q12 1.5 13.4 2.7L21 9Q22 10 22 10.7V20Q22 22 20 22H15V15H9V22H4Q2 22 2 20Z',
 'M2 9h2v6H2zM5 5h3v14H5zM9 10.5h6v3H9zM16 5h3v14h-3zM20 9h2v6h-2z',
 'M4 2h1v6h1.7V2H8v6h1.7V2H11v7q0 2-2.3 3v9a1.4 1.4 0 0 1-2.8 0v-9Q4 11 4 9ZM19 2q-5 1-5 11h3v8a1.4 1.4 0 0 0 2.8 0V3q0-1-.8-1',
 'M3 14q0-1 1-1h2q1 0 1 1v7H3zM10 9q0-1 1-1h2q1 0 1 1v12h-4zM17 4q0-1 1-1h2q1 0 1 1v17h-4z'
]
function dockIndex(){return [0,1,3,2,3,2,1][tab]}
function selectDock(i){
 const dest=destinations[i]
 if(!dest)return
 if(i===2)foodTab=0
 go(dest[1])
}
function selectSection(i){
 const [,target,food]=destinations[dockIndex()][2][i]
 if(target===3)foodTab=food
 if(target===3&&tab===3){render();scrollTo(0,0)}
 else go(target)
}
function drawDock(){
 const i=dockIndex(),nav=$('nav'),sub=$('#subnav')
 drawMini(i)
 nav.innerHTML=destinations.map(([name],j)=>'<button '+(j===i?'class="sel" aria-current="page" ':'')+'onclick="selectDock('+j+')"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width=".65" d="'+dockIcons[j]+'"/></svg>'+name+'</button>').join('')
 nav.style?.setProperty('--slot',i)
 sub.innerHTML=destinations[i][2].map(([name,t,f],j)=>'<button aria-pressed="'+(t===tab&&(f===undefined||f===foodTab))+'" onclick="selectSection('+j+')">'+name+'</button>').join('')
}
function enableSwipes(){
 let start
 const reset=()=>{start=null}
 document.addEventListener('touchstart',e=>{
 reset()
 if(e.touches.length!==1||modal.open||tab===4&&single)return
 const {clientX:x,clientY:y}=e.touches[0]
 if(x<32||x>window.innerWidth-32||e.target.closest('input,select,textarea,video,dialog,a,[contenteditable],.portrait'))return
 start={x,y,i:dockIndex(),at:e.timeStamp}
 },{passive:true})
 document.addEventListener('touchmove',e=>{
 if(!start)return
 const p=e.touches[0]
 if(e.touches.length!==1||Math.abs(p.clientY-start.y)>42)reset()
 },{passive:true})
 document.addEventListener('touchcancel',reset,{passive:true})
 document.addEventListener('touchend',e=>{
 const s=start;reset()
 if(!s||s.i!==dockIndex()||modal.open||e.timeStamp-s.at>750||e.touches.length)return
 const p=e.changedTouches[0],dx=p.clientX-s.x,dy=p.clientY-s.y
 if(Math.abs(dx)<64||Math.abs(dx)<Math.abs(dy)*2||Math.abs(dy)>42)return
 const nextIndex=s.i-Math.sign(dx)
 if(!destinations[nextIndex])return
 if(e.cancelable)e.preventDefault()
 selectDock(nextIndex)
 if(main.animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
 main.animate([{opacity:.6,transform:'translateX('+(-Math.sign(dx)*24)+'px)'},{opacity:1,transform:'none'}],{duration:210,easing:'ease-out'})
 },{passive:false})
}
function expandDock(){document.body?.classList?.remove('compact')}
function drawMini(i){
 const d=day(),n=d?count(d):0
 const label=d?'Day '+S.days.length+' · '+n+'/6':'75 Hard'
 const nextTask=d?(names[d.ok.findIndex(v=>!v)]||'Day complete'):'View today'
 $('#mini').innerHTML='<button aria-label="Show tabs, '+destinations[i][0]+'" onclick="expandDock()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+dockIcons[i]+'" fill="currentColor"/></svg></button><button class="miniDay" onclick="selectDock(0)"><i style="--done:'+n*60+'deg"></i><span>'+label+'<small>'+nextTask+'</small></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg>'+'</button><button aria-label="Settings" onclick="settings()">'+icon(3)+'</button>'
}
function trackScroll(){
 let anchor=0
 window.addEventListener('scroll',()=>{
 if(modal.open)return
 const top=Math.max(0,Math.min(window.scrollY,document.documentElement.scrollHeight-window.innerHeight))
 if(top<=48||top<anchor-14){expandDock();anchor=top}
 else if(top>anchor+28){
 if(top>72)document.body.classList.add('compact')
 anchor=top
 }
 },{passive:true})
}
