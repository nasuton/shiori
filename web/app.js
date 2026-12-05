import { createAuthorization } from './auth.js';
const icons={copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',library:'<path d="M4 4v16M8 4v16M12 5l5-1 4 15-5 1z"/>',layers:'<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',notebook:'<path d="M6 3h13v18H6zM3 7h5M3 12h5M3 17h5M11 8h5M11 12h5"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4M12 16v1"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',plus:'<path d="M12 5v14M5 12h14"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',x:'<path d="m6 6 12 12M6 18 18 6"/>',book:'<path d="M12 5C8 2 3 3 3 3v16s5-1 9 2c4-3 9-2 9-2V3s-5-1-9 2Zm0 0v16"/>',check:'<path d="m5 12 4 4L19 6"/><path d="M21 12v8H3V3h11"/>',bookmark:'<path d="M6 3h12v18l-6-4-6 4z"/>',arrow:'<path d="m9 5 7 7-7 7"/>',pen:'<path d="m15 4 5 5M3 21l5-1L21 7l-5-5L3 15z"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/>'};
function icon(name){return '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[name]||icons.book)+'</svg>';}
function hydrate(){document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));}
const $=s=>document.querySelector(s);const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={want:'読みたい',reading:'読書中',done:'読了'};

const shelfSeries=$('#shelf-series');
const seriesCategory=$('#series-category');
let books=[],seriesData=[],stats={total:0,reading:0,want:0,done:0,series:0};
let view='shelf',status='all',query='',sort='new',page=1,pagination={page:1,pages:1,total:0,pageSize:24};
let loadError='',loading=false,exporting=false,bookReturnFocus=null,detailSeries='',detailData=null,detailLoading=false;
let requestSeq=0,loadController=null,searchTimer,bookSeq=0,detailSeq=0,toastTimer;
hydrate();
// config.js is generated from the environment at build or preview startup.
const config=window.SHIORI_CONFIG||{};const apiBase=String(config.apiBase||'').replace(/\/+$/,'');
const authorization=createAuthorization(config);
async function api(path='/api/books',options={}){
 const headers=new Headers(options.headers);
 headers.set('Authorization',await authorization());
 const res=await fetch(apiBase+path,{...options,headers});let body;try{body=await res.json();}catch{throw Error('サーバーに接続できません。もう一度お試しください。');}if(!res.ok){const e=Error(body.error||'読み込めませんでした。');e.status=res.status;throw e;}const count=Array.isArray(body.books)?body.books.length:body.book?1:0;console.log('[API] '+path.split('?')[0]+' → '+count+'件'+(typeof body.total==='number'?'（全'+body.total+'件）':''));return body;}
function notify(message){$('#toast').textContent=message;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,3800);}
function today(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
function badge(b){return '<span class="badge '+b.status+'">'+labels[b.status]+'</span>';}
function cover(b){return '<div class="cover '+(b.color||'sage')+'" aria-hidden="true"><span class="cover-shape"></span><span class="cover-title">'+escape(b.title)+'</span><span class="cover-small">SHIORI LIBRARY</span></div>';}
function stars(b){return b.rating?'<div class="stars" aria-label="評価 '+b.rating+' / 5">'+'★'.repeat(b.rating)+'<span style="opacity:.22">'+'★'.repeat(5-b.rating)+'</span></div>':'<div class="stars unrated">'+(b.status==='want'?'これから出会う一冊':'まだ評価はありません')+'</div>';}
const categoryLabels={novel:'小説',manga:'マンガ'},mediumLabels={digital:'電子',paper:'紙'};
function bookTags(b){const tags=[];if(categoryLabels[b.category])tags.push('<span class="book-meta-tag" aria-label="種別：'+categoryLabels[b.category]+'">'+categoryLabels[b.category]+'</span>');if(mediumLabels[b.medium])tags.push('<span class="book-meta-tag" aria-label="媒体：'+mediumLabels[b.medium]+'">'+mediumLabels[b.medium]+'</span>');return tags.length?'<span class="book-meta">'+tags.join('')+'</span>':'';}
function seriesCaption(book){
 if(typeof book.series!=='string'||!/\P{White_Space}/u.test(book.series))return '';
 const volume=book.volume;
 return escape(book.series)+(volume==null||volume===''?'':' · 第'+escape(volume)+'巻');
}
function card(b){
 const series=seriesCaption(b);
 return '<button class="book-card" data-book="'+escape(b.id)+'" aria-label="'+escape(b.title)+'の詳細を見る"><div class="book-top">'+cover(b)+'<div class="book-info">'+badge(b)+'<h3>'+escape(b.title)+'</h3><div class="author">'+escape(b.author||'著者未登録')+'</div>'+stars(b)+'</div></div>'+bookTags(b)+'<div class="book-bottom">'+icon(series?'layers':b.finished?'check':'book')+'<span class="series-name">'+(series||(b.finished?'読了 '+escape(b.finished.replaceAll('-','.')):'一冊の物語'))+'</span><span class="arrow">'+icon('arrow')+'</span></div></button>';}

function renderNotice(){const el=$('#notice');el.classList.toggle('error',!!loadError);el.hidden=!loadError;if(loadError)el.innerHTML='<strong>記録を読み込めませんでした</strong><span>'+escape(loadError)+'</span><button class="text-btn" id="retry">もう一度読み込む</button>';}
function render(){
 const names={shelf:'私の本棚',series:'シリーズ',journal:'読書ノート'};
 shelfSeries.hidden=view!=='shelf';
 seriesCategory.hidden=view!=='series';
 $('#crumb').textContent=names[view];$('#section-title').innerHTML=names[view]+' <span id="total-label"></span>';
 $('#page-title').textContent=view==='series'?'物語のつづきも、この棚に。':view==='journal'?'読み終えたあとも、物語は続く。':'今日も、本のある暮らし。';
 $('#page-subtitle').textContent=view==='series'?'一巻ずつ、少しずつ。シリーズの読書を、ひとつにまとめて。':view==='journal'?'心に残った言葉や気持ちを、いつでも読み返せるように。':'読んだ本も、これからの一冊も。あなたの物語を、この本棚に。';
 $('#nav-count').textContent=stats.total;$('#export').disabled=loading||exporting||!stats.total;
 document.querySelectorAll('[data-view]').forEach(el=>{el.classList.toggle('active',el.dataset.view===view);});
 document.querySelectorAll('[data-status]').forEach(el=>{el.classList.toggle('selected',el.dataset.status===status);el.querySelector('span').textContent=el.dataset.status==='all'?stats.total:stats[el.dataset.status];});
 const blocks=[['本棚の本',stats.total,'登録した本の合計','library'],['読書中',stats.reading,'いま、読み進めている本','book'],['読了',stats.done,'読み終えた物語','check'],['シリーズ',stats.series,'まとめたシリーズ','layers']];
 $('#stats').innerHTML=blocks.map(([name,n,sub,ic])=>'<div class="stat"><div class="stat-top"><span>'+name+'</span>'+icon(ic)+'</div><div class="stat-number">'+n.toLocaleString()+'<small>'+(ic==='layers'?'シリーズ':'冊')+'</small></div><div class="stat-sub">'+sub+'</div></div>').join('');
 renderNotice();renderContent();
}
function empty(title,desc,reset=false){return '<div class="empty"><span class="empty-icon">'+icon(view==='series'?'layers':view==='journal'?'notebook':'book')+'</span><h3>'+title+'</h3><p>'+desc+'</p>'+(reset?'<button class="secondary" id="clear-filter">条件をリセット</button>':'')+'</div>';}
function pager(info,unit,detail=false){
 if(!info.total)return '';
 const attr=detail?'data-detail-page':'data-page';
 const selected=[...new Set([1,info.page-1,info.page,info.page+1,info.pages])].filter(n=>n>=1&&n<=info.pages).sort((a,b)=>a-b);
 let previous=0;
 const numbers=selected.map(n=>{const gap=previous&&n>previous+1?'<span class="page-gap">…</span>':'';previous=n;return gap+'<button '+attr+'="'+n+'" class="page-number '+(n===info.page?'current':'')+'" '+(n===info.page?'aria-current="page"':'')+' aria-label="'+n+'ページ目">'+n+'</button>';}).join('');
 const start=(info.page-1)*info.pageSize+1,end=Math.min(info.page*info.pageSize,info.total);
 return '<div class="pagination"><span class="page-summary">全 '+info.total.toLocaleString()+' '+unit+'中 '+start.toLocaleString()+'–'+end.toLocaleString()+' '+unit+'</span>'+(info.pages>1?'<nav class="page-controls" aria-label="'+(detail?'シリーズ内の':'')+'ページ切り替え"><button class="page-step" '+attr+'="'+(info.page-1)+'" '+(info.page===1?'disabled':'')+'>前へ</button>'+numbers+'<button class="page-step" '+attr+'="'+(info.page+1)+'" '+(info.page===info.pages?'disabled':'')+'>次へ</button></nav>':'')+'</div>';
}
function renderContent(){
 $('#content').setAttribute('aria-busy',String(loading));
 if(loading){$('#total-label').textContent='';$('#content').innerHTML='<div class="loading-state" role="status">読み込んでいます…</div>';$('#pagination').innerHTML='';return;}
 if(loadError){$('#total-label').textContent='';$('#content').innerHTML='<div class="loading-state">記録を取得できませんでした。もう一度読み込んでください。</div>';$('#pagination').innerHTML='';return;}
 let html='';
 $('#total-label').textContent=pagination.total.toLocaleString()+(view==='series'?' シリーズ':view==='journal'?' 件':' 冊');
 if(view==='shelf'){
  html=books.length?'<div class="book-grid">'+books.map(card).join('')+'</div>':stats.total?empty('該当する本が見つかりません','検索語や絞り込み条件を変えて、お探しください。',true):empty('まだ記録はありません。','登録済みの読書記録が、ここに並びます。');
 }else if(view==='series'){
  html=seriesData.length?'<p class="filtered-summary">条件に合う本を含むシリーズを表示しています。冊数は各シリーズの全登録巻が対象です。</p><div class="series-grid">'+seriesData.map(g=>'<button class="series-card" data-series="'+escape(g.name)+'"><div class="series-art">'+g.items.map(cover).join('')+'</div><div class="series-content"><div class="series-heading"><h3>'+escape(g.name)+'</h3>'+icon('arrow')+'</div><div class="series-meta">'+escape(g.items[0]?.author||'著者未登録')+' · 登録 '+g.count.toLocaleString()+' 冊</div><div class="progress-row"><span>'+g.done.toLocaleString()+' / '+g.count.toLocaleString()+' 冊 読了</span><span>'+Math.round(g.done/g.count*100)+'%</span></div><div class="progress-track"><i style="width:'+g.done/g.count*100+'%"></i></div></div></button>').join('')+'</div>':stats.series?empty('該当するシリーズがありません','検索条件を変えて、お探しください。',true):empty('シリーズはまだありません。','「シリーズ名」と「巻数」をもつ本が、<br>ここに巻数順でまとまります。');
 }else{
  html=books.length?'<div class="journal-list">'+books.map(b=>'<button class="journal-card" data-book="'+escape(b.id)+'"><div class="journal-date">'+(b.finished?'READ ON '+escape(b.finished.replaceAll('-','.')):'READING NOTE')+'</div><h3>'+escape(b.title)+'</h3><div class="author">'+escape(b.author)+'</div>'+badge(b)+bookTags(b)+'<p>'+escape(b.notes.length>200?b.notes.slice(0,200)+'…':b.notes)+'</p>'+stars(b)+'</button>').join('')+'</div>':query||status!=='all'?empty('該当するノートがありません','検索条件を変えて、お探しください。',true):empty('ノートはまだありません。','感想・メモのある本が、ここに並びます。');
 }
 $('#content').innerHTML=html;$('#pagination').innerHTML=pager(pagination,view==='series'?'シリーズ':view==='journal'?'件':'冊');
}
async function load({scroll=false}={}){
 const seq=++requestSeq;loadController?.abort();loadController=new AbortController();loading=true;loadError='';render();
 const params=new URLSearchParams({view,status,q:query,sort,page:String(page),pageSize:'24'});
 if(view==='shelf'&&shelfSeries.value)params.set('seriesFilter',shelfSeries.value);
 if(view==='series'&&seriesCategory.value)params.set('category',seriesCategory.value);
 try{const result=await api('/api/books?'+params,{signal:loadController.signal});if(seq!==requestSeq)return;books=result.books;seriesData=result.series;stats=result.stats;pagination=result;page=result.page;}
 catch(e){if(seq!==requestSeq)return;loadError=e.name==='AbortError'?'読み込みを中断しました。':e.message;}
 finally{if(seq===requestSeq){loading=false;render();if(scroll)$('#section-title').scrollIntoView({block:'start',behavior:'smooth'});}}
}
function formatDate(d){return d?escape(d.replaceAll('-','.')):'—';}
function bookDetail(book){
 const rows=[['著者',escape(book.author||'著者未登録')],['種別',categoryLabels[book.category]||'未設定'],['媒体',mediumLabels[book.medium]||'未設定'],['シリーズ',seriesCaption(book)||'—'],['読書状況',labels[book.status]||'—'],['評価',book.rating?'★'.repeat(book.rating)+'☆'.repeat(5-book.rating):'未評価'],['読み始めた日',formatDate(book.started)],['読了日',formatDate(book.finished)]];
 return '<div class="book-detail-top">'+cover(book)+'<dl class="book-detail-list">'+rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl></div><section class="book-notes"><h3>感想・メモ</h3>'+(book.notes?'<p>'+escape(book.notes).replace(/\n/g,'<br>')+'</p>':'<p class="book-notes-empty">感想・メモはありません。</p>')+'</section>';
}
function renderBook(state,book){
 const title=book?escape(book.title):'読書記録';
 const body=state==='loading'?'<div class="loading-state" role="status">読み込んでいます…</div>':state==='error'?'<p role="alert">'+escape(book)+'</p>':bookDetail(book);
 $('#book-dialog').innerHTML='<div class="dialog-head"><div><div class="eyebrow">YOUR READING RECORD</div><h2 id="dialog-title">'+title+'</h2></div><button class="icon-btn" data-close="book-dialog" aria-label="閉じる">'+icon('x')+'</button></div><div class="book-detail-body">'+body+'</div><div class="dialog-foot"><div class="foot-right"><button type="button" class="secondary" data-close="book-dialog">閉じる</button></div></div>';
}
async function openBook(id){
 if(loading)return;
 bookReturnFocus=document.activeElement;const seq=++bookSeq;
 if($('#detail-dialog').open){detailSeq++;$('#detail-dialog').close();}
 renderBook('loading');if(!$('#book-dialog').open)$('#book-dialog').showModal();
 try{const {book}=await api('/api/books/'+encodeURIComponent(id));if(seq!==bookSeq||!$('#book-dialog').open)return;renderBook('ready',book);}
 catch(e){if(seq!==bookSeq||!$('#book-dialog').open)return;renderBook('error',e.message);}
}
function renderDetail(){
 const data=detailData;
 $('#detail-dialog').innerHTML='<div class="dialog-head"><div><div class="eyebrow">SERIES COLLECTION</div><h2>'+escape(detailSeries)+'</h2></div><button class="icon-btn" data-close="detail-dialog" aria-label="閉じる">'+icon('x')+'</button></div><div class="series-detail-body">'+(detailLoading?'<div class="loading-state" role="status">読み込んでいます…</div>':data?'<p>登録 '+data.total.toLocaleString()+' 冊 · '+data.done.toLocaleString()+' 冊 読了<br>巻数順に並んでいます。本を選ぶと詳細を表示します。</p><div class="volume-list">'+data.books.map(b=>'<button class="volume-row" data-book="'+escape(b.id)+'"><span class="volume-number">'+b.volume+'<small>巻</small></span><span class="volume-title">'+escape(b.title)+bookTags(b)+'</span>'+badge(b)+icon('arrow')+'</button>').join('')+'</div>'+pager(data,'冊',true):'<p role="alert">シリーズを読み込めませんでした。</p><button class="secondary" id="retry-detail">もう一度読み込む</button>')+'</div>';
}
async function openSeries(name,detailPage=1){
 detailSeries=name;detailLoading=true;detailData=null;const seq=++detailSeq;renderDetail();if(!$('#detail-dialog').open)$('#detail-dialog').showModal();
 try{const data=await api('/api/books/series-detail?'+new URLSearchParams({name,page:String(detailPage),pageSize:'24'}));if(seq!==detailSeq||!$('#detail-dialog').open)return;detailData=data;}
 catch(e){if(seq!==detailSeq)return;notify(e.message);}
 finally{if(seq===detailSeq&&$('#detail-dialog').open){detailLoading=false;renderDetail();}}
}
async function exportBooks(){
 if(exporting||!stats.total)return;
 exporting=true;render();notify('全登録データを書き出しています…');
 try{const all=[];let cursor='';do{const result=await api('/api/books/export?'+new URLSearchParams({cursor}));all.push(...result.books);cursor=result.nextCursor;}while(cursor);
 const blob=new Blob([JSON.stringify({app:'栞',exported:new Date().toISOString(),books:all},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='shiori-books-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);notify(all.length.toLocaleString()+' 冊の読書記録を書き出しました');
 }catch(e){notify(e.message);}finally{exporting=false;render();}
}
$('#book-dialog').addEventListener('close',()=>{bookSeq++;if(bookReturnFocus?.isConnected)bookReturnFocus.focus();});
$('#detail-dialog').addEventListener('close',()=>{detailSeq++;});
document.addEventListener('click',e=>{
 const nav=e.target.closest('[data-view]');if(nav){clearTimeout(searchTimer);view=nav.dataset.view;page=1;load();return;}
 const filter=e.target.closest('[data-status]');if(filter){clearTimeout(searchTimer);status=filter.dataset.status;page=1;load();return;}
 const p=e.target.closest('[data-page]');if(p&&!loading){page=Number(p.dataset.page);load({scroll:true});return;}
 const dp=e.target.closest('[data-detail-page]');if(dp&&!detailLoading){openSeries(detailSeries,Number(dp.dataset.detailPage));return;}
 const book=e.target.closest('[data-book]');if(book){openBook(book.dataset.book);return;}
 const series=e.target.closest('[data-series]');if(series){openSeries(series.dataset.series);return;}
 const close=e.target.closest('[data-close]');if(close){$('#'+close.dataset.close).close();return;}
 
 if(e.target.closest('#retry')){load();return;}
 if(e.target.closest('#retry-detail')){openSeries(detailSeries);return;}
 if(e.target.closest('#clear-filter')){
  if(view==='shelf')shelfSeries.value='';
  if(view==='series')seriesCategory.value='';
  status='all';$('#search').value='';runSearch();return;
 }
 if(e.target.closest('#export'))exportBooks();
});
function runSearch(){clearTimeout(searchTimer);query=$('#search').value.trim();page=1;load();}
$('#search').addEventListener('input',()=>{clearTimeout(searchTimer);query=$('#search').value.trim();requestSeq++;loadController?.abort();loading=true;loadError='';renderContent();searchTimer=setTimeout(runSearch,300);});
$('#search').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();runSearch();}});
shelfSeries.addEventListener('change',runSearch);
seriesCategory.addEventListener('change',runSearch);
$('#sort').addEventListener('change',e=>{sort=e.target.value;runSearch();});
render();load();
