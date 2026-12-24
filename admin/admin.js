(()=>{
const PASS_SHA='3a681cc248ca32cbbd2637b275bb2aacf556af657ad26bc1864a9325f2120631';
const app=document.getElementById('app');
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(k=>k!==null&&k!==undefined));return e};
let C, mode='static', dir=null, tab='brand', timer, dirty=false, saving=false, gh=null;
const previews={};
const TABS={brand:'Brand & banner top',contact:'Contact',socials:'Social links',slides:'Home slides',highlights:'Scrolling highlights',intro:'Home welcome',story:'Our story',services:'Services & prices',bridalPage:'Bridal page',lashesPage:'Lashes page',gallery:'Gallery',posts:'Sliding posts',banner:'Booking banner',pages:'Show or hide pages',classesPage:'Classes',packagesPage:'Packages',vouchersPage:'Gift vouchers',finderPage:'Find your look',policiesPage:'Policies',addons:'Booking extras',reviewsNote:'Reviews link',more:'Extra page sections',steps:'How it works',testimonials:'Client reviews',faq:'FAQ',booking:'Booking options',colors:'Colours',bookings:'Bookings',settings:'Settings'};
const TEMPLATES={slides:{image:'',eyebrow:'',title:'New slide',text:'',button:'Book now',link:'book.html',position:'50% 30%'},services:{visible:true,featured:false,name:'New service',category:'Makeup',description:'',duration:'',price:'Price on request',image:'',position:'50% 40%'},gallery:{image:'',category:'Glam',title:''},items:{image:'',caption:'',link:''},packages:{name:'New package',price:'Price on request',items:[]},testimonials:{name:'',quote:''},faq:{q:'New question',a:''},steps:{title:'',text:''},values:{title:'',text:''},courses:{name:'New class',price:'Price on request',items:[]},vouchers:{name:'New voucher',price:'Price on request',items:[]},options:{occasion:'',look:'',service:''},sections:{title:'',text:''}};
const LABELS={q:'Question',a:'Answer',position:'Photo focus (left% top%)',seconds:'Seconds between slides',whatsapp:'WhatsApp number (e.g. 2547XXXXXXXX)',mapLink:'Google Maps link',link:'Link',featured:'Show on home page',visible:'Show on website',image2:'Second image'};
const label=k=>LABELS[k]||String(k).replace(/([A-Z])/g,' $1').toLowerCase();
const status=t=>{const s=document.getElementById('status');if(s)s.textContent=t};

async function api(action,data){
  const r=await fetch('../api.php?action='+action,{method:data?'POST':'GET',headers:{'X-Admin':'1','Content-Type':'application/json'},body:data?JSON.stringify(data):undefined});
  const j=await r.json().catch(()=>({ok:false,error:'Server error'}));
  if(!j.ok){if(r.status===401&&action!=='login')login();throw Error(j.error)}
  return j;
}
// GitHub mode: commits changes straight to the repository
async function ghReq(path,opts={}){
  const r=await fetch(`https://api.github.com/repos/${gh.repo}/contents/${path}${opts.method?'':'?ref='+encodeURIComponent(gh.branch)+'&t='+Date.now()}`,{...opts,cache:'no-store',headers:{Authorization:'Bearer '+gh.token,Accept:'application/vnd.github+json'}});
  if(!r.ok){const j=await r.json().catch(()=>({}));throw Error('GitHub: '+(j.message||r.status))}
  return r.json();
}
const b64=s=>{const u=new TextEncoder().encode(s);let o='';u.forEach(c=>o+=String.fromCharCode(c));return btoa(o)};
const unb64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
const ghPut=(path,content,sha)=>ghReq(path,{method:'PUT',body:JSON.stringify({message:'Admin update: '+path,content,sha,branch:gh.branch})});

const asJs=()=>'window.GBS_CONTENT='+JSON.stringify(C,null,1)+';\n';
const download=(name,text)=>el('a',{href:URL.createObjectURL(new Blob([text])),download:name}).click();
// Local mode: write straight into the website folder on this computer (Chrome and Edge)
async function fileIn(folder,name){return (await dir.getDirectoryHandle(folder)).getFileHandle(name,{create:true})}
async function writeFile(folder,name,data){const w=await (await fileIn(folder,name)).createWritable();await w.write(data);await w.close()}
async function chooseFolder(){
  let h;try{h=await showDirectoryPicker({mode:'readwrite'})}catch(e){return}
  try{dir=h;const text=await (await (await (await h.getDirectoryHandle('data')).getFileHandle('content.json')).getFile()).text();
    let draft=null;try{draft=localStorage.getItem('gbs_draft')}catch(e){}
    if(draft&&confirm('Apply the changes you made before choosing the folder?')){C=JSON.parse(draft);await save()}else{C=JSON.parse(text);dirty=false}
    try{localStorage.removeItem('gbs_draft')}catch(e){}
    render();status('Folder connected: changes save automatically ✓')}
  catch(e){dir=null;alert('That is not the website folder. Pick the folder that contains index.html and the data folder.')}
}
async function load(){
  if(mode==='local'){let d=null;try{d=JSON.parse(localStorage.getItem('gbs_draft'))}catch(e){}C=d&&d.version===window.GBS_CONTENT.version?d:structuredClone(window.GBS_CONTENT)}
  else if(mode==='static'&&gh){const f=await ghReq('data/content.json');C=JSON.parse(unb64(f.content))}
  else C=await (await fetch('../data/content.json?t='+Date.now(),{cache:'no-store'})).json();
}
function changed(){
  dirty=true;clearTimeout(timer);
  if(mode==='static'&&!gh){status('Not connected: changes are NOT saved. Open Settings.');return}
  status('Unsaved changes…');timer=setTimeout(save,mode==='static'?5000:1000);
}
async function save(){
  if(saving){timer=setTimeout(save,1500);return}
  saving=true;dirty=false;status('Saving…');
  try{
    if(mode==='php'){await api('save',{content:C});status('Saved. Live on your website ✓')}
    else if(mode==='local'){
      if(dir){await writeFile('data','content.json',JSON.stringify(C,null,1));await writeFile('data','content.js',asJs());status('Saved to your website folder ✓')}
      else{localStorage.setItem('gbs_draft',JSON.stringify(C));status('Saved in this browser only. See Settings to save into the files.')}
    }
    else{for(const [path,text] of [['data/content.json',JSON.stringify(C,null,1)],['data/content.js',asJs()]]){const f=await ghReq(path);await ghPut(path,b64(text),f.sha)}status('Saved to GitHub ✓ Live in a minute or two')}
  }catch(e){dirty=true;status('Save failed: '+e.message)}
  saving=false;
}
window.onbeforeunload=e=>{if(dirty||saving){e.preventDefault();e.returnValue=''}};

function shrink(file){return new Promise((res,rej)=>{const img=new Image();img.onload=()=>{const s=Math.min(1,1500/Math.max(img.width,img.height)),c=el('canvas',{width:Math.round(img.width*s),height:Math.round(img.height*s)}),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(img.src);res(c.toDataURL('image/jpeg',.84))};img.onerror=()=>rej(Error('That file is not a readable image. Use JPG or PNG.'));img.src=URL.createObjectURL(file)})}
async function upload(file){
  const url=await shrink(file),data=url.split(',')[1];
  if(mode==='php')return (await api('upload',{data})).path;
  if(mode==='local'){
    if(!dir)throw Error('Choose your website folder in Settings first, then upload.');
    const name=`img-${Date.now()}.jpg`;await writeFile('uploads',name,await (await fetch(url)).blob());previews['uploads/'+name]=url;return 'uploads/'+name;
  }
  if(!gh)throw Error('Connect GitHub in Settings first.');
  const path=`uploads/img-${Date.now()}.jpg`;await ghPut(path,data);previews[path]=url;return path;
}

function field(obj,key){
  const v=obj[key];
  if(Array.isArray(v))return list(v,key);
  if(v&&typeof v==='object')return el('fieldset',{},el('legend',{textContent:label(key)}),...Object.keys(v).map(k=>field(v,k)));
  if(typeof v==='boolean'){const i=el('input',{type:'checkbox',checked:v});i.onchange=()=>{obj[key]=i.checked;changed()};return el('label',{className:'f check'},i,el('span',{textContent:label(key)}))}
  if(/^image/i.test(key)){
    const src=p=>previews[p]||(p?(/^(https?:|data:)/.test(p)?p:'../'+p):'');
    const pic=el('img',{src:src(v),alt:''}),txt=el('input',{type:'text',value:v}),file=el('input',{type:'file',accept:'image/*'});
    txt.oninput=()=>{obj[key]=txt.value;pic.src=src(txt.value);changed()};
    file.onchange=async()=>{if(!file.files[0])return;status('Uploading photo…');try{const p=await upload(file.files[0]);obj[key]=p;txt.value=p;pic.src=src(p);changed()}catch(e){status(e.message);alert(e.message)}};
    return el('div',{className:'f'},el('span',{textContent:label(key)}),el('div',{className:'imgf'},pic,txt,file));
  }
  const isColor=/^#[0-9a-f]{6}$/i.test(v), long=typeof v==='string'&&(v.length>60||/text|description|^a$|quote/.test(key));
  const i=el(long?'textarea':'input');
  if(!long)i.type=isColor?'color':typeof v==='number'?'number':'text';
  if(typeof v==='number')i.step='0.5';
  i.value=v;i.oninput=()=>{obj[key]=typeof v==='number'?+i.value:i.value;changed()};
  return el('label',{className:'f'},el('span',{textContent:label(key)}),i);
}
function list(arr,key){
  const wrap=el('div',{className:'f'});
  const draw=(openItem)=>{
    wrap.replaceChildren(el('span',{textContent:label(key)}));
    arr.forEach((item,n)=>{
      const act=(t,fn)=>el('button',{type:'button',className:'s',textContent:t,onclick:()=>{fn();changed();draw(item)}});
      const tools=el('div',{className:'tools'},act('↑',()=>{if(n)[arr[n-1],arr[n]]=[arr[n],arr[n-1]]}),act('↓',()=>{if(n<arr.length-1)[arr[n+1],arr[n]]=[arr[n],arr[n+1]]}),act('Delete',()=>{if(confirm('Delete this item?'))arr.splice(n,1)}));
      if(typeof item==='string'){const i=el('input',{value:item});i.oninput=()=>{arr[n]=i.value;changed()};tools.prepend(i);wrap.append(tools)}
      else wrap.append(el('details',{open:item===openItem},el('summary',{textContent:item.name||item.occasion||item.title||item.q||item.caption||'Item '+(n+1)}),tools,...Object.keys(item).map(k=>field(item,k))));
    });
    wrap.append(el('div',{},el('button',{type:'button',className:'s',textContent:'+ Add',onclick:()=>{const blank=o=>Array.isArray(o)?[]:o&&typeof o==='object'?Object.fromEntries(Object.entries(o).map(([k,v])=>[k,k==='type'?v:blank(v)])):typeof o==='boolean'?o:typeof o==='number'?0:'';
      const t=arr[0]&&typeof arr[0]==='object'&&!TEMPLATES[key]?blank(arr[0]):tab==='highlights'?{title:'',text:'',link:'index.html'}:TEMPLATES[key]?structuredClone(TEMPLATES[key]):'';arr.push(t);changed();draw(t)}})));
  };
  draw();return wrap;
}

async function bookingsView(box){
  if(mode!=='php'){box.append(el('div',{className:'note',textContent:mode==='local'?'Bookings are listed here only when the site is hosted on a PHP host. Opened from your computer, the booking form sends requests by WhatsApp or message.':'GitHub Pages cannot receive bookings. Visitors send them to your WhatsApp. To collect bookings here, host the site on a PHP host (see README).'}));return}
  let data;try{data=(await api('bookings')).bookings}catch(e){box.append(e.message);return}
  box.append(el('div',{className:'tools'},el('button',{className:'s',textContent:'Refresh',onclick:render}),el('button',{className:'s',textContent:'Download CSV',onclick:()=>{const cols=['created','status','name','phone','email','service','date','time','location','people','addons','notes'];const q=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};const a=el('a',{href:URL.createObjectURL(new Blob([[cols.join(','),...data.map(b=>cols.map(c=>q(b[c])).join(','))].join('\n')],{type:'text/csv'})),download:'bookings.csv'});a.click()}})));
  if(!data.length)box.append(el('p',{textContent:'No bookings yet.'}));
  data.forEach(b=>{
    const set=s=>el('button',{className:'s',textContent:s==='delete'?'Delete':'Mark '+s,onclick:async()=>{if(s==='delete'&&!confirm('Delete this booking?'))return;try{await api('booking_update',{id:b.id,status:s});render()}catch(e){alert(e.message)}}});
    let p=b.phone.replace(/\D/g,'').replace(/^0/,'254');
    box.append(el('div',{className:'bk '+b.status},el('b',{textContent:`${b.date} ${b.time} · ${b.service} · ${b.status.toUpperCase()}`}),el('div',{textContent:`${b.name}, ${b.phone} ${b.email}`}),el('div',{textContent:`${b.location}, ${b.people} person(s). ${b.addons?'Extras: '+b.addons+'. ':''}${b.notes}`}),
      el('div',{className:'tools'},set('confirmed'),set('done'),set('cancelled'),set('delete'),el('a',{href:`https://wa.me/${p}?text=${encodeURIComponent(`Hello ${b.name}, this is ${C.brand.name} about your ${b.service} on ${b.date} at ${b.time}.`)}`,target:'_blank',rel:'noopener',textContent:'WhatsApp client'}))));
  });
}
function settingsView(box){
  if(mode==='php'){
    const a=el('input',{type:'password',placeholder:'Current password'}),b=el('input',{type:'password',placeholder:'New password (8+ characters)'});
    box.append(el('fieldset',{},el('legend',{textContent:'Change password'}),el('div',{className:'f'},a),el('div',{className:'f'},b),el('button',{textContent:'Change',onclick:async()=>{try{await api('password',{current:a.value,next:b.value});alert('Password changed');a.value=b.value=''}catch(e){alert(e.message)}}})));
  }else if(mode==='local'){
    box.append(el('div',{className:'note',textContent:window.showDirectoryPicker?'You opened the site from your computer. Choose the website folder (the one with index.html) once each time you open the admin, and every change saves into the files.':'This browser cannot write into files. Open the admin in Chrome or Edge to save automatically, or download content.js below and replace data/content.js with it.'}),
      el('div',{className:'f'},window.showDirectoryPicker?el('button',{textContent:dir?'Folder connected ✓ Choose again':'Choose website folder',onclick:chooseFolder}):null),
      el('div',{className:'tools'},el('button',{className:'s',textContent:'Download content.js',onclick:()=>download('content.js',asJs())}),el('button',{className:'s',textContent:'Discard browser draft',onclick:async()=>{if(!confirm('Discard unsaved browser changes?'))return;try{localStorage.removeItem('gbs_draft')}catch(e){}await load();dirty=false;render()}})));
  }else{
    const r=el('input',{value:gh?.repo||'',placeholder:'username/repository'}),br=el('input',{value:gh?.branch||'main'}),t=el('input',{type:'password',value:gh?.token||'',placeholder:'github_pat_…'});
    box.append(el('div',{className:'note',textContent:'Connect GitHub once on this device so changes save to the website automatically. Create a fine-grained token limited to this one repository with "Contents: Read and write". Keep it private.'}),
      el('label',{className:'f'},el('span',{textContent:'Repository'}),r),el('label',{className:'f'},el('span',{textContent:'Branch'}),br),el('label',{className:'f'},el('span',{textContent:'Token'}),t),
      el('div',{className:'tools'},el('button',{textContent:'Connect',onclick:async()=>{gh={repo:r.value.trim().replace(/^https:\/\/github\.com\/|\.git$|\/$/g,''),branch:br.value.trim(),token:t.value.trim()};try{await load();localStorage.setItem('gbs_gh',JSON.stringify(gh));dirty=false;render();status('Connected ✓')}catch(e){gh=null;alert(e.message)}}}),el('button',{className:'s',textContent:'Forget token on this device',onclick:()=>{localStorage.removeItem('gbs_gh');gh=null;render()}})));
  }
  box.append(el('p',{},el('button',{className:'s',textContent:'Download content backup',onclick:()=>el('a',{href:URL.createObjectURL(new Blob([JSON.stringify(C,null,1)],{type:'application/json'})),download:'content.json'}).click()})));
}
function render(){
  const box=el('main',{},el('h2',{textContent:TABS[tab]}));
  const side=el('div',{className:'side'},...Object.entries(TABS).map(([k,n])=>el('button',{className:k===tab?'on':'',textContent:n,onclick:()=>{tab=k;render()}})));
  const stat=document.getElementById('status')?.textContent||(mode==='local'?'Choose your website folder in Settings so changes save into the files':mode==='php'?'Changes save automatically':gh?'GitHub connected: changes save automatically':'Not connected: open Settings before editing');
  app.replaceChildren(el('div',{className:'top'},el('b',{textContent:'Glam By Shirley Admin'}),el('span',{id:'status',textContent:stat}),el('span',{},el('a',{href:'../index.html',target:'_blank',textContent:'View website'}),' ',el('button',{className:'s',textContent:'Log out',onclick:logout}))),el('div',{className:'layout'},side,box));
  if(tab==='bookings')bookingsView(box);
  else if(tab==='settings')settingsView(box);
  else if(Array.isArray(C[tab]))box.append(list(C[tab],tab));
  else box.append(...Object.keys(C[tab]).map(k=>field(C[tab],k)));
}
async function logout(){if(dirty){clearTimeout(timer);await save()}if(mode==='php')await api('logout',{}).catch(()=>{});sessionStorage.removeItem('gbs_in');login()}
async function open_(){
  try{gh=mode==='static'?JSON.parse(localStorage.getItem('gbs_gh')):null}catch(e){gh=null}
  try{await load()}catch(e){alert(e.message);gh=null;await load()}
  if((mode==='static'&&!gh)||(mode==='local'&&!dir))tab='settings';
  render();
}
function login(){
  const i=el('input',{type:'password',placeholder:'Password',required:true,autocomplete:'current-password'}),m=el('p',{});
  const f=el('form',{className:'box'},el('img',{src:'../assets/img/logo.png',alt:''}),el('b',{textContent:'Admin login'}),i,el('button',{textContent:'Log in'}),m);
  f.onsubmit=async e=>{e.preventDefault();m.textContent='';
    try{
      if(mode==='php')await api('login',{password:i.value});
      else{if(!crypto.subtle)throw Error('Open the admin over https.');const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(i.value)))].map(x=>x.toString(16).padStart(2,'0')).join('');if(h!==PASS_SHA)throw Error('Wrong password.');sessionStorage.setItem('gbs_in','1')}
      await open_();
    }catch(err){m.textContent=err.message}};
  app.replaceChildren(el('div',{className:'login'},f));i.focus();
}
(async()=>{
  let ping={};const isFile=location.protocol==='file:';
  if(!isFile)try{ping=await (await fetch('../api.php?action=ping')).json()}catch(e){}
  mode=isFile?'local':ping.php?'php':'static';
  if(mode==='php'?ping.admin:sessionStorage.getItem('gbs_in'))open_();else login();
})();
})();
