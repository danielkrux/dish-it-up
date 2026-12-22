const recipes = [
  ['pasta','Citroen-ricotta linguine met prei en dille',20,4,'Dinner','400 g linguine|250 g ricotta|300 g erwten|1 citroen|2 preien|15 g dille','Kook de linguine in gezouten water. Bewaar een kopje kookwater.|Snijd de prei en bak met de erwten tot ze zacht zijn.|Meng ricotta, citroen en kookwater door de pasta. Werk af met dille.'],
  ['bowl','Eenpans Shoarma Bowl',35,4,'Dinner','770 g kippendijfilet|285 g basmatirijst|700 ml kippenbouillon|Shoarmakruiden|2 uien','Kruid de kip en bak rondom bruin.|Voeg ui, rijst en bouillon toe. Laat afgedekt garen tot de kip door en door gaar is.'],
  ['tart','Citroentaart met meringue',45,6,'Baking','125 g bloem|75 g boter|80 g suiker|3 citroenen|3 eieren','Maak het deeg en bak de bodem goudbruin.|Vul met citroencrème en werk af met meringue.'],
  ['risotto','Risotto met chorizo',30,2,'Dinner','160 g risottorijst|80 g chorizo|500 ml bouillon','Bak de chorizo krokant en roer de rijst erdoor.|Voeg de bouillon geleidelijk toe en roer tot de rijst gaar is.'],
  ['cookies','Kruidnoten bakken',65,8,'Baking','250 g bakmeel|125 g bruine suiker|100 g boter|Speculaaskruiden','Meng alle ingrediënten en kneed tot een deeg.|Rol kleine balletjes en bak ze goudbruin.'],
  ['sauce','Kaassaus maken',15,4,'Sides','30 g boter|30 g bloem|300 ml melk|100 g kaas','Smelt de boter en voeg de bloem toe.|Klop de melk erdoor en laat indikken. Roer de kaas erdoor.']
].map(([photo,name,time,servings,category,items,steps])=>({photo,name,time,servings,category,items:items.split('|'),steps:steps.split('|')}));
const tabs = ['Recipes','Groceries','Planner','Account'];
const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const favourites = new Set([1,3]);
const cooked = [0,3];
const groceries = ['250 g ricotta','1 citroen','400 g linguine','15 g dille'];
const bought = new Set([2]);
const checked = new Set();
const plan = {0:[0],2:[1],3:['Dinner out'],4:[3]};
const main = document.querySelector('main');
const modes = document.querySelector('#modes');
const notes = document.querySelector('#notes');
const narrow = matchMedia('(max-width: 819px)');
let theme = narrow.matches ? 'Light' : 'Both';
let tab = 0, current = null, step = null, sheet = '', query = '', filter = 'All', order = 'Default', category = 'All', grid = true, week = 0, chosenDay = todayKey;
const escapeText = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function icon(name,size=20){
  const shapes = icons[name].map(([tag,attributes])=>`<${tag} ${Object.entries(attributes).map(([key,value])=>`${key}="${value}"`).join(' ')}/>`).join('');
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${shapes}</svg>`;
}
const button = (action,label,content,style='',pressed=null)=>`<button type="button" data-action="${action}" aria-label="${escapeText(label)}" class="${style}" ${pressed===null?'':`aria-pressed="${pressed}"`}>${content}</button>`;
const round = (action,label,symbol,style='')=>button(action,label,icon(symbol,22),'round '+style);
const image = (index,style='')=>recipes[index].photo?`<img class="${style}" alt="" src="assets/${recipes[index].photo}.jpg">`:`<span class="placeholder ${style}">${icon('chef-hat',32)}</span>`;
const heart = index=>button(`heart:${index}`,`Favourite ${recipes[index].name}`,icon('heart',19),'heart',favourites.has(index));
const meta = recipe=>`<div class="meta">${icon('clock',15)} ${recipe.time} min <span>·</span> ${icon('users-round',16)} ${recipe.servings} servings</div>`;
const heading = (title,action='')=>`<div class="row"><h1>${title}</h1>${action}</div>`;
function cards(indices,tiles=false){
  return `<div class="${tiles?'grid':'list'}">${indices.map(index=>{
    const recipe = recipes[index];
    return `<article>${button('open:'+index,recipe.name,`${image(index)}<div><h3>${escapeText(recipe.name)}</h3>${tiles?`<div class="meta">${icon('clock',15)} ${recipe.time} min</div>`:meta(recipe)}</div>`,'card')}${heart(index)}</article>`;
  }).join('')}</div>`;
}
const homeSearch=()=>({query,category,filter,order});
const newSearch=()=>({query:'',category:'All',filter:'All',order:'Default'});
let pickerSearch=newSearch();
function matchingRecipes({query,category,filter,order}){
  const indices = recipes.map((recipe,index)=>index).filter(index=>{
    const recipe = recipes[index];
    const tags=recipe.categories || [recipe.category];
    return [recipe.name,...recipe.items].join(' ').toLowerCase().includes(query.trim().toLowerCase()) && (category==='All'||tags.includes(category)) && (filter==='All'||(filter==='Quick'&&recipe.time<=30)||(filter==='Favourites'&&favourites.has(index))||(filter==='Dinner'&&tags.includes(dinnerTag)));
  });
  if(order==='Fastest') indices.sort((first,second)=>recipes[first].time-recipes[second].time);
  if(order==='A–Z') indices.sort((first,second)=>recipes[first].name.localeCompare(recipes[second].name));
  return indices;
}
function results(){
  const indices=matchingRecipes(homeSearch());
  const feature = !query && category==='All' && filter==='All' && order==='Default' && recipes[indices[0]]?.photo;
  if(feature) indices.shift();
  const hero = feature?`<article class="hero"><button data-action="open:0" style="--cover:url(assets/${recipes[0].photo}.jpg)"><span class="pick">${icon('sparkles',16)} Tonight’s pick</span><span class="title">${escapeText(recipes[0].name.replace(' met prei en dille',''))}</span>${meta(recipes[0])}</button>${heart(0)}</article>`:'';
  return `${hero}<div class="row sub"><h2>${feature?'More recipes':`${indices.length} recipe${indices.length===1?'':'s'}`}</h2><div class="switch">${['layout-grid','list'].map((symbol,index)=>button('layout:'+index,index?'List view':'Grid view',icon(symbol,17),grid!==!!index?'active':'',grid!==!!index)).join('')}</div></div>${indices.length?cards(indices,grid):feature?'':`<p>No recipes match. Try another ingredient or reset the filters.</p>${button('reset','Reset filters','Reset filters','wide')}`}`;
}
function recipeControls({query,category,filter,order}){
  return `<div class="row search">${icon('search',21)}<input name="recipeSearch" type="search" placeholder="Search recipes or ingredients" aria-label="Search recipes or ingredients" value="${escapeText(query)}">${button('filters','Sort and filter',icon('sliders-horizontal'),category!=='All'||order!=='Default'?'link':'')}</div>
  <div class="chips">${['All','Quick','Dinner','Favourites'].map((label,index)=>{
    const display=label==='Dinner'?dinnerTag:label;
    return display?button('filter:'+label,display,(index?icon(['','timer','utensils','heart'][index],15):'')+escapeText(display),filter===label?'selected':'',filter===label):'';
  }).join('')}</div>
  ${category!=='All'||order!=='Default'?button('reset','Reset filters',`${escapeText(category)} · ${order} ${icon('x',15)}`,'link'):''}`;
}
function home(){
  return heading('Recipes',round('add','Add recipe','plus','primary'))+recipeControls(homeSearch())+`<div class="results">${results()}</div>`;
}
function checklist(items,set,action){
  return items.map((item,index)=>button(`${action}:${index}`,item,icon(set.has(index)?'circle-check':'shopping-basket')+escapeText(item),'line '+(set.has(index)?'done':''),set.has(index))).join('');
}
function detail(){
  const recipe = recipes[current];
  if(step!==null) return cooking(recipe);
  const ingredients = `<h2>Ingredients</h2><ul class="ingredients">${recipe.items.map(item=>`<li>${escapeText(item)}</li>`).join('')}</ul>`;
  const instructions = `<h2>Instructions</h2><ol class="instructions">${recipe.steps.map(instruction=>`<li>${escapeText(instruction)}</li>`).join('')}</ol>`;
  return `${detailHeader()}${image(current,'detail')}<h1>${escapeText(recipe.name)}</h1>${meta(recipe)}${recipe.description?`<p>${escapeText(recipe.description)}</p>`:''}${recipe.categories?`<p class="hint">${recipe.categories.map(escapeText).join(' · ')}</p>`:''}${detailActions(recipe)}${ingredients}${instructions}`;
}
function shopping(){
  return heading('Groceries')+`<p>${bought.size} of ${groceries.length} collected</p><form class="search row" data-form="item"><input name="item" required maxlength="90" placeholder="Add an item" aria-label="Add an item"> <button aria-label="Add item">${icon('plus')}</button></form>${checklist(groceries,bought,'buy')}`+(bought.size?button('clear','Clear collected','Clear collected','wide'):(!groceries.length?button('tab:2','Plan meals','Build a list from your planner','wide'):''));
}
function account(){
  if(profilePage) return settingsPage();
  return heading('Account',round('settings:home','Settings','settings'))+`<div class="profile-card">${icon('user-round',30)}<div><b>My cookbook</b><small>${recipes.length} recipes · ${categories.length} categories</small></div></div><h2>Favourites</h2>${favourites.size?cards([...favourites],true):'<p>Tap the heart on a recipe to save it here.</p>'}<h2>Last made</h2>${cards(cooked)}`;
}
function overlay(){
  if(current!==null&&sheet!=='editor') return detailSheet();
  if(['add','editor','review'].includes(sheet)) return recipeSheet();
  const select = (label,values,value)=>`<label>${label}<select name="${label}">${values.map(option=>`<option ${value===option?'selected':''}>${escapeText(option)}</option>`).join('')}</select></label>`;
  if(sheet==='plan') return planSheet();
  const search=sheet==='planFilters'?pickerSearch:homeSearch();
  const title = 'Sort & filter', fields = select('Category',['All',...categories],search.category)+select('Sort',['Default','Fastest','A–Z'],search.order);
  return `<div class="shade"><div class="sheet" role="dialog" aria-label="${title}"><div class="row"><h2>${title}</h2>${round('dismiss','Close','x')}</div><form data-form="${sheet}">${fields}<button class="wide primary">Apply</button></form></div></div>`;
}
function render(keep=false){
  const editorTop=keep?main.querySelector('.editor-body')?.scrollTop||0:0;
  const top = keep?main.querySelector('section')?.scrollTop||0:0;
  const themes = narrow.matches?['Light','Dark']:['Light','Dark','Both'];
  if(!themes.includes(theme)) theme='Light';
  modes.innerHTML = themes.map((name,index)=>button('theme:'+name,name,icon(['sun','moon','columns-2'][index],17)+name,'',theme===name)).join('');
  const content = current===null?[home,shopping,planner,account][tab]():detail();
  let bottom = `<nav>${tabs.map((name,index)=>button('tab:'+index,name,icon(['book-open','shopping-basket','calendar-days','user-round'][index],23)+name,index===tab?'current':'',index===tab)).join('')}</nav>`;
  if(current!==null) bottom=`<footer>${step===null?button('cook','Start cooking',icon('play')+'Start cooking','wide primary'):`<div class="row">${step?round('previous','Previous step','arrow-left'):''}${button('next','Advance cooking',step===recipes[current].steps.length-1?'Finish cooking':'Next step '+icon('arrow-right'),'wide primary')}</div>`}</footer>`;
  if(profilePage) bottom=profilePage==='categories'?`<footer>${button('settings:new','Add category',icon('plus')+'Add category','wide primary')}</footer>`:'';
  main.innerHTML=(theme==='Both'?['Light','Dark']:[theme]).map(name=>`<div class="phone ${name.toLowerCase()}" aria-label="${name} preview"><div class="status"><b>9:41</b>${icon('signal',17)}${icon('wifi',16)}${icon('battery-full',21)}</div><section ${sheet?'inert':''}>${content}</section><div ${sheet?'inert':''}>${bottom}</div>${sheet?overlay():''}</div>`).join('');
  if(promptType) main.querySelectorAll('.phone').forEach(phone=>{
    for(const child of phone.children) child.inert=true;
    phone.insertAdjacentHTML('beforeend',settingsPrompt());
  });
  const editors=main.querySelectorAll('.editor-body');
  editors.forEach(editor=>{
    editor.scrollTop=editorTop;
    editor.onscroll=()=>editors.forEach(other=>{if(other.scrollTop!==editor.scrollTop) other.scrollTop=editor.scrollTop});
  });
  const pickers=main.querySelectorAll('.picker-results');
  pickers.forEach(list=>list.onscroll=()=>pickers.forEach(other=>{if(other.scrollTop!==list.scrollTop) other.scrollTop=list.scrollTop}));
  const sections = main.querySelectorAll('section');
  sections.forEach(section=>{
    section.scrollTop=top;
    section.onscroll=()=>sections.forEach(other=>{if(other!==section && other.scrollTop!==section.scrollTop) other.scrollTop=section.scrollTop});
  });
}
function reset(){({query,filter,order,category}=newSearch())}
function dismissSheet(){sheet=sheet==='planFilters'?'plan':''}
function shop(items){
  for(const item of items){
    if(!groceries.includes(item)) groceries.push(item);
    bought.delete(groceries.indexOf(item));
  }
  current=null;tab=1;
}
document.addEventListener('click',event=>{
  const action = event.target.closest('[data-action]')?.dataset.action || (event.target.matches('.shade')?'dismiss':'');
  if(!action) return;
  if(action.startsWith('recipe:')) return recipeAction(action);
  if(action.startsWith('kitchen:')) return kitchenAction(action);
  if(action==='dismiss'&&promptType) return closePrompt();
  if(action.startsWith('settings:')) return settingsAction(action,event.target.closest('.phone'));
  if(action.startsWith('draft:')){
    event.preventDefault();
    return draftAction(action.split(':').slice(1),event.target.closest('.phone'));
  }
  const [kind,value] = action.split(':'), index = Number(value);
  const set = {heart:favourites,check:checked,buy:bought}[kind];
  if(set) set.has(index)?set.delete(index):set.add(index);
  switch(kind){
    case 'theme': theme=value;break;
    case 'tab': tab=index;break;
    case 'layout': grid=!index;break;
    case 'filter':
      if(sheet==='plan') Object.assign(pickerSearch,{filter:value,category:'All'});
      else {filter=value;category='All'}
      break;
    case 'reset': if(sheet==='plan') pickerSearch=newSearch();else reset();break;
    case 'open': current=index;checked.clear();break;
    case 'back': current=null;break;
    case 'cook': step=0;showAll=false;break;
    case 'stop': step=null;break;
    case 'previous': step=step?step-1:null;break;
    case 'next':
      if(++step===recipes[current].steps.length){
        if(cooked.includes(current)) cooked.splice(cooked.indexOf(current),1);
        cooked.unshift(current);step=null;
      }break;
    case 'shop': return recipeAction('recipe:groceries');
    case 'weekly': shop(weekRecipes().flatMap(index=>recipes[index].items));break;
    case 'clear': [...bought].sort((first,second)=>second-first).forEach(item=>groceries.splice(item,1));bought.clear();break;
    case 'nextWeek': week++;chosenDay+=7;break;
    case 'prevWeek': week--;chosenDay-=7;break;
    case 'add': startDraft();sheet='add';break;
    case 'filters': sheet=sheet==='plan'?'planFilters':kind;break;
    case 'dismiss': dismissSheet();break;
  }
  render(sheet==='plan'||!!set||['theme','dismiss','add','filters','plan','choose','remove','clear'].includes(kind));
});
main.addEventListener('input',event=>{
  const field=event.target;
  if(field.name==='madeOn') madeOn=field.value;
  if(field.name==='mealNote') mealNote=field.value;
  if(field.name==='categoryName'){
    categoryName=field.value;
    main.querySelectorAll('.prompt-error').forEach(node=>node.textContent='');
  }
  if(field.name==='recipeSearch'&&sheet==='plan'){
    pickerSearch.query=field.value;
    main.querySelectorAll('.picker-results').forEach(list=>{list.innerHTML=pickerResults();list.scrollTop=0});
  }else if(field.name==='recipeSearch'){
    query=field.value;
    main.querySelectorAll('.results').forEach(node=>node.innerHTML=results());
  }
  if(field.closest('.recipe-sheet')) updateDraft(field);
  main.querySelectorAll('input,select,textarea').forEach(other=>{if(other!==field&&other.name===field.name) other.value=field.value});
});
main.addEventListener('submit',event=>{
  event.preventDefault();
  if(event.target.dataset.form==='log') return recipeAction('recipe:saveLog');
  if(event.target.dataset.form==='category') return saveCategory();
  const data=Object.fromEntries(new FormData(event.target));
  if(event.target.dataset.form==='mealNote') return savePlanEntry(data.mealNote.trim());
  if(event.target.dataset.form==='item'){
    if(data.item.trim()) groceries.unshift(data.item.trim());else return;
    const previous=[...bought];bought.clear();previous.forEach(index=>bought.add(index+1));
  }else if(sheet==='filters'||sheet==='planFilters'){
    const search=sheet==='planFilters'?pickerSearch:homeSearch();
    search.category=data.Category;search.order=data.Sort;if(search.category!=='All')search.filter='All';
    if(sheet==='planFilters'){dismissSheet();return render(true)}
    ({category,order,filter}=search);
  }else return submitDraft(event.target);
  sheet='';render();
});
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||document.querySelector('dialog').open) return;
  if(promptType) return closePrompt();
  if(sheet){dismissSheet();render(true)}
});
notes.innerHTML=icon('notebook-pen',18)+'Design notes';
notes.onclick=()=>document.querySelector('dialog').showModal();
narrow.onchange=()=>render(true);
render();
