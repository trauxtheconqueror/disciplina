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
 go=i=>{if(i===6)runIndex=undefined;originalGo(i)}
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
