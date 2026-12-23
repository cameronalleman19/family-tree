import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js';
import {getFirestore,collection,query,where,onSnapshot,addDoc,deleteDoc,doc,getDocs} from 'https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js';

const CFG={apiKey:"AIzaSyDT3qdNbgQdpZstNZlY0eFJRrY2pdeYrVk",authDomain:"alleman-family-tree.firebaseapp.com",projectId:"alleman-family-tree",storageBucket:"alleman-family-tree.firebasestorage.app",messagingSenderId:"1022595291985",appId:"1:1022595291985:web:91b43e53c1afe916675170"};
const ADMIN=['T2OalBl5TDOrGOXsVCITEX1Clhy1'];
const app=initializeApp(CFG),auth=getAuth(app),db=getFirestore(app);
const $=i=>document.getElementById(i);
const esc=t=>{const d=document.createElement('div');d.textContent=t==null?'':String(t);return d.innerHTML};
const when=ms=>{if(!ms)return'';const d=new Date(ms);return d.toLocaleDateString(undefined,{year:'numeric',month:'long'})};
let me=null,cur=null,unsub=[],pics=[],tales=[];
const isAdmin=()=>!!me&&ADMIN.includes(me.uid);
const mine=x=>!!me&&x.uid===me.uid;

/* ---- header sign-in ---- */
const bar=document.createElement('div');bar.className='fbbar';
document.querySelector('header .w, header')?.appendChild(bar);
const drawBar=()=>{
  bar.innerHTML=me
   ? `<img src="${esc(me.photoURL||'')}" alt="" referrerpolicy="no-referrer"><span>${esc(me.displayName||'Signed in')}</span><button id="fbout">Sign out</button>`
   : `<button id="fbin">Sign in to add photos and stories</button>`;
  if($('fbin'))$('fbin').onclick=()=>signInWithPopup(auth,new GoogleAuthProvider()).catch(e=>alert(e.code==='auth/popup-blocked'?'Your browser blocked the sign-in window. Allow pop-ups for this page and try again.':'Sign-in did not go through. '+(e.message||'')));
  if($('fbout'))$('fbout').onclick=()=>signOut(auth);
};
onAuthStateChanged(auth,u=>{me=u||null;drawBar();relabel();paint()});
drawBar();

/* ---- per-person subscriptions ---- */
const listen=k=>{
  unsub.forEach(f=>{try{f()}catch(e){}});unsub=[];pics=[];tales=[];cur=k;
  if(!k)return;
  unsub.push(onSnapshot(query(collection(db,'photos'),where('person','==',k)),s=>{pics=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.at||0)-(b.at||0));paint()},()=>{}));
  unsub.push(onSnapshot(query(collection(db,'stories'),where('person','==',k)),s=>{tales=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.at||0)-(b.at||0));paint()},()=>{}));
};
document.addEventListener('ftperson',e=>{listen(e.detail);paint()});

/* ---- rendering ---- */
const paint=()=>{
  const ph=$('ftp'),st=$('fts'),fm=$('ftf');if(!ph||!st||!fm)return;
  ph.innerHTML=pics.length?`<h3>Photographs</h3><div class="fbgrid">${pics.map(x=>`<figure><img src="${esc(x.img)}" alt="${esc(x.caption||'')}" loading="lazy"><figcaption>${esc(x.caption||'')}${x.who?`<small>Added by ${esc(x.who)}${x.at?' · '+when(x.at):''}</small>`:''}</figcaption>${(mine(x)||isAdmin())?`<button class="fbdel" data-kind="photos" data-id="${esc(x.id)}">Remove</button>`:''}</figure>`).join('')}</div>`:'';
  st.innerHTML=tales.length?`<h3>What the family remembers</h3><ul class="nt">${tales.map(x=>`<li><p>${esc(x.text)}</p><small>Told by ${esc(x.who||'someone in the family')}${x.rel?', '+esc(x.rel):''}${x.at?' · '+when(x.at):''}</small>${(mine(x)||isAdmin())?` <button class="fbdel" data-kind="stories" data-id="${esc(x.id)}">Remove</button>`:''}</li>`).join('')}</ul>`:'';
  fm.innerHTML=me
   ? `<details class="cont"><summary>Add something about this person</summary>
      <p class="q">A story, a photograph, or a correction. Your name goes with whatever you add.</p>
      <input id="fbrel" placeholder="How you are related, if you like" aria-label="How you are related">
      <textarea id="fbtxt" rows="4" placeholder="What do you remember?" aria-label="What do you remember"></textarea>
      <div class="cbs"><button id="fbadd" class="btn">Add the story</button>
      <label class="btn alt">Add a photograph<input id="fbfile" type="file" accept="image/*" hidden></label></div>
      <input id="fbcap" placeholder="Caption for the photograph" aria-label="Photo caption">
      <hr><p class="q">Something here wrong? Say what it should be and where you got it, and it will be checked rather than changed straight away.</p>
      <textarea id="fbfix" rows="2" placeholder="What is wrong, and what it should be" aria-label="Correction"></textarea>
      <button id="fbfixb" class="btn alt">Send the correction</button>
      <p id="fbmsg" role="status"></p></details>`
   : `<p class="q">Sign in at the top of the page to add photographs, stories or corrections.</p>`;
  wire();
};
const say=t=>{if($('fbmsg'))$('fbmsg').textContent=t};
const who=()=>me?.displayName||'';

const wire=()=>{
  if($('fbadd'))$('fbadd').onclick=async()=>{
    const t=$('fbtxt').value.trim();if(!t){say('Write something first.');return}
    try{await addDoc(collection(db,'stories'),{person:cur,text:t.slice(0,5000),who:who(),rel:$('fbrel').value.trim().slice(0,120),uid:me.uid,at:Date.now()});$('fbtxt').value='';say('Added. Thank you.')}
    catch(e){say('That did not save. '+(e.message||''))}};
  if($('fbfixb'))$('fbfixb').onclick=async()=>{
    const t=$('fbfix').value.trim();if(!t){say('Say what should change.');return}
    try{await addDoc(collection(db,'fixes'),{person:cur,text:t.slice(0,3000),who:who(),uid:me.uid,at:Date.now()});$('fbfix').value='';say('Thank you. It will be checked against the records.')}
    catch(e){say('That did not save. '+(e.message||''))}};
  if($('fbfile'))$('fbfile').onchange=async ev=>{
    const f=ev.target.files[0];if(!f)return;say('Adding the photograph…');
    try{
      const img=await createImageBitmap(f),q=Math.min(1,900/Math.max(img.width,img.height));
      const c=document.createElement('canvas');c.width=Math.round(img.width*q);c.height=Math.round(img.height*q);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      let url=c.toDataURL('image/jpeg',.82);
      if(url.length>900000)url=c.toDataURL('image/jpeg',.6);
      if(url.length>900000){say('That photograph is too large even after shrinking. Try a smaller one.');ev.target.value='';return}
      await addDoc(collection(db,'photos'),{person:cur,img:url,caption:$('fbcap').value.trim().slice(0,200),who:who(),uid:me.uid,at:Date.now()});
      $('fbcap').value='';say('Photograph added.')
    }catch(e){say(e?.name==='InvalidStateError'?'That file could not be read. Try a JPG or PNG.':'That did not save. '+(e.message||''))}
    ev.target.value=''};
};
document.addEventListener('click',async e=>{
  const b=e.target.closest('.fbdel');if(!b)return;
  if(b.textContent==='Remove'){b.textContent='Remove for good?';return}
  try{await deleteDoc(doc(db,b.dataset.kind,b.dataset.id))}catch(x){say('Could not remove it.')}
});

/* ---- corrections review, admin only ---- */
const nameOf=k=>(window.FTNAME?window.FTNAME(k):k);
const relabel=()=>{
  if(!isAdmin()||$('fbrev'))return;
  const b=document.createElement('button');b.id='fbrev';b.textContent='Corrections';
  b.onclick=openRev;bar.appendChild(b);
};
const sheet=()=>{
  let el=$('fbsheet');
  if(!el){el=document.createElement('div');el.id='fbsheet';el.innerHTML='<div class="fbsin"><button id="fbsx" aria-label="Close">&times;</button><div id="fbsb"></div></div>';
    document.body.appendChild(el);el.onclick=e=>{if(e.target===el||e.target.id==='fbsx')el.style.display='none'}}
  return el;
};
async function openRev(){
  const el=sheet();el.style.display='block';$('fbsb').innerHTML='<p>Looking…</p>';
  try{
    const [fx,st]=await Promise.all([getDocs(collection(db,'fixes')),getDocs(collection(db,'stories'))]);
    const f=fx.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.at||0)-(a.at||0));
    const t=st.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,25);
    $('fbsb').innerHTML=`<h2>Corrections</h2>${f.length?`<ul class="nt">${f.map(x=>`<li><p><b>${esc(nameOf(x.person))}</b> <small>(${esc(x.person)})</small></p><p>${esc(x.text)}</p><small>From ${esc(x.who||'someone')}${x.at?' · '+when(x.at):''}</small> <button class="fbdel" data-kind="fixes" data-id="${esc(x.id)}">Remove</button></li>`).join('')}</ul>`:'<p class="q">Nothing waiting.</p>'}
      <h2>Latest stories</h2>${t.length?`<ul class="nt">${t.map(x=>`<li><p><b>${esc(nameOf(x.person))}</b></p><p>${esc(x.text)}</p><small>Told by ${esc(x.who||'someone')}${x.at?' · '+when(x.at):''}</small></li>`).join('')}</ul>`:'<p class="q">None yet.</p>'}`;
  }catch(e){$('fbsb').innerHTML='<p class="q">Could not read them. '+esc(e.message||'')+'</p>'}
}
