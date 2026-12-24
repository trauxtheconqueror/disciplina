(()=>{
const form=document.querySelector('form'),code=document.querySelector('#unlock'),error=document.querySelector('#error'),cache='disciplina.unlock.v1'
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
async function open(value){
try{
const b=Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0))
const k=await crypto.subtle.importKey('raw',b,'AES-GCM',false,['decrypt'])
const response=await fetch('plan.dat')
if(!response.ok)throw Error()
const data=new Uint8Array(await response.arrayBuffer())
const src=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12)},k,data.slice(12))
if(document.querySelector('#remember').checked)localStorage.setItem(cache,value)
else localStorage.removeItem(cache)
document.querySelector('#settings').style.visibility=''
let script=document.createElement('script');script.textContent=new TextDecoder().decode(src).replace('While Disciplina is open','While Ares is open').replace("a.download='disciplina-'","a.download='ares-'");document.body.append(script);script.remove();installFeatures()
}catch{error.textContent='Could not unlock. Check your code and connection.'}
}
form.onsubmit=e=>{e.preventDefault();open(code.value.trim())}
const saved=localStorage.getItem(cache);if(saved)open(saved)
})()
