/* SA Mod Manager - 55-archive-peek.js: the installer's password prompt also shows what can be read WITHOUT the password */
/* Classic script: loaded in order by index.html, shares globals with the other files. */
/* Archive comment, file names (🔒 = encrypted) and readable text files (readmes ...). Passwords are often left there. */
const PKP_HINT=/pass|\bpw\b|pwd|senha|contrase|mot de passe|пароль|密码|密碼|パスワード/i,PKP_PRE='margin:4px 0 0;padding:8px;max-height:210px;overflow:auto;white-space:pre-wrap;word-break:break-word;background:rgba(127,127,127,.14);border-radius:6px;font:12px/1.45 Consolas,Menlo,monospace;user-select:text';
let PKP_CACHE={file:'',info:null};
const pkpHtml=t=>esc(String(t)).split('\n').map(l=>PKP_HINT.test(l)?'<mark>'+l+'</mark>':l).join('\n');
function pkpBody(info){
 if(!info||!info.ok)return'<div class="stats">'+(info&&info.error?esc(info.error):'Nothing could be read without the password.')+'</div>';
 if(info.headersEncrypted)return'<div class="stats">The file names are encrypted too, so there is nothing to look at before unlocking.</div>';
 const fl=info.entries.filter(x=>!x.dir),lk=fl.filter(x=>x.enc).length,fc=info.entries.filter(x=>x.comment),out=[];
 if(info.comment)out.push('<div><b>Archive comment</b> <small>(passwords are sometimes written here)</small><pre style="'+PKP_PRE+'">'+pkpHtml(info.comment)+'</pre></div>');
 if(fc.length)out.push('<div><b>File comments</b><pre style="'+PKP_PRE+'">'+fc.slice(0,40).map(x=>pkpHtml(x.path+': '+x.comment)).join('\n')+'</pre></div>');
 info.texts.forEach((t,i)=>out.push('<details'+(i<3?' open':'')+'><summary><b>'+esc(t.path)+'</b> <small>(readable without the password)</small></summary><pre style="'+PKP_PRE+'">'+pkpHtml(t.text)+'</pre></details>'));
 if(!info.comment&&!fc.length&&!info.texts.length)out.push('<div class="stats">No archive comment and no readable text files were found.</div>');
 out.push('<details><summary><b>Files</b> <small>('+fl.length+(lk?', '+lk+' encrypted 🔒':'')+')</small></summary><pre style="'+PKP_PRE+'">'
  +fl.slice(0,500).map(x=>(x.enc?'🔒 ':'    ')+esc(x.path)).join('\n')+(fl.length>500?'\n…and '+(fl.length-500)+' more':'')+'</pre></details>');
 return out.join('')}
/* returns the password, or null when cancelled */
async function askArchivePassword(file,nm,wrong){
 let info=null;
 if(PKP_CACHE.file===file)info=PKP_CACHE.info;
 else{const bz=$('#ibusy');if(bz){bz.hidden=false;bz.textContent='Looking inside '+nm+'…'}
  try{if(window.__native.peek)info=await window.__native.peek(file)}catch(e){info=null}
  if(bz)bz.hidden=true;PKP_CACHE={file,info}}
 return new Promise(res=>{
  const cs=getComputedStyle($('#dlg')),d=document.createElement('dialog');
  d.style.cssText='background:'+cs.backgroundColor+';color:'+cs.color+';border:'+cs.border+';border-radius:'+cs.borderRadius+';box-shadow:'+cs.boxShadow+';font-family:'+cs.fontFamily+';font-size:'+cs.fontSize+';padding:0;width:min(700px,94vw);max-width:94vw';
  d.innerHTML='<div style="display:flex;flex-direction:column;gap:10px;padding:18px;max-height:86vh;box-sizing:border-box">'
   +'<h2 style="margin:0;font-size:1.15em">Password required</h2>'
   +'<div>'+(wrong?'That password didn’t work. Try again.':'“'+esc(nm)+'” is password protected. Download pages and readmes usually say what the password is.')+'</div>'
   +'<div style="overflow:auto;min-height:0;flex:1;display:flex;flex-direction:column;gap:8px">'+pkpBody(info)+'</div>'
   +'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">'
   +'<input type="password" placeholder="Password" spellcheck="false" autocomplete="off" style="flex:1;min-width:160px">'
   +'<label style="display:flex;gap:4px;align-items:center;white-space:nowrap"><input type="checkbox" data-show> Show</label>'
   +'<button class="btn sm" data-use title="Select the password in the text above, then click here">Use selected text</button></div>'
   +'<div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-x>Cancel</button><button class="btn" data-ok>Unlock</button></div></div>';
  const q=s=>d.querySelector(s),inp=q('input[type=password]');let done=false;
  const fin=v=>{if(done)return;done=true;d.close();d.remove();res(v)};
  q('[data-ok]').onclick=()=>fin(inp.value);q('[data-x]').onclick=()=>fin(null);
  q('[data-use]').onmousedown=e=>e.preventDefault(); /* keeps the text selection */
  q('[data-use]').onclick=()=>{const t=String(getSelection()).trim();if(t){inp.value=t;inp.focus()}else toast('Select the password in the text first')};
  q('[data-show]').onchange=e=>{inp.type=e.target.checked?'text':'password'};
  inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();fin(inp.value)}};
  d.addEventListener('cancel',e=>{e.preventDefault();fin(null)});
  document.body.appendChild(d);d.showModal();inp.focus()})}
