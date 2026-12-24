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
 const originalGo=go
 photoList=attemptPhotos
 gallery=attemptGallery
 go=i=>{if(i===4)photoScope=0;if(i===6)runIndex=undefined;originalGo(i)}
 const originalRender=render,originalShopping=shopping,originalPantry=pantryView
 shopping=()=>originalShopping().replaceAll('cart(this.dataset.k,this.checked)','askPurchase(this.dataset.k,this)').replace('Check a purchase to add the full amount to Pantry.','Check an item to confirm how much you bought.').replace('Buying a different size? Adjust your count in Pantry.','Partial purchases stay on the list until covered.')
 pantryView=()=>{originalPantry();main.innerHTML=main.innerHTML.replace('Purchases add full packs.','Purchases add the quantity you confirmed.')}
 render=()=>{
 if(tab!==6)originalRender()
 else {releaseGallery();runView()}
 $('nav').innerHTML=[0,1,6,3,5,4,2].map(i=>btn(icon([0,5,2,6,9,13,1][i])+['Today','Workout','History','Meal','Photos','Pantry','<span class="runLabel">Run the Date</span>'][i],'go('+i+')',tab===i?'sel':'')).join('')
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
