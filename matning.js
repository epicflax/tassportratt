/* Tassporträtt – enkel, anonym besöksmätning.
   Sparar inga namn, e-postadresser, bilder eller IP-adresser, och använder inga kakor.
   Varje sidladdning får ett slumpat besöks-id som bara finns i minnet. */
(function(){
  const URL_='https://dcguvovrmsauvroeozak.supabase.co/rest/v1/tass_events';
  const KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRjZ3V2b3ZybXNhdXZyb2VvemFrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM0MDcxNzUsImV4cCI6MjEwODk4MzE3NX0.MDVHdP8QKXutN3Yz5uLOHXztUKf0iZfR5-TRpib6ouM';
  if (/^(localhost|127\.)/.test(location.hostname)) return;
  const besok=(crypto.randomUUID?crypto.randomUUID():String(Math.random()).slice(2)+Date.now()).slice(0,36);
  const t0=Date.now();
  const sida=(location.pathname.split('/').pop()||'index.html').slice(0,60);
  const q=new URLSearchParams(location.search);
  let kalla=q.get('utm_content')?('annons '+q.get('utm_content')):(q.get('utm_source')||'');
  if(!kalla && document.referrer){try{const h=new URL(document.referrer).hostname;if(h!==location.hostname)kalla=h;}catch(e){}}
  kalla=(kalla||'direkt').slice(0,60);
  const enhet=(matchMedia('(pointer:coarse)').matches||innerWidth<700)?'mobil':'dator';
  const kort=s=>(s||'').replace(/\s+/g,' ').trim().slice(0,120);
  function skicka(handelse,detalj){
    try{
      fetch(URL_,{method:'POST',keepalive:true,headers:{apikey:KEY,Authorization:'Bearer '+KEY,'Content-Type':'application/json',Prefer:'return=minimal'},
        body:JSON.stringify({besok,sida,handelse,detalj:detalj==null?null:kort(String(detalj)),kalla,enhet,sek:Math.min(86400,Math.round((Date.now()-t0)/1000))})}).catch(()=>{});
    }catch(e){}
  }
  window.tassMat=skicka;
  skicka('sidvisning',sida);

  // Hur långt ner de scrollar
  const nadd=new Set();
  function scrollKoll(){
    const h=document.documentElement.scrollHeight-innerHeight;
    const p=h>0?Math.round(scrollY/h*100):100;
    [25,50,75,100].forEach(m=>{if(p>=m&&!nadd.has(m)){nadd.add(m);skicka('scroll',m);}});
  }
  addEventListener('scroll',()=>{clearTimeout(scrollKoll.t);scrollKoll.t=setTimeout(scrollKoll,250);},{passive:true});

  // Vilka delar av sidan de faktiskt ser
  const namn={inspiration:'Våra stilar','sa-funkar-det':'Så funkar det',bestall:'Beställ (formuläret)',fragor:'Vanliga frågor'};
  if('IntersectionObserver' in window){
    const sett=new Set();
    const io=new IntersectionObserver(es=>es.forEach(e=>{
      if(e.isIntersecting&&!sett.has(e.target.id)){sett.add(e.target.id);skicka('sektion',namn[e.target.id]||e.target.id);}
    }),{threshold:0.35});
    addEventListener('DOMContentLoaded',()=>Object.keys(namn).forEach(id=>{const el=document.getElementById(id);if(el)io.observe(el);}));
  }

  // Klick på knappar och länkar
  document.addEventListener('click',e=>{
    const el=e.target.closest('a,button,summary,label.check,.sw > *');
    if(!el) return;
    const txt=el.getAttribute('aria-label')||el.title||el.textContent||el.id||el.className;
    skicka('klick',(el.id?el.id+': ':'')+txt);
  },true);

  // Formuläret: vilka steg de tar (inga värden sparas)
  const steg=new Set();
  const stegNamn={file:'valde foto',name:'skrev namn',breed:'skrev rad under namn',topSel:'ändrade text överst',since:'ändrade årtal',own:'egen text',showName:'visa namn av/på',email:'skrev e-post',ok:'kryssade i kontroll',gkKod:'skrev presentkortskod'};
  document.addEventListener('change',e=>{
    const id=e.target.id;
    if(id==='file'){ if(e.target.files&&e.target.files.length) skicka('foto_valt','ja'); return; }
    if(e.target.closest('#bgList')) {skicka('steg','valde bakgrund');return;}
    if(e.target.closest('#frList')) {skicka('steg','valde ram/storlek');return;}
    if(stegNamn[id]&&!steg.has(id)){steg.add(id);skicka('steg',stegNamn[id]);}
    if(id==='email'&&/.+@.+\..+/.test(e.target.value)) skicka('epost_ifylld','ja');
  },true);
  document.addEventListener('submit',e=>{ if(e.target.id==='f') skicka('klick_betala','formulär skickat'); },true);

  // När de lämnar sidan
  let skickat=false;
  function lamnar(){ if(skickat) return; skickat=true; skicka('lamnar',Math.max(0,...nadd)+'% scrollat'); }
  addEventListener('pagehide',lamnar);
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='hidden') lamnar(); else skickat=false; });
})();
