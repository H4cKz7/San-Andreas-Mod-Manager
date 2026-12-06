/* SA Mod Manager - 56-installer-dest-menu.js: the folder destination menu in the installer's "Choose files" tree is a custom drop-down (cdd) with short names and a hint under each choice */
/* Classic script: loaded in order by index.html, shares globals with the other files. */
/* SAMM-ADDON-DESTMENU. 21-installer.js (destSel / drawPick) calls pkDestHtml() and pkDestInit(). The change event of the drop-down is handled by the
   existing #pklist handler in 21-installer.js (it reads data-fd and .value), so choosing an entry needs no extra wiring. */
const PKD_NAME={'':'Default',ml:'Mod folder',root:'GTA folder',scripts:'Scripts folder',cleo:'CLEO folder'};
/* the choices of one folder row: short name (shown on the button) + a hint (shown in the list) */
function pkDestOpts(p){const D=PLAN.dest||{},own=D[p]||'',g=gameDir();let inh='';
 if(!own){let b='';for(const k in D)if(k.length>b.length&&p.startsWith(k+'/'))b=k;if(b)inh=D[b]}
 const noML=!root&&!baseInstall,noG=!g;
 return[
  {v:'',t:inh?'Same as parent':'Default',h:inh?'Follows the parent folder: '+PKD_NAME[inh]:'Installer decides (recommended)'},
  {v:'ml',t:PKD_NAME.ml,h:noML?'Not available: Mod Loader is not set up yet':'In modloader, in this mod’s folder',off:noML},
  {v:'root',t:PKD_NAME.root,h:noG?'Not available: scan the game folder first':'Game folder, next to gta_sa.exe',off:noG},
  {v:'scripts',t:PKD_NAME.scripts,h:noG?'Not available: scan the game folder first':'The game’s “scripts” folder',off:noG},
  {v:'cleo',t:PKD_NAME.cleo,h:noG?'Not available: scan the game folder first':'The game’s “cleo” folder',off:noG}]}
/* the empty drop-down of a folder row; pkDestInit() fills it after the tree is in the page */
function pkDestHtml(p){const own=(PLAN.dest||{})[p]||'';
 return'<div class="dd cdd pkdd'+(own?' set':'')+'" data-fd="'+esc(p)+'"></div>'}
function pkDestInit(){const b=$('#pklist');if(!b||!PLAN)return;
 b.querySelectorAll('.cdd.pkdd').forEach(el=>{cddOptions(el,pkDestOpts(el.dataset.fd),(PLAN.dest||{})[el.dataset.fd]||'');
  const bt=el.querySelector('.ddb');if(bt){bt.title='Where this folder gets installed';bt.setAttribute('aria-label','Where this folder gets installed')}});
 const r=$('#pkdreset');if(r)r.hidden=!Object.keys(PLAN.dest||{}).length}
/* hints and greyed-out choices: the list of cdd (17-dropdowns.js) only knows plain names, so it is decorated after it opened */
const pkdOpen0=cddOpen;
cddOpen=function(el){pkdOpen0(el);if(!el.classList.contains('pkdd'))return;
 const m=el.querySelector('.ddm'),b=el.querySelector('.ddb');
 m.querySelectorAll('.ddi[data-v]').forEach(it=>{const o=el._o.find(x=>x.v===it.dataset.v),nm=it.querySelector('.nmx');if(!o||!nm)return;
  nm.innerHTML='<span class="ddt">'+esc(o.t)+'</span>'+(o.h?'<span class="ddh">'+esc(o.h)+'</span>':'');
  if(o.off){it.removeAttribute('data-v');it.classList.add('dis');it.setAttribute('aria-disabled','true')}});
 placeMenu(m,b)}; /* the list got taller: place it again so it still fits above / below the button */
/* the list of files that will be installed lives under a drop-down so it does not clutter the dialog (kept open or closed between redraws) */
function pkListHtml(lines){const o=$('#pld'),open=o?o.open:false,n=lines.length;if(!n)return'';
 return'<details class="about" id="pld"'+(open?' open':'')+'><summary>Files that will be installed ('+n+')</summary><div class="pkl pldl">'+lines.slice(0,80).map(esc).join('<br>')+(n>80?'<br>…and '+(n-80)+' more':'')+'</div></details>'}
/* "Reset folder menus": every folder back to Default */
$('#pkdreset').addEventListener('click',()=>{if(!PLAN)return;PLAN.dest={};drawPlan();pkRedraw()});
