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
function showRun(i){runIndex=i;runView();drawMini(dockIndex())}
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
 main.innerHTML='<div class="spread runHeading"><h2>2027</h2>'+btn(today<'2027'?'Start date':today>'2027-12-31'?'Final date':'Today','showRun(runToday().i)','soft')+'</div><section class="hero"><div class="cap">'+pretty(r.key)+'</div><h1>'+miles(r.target)+' <span>miles</span></h1><div class="flex">'+action+'</div></section><div class="cols"><section class="box"><div class="spread"><select aria-label="Month" onchange="runMonth(+this.value)">'+monthNames.map((name,i)=>'<option value="'+i+'" '+(r.month===i?'selected':'')+'>'+name+'</option>').join('')+'</select><b class="mint">'+monthDone.length+' / '+rows.length+' days</b></div><p class="space">'+miles(runSum(monthDone))+' / '+miles(runSum(rows))+' mi</p><div class="runGrid">'+[...'SMTWTFS'].map(s=>'<small>'+s+'</small>').join('')+'<span style="display:contents"></span>'+'<i></i>'.repeat(new Date(rows[0].key).getUTCDay())+days+'</div><small class="space">Tap a date to preview its target or correct a past run.</small></section><aside class="box"><h2>2027 progress</h2><p class="space mint">'+all.length+' / 365 days</p><div class="line"><div style="width:'+100*all.length/365+'%"></div></div><b>'+miles(runSum(all))+' / '+miles(runSum(runDates))+' mi</b><small class="space">Each completed date counts once at its target mileage. Your run log stays on this device across 75 Hard attempts.</small></aside></div>'
}
function installFeatures(){
 browse=daySelector
 $('#settings').innerHTML=settingsGear()
 bindSections();if(window.MutationObserver)window.requestAnimationFrame?.(installOptics)
 installSheetInput();setupLaunch();connectWidgets();enableSwipes();trackScroll();installActivity()
 const oldMark=mark
 mark=(i,v)=>{oldMark(i,v);if(v&&i<2)delete day()['timer'+i]}
 runTimer=i=>{if(!active())return;clockStart(i);if(day()['timer'+i])modal.close();else detail(i)}
 const originalGo=go
 photoList=attemptPhotos
 gallery=attemptGallery
 go=i=>{expandDock();if(i===4)photoScope=0;if(i===6)runIndex=undefined;originalGo(i)}
 const originalShopping=shopping,originalPantry=pantryView
 shopping=()=>originalShopping().replace('<div class="tabs">','<div class="tabs" data-swipe="range">').replaceAll('cart(this.dataset.k,this.checked)','askPurchase(this.dataset.k,this)').replace('Check a purchase to add the full amount to Pantry.','Check an item to confirm how much you bought.').replace('Buying a different size? Adjust your count in Pantry.','Partial purchases stay on the list until covered.')
 pantryView=()=>{originalPantry();main.innerHTML=main.innerHTML.replace('Purchases add full packs.','Purchases add the quantity you confirmed.')}
 aresMenu.install()
 render=()=>{
 nativeHeader()
 drawDock()
 releaseGallery()
 const screen=[summaryToday,schedule,historyView,foodView,gallery,pantryView,runView,trainingView,measurementView][tab]
 screen()
 drawMini(dockIndex())
 rememberScreen()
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
const switcher='<div class="tabs" role="group" data-swipe="attempts" aria-label="Photo attempts">'+['Current','Past attempts'].map((label,i)=>'<button aria-pressed="'+(past===!!i)+'" class="'+(past===!!i?'primary':'soft')+'" onclick="choosePhotos('+(-i)+')">'+label+'</button>').join('')+'</div>'
const picker=past&&S.past.length?'<select style="width:100%" aria-label="Archived attempt" onchange="choosePhotos(+this.value)"><option value="-1">All past attempts</option>'+S.past.map((a,i)=>'<option value="'+(i+1)+'" '+(photoScope===i+1?'selected':'')+'>Attempt '+(i+1)+(a.days.length?' · '+pretty(a.days[0].date):'')+'</option>').reverse().join('')+'</select>':''
let title='<div class="spread wrap"><h2>Progress photos</h2>'+add+'</div>'+switcher+picker+'<p class="muted space">Saved on this device · '+photos.length+(photos.length===1?' photo':' photos')+'</p>'
if(!photos.length){
 const hint=past?(S.past.length?'No saved photos in this selection.':'Archived photos will appear here when you finish or restart an attempt and archive it.'):'Add a photo from the daily checklist to see it here.'
 main.innerHTML=title+'<section class="box"><h3>'+(past?'No archived photos':'No photos in this attempt')+'</h3><p class="copy">'+hint+'</p></section>';return
}
let controls='<div class="tabs" data-swipe="layout">'+btn('Grid','single=false;gallery()',single?'':'primary')+btn('Single','showOne(focusPhoto)',single?'primary':'')+'</div>'
let label=p=>'<b>Day '+p.n+'</b><small>'+pretty(p.d.date)+' · Attempt '+p.a+'</small>'
let p=photos[focusPhoto]
main.innerHTML=title+controls+(single?'<section class="box portrait"><div class="spread">'+label(p)+'</div><div class="frame" id="picture">Loading…</div><div class="spread"><button '+(focusPhoto===0?'disabled':'')+' onclick="movePhoto(-1)">Newer</button><span>'+(focusPhoto+1)+' / '+photos.length+'</span><button '+(focusPhoto===photos.length-1?'disabled':'')+' onclick="movePhoto(1)">Older</button></div>'+btn('Replace photo','editPicture(photos[focusPhoto].d)')+btn('Delete photo','removePicture()')+'</section>':'<div class="album">'+photos.map((p,i)=>btn('<div class="frame" id="pic'+i+'">Loading…</div>'+label(p),'showOne('+i+')','thumb')).join('')+'</div>')
if(single){let el=$('#picture'),x,y;loadPic(el,p)
el.ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY}
el.ontouchend=e=>{let t=e.changedTouches[0],dx=x-t.clientX;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(y-t.clientY))movePhoto(Math.sign(dx))}}
else photos.forEach((p,i)=>loadPic($('#pic'+i),p))}

const destinations=[
 ['Today',0,[['Checklist',0],['Run the Date',6]]],
 ['Training',1,[['Workouts',1],['Workout log',7]]],
 ['Nutrition',3,[['Meals',3,0],['Recipes',3,1],['Groceries',3,2],['Pantry',5]]],
 ['Progress',4,[['Photos',4],['History',2],['Measurements',8]]]
]
const dockIcons=[
 'M2 10.7Q2 10 3 9L10.6 2.7Q12 1.5 13.4 2.7L21 9Q22 10 22 10.7V20Q22 22 20 22H15V15H9V22H4Q2 22 2 20Z',
 'M2 9h2v6H2zM5 5h3v14H5zM9 10.5h6v3H9zM16 5h3v14h-3zM20 9h2v6h-2z',
 'M4 2h1v6h1.7V2H8v6h1.7V2H11v7q0 2-2.3 3v9a1.4 1.4 0 0 1-2.8 0v-9Q4 11 4 9ZM19 2q-5 1-5 11h3v8a1.4 1.4 0 0 0 2.8 0V3q0-1-.8-1',
 'M3 14q0-1 1-1h2q1 0 1 1v7H3zM10 9q0-1 1-1h2q1 0 1 1v12h-4zM17 4q0-1 1-1h2q1 0 1 1v17h-4z'
]
function dockIndex(){return [0,1,3,2,3,2,0,1,3][tab]}
function selectDock(i){
 const dest=destinations[i],direction=i-dockIndex()
 if(!dest)return
 if(i===2)foodTab=0
 go(dest[1]);enterPage(direction)
}
function selectSection(i){
 const direction=i-sectionIndex()
 const [,target,food]=destinations[dockIndex()][2][i]
 if(target===3)foodTab=food
 if(target===3&&tab===3){render();scrollTo(0,0)}
 else go(target)
 enterPage(direction)
}
function drawDock(){
 const i=dockIndex(),nav=$('nav'),sub=$('#subnav')
 const faces=destinations.map(([name],j)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width=".65" d="'+dockIcons[j]+'"/></svg>'+name)
 const keys=faces.map((face,j)=>'<button style="--key:'+j+'" '+(j===i?'class="sel" aria-current="page" ':'')+'onclick="selectDock('+j+')">'+face+'</button>').join('')
 // The second strip is visual only. Move it opposite the lens to keep the icons aligned.
 nav.innerHTML=keys+'<span class="lens" aria-hidden="true"><span class="lensStrip">'+faces.map(face=>'<span>'+face+'</span>').join('')+'</span></span>'
 if(nav.dataset)nav.dataset.dock="ready"
 glideTo(nav,i)
 drawSections(sub,i)
}
function sectionIndex(){
 return destinations[dockIndex()][2].findIndex(([,t,f])=>t===tab&&(f===undefined||foodTab===f))
}
function motionAllowed(){return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches}
let pageMotion
function enterPage(direction){
 if(!main.animate||!motionAllowed()||!direction)return
 pageMotion?.cancel()
 const glyph=$('nav:not(.gliding) .sel svg')
 glyph?.animate?.([{transform:'scale(.93)'},{transform:'scale(1.14)'},{transform:'scale(1)'}],{duration:310,easing:'ease-out'})
 const x=Math.sign(direction)
 pageMotion=main.animate([
 {opacity:.55,transform:'translate3d('+x*50+'px,0,0) scale(.989)'},
 {opacity:1,transform:'translate3d(0,0,0) scale(1)'}
 ],{duration:285,easing:'cubic-bezier(.19,.83,.27,1)'})
}
let lensPosition=null,lensFrame=null
function stopGlide(){
 if(lensFrame!==null)window.cancelAnimationFrame(lensFrame)
 lensFrame=null
}
function positionLens(nav,pos){
 lensPosition=pos
 nav.style.setProperty('--slot',pos)
 nav.style.setProperty('--tilt',((pos-1.5)*24)+'deg')
}
function glideTo(nav,target){
 if(!nav.style)return
 stopGlide()
 const from=lensPosition,delta=target-from
 const finish=()=>{
 positionLens(nav,target)
 nav.classList?.remove('tracking','gliding')
 lensFrame=null
 }
 if(from===null||Math.abs(delta)<.002||!motionAllowed()||!window.requestAnimationFrame)return finish()
 nav.classList.add('tracking','gliding')
 const duration=240+Math.min(3,Math.abs(delta))*70
 let start
 function step(time){
 start??=time
 const t=Math.min(1,(time-start)/duration)
 if(t>=1)return finish()
 // Accelerate across intermediate icons and settle just past the target.
 const eased=glassEase(t)
 positionLens(nav,from+delta*eased)
 lensFrame=window.requestAnimationFrame(step)
 }
 lensFrame=window.requestAnimationFrame(step)
}
function bindDockDrag(){
 const nav=$('nav')
 if(!nav.addEventListener)return
 let drag,blockClick=false
 const choice=(d,x)=>Math.max(0,Math.min(3,(x-d.left)/d.width-.5))
 function beginDrag(p,id){
 const box=nav.getBoundingClientRect()
 blockClick=false
 dockHeld=true
 drag={id,start:p.clientX,left:box.left+5,width:(box.width-10)/4,top:box.top,bottom:box.bottom}
 }
 function move(p){
 if(!drag)return
 if(!drag.moved){
 if(Math.abs(p.clientX-drag.start)<4)return
 drag.moved=true
 stopGlide()
 nav.classList.remove('gliding')
 nav.classList.add('tracking')
 }
 positionLens(nav,choice(drag,p.clientX))
 }
 function cancel(){
 if(!drag)return
 drag=null
 dockHeld=false
 glideTo(nav,dockIndex())
 }
 function end(p,touch){
 if(!drag)return
 move(p)
 const d=drag
 drag=null
 dockHeld=false
 if(!touch&&!d.moved)return
 blockClick=true
 const to=Math.round(choice(d,p.clientX))
 if(p.clientY<d.top-60||p.clientY>d.bottom+60||d.moved&&to===dockIndex())return glideTo(nav,dockIndex())
 selectDock(to)
 }
 // Touch events retain their original target across button boundaries on iOS.
 const opts={passive:false,capture:true}
 nav.addEventListener('touchstart',e=>{
 if(e.touches.length!==1)return cancel()
 if(e.cancelable)e.preventDefault()
 const p=e.touches[0]
 beginDrag(p,'touch')
 drag.finger=p.identifier
 },opts)
 nav.addEventListener('touchmove',e=>{
 if(drag?.id!=='touch')return
 if(e.cancelable)e.preventDefault()
 if(e.touches.length!==1||e.touches[0].identifier!==drag.finger)return cancel()
 move(e.touches[0])
 },opts)
 nav.addEventListener('touchend',e=>{
 if(drag?.id!=='touch')return
 if(e.cancelable)e.preventDefault()
 const p=e.changedTouches[0]
 if(!p||p.identifier!==drag.finger)return cancel()
 end(p,true)
 },opts)
 nav.addEventListener('touchcancel',cancel,opts)
 nav.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'||e.isPrimary===false||e.button!==0)return
 beginDrag(e,e.pointerId)
 })
 nav.addEventListener('pointermove',e=>{
 if(drag?.id!==e.pointerId)return
 if(!drag.moved&&Math.abs(e.clientX-drag.start)>=4&&nav.hasPointerCapture&&!nav.hasPointerCapture(e.pointerId))nav.setPointerCapture(e.pointerId)
 move(e)
 })
 nav.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId)end(e,false)})
 nav.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId)cancel()})
 nav.addEventListener('lostpointercapture',e=>{if(e.target===nav&&drag?.id===e.pointerId)cancel()})
 nav.addEventListener('click',e=>{
 if(blockClick&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();blockClick=false}
 },true)
}
function enableSwipes(){
 bindDockDrag()
 let start
 function reset(){
 if(start?.tracking){
 main.style.removeProperty('transform')
 if(main.animate&&motionAllowed())main.animate([{transform:'translateX('+start.shift+'px)'},{transform:'none'}],{duration:170,easing:'ease-out'})
 }
 start=null
 }
 document.addEventListener('touchstart',e=>{
 reset()
 if(e.touches.length!==1||modal.open)return
 const el=e.target,{clientX:x,clientY:y}=e.touches[0]
 if(el.closest('nav,input,select,textarea,video,dialog,a,[contenteditable],.portrait'))return
 const sub=el.closest('#subnav'),group=el.closest('[data-swipe]')?.dataset?.swipe
 if(sub)return
 const root=!!el.closest('header,#mini')
 if(!sub&&!root&&!group&&(x<22||x>window.innerWidth-22||tab===4&&single))return
 start={x,y,i:dockIndex(),section:sectionIndex(),at:e.timeStamp,group,root}
 },{passive:true})
 document.addEventListener('touchmove',e=>{
 if(!start)return
 const p=e.touches[0]
 if(e.touches.length!==1)return reset()
 const dx=p.clientX-start.x,dy=p.clientY-start.y
 if(Math.abs(dy)>50||(!start.tracking&&Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)))return reset()
 if(Math.abs(dx)<10||Math.abs(dx)<Math.abs(dy)*1.6)return
 if(e.cancelable)e.preventDefault()
 if(main.style&&motionAllowed()){
 start.tracking=true
 start.shift=Math.tanh(dx/175)*60
 main.style.transform='translateX('+start.shift+'px)'
 }
 },{passive:false})
 document.addEventListener('touchcancel',reset,{passive:true})
 document.addEventListener('touchend',e=>{
 const s=start
 if(!s)return
 const p=e.changedTouches[0],dx=p.clientX-s.x,dy=p.clientY-s.y
 const elapsed=e.timeStamp-s.at
 if(s.i!==dockIndex()||s.section!==sectionIndex()||modal.open||e.touches.length||Math.abs(dx)<(elapsed<240?30:44)||Math.abs(dx)<Math.abs(dy)*1.7||Math.abs(dy)>50)return reset()
 if(e.cancelable)e.preventDefault()
 const dir=-Math.sign(dx),j=s.section+dir
 const nested=!s.root&&destinations[s.i][2][j]
 if(!s.group&&!nested&&!destinations[s.i+dir])return reset()
 if(s.tracking)main.style.removeProperty('transform')
 start=null
 if(s.group){
 if(s.group==='attempts')choosePhotos(dir>0?-1:0)
 if(s.group==='layout'){single=dir>0;gallery()}
 if(s.group==='range'){const spans=[1,7,30];span=spans[spans.indexOf(span)+dir]||span;foodView()}
 enterPage(dir)
 }else if(nested)selectSection(j)
 else selectDock(s.i+dir)
 },{passive:false})
}
let dockHeld=false,dockPinned=false,scrollAnchor=0
function expandDock(pin=false){
 document.body?.classList?.remove('compact')
 dockPinned=pin
 scrollAnchor=window.scrollY||0
}
function drawMini(i){
 const d=day(),n=d?count(d):0
 const label=d?'Day '+counterValue(S.days.length)+' · '+counterValue(n)+'/6':'75 Hard'
 const nextTask=d?(names[d.ok.findIndex(v=>!v)]||'Day complete'):'View today'
 $('#mini').innerHTML='<button aria-label="Show tabs, '+destinations[i][0]+'" onclick="expandDock(true)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+dockIcons[i]+'" fill="currentColor"/></svg></button><button class="miniDay" onclick="openActivity()"><svg viewBox="0 0 30 30" class="miniGauge" aria-hidden="true" fill="none" stroke-width="4.5"><circle cx="15" cy="15" r="12" stroke="#ffffff30"/><circle class="miniArc" cx="15" cy="15" r="12" stroke="#64d9ff" stroke-linecap="round" transform="rotate(-90 15 15)" stroke-dasharray="'+(n*Math.PI*4)+' 76" opacity="'+(n?1:0)+'"/></svg><span>'+label+'<small>'+nextTask+'</small></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg>'+'</button><button aria-label="Settings" onclick="settings()">'+settingsGear()+'</button>'
 animateMini(d,n)
 if(d)animateMeter($('#mini').querySelector?.('.miniDay'),'bottom',S,[S.days.length,n])
 else delete meterHistory.bottom
 paintLiveCard()
}
function trackScroll(){
 // A tap on Show tabs overrides momentum until a new scrolling gesture.
 const release=()=>{if(!dockPinned)return;dockPinned=false;scrollAnchor=window.scrollY||0}
 document.body?.addEventListener?.('touchstart',release,{passive:true,capture:true})
 window.addEventListener('wheel',()=>{if(dockPinned)release()},{passive:true})
 let width=window.innerWidth
 window.addEventListener('resize',()=>{if(window.innerWidth!==width){width=window.innerWidth;expandDock()}},{passive:true})
 window.addEventListener('scroll',()=>{
 const top=Math.max(0,Math.min(window.scrollY,document.documentElement.scrollHeight-window.innerHeight))
 if(modal.open||livePanel?.open||dockHeld||dockPinned){scrollAnchor=top;return}
 const compact=document.body.classList.contains?.('compact')??document.body.classList.has?.('compact')
 if(top<=48||compact&&top<scrollAnchor-12)expandDock()
 else if(compact)scrollAnchor=Math.max(scrollAnchor,top)
 else if(top>72&&top>scrollAnchor+32){
 document.body.classList.add('compact')
 scrollAnchor=top
 }else scrollAnchor=Math.min(scrollAnchor,top)
 },{passive:true})
}

// Presentation only. All progress comes from the existing daily log.
function activityDial(d){
 const data=[
 ['Tasks',count(d),6,'#ff235d','#ff6993'],
 ['Workouts',Number(d.ok[0])+Number(d.ok[1]),2,'#80df13','#ccff49'],
 ['Water',d.water,128,'#00b8ed','#54fffa']
 ]
 const tracks=data.map(([label,v,max,a,b],i)=>{
 const r=57-16*i,p=Math.max(0,Math.min(1,v/max)),circ=2*Math.PI*r
 const arrow=['M-3 0H3M0 -3L3 0 0 3','M-3 -2.5 -1 0 -3 2.5M1 -2.5 3 0 1 2.5','M0 3V-3M-3 0 0 -3 3 0'][i]
 return '<linearGradient id="dial'+i+'" x1="0%" y1="100%" x2="100%" y2="0%"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient><g data-ring="'+i+'"><g fill="none" stroke-width="13"><circle cx="66" cy="66" r="'+r+'" stroke="'+a+'" opacity=".24"/><circle class="arc" cx="66" cy="66" r="'+r+'" stroke="url(#dial'+i+')" stroke-linecap="round" transform="rotate(-90 66 66)" stroke-dasharray="'+(p*circ)+' '+circ+'"/></g><circle cx="66" cy="'+(66-r)+'" r="6.5" fill="'+a+'"/><g class="tip" transform="rotate('+360*p+' 66 66)" opacity="'+Math.min(1,p*45)+'"><circle cx="67.6" cy="'+(66-r)+'" r="6.5" fill="#000" opacity=".28"/><circle cx="66" cy="'+(66-r)+'" r="6.5" fill="'+b+'"/></g><path transform="translate(66 '+(66-r)+')" d="'+arrow+'" fill="none" stroke="#111" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></g>' 
 }).join('')
 return '<div class="dailyStats"><svg viewBox="0 0 132 132" aria-hidden="true">'+tracks+'</svg><div>'+data.map(([title,v,max,a,b],i)=>'<div class="stat"><span>'+title+'</span><b style="color:'+b+'">'+counterValue(v)+'<em> / '+max+(i===2?' oz':'')+'</em></b></div>').join('')+'</div></div>'
}
function summaryToday(){
 const d=day()||empty(dateKey()),n=S.days.length||1,c=count(d),items=forDay(d,n-1)
 const total=timeline().filter(x=>count(x)===6).length
 const sub=[d.custom0||items[0],d.custom1||items[1],d.meals.filter(Boolean).length+' of 5 meals logged · No alcohol',d.water+' / 128 fl oz',d.book+' · pp. '+(d.start+1)+'–'+(d.start+10),d.photo?'Saved on this device':'Private · On this device']
 const action=editing()?btn('Return to Day '+(n+1),'resumeDay()','primary'):S.finished?btn('View final report','go(2)','primary'):pendingDay()?btn('Review day','review()','primary'):day()&&c===6?btn(n===75?'Finish challenge':'Advance to Day '+(n+1),'closeDay()','primary'):day()?'<small>'+icon(12)+(d.date>dateKey()?'Started early · ':'')+'Closes at 3 am</small>':btn('Start challenge','begin()','primary')
 const stats='<section class="box daily"><div class="spread"><h2>Day '+n+' <span>of 75</span></h2><span class="dateStamp">'+pretty(d.date)+'<small class=projectedEnd>'+(S.finished?'Finished':'Projected finish')+' · '+projectedEnd(d.date,n)+'</small></span></div>'+activityDial(d)+'<div class="dayAction">'+action+'</div></section>'
 const tasks='<section class="box tasks"><div class="spread"><h2>Daily checklist</h2><b>'+c+' of 6</b></div>'+names.map((name,i)=>'<div class="row '+(d.ok[i]?'done':'')+'"><button class="info" onclick="detail('+i+')"><span class="tile">'+icon(i+4)+'</span><span><b>'+name+'</b><small>'+esc(sub[i])+(i<2&&slotMode(d,i)!==activeMode()?' · '+modes[slotMode(d,i)]:'')+'</small></span></button><button class="check" aria-label="Toggle '+name+'" aria-pressed="'+d.ok[i]+'" '+(S.finished?'disabled':'')+' onclick="toggle('+i+')"><i>'+(d.ok[i]?icon(10):'')+'</i></button></div>').join('')+'</section>'
 const waterBox=hydrationBox(d)
 const calendar='<section class="box"><div class="spread"><h2>Challenge progress</h2><span class="mint">'+Math.floor(total*100/75)+'%</span></div>'+dayGrid()+'<div class="spread muted"><span>'+total+' days complete</span><span>75 days</span></div></section>'
 main.innerHTML='<div class="todayLayout"><div>'+stats+(editing()?'<p class="space muted">Editing an earlier day. Later entries are preserved.</p>':'')+tasks+'</div><aside>'+waterBox+'<section class="box shortcuts">'+btn(icon(5)+'<span>'+esc(modes[activeMode()])+'</span>','go(1)','linkRow')+btn(icon(4)+'<span>Gym check-in</span>','gym()','linkRow')+'</section>'+calendar+(n>1?btn('Go back to Day '+(n-1),'backDay()'):'')+'</aside></div>'
 animateDial(d)
 animateMeter(main.querySelector?.('.dailyStats'),'activity',d,[count(d),Number(d.ok[0])+Number(d.ok[1]),d.water])
 paintGrid()
 animateMeter(main.querySelector?.(".hydration"),"water",d,[d.water],128)
}
function daySelector(){
 const current=S.days.length||1
 return '<div class="dayPicker"><button aria-label="Previous day" onclick="view--;render()" '+(view<=1?'disabled':'')+'>‹</button><select aria-label="Plan day" onchange="view=Number(this.value);render()">'+plan.map((_,j)=>'<option value="'+(j+1)+'" '+(view===j+1?'selected':'')+'>Day '+(j+1)+(j+1===current?' · Current':'')+'</option>').join('')+'</select><button aria-label="Next day" onclick="view++;render()" '+(view>=75?'disabled':'')+'>›</button>'+btn('Today','view=S.days.length||1;render()','todayKey')+'</div>'
}
function nativeHeader(){
 const title=destinations[dockIndex()][0]
 $('#pageTitle').textContent=title
 $('#sectionHint').textContent=['75 Hard','Workout plan','Meal plan','Your journey'][dockIndex()]
 main.setAttribute?.('data-screen',['today','training','history','nutrition','photos','pantry','runs','trainingLog','measurements'][tab])
}

// Keep visual progress independent of the log so a redraw can resume mid-sweep.
let dialState=null
function animateDial(d){
 const svg=main.querySelector?.('.dailyStats svg')
 if(!svg||!window.requestAnimationFrame)return
 const goals=[count(d)/6,(Number(d.ok[0])+Number(d.ok[1]))/2,Math.max(0,Math.min(1,d.water/128))]
 const previous=dialState
 if(previous?.frame!=null)window.cancelAnimationFrame(previous.frame)
 const origin=previous?.day===d?previous.values.slice():[0,0,0]
 const state=dialState={day:d,values:origin.slice(),frame:null}
 const layers=Array.from(svg.querySelectorAll('[data-ring]'))
 const active=[]
 for(const [i,layer] of layers.entries()){
 const delta=goals[i]-origin[i]
 if(!motionAllowed()||Math.abs(delta)<.00001){state.values[i]=goals[i];continue}
 const arc=layer.querySelector('.arc'),tip=layer.querySelector('.tip')
 const radius=57-16*i,circ=2*Math.PI*radius
 const duration=delta>0?390+Math.sqrt(delta)*430:315+Math.sqrt(-delta)*300
 active.push(elapsed=>{
 const t=Math.min(1,elapsed/duration)
 // One smooth acceleration, then a short, damped settle near the endpoint.
 const eased=1-Math.exp(-6.6*t)*(Math.cos(5*t)+1.32*Math.sin(5*t))
 const value=t===1?goals[i]:Math.min(1,Math.max(0,origin[i]+delta*eased))
 state.values[i]=value
 arc.setAttribute('stroke-dasharray',(value*circ)+' '+circ)
 tip.setAttribute('transform','rotate('+(360*value)+' 66 66)')
 tip.setAttribute('opacity',Math.min(1,value*45))
 const pulse=delta>0&&goals[i]===1&&t>.52?Math.sin(Math.PI*(t-.52)/.48):0
 if(pulse>.001)layer.setAttribute('transform','translate(66 66) scale('+(1+.026*pulse)+') translate(-66 -66)')
 else layer.removeAttribute('transform')
 return t<1
 })
 }
 if(!active.length)return
 let startTime
 function tick(time){
 if(state!==dialState)return
 if(!svg.isConnected){state.frame=null;return}
 startTime??=time
 let moving=false
 for(const update of active)if(update(time-startTime))moving=true
 state.frame=moving?window.requestAnimationFrame(tick):null
 }
 for(const update of active)update(0)
 state.frame=window.requestAnimationFrame(tick)
}

// Grid images never leave the device. Keep only small, current-attempt thumbnails in memory.
const dayThumbs=new WeakMap()
async function dayThumb(d){
 const id=d.photo,stamp=d.stamp?.[5],old=dayThumbs.get(d)
 if(old&&old.id===id&&old.stamp===stamp)return old.job
 const job=(async()=>{
 const file=await db(id)
 if(!file)return ''
 const img=await createImageBitmap(file)
 try{
 const size=Math.min(img.width,img.height),c=document.createElement('canvas')
 c.width=c.height=144
 c.getContext('2d').drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,144,144)
 return c.toDataURL('image/jpeg',.82)
 }finally{img.close?.()}
 })()
 dayThumbs.set(d,{id,stamp,job})
 return job
}
async function paintGrid(){
 const grid=main.querySelector?.('.grid')
 if(!grid?.isConnected)return
 const days=timeline(),cells=Array.from(grid.querySelectorAll('button'))
 async function worker(){
 while(cells.length&&grid.isConnected){
 const cell=cells.pop(),n=Number(cell.textContent),d=days[n-1]
 if(!d?.photo)continue
 try{
 const src=await dayThumb(d)
 if(!src||!cell.isConnected)continue
 const img=document.createElement('img'),num=document.createElement('span')
 img.alt='';img.src=src;num.textContent=n
 cell.replaceChildren(img,num);cell.classList.add('hasPicture')
 }catch{dayThumbs.delete(d)}
 }
 }
 await Promise.all([worker(),worker()])
}
let peekURL
function clearPeekImage(){if(peekURL)URL.revokeObjectURL(peekURL);peekURL=null}
async function showPeekImage(n){
 const d=timeline()[n-1],tabs=modal.querySelector?.('.peek .tabs')
 if(!d?.photo||!tabs)return
 const img=document.createElement('img')
 img.alt='Progress photo for Day '+n;img.className='peekImage'
 tabs.after(img)
 try{
 const blob=await db(d.photo)
 if(!img.isConnected)return
 if(!blob)throw Error()
 img.src=peekURL=URL.createObjectURL(blob)
 }catch{img.remove()}
}
function counterValue(value){return '<bdi class="rolling" data-value="'+value+'">'+value+'</bdi>'}
const meterHistory={}
// The fractional turn belongs to the lowest wheel. Other wheels only turn
// during a single tick that crosses their own power of ten.
function digitTurn(ticks,place,minimum){
 const base=Math.floor(ticks),first=Math.floor(base/place),next=Math.floor((base+1)/place)
 const symbol=n=>n===0&&place>minimum?'':String(n%10)
 return [symbol(first),symbol(next),next===first?0:ticks-base]
}
function makeWheels(el,from,to,previousTarget=from){
 const scale=Number.isInteger(previousTarget)&&Number.isInteger(to)?1:10
 const top=Math.max(Math.round(from*scale),Math.round(to*scale),scale)
 const wheels=[]
 el.replaceChildren()
 el.setAttribute('aria-label',String(to))
 for(let place=10**(String(top).length-1);place>=1;place/=10){
 if(scale===10&&place===1)el.append('.')
 const windowEl=document.createElement('bdi'),strip=document.createElement('bdi')
 const upper=document.createElement('bdi'),lower=document.createElement('bdi')
 windowEl.className='digitWindow';strip.className='digitStrip'
 windowEl.setAttribute('aria-hidden','true')
 strip.append(upper,lower);windowEl.append(strip);el.append(windowEl)
 wheels.push({place,strip,upper,lower})
 }
 return value=>{
 const ticks=value*scale
 for(const w of wheels){
 const [a,b,turn]=digitTurn(ticks,w.place,scale)
 if(w.upper.textContent!==a)w.upper.textContent=a
 if(w.lower.textContent!==b)w.lower.textContent=b
 const offset='translate3d(0,'+(-turn*50)+'%,0)'
 if(w.offset!==offset){w.strip.style.transform=offset;w.offset=offset}
 }
 }
}
function animateMeter(container,key,d,values,goal){
 if(!container||!d)return
 const old=meterHistory[key]
 if(old?.frame!=null)window.cancelAnimationFrame(old.frame)
 const state=meterHistory[key]={day:d,values:values.slice(),targets:values.slice(),frame:null}
 if(old?.day!==d||!motionAllowed()||!window.requestAnimationFrame)return
 const line=goal?container.querySelector('.line div'):null,changes=[]
 container.querySelectorAll('.rolling').forEach((el,i)=>{
 const from=old.values[i],to=values[i]
 if(from===to||!Number.isFinite(from)||!Number.isFinite(to))return
 const draw=makeWheels(el,from,to,old.targets[i])
 const distance=Math.abs(to-from)
 const duration=Math.min(1450,340+135*Math.log2(1+distance))
 const power=Math.min(6,1.7+Math.log10(1+distance))
 state.values[i]=from
 changes.push(ms=>{
 const t=Math.min(1,ms/duration)
 const current=t===1?to:from+(to-from)*(1-Math.pow(1-t,power))
 state.values[i]=current
 if(t===1)el.textContent=String(to)
 else draw(current)
 if(i===0&&line)line.style.width=Math.min(100,100*current/goal)+'%'
 return t<1
 })
 })
 if(!changes.length)return
 let start
 function frame(time){
 if(state!==meterHistory[key]||!container.isConnected)return
 start??=time
 let running=false
 for(const update of changes)if(update(time-start))running=true
 state.frame=running?window.requestAnimationFrame(frame):null
 }
 for(const update of changes)update(0)
 state.frame=window.requestAnimationFrame(frame)
}
function hydrationBox(d){
 const excess=Math.round((d.water-128)*10)/10
 const row=sign=>'<div class="tabs">'+[8,16,24].map(v=>'<button class="soft" '+(sign<0&&!d.water?'disabled':'')+' onclick="water('+(sign*v)+')">'+(sign<0?'−':'+')+v+' oz</button>').join('')+'</div>'
 return '<section class="box hydration"><div class="spread"><h2>Hydration</h2><button class="tinyReset" onclick="resetWater()" '+(!d.water?'disabled':'')+'>Reset</button></div><button class="water amountEdit" onclick="detail(3)" aria-label="Edit water, '+d.water+' fluid ounces">'+counterValue(d.water)+' <span>/ 128 fl oz</span></button><div class="line"><div style="width:'+Math.min(100,d.water/1.28)+'%"></div></div><small class="excess">'+(excess>0?excess+' fl oz over goal':excess===0?'Goal reached':'Tap the total to edit')+'</small>'+row(1)+row(-1)+'<small>Follow your clinician’s fluid guidance.</small></section>'
}
function updateWater(v,absolute=false){
 if(!active())return
 const d=day(),raw=absolute?v:Math.max(0,d.water+v),amount=Math.round(raw*10)/10
 if(!Number.isFinite(amount)||amount<0)return msg('Enter a nonnegative amount')
 if(amount>=128&&d.water<128)d.before=d.water
 d.water=amount;d.ok[3]=amount>=128;d.stamp[3]=d.ok[3]?(d.stamp[3]||Date.now()):null
 redraw()
}
function resetWater(){
 if(day()?.water&&confirm('Reset this day’s water to 0 fl oz and clear its checkmark?'))water(0,true)
}
function servingCount(d,j){return d?.meals[j]?(d.servings?.[j]||1):0}
function redrawNutrition(){
 save()
 if(tab===3)foodView()
 else detail(2)
}
function removeMealLog(d,j){
 const id=d.usage?.[j]
 if(ledger().events.some(e=>e.kind==='meal'&&e.id===id))dropEvent(id)
 if(d.usage)delete d.usage[j]
 if(d.servings)delete d.servings[j]
 if(d.legacyMeals)d.legacyMeals[j]=null
 d.meals[j]=false
}
function adjustServing(j,delta){
 if(!active())return
 const d=day(),id=d.usage?.[j],e=ledger().events.find(x=>x.kind==='meal'&&x.id===id)
 if(!d.meals[j]||!e)return
 const q=servingCount(d,j)+delta
 if(q<=0)removeMealLog(d,j)
 else{
 d.servings??={};d.servings[j]=q
 e.items=Object.fromEntries(Object.entries(menus[mealIds(S.days.length)[j]]).map(([k,v])=>[k,-q*v]))
 }
 redrawNutrition()
}
function resetNutrition(){
 if(!active())return
 const d=day()
 if(!confirm('Clear all meals logged for this day and reverse their pantry deductions? The diet checklist is separate.'))return
 d.meals.forEach((yes,j)=>{if(yes)removeMealLog(d,j)})
 redrawNutrition()
}
function nutritionBox(n,d){
 const total=sumStats(n),logged=d?sumStats(n,d):total
 const reset=d&&d===day()&&!S.finished&&d.meals.some(Boolean)?btn('Reset','resetNutrition()','tinyReset'):''
 return '<section class="box meter"><div class="spread"><div class="cap">'+(d?'Logged · Day '+n:'Preview only')+'</div>'+reset+'</div><div class="water">'+counterValue(logged[0])+' <span>'+(d?'/ '+total[0]+' kcal':'kcal planned')+'</span></div><div class="line"><div style="width:'+(d?Math.min(100,100*logged[0]/total[0]):0)+'%"></div></div>'+(logged[0]>total[0]?'<small>'+(logged[0]-total[0])+' kcal over plan</small>':'')+'<div class="macro">'+['Protein','Carbs','Fat'].map((label,i)=>'<div><small>'+label+'</small><b>'+counterValue(logged[i+1])+(d?' / '+total[i+1]:'')+' g</b></div>').join('')+'</div><small>Estimated from recipe portions. Adjust servings where available.</small></section>'
}
function servingRows(p,d,n=S.days.length||1){
 return aresMenu.rows(n,!!d)
}
let miniProgress
function animateMini(d,n){
 const el=$('#mini').querySelector?.('.miniArc')
 if(!el||!window.requestAnimationFrame)return
 const last=miniProgress
 if(last?.frame!=null)window.cancelAnimationFrame(last.frame)
 const from=last && last.day===d?last.value:0
 const state=miniProgress={day:d,value:from,frame:null}
 function set(v){state.value=v;el.setAttribute('stroke-dasharray',(v*2*Math.PI*12/6)+' 76');el.setAttribute('opacity',v>0?1:0)}
 if(!motionAllowed()||n===from){set(n);return}
 const duration=n>from?390+Math.sqrt((n-from)/6)*430:315+Math.sqrt((from-n)/6)*300
 let start
 function step(t){
 if(state!==miniProgress||!el.isConnected)return
 start??=t
 const u=Math.min(1,(t-start)/duration)
 set(u===1?n:Math.max(0,Math.min(6,from+(n-from)*(1-Math.exp(-6.6*u)*(Math.cos(5*u)+1.32*Math.sin(5*u))))))
 if(u<1)state.frame=window.requestAnimationFrame(step)
 else if(n===6)el.parentElement.animate?.([{transform:'scale(1)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:260})
 }
 set(from);state.frame=window.requestAnimationFrame(step)
}
function connectWidgets(){
 const oldPeek=peekDay,oldClose=modal.onclose,oldDetail=detail,oldMeal=meal,oldSum=sumStats
 modal.onclose=()=>{clearPeekImage();oldClose?.()}
 peekDay=n=>{clearPeekImage();oldPeek(n);showPeekImage(n)}
 water=updateWater
 detail=i=>{
 oldDetail(i)
 if(i<2&&day()){
 const note=$('#notes')
 if(note)note.oninput=()=>{day().notes[i]=note.value;save()}
 modal.querySelector?.('.spread')?.insertAdjacentHTML?.('afterend',btn('Log exercise','trainingForm(-1,'+i+')'))
 }
 if(i===4&&day()&&!day().ok[4]){readingDay=day();drawMini(dockIndex())}
 if(i===3){
 const input=modal.querySelector?.('#oz')
 if(input){input.removeAttribute('max');input.step='0.1';input.inputMode='decimal';input.parentNode.firstChild.textContent='Logged fl oz'}
 }
 if(i===2&&day())animateMeter(modal.querySelector?.('.meter'),'nutrition',day(),sumStats(S.days.length,day()),sumStats(S.days.length)[0])
 }
 sumStats=(n,d)=>{
 if(!d?.servings)return oldSum(n,d)
 return mealIds(n).reduce((a,id,j)=>stats(id).map((v,i)=>a[i]+v*servingCount(d,j)),[0,0,0,0]).map(Math.round)
 }
 counter=nutritionBox;meals=servingRows
 meal=j=>{
 const d=day()
 if(d?.meals[j]&&d.servings?.[j]&&active()){removeMealLog(d,j);redrawNutrition();return}
 oldMeal(j)
 }

}

// Keep launch preferences independent from challenge restarts and log imports.
const launchKey='disciplina.openOn'
const launchViews=destinations.flatMap(([group,root,children])=>{
 const list=children.length?children:[['Workouts',root]]
 return list.map(([name,target,food=0])=>({id:target+'-'+food,group,name,target,food}))
})
const recentScreenKey='disciplina.lastScreen'
function launchView(id=localStorage.getItem(launchKey)){
 const target=id==='last'?localStorage.getItem(recentScreenKey):id
 return launchViews.find(v=>v.id===target)||launchViews[0]
}
function rememberScreen(){
 // Save immediately because iOS may suspend a web app without a close event.
 if(localStorage.getItem(launchKey)!=='last')return
 const current=launchViews.find(v=>v.target===tab&&(tab!==3||v.food===foodTab))
 if(current&&localStorage.getItem(recentScreenKey)!==current.id)localStorage.setItem(recentScreenKey,current.id)
}
function launchPicker(){
 const id=localStorage.getItem(launchKey)
 const current=id==='last'?id:launchView(id).id
 const options=[['last','Last used'],...launchViews.map(v=>[v.id,v.group+' › '+v.name])]
 return '<label class="openOn">Open on<select id="openOn" class="wide">'+options.map(([key,label])=>'<option value="'+key+'" '+(key===current?'selected':'')+'>'+label+'</option>').join('')+'</select></label><small>Last used reopens the last tab and subtab you viewed on this device.</small>'
}
function setupLaunch(){
 const previousSettings=settings,savePreferences=saveSettings
 settings=()=>{
 previousSettings()
 modal.querySelector?.('.spread')?.insertAdjacentHTML('afterend',launchPicker())
 }
 $('#settings').onclick=settings
 saveSettings=()=>{
 const option=modal.querySelector?.('#openOn')
 const page=Number($('#page').value)
 if(option&&$('#book').value.trim()&&Number.isInteger(page)&&page>=0)
 localStorage.setItem(launchKey,option.value==='last'?'last':launchView(option.value).id)
 savePreferences()
 }
 const chosen=launchView()
 tab=chosen.target
 foodTab=chosen.food
 preview=activeMode()
 view=S.days.length||1
}

// Independent, device-local history, included in the existing log backup.
const bodyFields=[['Weight','lb'],['Waist','in'],['Body fat','%'],['Chest','in'],['Upper arm','in'],['Thigh','in']]
let metricIndex=0
function logDate(){return day()?.date||dateKey()}
function dateField(date){return '<label>Date<input name="date" type="date" required value="'+esc(date)+'"></label>'}
function numberField(label,name,value='',attributes=''){
 return '<label>'+label+'<input type="number" inputmode="decimal" name="'+name+'" min="0" step="any" '+attributes+' value="'+esc(value??'')+'"></label>'
}
function entryActions(kind,i){
 return '<div class="entryActions">'+btn('Edit',kind+'Form('+i+')','soft')+btn('Delete','deleteEntry('+i+','+(kind==='body')+')','danger')+'</div>'
}
function deleteEntry(i,body){
 const list=body?S.measurements:S.trainingLog
 if(!list?.[i]||!confirm('Delete this '+(body?'measurement':'workout entry')+' from '+pretty(list[i].date)+'?'))return
 list.splice(i,1);save();render()
}
function sortedLog(list=[]){return list.map((row,i)=>({row,i})).sort((a,b)=>b.row.date.localeCompare(a.row.date)||b.i-a.i)}
function bodyForm(index=-1){
 const row=S.measurements?.[index]
 pop(row?'Edit measurements':'Add measurements','<form class="logForm" onsubmit="event.preventDefault();saveBody(this,'+index+')">'+dateField(row?.date||logDate())+'<div class="formGrid">'+bodyFields.map(([label,unit],j)=>numberField(label+' ('+unit+')','m'+j,row?.values[j],unit==='%'?'max="100"':'')).join('')+'</div><small>Fill in any measurements you took. Blank fields stay unrecorded.</small><button class="wide primary">Save measurements</button></form>')
}
function saveBody(form,index){
 const date=form.elements.date.value,values=bodyFields.map((_,j)=>{const v=form.elements['m'+j].value;return v===''?null:Number(v)})
 if(!date||!values.some(x=>x!==null)||values.some(v=>v!==null&&(!Number.isFinite(v)||v<=0))||values[2]>100)return alert('Enter at least one positive measurement. Body fat cannot exceed 100%.')
 const list=S.measurements??=[],duplicate=list.findIndex(r=>r.date===date)
 if(duplicate>=0&&duplicate!==index){
 if(index>=0)return alert('That date already has a record. Edit it directly.')
 if(!confirm('Update the measurements you filled in for '+pretty(date)+'?'))return
 values.forEach((v,i)=>{if(v!==null)list[duplicate].values[i]=v})
 }else if(index>=0)list[index]={date,values}
 else list.push({date,values})
 if(values[metricIndex]===null)metricIndex=values.findIndex(v=>v!==null)
 save();modal.close();go(8)
}
function trendData(index){
 return sortedLog(S.measurements).reverse().filter(({row})=>Number.isFinite(row.values[index])).map(({row})=>({date:row.date,v:row.values[index]}))
}
function trendGraphic(rows){
 if(rows.length<2)return '<p class="muted space">Log on two dates to see the trend.</p>'
 const values=rows.map(r=>r.v),lo=Math.min(...values),hi=Math.max(...values),start=Date.parse(rows[0].date),end=Date.parse(rows.at(-1).date)
 const points=rows.map(({v,date})=>[8+304*(Date.parse(date)-start)/(end-start||1),hi===lo?58:108-100*(v-lo)/(hi-lo)])
 return '<svg class="trendChart" viewBox="0 0 320 116" role="img" aria-label="'+bodyFields[metricIndex][0]+' trend"><path d="M8 8H312M8 58H312M8 108H312" stroke="#ffffff22"/><polyline points="'+points.map(p=>p.join(',')).join(' ')+'" stroke="currentColor" stroke-width="3" stroke-linejoin="round" fill="none"/>'+points.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="3.5" fill="currentColor"/>').join('')+'</svg><div class="spread"><small>'+pretty(rows[0].date)+'</small><small>'+pretty(rows.at(-1).date)+'</small></div>'
}
function measurementView(){
 const sorted=sortedLog(S.measurements),rows=trendData(metricIndex),lastPoint=rows.at(-1),delta=rows.length>1?roundAmt(lastPoint.v-rows[0].v):0,unit=bodyFields[metricIndex][1]
 main.innerHTML='<div class="spread space"><h2>Body measurements</h2>'+btn('+ Add','bodyForm()','primary')+'</div><section class="box metricCard"><select aria-label="Trend metric" onchange="metricIndex=+this.value;measurementView()">'+bodyFields.map(([name],i)=>'<option value="'+i+'" '+(i===metricIndex?'selected':'')+'>'+name+'</option>').join('')+'</select><div class="water">'+(lastPoint?lastPoint.v:'—')+' <span>'+unit+'</span></div>'+(rows.length>1?'<b class="mint">'+(delta>0?'+':'')+delta+' '+(unit==='%'?'percentage points':unit)+' since first entry</b>':'')+trendGraphic(rows)+'</section><section class="box"><h2>Entries</h2><small class="space">Saved on this device across challenge attempts.</small>'+sorted.map(({row,i})=>'<details class="entry"><summary>'+pretty(row.date)+'<small>'+row.values.map((v,j)=>v==null?'':bodyFields[j][0]+' '+Number(v)+' '+bodyFields[j][1]).filter(Boolean).join(' · ')+'</small></summary>'+entryActions('body',i)+'</details>').join('')+'</section>'
}
function workoutTitle(i){
 const d=day()
 return d?(d['custom'+i]||forDay(d,S.days.length-1)[i]):'Workout'
}
function setLine(reps='',weight=''){
 return '<div class="setLine">'+numberField('Reps','reps',reps,'required')+numberField('Load (lb)','weight',weight)+'<button type="button" aria-label="Remove set" onclick="this.parentNode.remove()">−</button></div>'
}
function appendSet(){
 const items=modal.querySelectorAll('.setLine'),last=items[items.length-1]
 $('#sets').insertAdjacentHTML('beforeend',setLine(last?.querySelector('[name=reps]').value,last?.querySelector('[name=weight]').value))
 $('#sets').lastElementChild.querySelector('input').focus()
}
function toggleLogType(form){
 const cardio=form.elements.kind.value==='cardio'
 for(const el of form.querySelectorAll('fieldset'))el.hidden=el.disabled=el.dataset.kind!==(cardio?'cardio':'strength')
}
function trainingForm(index=-1,slot=-1,run=false){
 const row=S.trainingLog?.[index],cardio=row?row.kind==='cardio':run||slot===0
 const name=row?.name??(run?'Run':slot===0?workoutTitle(0):'')
 const elapsed=slot>=0&&day()?.['timer'+slot]?Math.max(0,Math.round((Date.now()-day()['timer'+slot])/60000)):''
 const examples=[...new Set((S.trainingLog||[]).map(r=>r.name))]
 pop(row?'Edit workout':'Log workout','<form class="logForm" onsubmit="event.preventDefault();saveTraining(this,'+index+')">'+dateField(row?.date||(run?dateKey():logDate()))+'<label>Type<select class="wide" name="kind" onchange="toggleLogType(this.form)"><option value="strength">Strength</option><option value="cardio" '+(cardio?'selected':'')+'>Cardio</option></select></label><label>Exercise<input name="exercise" maxlength="80" placeholder="Exercise name" required list="moves" value="'+esc(name)+'"></label><datalist id="moves">'+examples.map(n=>'<option value="'+esc(n)+'"></option>').join('')+'</datalist><fieldset data-kind="strength" '+(cardio?'disabled hidden':'')+'><legend>Sets</legend><div id="sets">'+(row?.sets?.length?row.sets.map(s=>setLine(s.reps,s.weight)).join(''):setLine())+'</div><button type="button" class="soft wide" onclick="appendSet()">+ Add set</button><small>Leave load blank for bodyweight.</small></fieldset><fieldset data-kind="cardio" '+(cardio?'':'disabled hidden')+'>'+numberField('Duration (minutes)','minutes',row?.minutes??elapsed,'required')+numberField('Distance (miles, optional)','distance',row?.distance)+'</fieldset><label>Notes<textarea name="memo" maxlength="1000">'+esc(row?.note||'')+'</textarea></label><button class="primary wide">Save workout</button><small>Logging keeps your checklist separate.</small></form>')
}
function saveTraining(form,index){
 const f=form.elements,row={date:f.date.value,name:f.exercise.value.trim(),kind:f.kind.value,note:f.memo.value.trim()}
 if(!row.name||!row.date)return alert('Choose a date and exercise.')
 if(row.kind==='strength'){
 row.sets=Array.from(form.querySelectorAll('.setLine'),line=>{
 const val=k=>line.querySelector('[name='+k+']').value
 return {reps:Number(val('reps')),weight:Number(val('weight'))}
 })
 if(!row.sets.length||row.sets.some(s=>!Number.isSafeInteger(s.reps)||s.reps<1||!Number.isFinite(s.weight)||s.weight<0))return alert('Add a set with whole reps and a nonnegative load.')
 }else{
 row.minutes=Number(f.minutes.value);row.distance=Number(f.distance.value)
 if(!Number.isFinite(row.minutes)||row.minutes<=0||!Number.isFinite(row.distance)||row.distance<0)return alert('Enter a positive duration and a nonnegative distance.')
 }
 const list=S.trainingLog??=[]
 if(index<0)list.push(row);else list[index]=row
 save();modal.close();go(7)
}
function timeLabel(seconds){
 const v=Math.max(0,Math.round(seconds))
 return Math.floor(v/60)+':'+String(v%60).padStart(2,'0')
}
function workoutSummary(row){
 if(row.kind==='cardio')return row.minutes+' min'+(row.distance?' · '+row.distance+' mi · '+timeLabel(row.minutes*60/row.distance)+'/mi':'')
 return row.sets.map(s=>s.reps+' × '+(s.weight?s.weight+' lb':'bodyweight')).join(' · ')
}
function bestLifts(){
 const best=new Map()
 for(const row of S.trainingLog||[]){
 if(row.kind!=='strength')continue
 const key=row.name.trim().toLowerCase()
 for(const set of row.sets){
 const prev=best.get(key)
 if(!prev||set.weight>prev.weight||set.weight===prev.weight&&set.reps>prev.reps)best.set(key,{name:row.name,...set})
 }
 }
 return [...best.values()]
}
function trainingView(){
 const rows=sortedLog(S.trainingLog),best=bestLifts()
 main.innerHTML='<div class="spread space"><h2>Workout log</h2>'+btn('+ Log','trainingForm()','primary')+'</div>'+(best.length?'<section class="box"><h2>Personal records</h2><small class="space">Heaviest set per exercise, then most reps at that load.</small>'+best.map(r=>'<div class="spread entry"><b>'+esc(r.name)+'</b><span class="mint">'+r.reps+' × '+(r.weight?r.weight+' lb':'bodyweight')+'</span></div>').join('')+'</section>':'')+'<section class="box"><h2>Sessions</h2><small class="space">Strength and cardio entries stay on this device across attempts.</small>'+rows.map(({row,i})=>'<details class="entry"><summary><b>'+esc(row.name)+'</b><small>'+pretty(row.date)+' · '+workoutSummary(row)+'</small></summary><p class="copy">'+esc(row.note)+'</p>'+entryActions('training',i)+'</details>').join('')+(!rows.length?btn('Log your first workout','trainingForm()'):'')+'</section>'
}
// The live sheet animates between the floating control and the expanded bounds.
let readingDay,livePanel,liveClosing=false,liveMotion,liveOrigin,liveKind=''
function activeSession(){
 const d=day()
 if(!d||S.finished)return -1
 return [0,1].filter(i=>!d.ok[i]&&d['timer'+i]).sort((a,b)=>d['timer'+b]-d['timer'+a])[0]??-1
}
function runningSeconds(){return Math.floor((Date.now()-S.liveRun.started)/1000)}
function kitchenTime(){return S.cooking?.until?timeLabel((S.cooking.until-Date.now())/1000):''}
function groceryStatus(){
 if(S.aresDiet){const {packs,need}=aresMenu.basket();return {left:packs.filter(Boolean),all:need.filter(Boolean).length}}
 const list=needList(),all=Object.keys(list),remaining=all.filter(k=>list[k].num)
 return {left:remaining,all:all.length,list}
}
function getLiveCard(){
 const d=day(),i=activeSession()
 if(S.liveRun)return ['run','Running',timeLabel(runningSeconds())+' · '+Number(S.liveRun.miles)+' mi',4]
 if(i>=0)return ['session',workoutTitle(i),clock(i)+' · '+(i?'Indoor':'Outdoor'),5]
 if(S.cooking)return ['cook',aresMenu.lookup(S.cooking.id)?.[0]||foodNames[S.cooking.id],kitchenTime()||'Step '+(S.cooking.step+1),6]
 if(tab===3&&foodTab===2){
 const g=groceryStatus()
 return ['shop','Groceries',g.left.length?g.left.length+' of '+g.all+' remaining':'List covered',13]
 }
 if(tab===3&&foodTab===1)return ['recipe','Cook along','Day '+view+' · Select a recipe',6]
 if(tab===6){const r=runDates[runIndex]||runToday();return ['runReady','Run the Date',miles(r.target)+' mi · '+pretty(r.key),4]}
 if(tab===7)return ['training','Workout log','Add an exercise',5]
 if(tab===8)return ['body','Measurements','Record or review changes',2]
 if(d&&count(d)===6)return ['done','Day '+S.days.length+' complete','6 of 6 · Review day',10]
 if(d&&!d.ok[4]&&(readingDay===d||d.ok.findIndex(v=>!v)===4))return ['read',d.book,'Pages '+(d.start+1)+'–'+(d.start+10),8]
 return null
}
function paintLiveCard(){
 const card=getLiveCard(),box=$('#mini').querySelector?.('.miniDay')
 if(!box||!card||!box.dataset)return
 const [kind,title,line,symbol]=card
 box.dataset.live=kind
 if(kind==='done'){box.classList.add('allDone');return}
 const text=box.querySelector('span')
 if(!text)return
 text.innerHTML='<b class="liveTitle">'+esc(title)+'</b><small id="liveLine">'+esc(line)+'</small>'
 box.classList.toggle('allDone',kind==='done')
}
function refreshActivity(){
 drawMini(dockIndex())
 if(livePanel?.open&&!liveClosing)fillActivity()
}
function liveTimerTick(){
 if(!S.liveRun&&activeSession()<0&&!S.cooking?.until)return
 const line=$('#liveLine'),card=getLiveCard()
 if(line&&card)line.textContent=card[2]
 const timer=$('#liveClock')
 if(timer&&livePanel?.open){
 if(liveKind==='session')timer.textContent=clock(activeSession())
 if(liveKind==='run'){
 timer.textContent=timeLabel(runningSeconds())
 const pace=$('#livePace')
 if(pace)pace.textContent=S.liveRun.miles?timeLabel(runningSeconds()/S.liveRun.miles)+' /mi':'Enter miles for pace'
 }
 if(liveKind==='cook'&&S.cooking?.until)timer.textContent=kitchenTime()==='0:00'?'Time’s up':kitchenTime()
 }
}
function liveAction(code){closeActivity(code)}
function openLogFromTimer(i){trainingForm(-1,i)}
function clockStart(i){
 if(!active())return
 const d=day()
 if(d.ok[i])return
 if(d['timer'+i]){if(!confirm('Reset this workout timer?'))return;delete d['timer'+i]}
 else{
 const ongoing=activeSession()
 if(ongoing>=0||S.liveRun)return msg('Finish or reset the active timer first.')
 d['timer'+i]=Date.now()
 }
 save();refreshActivity()
}
function beginTrackedRun(){
 if(activeSession()>=0||S.liveRun)return
 S.liveRun={started:Date.now(),date:dateKey(),miles:0};save();refreshActivity()
}
function updateDistance(value){
 const v=Number(value)
 if(!S.liveRun||!Number.isFinite(v)||v<0)return
 S.liveRun.miles=v;save();liveTimerTick()
}
function finishTrackedRun(store){
 const run=S.liveRun
 if(!run)return
 if(store){
 if(!run.miles)return alert('Enter your distance in miles first.')
 const rows=S.trainingLog??=[]
 rows.push({date:run.date,name:'Run',kind:'cardio',distance:run.miles,minutes:Math.max(.01,roundAmt(runningSeconds()/60)),note:'Timed run'})
 }else if(!confirm('Discard this run timer?'))return
 delete S.liveRun;save();refreshActivity();if(store)liveAction(()=>go(7))
}
function cookStart(j){
 const id=aresMenu.use(view)?aresMenu.code(view,j):mealIds(view)[j]
 S.cooking={id,step:0,until:0};save();refreshActivity()
}
function cookChange(change){
 const c=S.cooking
 if(!c)return
 if(change==='end')delete S.cooking
 else if(change==='timer'){const min=Number($('#cookMins').value);if(!Number.isFinite(min)||min<=0)return alert('Enter minutes.');c.until=Date.now()+60000*min}
 else if(change==='cancel')c.until=0
 else c.step=Math.max(0,Math.min(aresMenu.steps(c.id).length-1,c.step+change))
 save();refreshActivity()
}
function liveButtons(){
 const d=day(),i=activeSession(),card=getLiveCard()
 liveKind=card?.[0]||'daily'
 const act=(label,action,primary=false)=>btn(label,'liveAction(()=>{'+action+'})',(primary?'primary':'soft')+' wide')
 const clockFace=text=>'<div id="liveClock">'+text+'</div>'
 switch(liveKind){
 case 'session':return clockFace(clock(i))+'<p>'+(i?'Indoor':'Outdoor')+' · 45 minutes</p>'+act('Log exercise','openLogFromTimer('+i+')',true)+act('Instructions and notes','detail('+i+')')+act('Mark complete','toggle('+i+')')+btn('Reset timer','clockStart('+i+')','danger wide')
 case 'runReady':return '<p>'+esc(card[2])+'</p>'+btn('Start run timer','beginTrackedRun()','primary wide')+act('Log a completed run','trainingForm(-1,-1,true)')+'<small>Enter miles manually. Run the Date stays separate from your workout log.</small>'
 case 'run':return clockFace(timeLabel(runningSeconds()))+'<b id="livePace"></b><label>Miles so far<input type="number" inputmode="decimal" min="0" step="any" value="'+(Number(S.liveRun.miles)||'')+'" oninput="updateDistance(this.value)"></label>'+btn('End and log run','finishTrackedRun(true)','primary wide')+btn('Discard run','finishTrackedRun(false)','danger wide')
 case 'shop':{
 if(S.aresDiet)return '<h2>Estimated $'+aresMenu.basket().cost.toFixed(2)+'</h2>'+act('View grocery list','render()')+act('View pantry','go(5)')
 const g=groceryStatus()
 return '<h2>'+g.left.length+' of '+g.all+' remaining</h2><div class="liveItems">'+g.left.map(k=>'<button class="shelf" onclick="liveAction(()=>askPurchase(\''+k+'\',{checked:true}))"><span>'+esc(foodLabel(k))+'</span><b>'+esc(g.list[k].buy)+'</b></button>').join('')+'</div>'+act('View pantry','go(5)')
 }
 case 'recipe':if(aresMenu.use(view))return aresMenu.recipes(view).map((r,j)=>btn(r[0],'cookStart('+j+')')).join('')
 return mealIds(view).map((id,j)=>btn(esc(foodNames[id]),'cookStart('+j+')')).join('')
 case 'cook':{
 const c=S.cooking,steps=aresMenu.steps(c.id)
 return '<small>Step '+(c.step+1)+' of '+steps.length+'</small><p class="recipeFocus">'+esc(String(steps[c.step]))+'</p><div class="tabs">'+(c.step?btn('Back','cookChange(-1)','soft'):'')+(c.step<steps.length-1?btn('Next','cookChange(1)','primary'):'')+'</div>'+(c.until?clockFace(kitchenTime())+btn('Cancel timer',"cookChange('cancel')"):'<label>Minutes<input id="cookMins" type="number" inputmode="decimal" value="5" min=".1" step="any"></label>'+btn('Start timer',"cookChange('timer')"))+btn('Finish cooking',"cookChange('end')",'primary wide')
 }
 case 'training':return act('Log workout','trainingForm()',true)+[0,1].map(j=>d&&!d.ok[j]?btn('Start '+(j?'indoor':'outdoor')+' timer','clockStart('+j+')'):'').join('')
 case 'body':return act('Add measurements','bodyForm()',true)+act('View trends','go(8)')
 case 'read':return '<h2>Pages '+(d.start+1)+'–'+(d.start+10)+'</h2>'+act('Reading details','detail(4)')+act('Mark reading complete','toggle(4)',true)
 case 'done':return activityDial(d).replaceAll('dial','liveDial')+act(S.finished?'View final report':'Review day',S.finished?'go(2)':'go(0)',true)
 default:return d?activityDial(d).replaceAll('dial','liveDial')+'<div class="liveItems">'+names.map((name,j)=>act((d.ok[j]?'✓ ':'')+name,'detail('+j+')')).join('')+'</div>':act('Start challenge','begin()',true)
 }
}
function fillActivity(){
 const card=getLiveCard(),title=card?.[1]||('Day '+(S.days.length||1)),symbol=card?.[3]??0
 livePanel.innerHTML='<div class="liveGrip"><button type="button" class="sheetHandle" aria-label="Collapse activity" onclick="closeActivity()"></button><span>ARES</span></div><div class="liveBody"><div class="liveEmblem">'+icon(symbol)+'</div><h1>'+esc(title)+'</h1>'+liveButtons()+'</div>'
 livePanel.scrollTop=0
 livePanel.dataset.kind=liveKind
 liveTimerTick()
}
// Reveal a full-size surface through a rounded aperture. Its top tracks the finger.
let sheetDrag=null,ignoreSheetClickUntil=0,panelLayers=[],panelAnimations=[],panelRange
function phase(p,a,b){
 const t=Math.min(1,Math.max(0,(p-a)/(b-a)))
 return t*t*(3-2*t)
}
function panelFrame(a,b,p){
 const y=(a.top-b.top)*(1-p)
 const side=1-phase(p,0,.76)
 const left=Math.max(0,a.left-b.left)*side,right=Math.max(0,b.left+b.width-a.left-a.width)*side
 const bottom=Math.max(0,b.height-a.height)*(1-p)
 const r=a.height/2+(32-a.height/2)*phase(p,0,.55)
 const foot=r*(1-phase(p,.66,1))
 return {transform:'translate3d(0,'+y+'px,0)',clipPath:'inset(0px '+right+'px '+bottom+'px '+left+'px round '+r+'px '+r+'px '+foot+'px '+foot+'px)',opacity:phase(p,0,.17),'--shade':String(phase(p,0,.97))}
}
function showPanel(){
 liveOrigin=$('#mini .miniDay').getBoundingClientRect()
 fillActivity()
 livePanel.showModal()
}
function mapPanel(box){
 const a=liveOrigin,pill=$('#mini .miniDay')
 panelLayers=[]
 const layer=(el,frame)=>{if(el?.style&&el.animate)panelLayers.push({el,frame})}
 const rise=(start,end,distance)=>p=>{
 const t=phase(p,start,end)
 return {opacity:t,transform:'translate3d(0,'+distance*(1-t)+'px,0)'}
 }
 // Let the real bar travel into the glass before the expanded labels take over.
 layer(pill,p=>({opacity:1-phase(p,0,.16),translate:'0px '+((box.top-a.top)*Math.min(.16,p))+'px'}))
 layer(livePanel.querySelector('.liveGrip'),rise(.15,.48,-9))
 const emblem=livePanel.querySelector('.liveEmblem')
 const ring=pill.querySelector?.('.miniGauge')?.getBoundingClientRect()
 const target=emblem?.getBoundingClientRect?.()
 if(target){
 const dx=(ring?ring.left+ring.width/2:a.left+32)-target.left-target.width/2
 const dy=a.height/2-(target.top-box.top+target.height/2)
 layer(emblem,p=>{
 const t=phase(p,.025,.63)
 return {opacity:phase(p,.025,.21),transform:'translate3d('+dx*(1-t)+'px,'+dy*(1-t)+'px,0) scale(' +(.46+.54*t)+')'}
 })
 }
 layer(livePanel.querySelector('.liveBody h1'),rise(.18,.57,16))
 const controls=livePanel.querySelectorAll?.('.liveBody > :not(h1):not(.liveEmblem)')||[]
 Array.from(controls).forEach((el,i)=>{
 const delay=Math.min(i,4)*.055
 layer(el,rise(.26+delay,.72+delay,22+Math.min(i,4)*3))
 })
 panelLayers.push({el:livePanel,frame:p=>panelFrame(a,box,p)})
}
function scrubPanel(p){
 for(const {el,frame} of panelLayers){
 for(const [key,value] of Object.entries(frame(p))){
 if(key==='--shade')el.style.setProperty(key,value)
 else el.style[key]=value
 }
 }
}
function clearScrub(){
 for(const {el,frame} of panelLayers){
 for(const key of Object.keys(frame(1)))el.style?.removeProperty(key==='clipPath'?'clip-path':key)
 }
}
function interruptPanel(){
 if(!liveMotion)return 1
 const t=liveMotion.effect?.getComputedTiming?.().progress??1
 const p=panelRange[0]+(panelRange[1]-panelRange[0])*t
 liveMotion=null
 for(const animation of panelAnimations)animation.cancel()
 panelAnimations=[]
 return p
}
function settlePanel(open,from,after){
 const end=open?1:0
 liveClosing=!open
 const finish=()=>{
 liveMotion=null
 panelAnimations=[];panelLayers=[]
 livePanel.classList?.remove('scrubbing')
 if(!open){
 livePanel.close();liveClosing=false;livePanel.innerHTML=''
 if(typeof after==='function')after()
 }
 }
 const b=livePanel.getBoundingClientRect()
 if(!livePanel.animate||!motionAllowed()||Math.abs(end-from)<.001||!b.height||!b.width)return finish()
 livePanel.classList?.add('scrubbing')
 mapPanel(b)
 const duration=Math.round(165+Math.abs(end-from)*(open?330:235))
 const timing={duration,easing:open?'cubic-bezier(.20,.79,.23,1)':'cubic-bezier(.32,0,.22,1)'}
 const stops=Array.from({length:31},(_,i)=>i===30?end:from+(end-from)*i/30)
 panelRange=[from,end]
 panelAnimations=panelLayers.map(({el,frame})=>el.animate(stops.map(frame),timing))
 const motion=liveMotion=panelAnimations.at(-1)
 motion.onfinish=()=>{if(liveMotion===motion)finish()}
}
function openActivity(){
 if(!livePanel||livePanel.open)return
 showPanel()
 settlePanel(true,0)
}
function closeActivity(after){
 if(!livePanel?.open||liveClosing||sheetDrag?.moving)return
 const from=interruptPanel()
 liveOrigin=$('#mini .miniDay').getBoundingClientRect()
 settlePanel(false,from,after)
}
function installActivity(){
 livePanel=$('#liveSheet')
 if(!livePanel?.addEventListener)return
 livePanel.addEventListener('cancel',e=>{e.preventDefault();closeActivity()})
 livePanel.addEventListener('click',e=>{if(e.target===livePanel&&e.clientY<livePanel.getBoundingClientRect().top)closeActivity()})
 const mini=$('#mini')
 function begin(e){
 if(!sheetDrag)ignoreSheetClickUntil=0
 if(sheetDrag||liveClosing||e.isPrimary===false||e.button!==0)return
 const down=!!livePanel.open
 if(down){
 if(!e.target.closest('.liveGrip,.liveEmblem,.liveBody h1,#liveClock,.dailyStats')||e.target.closest('button:not(.sheetHandle),input,select,textarea'))return
 }else if(!e.target.closest('.miniDay'))return
 sheetDrag={id:e.pointerId,x:e.clientX,y:e.clientY,down,last:e.clientY,time:e.timeStamp,speed:0}
 }
 function move(e){
 const g=sheetDrag
 if(!g||g.id!==e.pointerId)return
 const dy=e.clientY-g.y
 if(!g.moving){
 if(Math.abs(dy)<6&&Math.abs(e.clientX-g.x)<6)return
 if(Math.abs(dy)<Math.abs(e.clientX-g.x)*1.25||(g.down?dy<0:dy>0)){sheetDrag=null;return}
 g.moving=true
 g.start=0
 if(g.down){g.start=interruptPanel();liveOrigin=$('#mini .miniDay').getBoundingClientRect()}
 else showPanel()
 g.box=livePanel.getBoundingClientRect()
 g.travel=Math.max(100,liveOrigin.top-g.box.top)
 mapPanel(g.box)
 livePanel.classList.add('scrubbing')
 if(livePanel.hasPointerCapture&&!livePanel.hasPointerCapture(g.id))try{livePanel.setPointerCapture(g.id)}catch{}
 }
 if(e.cancelable)e.preventDefault()
 const dt=e.timeStamp-g.time
 if(dt>0){g.speed=(e.clientY-g.last)/dt;g.last=e.clientY;g.time=e.timeStamp}
 g.p=Math.max(0,Math.min(1,g.start-dy/g.travel))
 if(!motionAllowed())return
 scrubPanel(g.p)
 }
 function end(e){
 const g=sheetDrag
 if(!g||g.id!==e.pointerId)return
 sheetDrag=null
 if(!g.moving)return
 ignoreSheetClickUntil=Date.now()+320
 const travel=(g.down?1:-1)*(e.clientY-g.y)
 const speed=e.timeStamp-g.time<100?(g.down?1:-1)*g.speed:0
 const commit=e.type==='pointerup'&&travel>12&&(speed>.52||speed>-.4&&travel>Math.min(125,g.travel*.38))
 clearScrub()
 settlePanel(commit?!g.down:g.down,g.p)
 }
 mini.addEventListener('pointerdown',begin)
 livePanel.addEventListener('pointerdown',begin)
 document.addEventListener('pointermove',move,{capture:true,passive:false})
 document.addEventListener('pointerup',end,true)
 document.addEventListener('pointercancel',end,true)
 document.addEventListener('click',e=>{
 if(e.detail&&Date.now()<ignoreSheetClickUntil&&(mini.contains(e.target)||livePanel.contains(e.target))){
 e.preventDefault();e.stopImmediatePropagation()
 }
 },true)
 setInterval(liveTimerTick,1000)
}
function projectedEnd(date,n){
 const end=new Date(Date.parse(date)+(75-n)*86400000)
 return end.toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'})
}

// Keep keyboard focus visible without painting a ring on touch or dialog autofocus.
function installSheetInput(){
 const keyboard=on=>document.documentElement?.toggleAttribute?.('data-keyboard',on)
 document.addEventListener('keydown',e=>{
 if(['Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))keyboard(true)
 },true)
 document.addEventListener('pointerdown',()=>keyboard(false),true)
 const originalPop=pop
 pop=(title,body)=>{
 originalPop(title,body)
 const head=modal.querySelector?.('.spread')
 if(head?.classList){
 head.classList.add('menuHead')
 head.insertAdjacentHTML('beforeend','<button type="button" class="menuHandle" aria-label="Dismiss menu"></button>')
 }
 }
 if(!modal.addEventListener)return
 let drag=null,motion=null,closing=false,skipTap=false
 const current=()=>modal.open&&modal.querySelector('.menuHead')
 const reset=()=>{
 drag=null;closing=false;skipTap=false
 motion?.cancel();motion=null
 modal.style.removeProperty('translate')
 }
 function settle(close,offset=0){
 const head=current()
 if(!head||closing)return
 closing=close
 motion?.cancel()
 modal.style.removeProperty('translate')
 const finish=()=>{
 motion=null;closing=false
 if(close&&current()===head)modal.close()
 }
 if(!motionAllowed()||!modal.animate)return finish()
 const end=close?Math.max(offset,window.innerHeight-modal.getBoundingClientRect().top+8):0
 motion=modal.animate([{translate:'0 '+offset+'px'},{translate:'0 '+end+'px'}],{duration:close?285:230,easing:close?'cubic-bezier(.32,0,.22,1)':'cubic-bezier(.18,.82,.23,1)'})
 motion.onfinish=finish
 }
 modal.addEventListener('close',reset)
 modal.addEventListener('click',e=>{
 if(!current()||!e.target.closest('.menuHandle,.close'))return
 e.preventDefault();e.stopImmediatePropagation()
 if(!skipTap||!e.detail)settle(true)
 skipTap=false
 },true)
 modal.addEventListener('pointerdown',()=>{skipTap=false},true)
 modal.addEventListener('touchstart',e=>{
 drag=null;skipTap=false
 if(!current()||closing||e.touches.length!==1)return
 const header=e.target.closest('.menuHead')
 if(e.target.closest('input,textarea,select,a,button:not(.menuHandle),[contenteditable]')||(!header&&modal.scrollTop>0))return
 const t=e.touches[0]
 drag={x:t.clientX,y:t.clientY,time:e.timeStamp,offset:0,header}
 },{passive:true})
 modal.addEventListener('touchmove',e=>{
 if(!drag)return
 if(e.touches.length!==1){if(drag.active)settle(false,drag.offset);drag=null;return}
 const t=e.touches[0],dy=t.clientY-drag.y
 if(!drag.active){
 if(Math.abs(dy)<5)return
 if(dy<0||Math.abs(t.clientX-drag.x)>dy||(!e.cancelable&&!drag.header)){drag=null;return}
 drag.active=true;skipTap=true;motion?.cancel()
 }
 if(e.cancelable)e.preventDefault()
 drag.offset=Math.max(0,dy)
 if(motionAllowed())modal.style.translate='0 '+drag.offset+'px'
 },{passive:false})
 function release(e){
 const d=drag;drag=null
 if(!d?.active)return
 if(e.cancelable)e.preventDefault()
 const flick=d.offset>28&&d.offset/Math.max(1,e.timeStamp-d.time)>.55
 settle(e.type==='touchend'&&(d.offset>=85||flick),d.offset)
 }
 modal.addEventListener('touchend',release,{passive:false})
 modal.addEventListener('touchcancel',release)
}

function settingsGear(){
 const teeth=Array.from({length:10},(_,i)=>'<path transform="rotate('+36*i+' 16 16)" d="M12.9 5.1Q13.75 4.8 14 3.8L14.25 2.36Q14.4 1.65 15.15 1.65H16.85Q17.6 1.65 17.75 2.36L18 3.8Q18.25 4.8 19.1 5.1L18.2 7H13.8Z"/>').join('')
 return '<svg class="aresGear" viewBox="0 0 32 32" aria-hidden="true" fill="currentColor">'+teeth+'<circle cx="16" cy="16" r="9.8" fill="none" stroke="currentColor" stroke-width="3.45"/><circle cx="16" cy="16" r="5.45" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>'
}
function bindSections(){
 const bar=$('#subnav')
 if(!bar?.addEventListener)return
 let drag,block=false
 const place=x=>moveSectionLens(bar,x)
 const clamp=(x,n)=>Math.max(0,Math.min(n-1,x))
 const slot=(d,x)=>clamp(Math.floor((x-d.left)/d.w),d.n)
 function reset(){
 drag=null;settleSection(bar,Math.max(0,sectionIndex()))
 }
 function begin(p,id,time){
 block=false
 const b=bar.getBoundingClientRect(),root=dockIndex(),n=destinations[root][2].length
 if(n<2||b.width<=8)return reset()
 drag={id,x:p.clientX,y:p.clientY,time,left:b.left+4,w:(b.width-8)/n,n,i:sectionIndex(),root}
 drag.start=slot(drag,p.clientX)
 }
 function move(p){
 const d=drag
 if(!d)return
 const dx=p.clientX-d.x,dy=p.clientY-d.y
 if(!d.active){
 if(Math.abs(dx)<6&&Math.abs(dy)<8)return
 if(Math.abs(dx)<Math.abs(dy)*1.2){block=true;return reset()}
 d.active=true;block=true
 haltSection();bar.classList.remove('coasting')
 bar.classList.add('sliding')
 if(d.id!=='touch'&&bar.setPointerCapture)bar.setPointerCapture(d.id)
 }
 const follows=d.start!==d.i||clamp(d.i+Math.sign(dx),d.n)!==d.i
 d.pos=clamp(follows?(p.clientX-d.left)/d.w-.5:d.i-Math.max(-1,Math.min(1,dx/d.w)),d.n)
 d.follow=follows
 place(d.pos)
 }
 function finish(p,time){
 const d=drag
 if(!d||d.root!==dockIndex()||d.i!==sectionIndex()||Math.abs(p.clientY-d.y)>60)return reset()
 if(d.id==='touch')move(p)
 if(!drag)return
 if(!d.active&&d.id!=='touch')return reset()
 block=true
 let j=slot(d,p.clientX)
 if(d.active){
 const dx=p.clientX-d.x
 j=Math.round(d.pos)
 if(d.start!==d.i&&time-d.time<260&&Math.abs(dx)>22&&(j===d.start||j===d.i||Math.abs(dx)<=d.w))j=clamp(d.i-Math.sign(dx),d.n)
 else if(d.start===d.i&&j===d.i&&Math.abs(dx)>(time-d.time<260?22:42))j=clamp(d.i+Math.sign(dx)*(d.follow?1:-1),d.n)
 }
 drag=null
 if(j!==d.i)selectSection(j)
 else settleSection(bar,j)
 }
 // iOS retains the original touch target when the finger crosses a button boundary.
 const opts={capture:true,passive:false}
 bar.addEventListener('touchstart',e=>{
 if(e.touches.length!==1)return reset()
 if(e.cancelable)e.preventDefault()
 const p=e.touches[0]
 begin(p,'touch',e.timeStamp)
 if(drag)drag.finger=p.identifier
 },opts)
 bar.addEventListener('touchmove',e=>{
 if(drag?.id!=='touch')return
 if(e.cancelable)e.preventDefault()
 if(e.touches.length!==1||e.touches[0].identifier!==drag.finger)return reset()
 move(e.touches[0])
 },opts)
 bar.addEventListener('touchend',e=>{
 if(drag?.id!=='touch')return
 if(e.cancelable)e.preventDefault()
 const p=e.changedTouches[0]
 if(!p||p.identifier!==drag.finger)return reset()
 finish(p,e.timeStamp)
 },opts)
 bar.addEventListener('touchcancel',reset,opts)
 bar.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'||e.isPrimary===false||e.button!==0)return
 begin(e,e.pointerId,e.timeStamp)
 })
 bar.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)move(e)})
 bar.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId)finish(e,e.timeStamp)})
 for(const type of ['pointercancel','lostpointercapture'])bar.addEventListener(type,e=>{if(drag?.id===e.pointerId)reset()})
 bar.addEventListener('click',e=>{
 if(block&&e.detail){e.preventDefault();e.stopImmediatePropagation();block=false}
 },true)
}
// Encode the inward sampling offset of a curved capsule in the red and green channels.
function lensField(w,h,shapes){
 const data=new Uint8ClampedArray(w*h*4)
 for(let i=0;i<data.length;i+=4){data[i]=data[i+1]=128;data[i+3]=255}
 for(const [left,top,width,height,strength] of shapes){
 const r=height/2,cy=top+r
 for(let y=top;y<top+height;y++)for(let x=left;x<left+width;x++){
 const dx=x+.5-Math.min(left+width-r,Math.max(left+r,x+.5)),dy=y+.5-cy
 const d=Math.hypot(dx,dy)
 if(d>=r||d<.01)continue
 const t=d/r,k=-strength*(.19*t+.81*t*t*t*t)/d
 const i=4*(y*w+x)
 data[i]+=k*dx;data[i+1]+=k*dy
 }
 }
 return data
}
function installOptics(){
 if(!window.MutationObserver||!window.matchMedia||!window.CSS?.supports('clip-path','path("M0 0H1V1Z")'))return
 const accessible=window.matchMedia('(prefers-reduced-transparency: reduce), (prefers-contrast: more)')
 const host=document.createElement('div'),plane=document.createElement('div')
 host.className='aresOptics';host.inert=true;host.setAttribute('aria-hidden','true');host.hidden=true
 const defs=document.createElementNS('http://www.w3.org/2000/svg','svg')
 defs.setAttribute('width','0');defs.setAttribute('height','0');defs.style.position='absolute'
 defs.innerHTML='<defs><filter id="aresRefraction" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage preserveAspectRatio="none" x="0" y="0" width="100%" height="100%" result="field"/><feDisplacementMap in="SourceGraphic" in2="field" scale="26" xChannelSelector="R" yChannelSelector="G"/></filter></defs>'
 const field=defs.querySelector('feImage')
 if(!field)return
 host.append(plane);document.body.append(defs,host)
 let frame=0,dirty=true,layout='',copy,timer,changing=false
 const maps=new Map()
 function schedule(){if(!frame)frame=requestAnimationFrame(paint)}
 function refresh(){dirty=true;schedule()}
 function changed(){
 host.hidden=true;changing=true;clearTimeout(timer)
 timer=setTimeout(()=>{changing=false;schedule()},motionAllowed()?410:0)
 }
 function paint(){
 frame=0
 if(changing||accessible.matches||document.hidden){host.hidden=true;return}
 const nav=$('nav'),pill=$('#mini .miniDay')
 if(!pill||!nav)return
 const small=document.body.classList.contains('compact')&&getComputedStyle(nav).visibility==='hidden'
 const nodes=small?[...$('#mini').children]:[nav,pill]
 const boxes=nodes.map(el=>el.getBoundingClientRect()).filter(b=>b.width>0&&b.height>0)
 if(!boxes.length){host.hidden=true;return}
 const x=Math.round(Math.min(...boxes.map(b=>b.left))),y=Math.round(Math.min(...boxes.map(b=>b.top)))
 const w=Math.round(Math.max(...boxes.map(b=>b.right)))-x,h=Math.round(Math.max(...boxes.map(b=>b.bottom)))-y
 if(w<2||h<2||w>600||h>180){host.hidden=true;return}
 const rect=main.getBoundingClientRect()
 if(rect.bottom<y||rect.top>y+h){host.hidden=true;return}
 const shapes=boxes.map(b=>[Math.round(b.left)-x,Math.round(b.top)-y,Math.round(b.width),Math.round(b.height),98])
 const key=JSON.stringify([w,h,shapes,dockIndex()])
 if(layout!==key){
 const path=shapes.map(([l,t,a,b])=>{
 const r=b/2
 return 'M'+(l+r)+' '+t+'H'+(l+a-r)+'a'+r+' '+r+' 0 0 1 0 '+b+'H'+(l+r)+'a'+r+' '+r+' 0 0 1 0 -'+b+'Z'
 }).join(' ')
 host.style.clipPath='path("'+path+'")'
 if(!small){
 const [l,t,a,b]=shapes[0],slot=(a-10)/4
 shapes.push([l+5+Math.round(slot*dockIndex()),t+5,Math.round(slot),b-10,64])
 }
 if(!maps.has(key)){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d')
 if(!ctx)return
 ctx.putImageData(new ImageData(lensField(w,h,shapes),w,h),0,0)
 if(maps.size>=12)maps.delete(maps.keys().next().value)
 maps.set(key,canvas.toDataURL())
 }
 field.setAttribute('href',maps.get(key))
 field.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href',maps.get(key))
 plane.style.filter='url(#aresRefraction)'
 host.style.width=w+'px';host.style.height=h+'px';layout=key
 }
 if(dirty){
 const clone=main.cloneNode(true)
 clone.removeAttribute('style')
 for(const el of clone.querySelectorAll('[id],[name],[onclick],[onchange],[oninput],[autofocus],[for]')){
 for(const attr of [...el.attributes])if(/^(id|name|on.*|autofocus|for)$/i.test(attr.name))el.removeAttribute(attr.name)
 }
 for(const el of clone.querySelectorAll('.rolling[data-value]'))el.textContent=el.dataset.value
 plane.replaceChildren(clone);copy=clone;dirty=false
 }
 host.style.left=x+'px';host.style.top=y+'px'
 copy.style.width=rect.width+'px'
 copy.style.transform='translate3d('+(rect.left-x)+'px,'+(rect.top-y)+'px,0)'
 host.hidden=false
 }
 new MutationObserver(records=>{if(records.some(r=>!r.target.closest?.('.digitStrip')))refresh()}).observe(main,{childList:true,subtree:true,attributes:true,attributeFilter:['open','src','class']})
 let compact=document.body.classList.contains('compact')
 new MutationObserver(()=>{
 const next=document.body.classList.contains('compact')
 if(next!==compact){compact=next;changed()}
 }).observe(document.body,{attributes:true,attributeFilter:['class']})
 window.addEventListener('scroll',schedule,{passive:true})
 window.addEventListener('resize',refresh)
 document.addEventListener('visibilitychange',refresh)
 accessible.addEventListener?.('change',refresh)
 main.addEventListener('load',refresh,true)
 schedule()
}

// The lens and its magnified labels travel in opposite directions by one slot.
let sectionPos=null,sectionFrame=null,sectionRoot=-1
function haltSection(){
 if(sectionFrame!==null)window.cancelAnimationFrame(sectionFrame)
 sectionFrame=null
}
function moveSectionLens(bar,pos){
 sectionPos=pos
 const parts=destinations[dockIndex()][2].length
 bar.style?.setProperty('--section',pos)
 bar.style?.setProperty('--tilt',((pos-(parts-1)/2)*24)+'deg')
}
function glassEase(t){
 const u=1-t
 return 1-u*u*u*(1+2*t-5*t*t)
}
function settleSection(bar,to){
 haltSection()
 const from=sectionPos,delta=to-from,held=bar.classList?.contains?.('sliding')
 const finish=()=>{
 moveSectionLens(bar,to)
 bar.classList?.remove('sliding','coasting')
 sectionFrame=null
 }
 if(from===null||!bar.style||!bar.classList||!motionAllowed()||!window.requestAnimationFrame||(!held&&Math.abs(delta)<.002))return finish()
 bar.classList.add('sliding','coasting')
 const duration=held?190+Math.min(1,Math.abs(delta))*110:240+Math.min(3,Math.abs(delta))*70
 let start
 function step(time){
 start??=time
 const t=Math.min(1,(time-start)/duration)
 if(t>=1)return finish()
 moveSectionLens(bar,from+delta*glassEase(t))
 sectionFrame=window.requestAnimationFrame(step)
 }
 sectionFrame=window.requestAnimationFrame(step)
}
function drawSections(bar,root){
 const items=destinations[root][2],index=Math.max(0,sectionIndex())
 if(sectionRoot!==root||!bar.querySelector?.('.sectionLens')){
 haltSection()
 sectionPos=null;sectionRoot=root
 bar.style?.setProperty('--parts',items.length)
 const buttons=items.map(([name],j)=>'<button style="--key:'+j+'" aria-pressed="'+(j===index)+'" onclick="selectSection('+j+')">'+name+'</button>').join('')
 const labels=items.map(([name])=>'<span>'+name+'</span>').join('')
 bar.innerHTML=buttons+'<span class="sectionLens" aria-hidden="true"><span class="sectionGlass"><span class="lensStrip">'+labels+'</span></span></span>'
 }else{
 bar.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===index)))
 }
 settleSection(bar,index)
}

// Optional dairy-free rotation. No access to unlock credentials or changes to plan.dat.
const aresMenu=(()=>{
const products=[
 ['80/20 ground beef','oz',80,23.93,'5 lb roll'],
 ['Boneless chicken thighs','oz',1,3.22/16,'oz'],
 ['Large eggs','eggs',12,1.97,'dozen'],
 ['Bone-in sardines in water','tins',1,1.42,'3.75 oz tin'],
 ['Pure beef tallow','g',396,14.84,'396 g jar'],
 ['Beef liver, cooked','g',300,2.82,'1 lb raw pack']
]
const morning=['Beef & egg scramble','Boiled eggs with beef bites','Folded beef omelet','Fried eggs on a patty','Eggs with crispy mince','Beef egg muffins','Breakfast burger with eggs']
const chicken=['Roast thighs','Pulled chicken','Baked chicken strips','Seared thigh slices','Chicken skewers','Crispy roast chicken','Poached thighs']
const evening=['Patties with chopped liver','Burger steaks','Beef & liver skillet','Twin smash burgers','Crumbled beef with liver','Oven meatballs','Grilled patties']
const eggs=[
 'Beat the eggs. Fold into the beef over low heat until set.',
 'Cover eggs with water, bring to a boil and cook until firm. Cool, peel and serve with the beef bites.',
 'Pour beaten eggs into a skillet. When almost set, add beef and fold. Cook through.',
 'Fry the eggs until yolks and whites are firm. Stack on the patty.',
 'Brown the mince until crisp at the edges. Make four wells, add eggs and cover until set.',
 'Divide cooked beef among greased muffin cups, add beaten eggs and bake at 350°F until set.',
 'Cook the eggs separately until firm. Serve over the breakfast burger.'
]
const poultry=[
 'Spread whole thighs in a single layer. Roast at 425°F for about 20–25 minutes.',
 'Cover thighs with water and simmer gently until done. Shred with two forks and moisten with the cooking liquid.',
 'Slice into thick strips, coat lightly in tallow and bake at 425°F for about 15–20 minutes.',
 'Sear thighs in a skillet over medium heat. Turn, cover and finish on low. Rest before slicing.',
 'Cut into equal cubes, thread on metal skewers and grill over medium heat, turning frequently.',
 'Pat dry, coat lightly in tallow and spread on a rack. Roast at 425°F until browned, about 20–25 minutes.',
 'Submerge in barely simmering water. Cover and poach until cooked through. Serve sliced with the broth.'
]
const tips=['Try smaller portions across the day.','Check digestion and fat tolerance.','Check hunger between workouts.','Move heavier meals away from exercise.','Compare energy on an easy workout.','Check sleep and prepare tomorrow’s meals.','Review recovery before continuing.']
const cycle=n=>(n-1)%7
function recipes(n){
 const i=cycle(n),l=[0,2,4].includes(i),patty=[3,6].includes(i)
 return [
 [morning[i],[4,0,4,0,8,0],[654,45,2,58],[patty?'Shape the beef into a thin patty.':'Break up the beef into small bites.', 'Heat tallow and cook beef to 160°F.',eggs[i],'Cook egg mixtures to 160°F.']],
 ['Mini beef patties',[4,0,0,0,0,0],[287,19,0,23],['Divide the beef into two equal balls and flatten.','Sear in a hot skillet, turning once. Cook centers to 160°F.']],
 [chicken[i],[0,12,0,0,10,0],[575,65,0,34],['Trim the chicken. Use tallow for roasting or searing, or melt it over poached meat.',poultry[i],'Check the thickest piece reaches 165°F before serving.']],
 ['Sardines with soft bones',[0,0,0,1,0,0],[150,19,0,8],['Drain a tin of plain sardines packed in water.','Mash the soft edible bones into the fish and serve.']],
 [evening[i],[8,0,0,0,10,l?15:0],[664+(l?26:0),39+(l?4:0),l ? 0.8 : 0,55+(l?1:0)],[
 i===5?'Roll into eight balls. Bake on a greased tray at 400°F for about 15–20 minutes.':[2,4].includes(i)?'Brown the crumbled beef in tallow, stirring frequently.':'Form two patties. Lightly grease a skillet or grill with tallow and sear both sides.',
 'Cook ground beef to 160°F.' ,...(l?['Separately pan-cook liver to 160°F. Weigh 15 g after cooking, chop and fold into the beef. Do not double missed portions.']:[])]]
 ]
}
const use=n=>{
 const d=timeline()[n-1]
 return d?.meals?.some(Boolean)?d.aresDiet===true:S.aresDiet===true
}
const fmt=(k,v)=>k<2&&v>=16?+(v/16).toFixed(3)+' lb':+v.toFixed(1)+' '+products[k][1]
const amounts=r=>r.ingredients??r[1].map((v,k)=>v?fmt(k,v)+' '+['beef','chicken','', '','tallow','cooked liver'][k]:'').filter(Boolean).join(' · ')
const code=(n,j)=>'dc-'+cycle(n)+'-'+j
function lookup(id){
 const m=/^dc-([0-6])-([0-4])$/.exec(id)
 if(m)return recipes(+m[1]+1)[+m[2]]
}
function steps(id){const r=lookup(id);return r?[amounts(r),...r[3]]:method(id)}
function totals(n,d){
 return recipes(n).reduce((a,r,j)=>a.map((x,k)=>x+r[2][k]*(d?servingCount(d,j):1)),[0,0,0,0]).map(x=>+x.toFixed(1))
}
function glyph(k){
 const shapes=[
 'M5 7C8 2 19 2 21 9c2 7-7 6-10 10C6 24-2 16 5 7Z M10 9a2.7 2.7 0 1 0 5.4 0A2.7 2.7 0 1 0 10 9 M5 13l2-3m0 6 1-1',
 'M9 16c-3-3-1-8 2-11a6 6 0 0 1 9 8C17 16 12 19 9 16Z M9 14l-4 3a2 2 0 1 0 0 4 2 2 0 1 0 4-1l2-3 M12 8l2-1',
 'M19 14a7 7 0 1 1-14 0C5 9 9 2 12 2s7 7 7 12Z M8.5 14a3.5 3.5 0 0 0 3 3.5',
 'M2 12C6 6 14 5 18 11l4-4v10l-4-4C14 19 6 18 2 12Z M8 11h.1 M12 8q3 4 0 8',
 'M12 2C10 6 5 10 5 14a7 7 0 0 0 14 0C19 10 14 6 12 2Z M9 14q0 3 3 3',
 'M3 10q0-6 6-5l11 2q4 1 1 5l-7 3-4 4q-7 3-7-3Z M13 6v5l-2 5',
 'M3 3v6q0 3 3 3t3-3V3 M6 3v18 M19 21V3q-5 1-5 10h5',
 'M2 17h20 M4 14a8 8 0 0 1 16 0 M12 6V3 M9 3h6 M5 21h14'
 ]
 return '<svg width="23" height="23" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+shapes[k]+'"/></svg>'
}
function switcher(n){
 return '<div class="planChoice"><label><span class="foodMark">'+glyph(6)+'</span><span class="planText"><small>Meal plan</small><strong>'+(S.aresDiet?'Budget carnivore · Dairy-free':'Original')+'</strong></span><select aria-label="Meal plan" onchange="aresMenu.choose(this.value)"><option value="base">Original</option><option value="dc" '+(S.aresDiet?'selected':'')+'>Budget carnivore · Dairy-free</option></select></label>'+(use(n)!==!!S.aresDiet?'<small>Day '+n+' keeps its logged '+(use(n)?'carnivore':'original')+' menu.</small>':'')+'</div>'
}
function choose(value){
 S.aresDiet=value==='dc';save();render()
}
function dishes(n){
 if(use(n))return recipes(n)
 return mealIds(n).map(id=>{
  const r=[foodNames[id],null,stats(id).map(x=>Math.round(x*10)/10)]
  r.ingredients=Object.entries(menus[id]).filter(([,qty])=>qty>0).map(([key,qty])=>esc(displayQty(key,qty)+' '+foodLabel(key))).join(' · ')
  r.originalId=id
  return r
 })
}
function foodIcon(name){
 const s=String(name).toLowerCase()
 if(/egg/.test(s))return 2
 if(/chicken|turkey|poultry/.test(s))return 1
 if(/beef|steak|pork|lamb/.test(s))return 0
 if(/salmon|tuna|fish|shrimp|sardine|cod\b/.test(s))return 3
 if(/milk|oil|water/.test(s))return 4
 if(/apple|banana|berr|fruit|orange|kiwi|avocado/.test(s))return 8
 if(/broccoli|spinach|salad|cucumber|pepper|carrot|greens|potato/.test(s))return 9
 return 7
}
function rows(n,editable){
 const d=timeline()[n-1]
 const dc=use(n)
 return '<div class="mealStack">'+dishes(n).map((r,j)=>{
 const adjust=dc?'aresMenu.change':'adjustServing'
 const canAdjust=dc?!r[1][5]:d?.usage?.[j]!=null
 const q=servingCount(d,j)
 return '<article class="menuTile tint'+[2,0,1,3,5][j]+'"><div class="foodHeading"><span class="foodMark">'+glyph(dc?[2,0,1,3,7][j]:foodIcon(r[0]))+'</span><div><small>'+slots[j]+'</small><strong>'+esc(r[0])+'</strong></div><b>'+r[2][0]+' kcal</b></div><p>'+amounts(r)+'</p><div class="macroKeys">'+['Protein','Carbs','Fat'].map((t,i)=>'<span>'+t+' <b>'+r[2][i+1]+'g</b></span>').join('')+'</div><div class="foodActions">'+
 btn('Recipe','aresMenu.recipe('+n+','+j+')','soft')+
 (editable?btn(q?'✓ Logged · Undo':'Log meal','meal('+j+')',q?'primary':'soft'):q?'<small>✓ Logged</small>':'')+'</div>'+
 (editable&&q&&canAdjust?'<div class="portions">'+btn('−',adjust+'('+j+',-.5)')+'<b>'+q+' ×</b>'+btn('+',adjust+'('+j+',.5)')+'</div>':'')+'</article>'
 }).join('')+'</div>'
}
function instructions(n,j){
 const r=dishes(n)[j],directions=r[3]||method(r.originalId)
 return '<p>'+amounts(r)+'</p><ol>'+directions.map(t=>'<li>'+esc(String(t))+'</li>').join('')+'</ol>'
}
function recipe(n,j){pop(dishes(n)[j][0],instructions(n,j))}
// Resolve the unlocked catalog once. All quantities in the original ledger are
// grams except counted items. Never register unknown IDs in its product table.
let links
function catalog(){
 if(links)return links
 const keys=Object.keys(pack)
 const labels=keys.map(id=>String(foodLabel(id)).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim())
 const rules=[
  s=>/\bbeef\b/.test(s)&&(/\b(ground|mince|minced|hamburger)\b/.test(s)||s==='beef')&&!/cooked|liver|tallow/.test(s),
  s=>/\bchicken\b/.test(s)&&!/\b(stock|broth|bone in|cooked|rotisserie|sausage|ground|wings?|liver|whole)\b/.test(s),
  s=>/\beggs?\b/.test(s)&&!/\b(whites?|yolks?|powder|noodles?)\b/.test(s),
  s=>/\bsardines?\b/.test(s)&&!/\b(oil|sauce|boneless)\b/.test(s),
  s=>/\btallow\b/.test(s),
  s=>/\b(beef|ox)\b/.test(s)&&/\bliver\b/.test(s)&&/\bcooked\b/.test(s)&&!/\braw\b/.test(s)
 ]
 links=rules.map((test,k)=>{
  const ids=keys.filter((id,i)=>test(labels[i])||(k===2&&unit(id)==='eggs'&&!/white|yolk/.test(labels[i])))
  if(!ids.length)return null
  const id=ids.find(x=>k===1&&/thigh/.test(labels[keys.indexOf(x)]))||ids.find(x=>k===0&&/80 20/.test(labels[keys.indexOf(x)]))||ids[0]
  const u=unit(id)
  const factor=k===2?(u==='eggs'?1:scale(id)):k===3?(u==='each'?scale(id):3.75*oz):k<2?oz:1
  return factor>0&&Number.isFinite(factor)?{id,factor}:null
 })
 return links
}
function stock(k){
 const link=catalog()[k]
 const raw=link?(balance()[link.id]||0)/link.factor:S.pantryExtras?.[k]
 return Math.max(0,Math.round((Number(raw)||0)*1e6)/1e6)
}
function moveStock(k,delta){
 if(!Number.isFinite(delta)||Math.abs(delta)<1e-8)return
 const link=catalog()[k]
 if(!link){
  S.pantryExtras??={}
  S.pantryExtras[k]=Math.max(0,stock(k)+delta)
  return
 }
 // Distinct keys keep the original grocery checkbox undo scoped to its cart.
 const current=Number(balance()[link.id])||0
 const amount=delta*link.factor-Math.min(0,current)
 record(amount<0?'meal':'buy',{[link.id]:amount},'shared-'+Date.now()+'-'+k+'-'+ledger().events.length)
}
function migrate(){
 if(!S.dcStock)return
 const imported=[]
 for(let k=0;k<products.length;k++){
  const amount=Number(S.dcStock[k])
  if(amount>0&&Number.isFinite(amount)){
   const before=stock(k)
   moveStock(k,amount)
   if(before>0)imported.push([k,amount])
  }
  delete S.dcStock[k]
 }
 delete S.dcStock
 if(imported.length)S.pantryMerge=imported
 save()
}
function sharedPantry(){
 const items=catalog().map((link,k)=>link?'':'<div class="entry"><b>'+products[k][0]+'</b><p>On hand '+fmt(k,stock(k))+'</p>'+btn('Edit','aresMenu.edit('+k+',false)','soft')+'</div>').join('')
 const notice=S.pantryMerge?.length?'<section class="box"><b>Previous balances combined</b><p>Added from the carnivore list: '+S.pantryMerge.map(([k,v])=>esc(products[k][0])+' '+fmt(k,v)).join(', ')+'. If you tracked the same purchase twice, correct the count below.</p>'+btn('Dismiss','aresMenu.dismiss()','soft')+'</section>':''
 return notice+'<section class="box"><div class="cap">Shared pantry</div><p>Both plans use these quantities. Logged meals deduct stock and undo restores it.</p><small>Ground beef and boneless chicken count by raw weight across cuts or lean percentages. Check the cut for your recipe. Cooked liver is weighed separately.</small>'+items+'</section>'
}
function dismiss(){delete S.pantryMerge;save();render()}
function change(j,delta){
 migrate()
 const d=day(),n=S.days.length
 if(!d||!active()||!use(n))return
 const q=servingCount(d,j),next=Math.max(0,q+delta),r=recipes(n)[j]
 if(r[1][5]&&next>1)return
 d.dcUsed??={};d.servings??={}
 d.dcUsed[j]=r[1].map((v,k)=>{
 const used=d.dcUsed[j]?.[k]||0
 const debit=next===0?-used:Math.max(-used,Math.min(stock(k),v*(next-q)))
 moveStock(k,-debit)
 return used+debit
 })
 d.aresDiet=true;d.meals[j]=next>0;d.servings[j]=next
 if(!next){delete d.servings[j];delete d.dcUsed[j]}
 if(!d.meals.some(Boolean)){delete d.aresDiet;delete d.servings}
 redrawNutrition()
}
function basket(){
 const end=Math.min(75,view+span-1),need=products.map(()=>0)
 for(let n=view;n<=end;n++)if(use(n))recipes(n).forEach((r,j)=>{
 if(!timeline()[n-1]?.meals[j])r[1].forEach((v,k)=>need[k]+=v)
 })
 const packs=need.map((v,k)=>Math.max(0,Math.ceil((v-stock(k)-1e-6)/products[k][2])))
 return {end,need,packs,cost:Math.round(packs.reduce((s,v,k)=>s+v*products[k][3],0)*100+1e-7)/100}
}
function edit(k,add){
 const p=products[k],v=add?basket().packs[k]*p[2]:+stock(k).toFixed(2)
 pop(p[0],'<form onsubmit="event.preventDefault();aresMenu.set('+k+','+add+',this.elements.qty.value)"><label>'+(add?'Add to stock':'Set current stock')+' ('+p[1]+')<input type="number" required min="0" step="'+([2,3].includes(k)?1:0.01)+'" name="qty" value="'+v+'"></label>'+(k===5?'<p>Enter actual cooked grams. A 1 lb raw pack is estimated to yield 300 g.</p>':'')+'<button type="submit" class="primary wide">Save</button></form>')
}
function set(k,add,v){
 if(!Number.isFinite(+v)||+v<0)return
 if((k===2||k===3)&&!Number.isInteger(+v))return
 moveStock(k,Number(v)-(add?0:stock(k)));save();modal.close();render()
}
function originalCards(){
 const list=needList(),keys=Object.keys(list)
 // Preserve the original shopping engine's per-cart undo state and quantity hints.
 const sheet=document.createElement('template')
 sheet.innerHTML=shopping()
 const controls=new Map([...sheet.content.querySelectorAll('input[data-k]')].map(el=>[el.dataset.k,el]))
 const cards=keys.map((key,i)=>{
  const item=list[key],control=controls.get(key),name=foodLabel(key),icon=foodIcon(name)
  const hint=control?.closest('.shopline')?.querySelector('small')?.textContent?.trim()
  const description=hint||((Number.isFinite(item.need)?'Need '+displayQty(key,item.need)+' · ':'')+'Have '+displayQty(key,item.onHand||0))
  const undo=control?.checked&&!control.disabled
  const action=(remove,label,amount)=>'<button class="addStock" data-k="'+esc(key)+'" onclick="askPurchase(this.dataset.k,{checked:'+(!remove)+'})"><span>'+label+'</span><b>'+esc(String(amount))+'</b></button>'
  return '<article class="marketItem tint'+(icon<6?icon:[2,0,3,1,4,5][i%6])+(item.num?'':' stocked')+'"><div class="foodHeading"><span class="foodMark">'+glyph(icon)+'</span><div><strong>'+esc(name)+'</strong><small>'+esc(description)+'</small></div>'+(item.num?'':'<b>✓ Covered</b>')+'</div>'+
  (item.num?action(false,'＋ Add to pantry',item.buy):'')+
  (undo?action(true,'Undo purchase','↶'):'')+'</article>'
 }).join('')
 return {cards,count:keys.length,left:keys.filter(k=>list[k].num).length}
}
function shop(){
 const dc=S.aresDiet
 const {end,need,packs,cost}=dc?basket():{end:Math.min(75,view+span-1)}
 const original=dc?null:originalCards()
 const count=dc?need.filter(Boolean).length:original.count,left=dc?packs.filter(Boolean).length:original.left,done=count-left
 const cards=dc?products.map(([name,u,size,price,label],k)=>{
 const num=packs[k],link=catalog()[k]
 if(!need[k])return ''
 const packText=k===1?fmt(k,num):num+' × '+label
 return '<article class="marketItem tint'+k+(num?'':' stocked')+'"><div class="foodHeading"><span class="foodMark">'+glyph(k)+'</span><div><strong>'+name+'</strong><small>Need '+fmt(k,need[k])+' · Have '+fmt(k,stock(k))+'</small></div>'+(num?'<b>$'+(Math.round((num*price+1e-8)*100)/100).toFixed(2)+'</b>':'<b>✓ Covered</b>')+'</div>'+
 (link&&k<2&&stock(k)>0?'<small>Counts '+esc(foodLabel(link.id))+' from Pantry</small>':'')+
 (num?'<button class="addStock" onclick="aresMenu.edit('+k+',true)"><span>＋ Add to pantry</span><b>'+packText+'</b></button>':'')+'</article>'
 }).join(''):original.cards
 const heading=dc?'Estimated checkout':'Shared pantry'
 const value=dc?'$'+cost.toFixed(2):left+' to buy'
 const subtitle=dc&&left?left+' item'+(left===1?'':'s')+' to buy':left?count+' ingredients in total':count?'Pantry stocked':'No meals left to shop for'
 const notes=dc?'Prices are estimates for unlogged meals, rounded up to full packs where applicable. Meat weights are raw except liver. Allow 300 g cooked liver per raw pound and correct the yield in Pantry. Refrigerate promptly, use cooked meat within 3–4 days and freeze later portions.':'Quantities reflect your shared pantry. Tap Add to pantry to confirm how much you bought. Partial purchases stay on the list until covered.'
 return '<div class="tabs" data-swipe="range">'+[1,7,30].map(x=>btn(x+' day'+(x>1?'s':''),'aresMenu.range('+x+')',span===x?'primary':'soft')).join('')+'</div>'+
 '<section class="marketTotal"><div><small>'+heading+' · Day'+(view===end?' '+view:'s '+view+'–'+end)+'</small><strong>'+value+'</strong><span>'+subtitle+'</span></div><div class="stockRing" style="--fill:'+(count?100*done/count:0)+'%"><div><b>'+done+' / '+count+'</b><small>In stock</small></div></div></section>'+
 '<div class="marketTitle"><h2>Shopping list</h2>'+btn('Pantry ›','go(5)','todayKey')+'</div><div class="marketList">'+cards+'</div><details class="marketNotes"><summary>Shopping notes</summary><small>'+notes+'</small></details>'
}
function screen(){
 const n=view,i=cycle(n),d=timeline()[n-1]
 const intro=!use(n)?'<div class="box"><div class="cap">Original · Day '+n+' of 75</div><p>'+mealIds(n).length+' meals planned</p><small>Portions are per serving. Logging a meal updates your shared pantry.</small><details><summary>Nutrition notes</summary><p>Calories and macros are estimates. The diet checklist is separate from your meal log.</p></details></div>':'<div class="box"><div class="cap">'+(n<=7?'Adjustment · '+n+' of 7':'Rotation · '+(i+1)+' of 7')+'</div><p>'+(n<=7?tips[i]:'Dairy-free · Approx. 2–3 g carbs')+'</p><small>Raw meat weights except liver. '+(recipes(n)[4][1][5]?'15 g cooked liver today.':'No liver today.')+' Tallow totals up to 28 g per day.</small><details><summary>Nutrition notes</summary><p>This restrictive menu is incomplete. Review vitamin C, calcium, other micronutrients and training fuel with a clinician before starting. Avoid combining liver with extra retinol, copper or liver supplements. No catch-up servings.</p></details></div>'
 main.innerHTML=switcher(n)+daySelector()+(foodTab===2?shop():intro+(foodTab===1?dishes(n).map((r,j)=>'<details class="box"><summary>'+esc(r[0])+'</summary>'+instructions(n,j)+btn('Cook along','cookStart('+j+')','soft')+'</details>').join(''):nutritionBox(n,d)+rows(n,!!d&&d===day()&&!S.finished)))
}
function install(){
 const pantry=pantryView,log=meal,sum=sumStats,reset=resetNutrition
 migrate()
 foodView=()=>{
  migrate();screen()
  if(tab===3&&foodTab===2&&$('#mini')?.querySelector?.('[data-live=shop]'))paintLiveCard()
  const d=timeline()[view-1]
  if(foodTab===0&&d)animateMeter(main.querySelector?.('.meter'),'nutrition',d,sumStats(view,d),sumStats(view)[0])
 }
 pantryView=()=>{migrate();pantry();main.insertAdjacentHTML('afterbegin',switcher(view)+sharedPantry())}
 sumStats=(n,d)=>use(n)?totals(n,d):sum(n,d)
 meals=servingRows
 meal=j=>{const n=S.days.length;if(!use(n))return log(j);const q=servingCount(day(),j);change(j,q?-q:1)}
 resetNutrition=()=>{
 if(!use(S.days.length))return reset()
 if(!active()||!confirm('Clear today’s carnivore meals and restore deducted stock?'))return
 day().meals.forEach((yes,j)=>{if(yes)change(j,-servingCount(day(),j))})
 }
}
return {install,rows,dismiss,use,lookup,steps,code,recipes,change,choose,recipe,edit,set,basket,range:x=>{span=x;render()}}
})()
