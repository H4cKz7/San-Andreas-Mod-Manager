/* SA Mod Manager - 57-state-guard.js: copies of the saved state, of every config file, of the config versions and of the install backups are kept outside AppData (old AppData backups are moved there), in a folder the user can choose (Tools > Backup folder); a failing step of render() no longer leaves the Save button stale (loaded in order by index.html) */
/* Classic script: loaded in order by index.html, shares globals with the other files. */
/* SAMM-PATCH-STATE-GUARD-57-v3
   1. Startup: the raw 'samm' / 'samm-h-*' values (captured by 01-state.js before anything changed them) are copied to
      <backup folder>\state\  (newest 15 kept, identical copies are skipped).
   2. writeFile() in 22-scan.js hands SG.mirror() the text a .ini / .json file had just before it is overwritten:
      <backup folder>\config\<installation>\<file>\  (newest 30 per file kept).
   3. The backup folder is the default <Documents>\SA Mod Manager Backups (next to the AppData folder when there is no Documents folder)
      unless the user picked another one in Tools > Backup folder. The choice lives in localStorage ('samm-backup-dir') AND in a small
      location.json inside the default folder, so clearing AppData does not make the app forget it. A chosen folder that cannot be
      reached (drive missing) falls back to the default one, with a message.
   3b. Changing the folder MOVES the existing backups (state\, config\, README.txt) into the new one. Nothing is overwritten: a file is copied,
      compared byte for byte with the copy, and only then removed from the old folder; anything that cannot be verified stays where it was.
   4. render() is wrapped: when one of its steps throws, the Save button is still brought up to date and the problem is shown once. */
var SG={
 warned:0,PARTS:['state','config','config-versions','install-backups'],/* SAMM-PATCH-BACKUP-CLEANUP-1: everything inside the backup folder that moves along when the folder is changed */
 def(){const n=window.__native||{},d=String(n.docs||'').trim();return pathN.join(d||pathN.dirname(String(n.userData||'.')),'SA Mod Manager Backups')},
 custom(){try{const v=localStorage.getItem('samm-backup-dir');if(v!==null)return v}catch(e){}
  try{const j=JSON.parse(fsN.readFileSync(pathN.join(this.def(),'location.json'),'utf8'));return typeof j.dir==='string'?j.dir:''}catch(e){return''}},
 base(){const c=this.custom();
  if(c){try{fsN.mkdirSync(c,{recursive:true});return c}catch(e){if(!this.warned){this.warned=1;try{toast('The backup folder “'+c+'” is not available, so the default folder is used for now')}catch(x){}}}}
  return this.def()},
 set(p){try{localStorage.setItem('samm-backup-dir',p)}catch(e){}
  try{fsN.mkdirSync(this.def(),{recursive:true});fsN.writeFileSync(pathN.join(this.def(),'location.json'),JSON.stringify({dir:p}))}catch(e){}this.warned=0},
 /* '' = fine, otherwise the reason in words */
 check(p){p=String(p||'').trim();if(!p)return'';
  if(!pathN.isAbsolute(p))return'Enter a full folder path, for example D:\\Backups\\SA Mod Manager, or press Browse.';
  const lo=pathN.resolve(p).toLowerCase(),inside=a=>{a=String(a||'');if(!a)return false;const b=pathN.resolve(a).toLowerCase();return lo===b||lo.startsWith(b+pathN.sep)};
  if(inside((window.__native||{}).userData))return'That folder is inside the manager’s own AppData folder, which is exactly what backups should survive. Choose a folder outside it.';
  if(inside(typeof root!=='undefined'&&root&&root._path)||inside(typeof game!=='undefined'&&game&&game._path))return'That folder is inside your game folder, where the manager would list it as a mod. Choose a folder outside it.';
  try{fsN.mkdirSync(p,{recursive:true});const t=pathN.join(p,'.write-test-'+Date.now());fsN.writeFileSync(t,'x');fsN.unlinkSync(t)}catch(e){return'Can’t write to that folder ('+(e.code||e.message)+'). Choose another one.'}
  return''},
 within(a,b){a=pathN.resolve(String(a)).toLowerCase();b=pathN.resolve(String(b)).toLowerCase();return a===b||a.startsWith(b+pathN.sep)},
 rmEmpty(d){try{for(const e of fsN.readdirSync(d,{withFileTypes:true}))if(e.isDirectory())this.rmEmpty(pathN.join(d,e.name));if(!fsN.readdirSync(d).length)fsN.rmdirSync(d)}catch(e){}},
 /* moves state\, config\ and README.txt from one backup folder into another. Never overwrites: a file is copied, compared byte for byte, and only then removed from the old folder.
    A file whose name already exists in the new folder with other content stays in the old one (left). Returns {moved,left,err}. */
 move(from,to){const res={moved:0,left:0,err:''};
  try{const A=pathN.resolve(from),B=pathN.resolve(to);if(A.toLowerCase()===B.toLowerCase()||!fsN.existsSync(A))return res;
   const walk=(d,rel)=>{let o=[];for(const e of fsN.readdirSync(d,{withFileTypes:true})){const r=rel+'/'+e.name;if(e.isDirectory())o=o.concat(walk(pathN.join(d,e.name),r));else o.push(r)}return o};
   fsN.mkdirSync(B,{recursive:true});
   for(const n of this.PARTS.concat('README.txt')){/* SAMM-PATCH-BACKUP-CLEANUP-2 */const src=pathN.join(A,n);if(!fsN.existsSync(src))continue;
    const isD=fsN.statSync(src).isDirectory(),list=isD?walk(src,n):[n];
    for(const rel of list){const s=pathN.join(A,...rel.split('/')),d=pathN.join(B,...rel.split('/'));
     try{fsN.mkdirSync(pathN.dirname(d),{recursive:true});const had=fsN.existsSync(d);if(!had){try{fsN.renameSync(s,d);res.moved++;continue}catch(e){}}/* SAMM-PATCH-BACKUP-CLEANUP-3: rename first, copy only when that fails */if(!had)fsN.copyFileSync(s,d);
      if(fsN.readFileSync(d).equals(fsN.readFileSync(s))||(had&&rel.endsWith('/_source.txt'))){fsN.unlinkSync(s);if(!had||!rel.endsWith('/_source.txt'))res.moved++}else res.left++}
     catch(e){res.left++;res.err=res.err||String(e.code||e.message)}}
    if(isD)this.rmEmpty(src)}}
  catch(e){res.err=res.err||String(e.code||e.message)}
  return res},
 async dialog(){let val=this.custom();
  for(;;){const cur=this.base(),p=ask({title:'Backup folder',text:'Settings, config versions and mod install backups are kept here, outside AppData.',input:true,value:val,placeholder:this.def(),ok:'Save',alt:'Browse…'}),r=(this.decorate(cur),await p);/* SAMM-PATCH-BACKUP-CLEANUP-5 */
   const typed=String($('#askin').value||'').trim();
   if(r===null||r===false)return;
   if(r==='alt'){let p=null;try{p=await window.__native.pickBackupFolder(typed||cur)}catch(e){}val=p||typed;continue}
   const bad=this.check(typed);if(bad){await notice('Can’t use that folder',bad);val=typed;continue}
   const from=this.base(),to=typed||this.def();
   if(this.PARTS.some(n=>this.within(to,pathN.join(from,n)))){/* SAMM-PATCH-BACKUP-CLEANUP-4 */await notice('Can’t use that folder','That folder is inside the current backups, so they can’t be moved into it. Choose another folder.');val=typed;continue}
   this.set(typed);const now=this.base(),m=this.move(from,now);this.readme();this.snapshot();
   toast((typed?'Backups now go to '+now:'Backups use the default folder again: '+now)+(m.moved?' · '+m.moved+' file'+(m.moved>1?'s':'')+' moved':''));
   if(m.left||m.err)await notice('Some backups were not moved',(m.left?m.left+' file'+(m.left>1?'s':'')+' could not be moved and '+(m.left>1?'are':'is')+' still in “'+from+'”. ':'')+(m.err?'Reason: '+m.err+'. ':'')+'Nothing was lost; new backups go to the new folder.');
   return}},
 stamp(){const d=new Date(),p=(v,l)=>String(v).padStart(l||2,'0');return d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds())+'-'+p(d.getMilliseconds(),3)},
 keep(dir,ext,n){const a=fsN.readdirSync(dir).filter(x=>x.endsWith(ext)).sort();a.slice(0,Math.max(0,a.length-n)).forEach(x=>{try{fsN.unlinkSync(pathN.join(dir,x))}catch(e){}})},
 where(h){try{const p=h&&h._path;if(!p)return'';const s=String(p).split(/[\\/]/).filter(Boolean);return(s.length>3?'…\\':'')+s.slice(-3).join('\\')}catch(e){return''}},
 readme(){/* SAMM-PATCH-BACKUP-CLEANUP-6 */try{const f=pathN.join(this.base(),'README.txt');let cur='';try{cur=fsN.readFileSync(f,'utf8')}catch(e){}
  if(!cur.includes('install-backups')){fsN.mkdirSync(this.base(),{recursive:true});fsN.writeFileSync(f,'SA Mod Manager backups\r\n\r\nstate\\            the manager\'s saved settings and game-folder links, one per start of the app\r\nconfig\\           the previous text of each config file, taken right before it was overwritten\r\nconfig-versions\\  every saved version of the config files (Config editor > Backups)\r\ninstall-backups\\  one backup per mod install (Tools > Restore install)\r\n\r\nThis folder is outside AppData on purpose: clearing AppData does not touch it. Change it under Tools > Backup folder.\r\n')}}catch(e){}},
 snapshot(){try{const raw=window.__sammRaw||{};if(!Object.keys(raw).length)return;this.readme();
  const dir=pathN.join(this.base(),'state');fsN.mkdirSync(dir,{recursive:true});
  const old=fsN.readdirSync(dir).filter(x=>x.endsWith('.json')).sort(),last=old[old.length-1];
  if(last){try{if(JSON.stringify(JSON.parse(fsN.readFileSync(pathN.join(dir,last),'utf8')).raw)===JSON.stringify(raw))return}catch(e){}}
  fsN.writeFileSync(pathN.join(dir,this.stamp()+'.json'),JSON.stringify({saved:new Date().toISOString(),userData:(window.__native||{}).userData||'',raw:raw},null,1));
  this.keep(dir,'.json',15)}catch(e){console.error('state backup failed',e)}},
 mirror(abs,text){try{this.readme();
  const inst=String(S.curInst||'default').replace(/[^\w.\-]/g,'_'),key=BK.rel(abs).replace(/[\\/:*?"<>|]+/g,'__').slice(-120),dir=pathN.join(this.base(),'config',inst,key);
  fsN.mkdirSync(dir,{recursive:true});
  const old=fsN.readdirSync(dir).filter(x=>x.endsWith('.bak')).sort(),last=old[old.length-1];
  if(last&&fsN.readFileSync(pathN.join(dir,last),'utf8')===text)return;
  fsN.writeFileSync(pathN.join(dir,this.stamp()+'.bak'),text);fsN.writeFileSync(pathN.join(dir,'_source.txt'),abs);
  this.keep(dir,'.bak',30)}catch(e){console.error('config backup failed',e)}},
 /* the same test as the Save button block in render() (02-modlist.js); SAVEHOLD is respected */
 saveBtn(){const n=files().filter(([p,t])=>written[p]!==t).length;if(!SAVEHOLD){$('#save').disabled=!root||!n;$('#save').classList.toggle('pri',n>0);$('#savet').textContent=n?'Save changes ('+n+')':'Save changes'}return true},
 seen:new Set()};
if(typeof render==='function'&&!render.__sg){const r0=render;
 render=function(){try{return r0.apply(this,arguments)}catch(e){console.error('render failed',e);let ok=false;try{ok=SG.saveBtn()}catch(x){}
  const m=String((e&&e.message)||e);if(!SG.seen.has(m)){SG.seen.add(m);try{toast('Part of the window could not be updated ('+m+')'+(ok?'. Saving still works.':''))}catch(x){}}}};
 render.__sg=true}
{const b=$('#sgbk');if(b)b.onclick=()=>SG.dialog()}
SG.snapshot();
if(window.__sammFixed)setTimeout(()=>{try{toast('Some saved settings were damaged and were repaired. The originals are kept in '+SG.base())}catch(e){}},1500);
/* SAMM-PATCH-BACKUP-CLEANUP-7
   Config versions (BK, 10-backups.js) and install backups (IB, 38-install-backups.js) used to live in <userData>\backups and <userData>\install-backups.
   They now live in the backup folder: <backup folder>\config-versions\ and <backup folder>\install-backups\ (same inner layout, so nothing else changes).
   A custom install-backup folder (S.ibDir, see SAMM-IB-DIR in 38) still wins for install backups.
   A moment after start, whatever is left in the old AppData folders is moved over (SG.cleanup). */
SG.sub=function(n){return pathN.join(this.base(),n)};
{const ib0=IB.base;
 IB.base=function(){return typeof S.ibDir==='string'&&S.ibDir&&pathN.isAbsolute(S.ibDir)?ib0.call(this):SG.sub('install-backups')};
 BK.base=function(){return SG.sub('config-versions')}}
/* the folder in use is shown in a highlighted box under the dialog text (the dialog itself is ask() in 06-ui.js; its text is plain text, so the box is added right after it opened) */
SG.decorate=function(cur){try{const t=$('#asktext');if(!t)return;
 const tc=getComputedStyle($('#asktitle')).color,lab=document.createElement('div'),box=document.createElement('div'),hint=document.createElement('div');
 lab.textContent='In use now';lab.style.cssText='margin:12px 0 4px;font-size:12px;letter-spacing:.04em;text-transform:uppercase';
 box.textContent=cur;box.title=cur;box.style.cssText='padding:8px 10px;border:1px solid var(--line,#444);border-left:4px solid '+tc+';border-radius:8px;background:rgba(127,127,127,.16);color:'+tc+';font:13px/1.4 "JetBrains Mono",monospace;text-align:left;overflow-wrap:anywhere;user-select:text';
 hint.textContent='Type or paste a full folder path, or press Browse. Leave it empty for the default folder. Existing backups move along.';hint.style.marginTop='10px';
 t.append(lab,box,hint)}catch(e){}};
/* moves the files of the folder 'from' into 'to', keeping the inner layout. Never overwrites: a file is renamed into place, or copied, compared byte for byte
   and only then removed. A file whose name exists in 'to' with other content stays (left). Empty old folders are removed. Returns {moved,left,err}. */
SG.migrate=async function(from,to){const res={moved:0,left:0,err:''},F=fsN.promises,yld=()=>new Promise(r=>setTimeout(r,2));let n=0;
 try{if(!fsN.existsSync(from)||this.within(to,from)||this.within(from,to))return res;
  const walk=async(d,rel)=>{for(const e of await F.readdir(d,{withFileTypes:true})){const r=rel?rel+'/'+e.name:e.name;
   if(e.isDirectory()){await walk(pathN.join(d,e.name),r);continue}
   const s=pathN.join(from,...r.split('/')),t=pathN.join(to,...r.split('/'));
   try{await F.mkdir(pathN.dirname(t),{recursive:true});
    if(fsN.existsSync(t)){if((await F.readFile(s)).equals(await F.readFile(t))){await F.unlink(s);res.moved++}else res.left++}
    else{try{await F.rename(s,t)}catch(x){await F.copyFile(s,t);if(!(await F.readFile(s)).equals(await F.readFile(t))){try{await F.unlink(t)}catch(y){}throw new Error('the copy did not match')}await F.unlink(s)}res.moved++}}
   catch(x){res.left++;res.err=res.err||String(x.code||x.message)}
   if(++n%25===0)await yld()}};
  await walk(from,'')}
 catch(x){res.err=res.err||String(x.code||x.message)}
 this.rmEmpty(from);return res};
SG.cleanup=async function(){if(this.cl)return;this.cl=1;
 const ud=String((window.__native||{}).userData||'');if(!ud)return;this.readme();
 const customIb=typeof S.ibDir==='string'&&S.ibDir&&pathN.isAbsolute(S.ibDir),pairs=[[pathN.join(ud,'backups'),'config-versions']];
 if(!customIb)pairs.push([pathN.join(ud,'install-backups'),'install-backups']);
 let moved=0,left=0,err='';const where=[];
 for(const[from,sub]of pairs){if(!fsN.existsSync(from))continue;const r=await this.migrate(from,this.sub(sub));moved+=r.moved;left+=r.left;err=err||r.err;if(r.left)where.push(from)}
 if(moved)toast('Moved '+moved+' old backup file'+(moved>1?'s':'')+' out of AppData to '+this.base());
 if(left){let seen='';try{seen=localStorage.getItem('samm-bk-left')||''}catch(e){}
  if(seen!==String(left)){try{localStorage.setItem('samm-bk-left',String(left))}catch(e){}
   notice('Some old backups stayed in AppData',left+' file'+(left>1?'s':'')+' could not be moved'+(err?' ('+err+')':'')+'. '+(left>1?'They are':'It is')+' still in “'+where.join('”, “')+'”. Nothing was lost.')}}
 else{try{localStorage.removeItem('samm-bk-left')}catch(e){}}};
setTimeout(()=>{SG.cleanup().catch(e=>console.error('backup cleanup failed',e))},1500);
