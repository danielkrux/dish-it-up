let madeOn='', rating=0, portions=1;
const selectedItems=new Set();
const dateInput=()=>[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
icons.ellipsis=[5,12,19].map(cx=>['circle',{cx,cy:12,r:1,fill:'currentColor'}]);

function detailHeader(){
  const saved=favourites.has(current);
  return `<div class="row detail-head">${round('back','Back','arrow-left')}${button('heart:'+current,'Favourite',icon('heart'),'round '+(saved?'selected':''),saved)}${round('recipe:actions','Recipe options','ellipsis')}</div>`;
}

function detailActions(recipe){
  const scheduled=days.map((day,index)=>todayKey+index).filter(key=>entries(key).includes(current));
  const visibleDay=scheduled.includes(chosenDay)?chosenDay:scheduled[0];
  const planned=scheduled.length?button('recipe:view:'+visibleDay,'View meal plan',icon('check',16)+'Planned for '+dayLabel(visibleDay)+(scheduled.length>1?` +${scheduled.length-1}`:'')+icon('chevron-right',16),'hint link'):'';
  const logged=recipe.madeOn?`<div class="hint">Last made ${new Date(recipe.madeOn+'T12:00').toLocaleDateString('en-GB')}${recipe.rating?` · ${recipe.rating}/5 ★`:''}</div>`:'';
  return `<div class="row detail-actions">${button('recipe:dates','Add to meal plan',icon('calendar-days')+'Plan','wide')}${button('shop','Add to groceries',icon('shopping-basket')+'Add to groceries','wide')}</div>${planned}${logged}`;
}

function groceryItem(item){
  return item.replace(/^\d+(?:[.,]\d+)?/,amount=>String(Math.round(Number(amount.replace(',','.'))*portions*100)/100));
}

function detailSheet(){
  const recipe=recipes[current];
  const panel=(title,content)=>`<div class="shade"><div class="sheet action-sheet" role="dialog" aria-label="${title}"><div class="row"><h2>${title}</h2>${round('dismiss','Close','x')}</div>${content}</div></div>`;
  const option=(action,label,symbol,style='')=>button('recipe:'+action,label,icon(symbol)+label,'line '+style);
  if(sheet==='actions'){
    const source=recipe.sourceUrl?`<a class="line" href="${escapeText(recipe.sourceUrl)}" target="_blank" rel="noopener noreferrer">${icon('arrow-right')}Visit website</a>`:'';
    return `<div class="shade menu-backdrop"><div role="dialog" aria-label="Recipe options" class="recipe-menu">
      ${option('edit','Edit','pencil')}${source}${option('groceries','Add to groceries','shopping-basket')}${option('log','Log recipe','circle-check')}
      ${option('dates','Add to meal plan','calendar-days')}${option('delete','Delete','trash-2','danger')}
    </div></div>`;
  }
  if(sheet==='dates') return panel('Add to meal plan',days.map((day,index)=>{
    const key=todayKey+index;
    const label=['Today','Tomorrow'][index]||planDate(key).toLocaleDateString('en-GB',{weekday:'long'});
    const date=planDate(key).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
    const planned=entries(key).includes(current);
    return button(`recipe:${planned?'view':'schedule'}:${key}`,`${label}, ${date}${planned?', view planned meal':''}`,`${label}<small>${date}</small>${planned?icon('circle-check'):icon('plus',18)}`,'line date-option'+(planned?' link':''));
  }).join(''));
  if(sheet==='delete') return panel('Delete recipe?',`<p>Remove <b>${escapeText(recipe.name)}</b> from your cookbook and meal plan? This cannot be undone.</p>${button('recipe:confirm','Delete recipe','Delete recipe','wide destructive')}${button('dismiss','Cancel','Cancel','wide')}`);
  if(sheet==='log') return panel('Log recipe',`<form data-form="log"><label>Last made on<input class="field" name="madeOn" type="date" max="${dateInput()}" value="${madeOn}" required></label><p>Rating · optional</p><div class="stars">${[1,2,3,4,5].map(score=>button('recipe:rate:'+score,score+' stars',score<=rating?'★':'☆','',score===rating)).join('')}</div><button class="wide primary">Save</button></form>`);
  const items=recipe.items.map((item,index)=>button('recipe:item:'+index,item,icon(selectedItems.has(index)?'circle-check':'plus')+escapeText(groceryItem(item)),'line',selectedItems.has(index))).join('');
  return panel('Add to groceries',`<div class="row portions">${button('recipe:less','Fewer servings','−','round')}<b>${recipe.servings*portions} servings</b>${round('recipe:more','More servings','plus')}</div><div class="grocery-options">${items}</div><button class="wide primary" data-action="recipe:saveItems" ${selectedItems.size?'':'disabled'}>Add selected (${selectedItems.size})</button>`);
}

function removeRecipe(){
  const remap=values=>values.filter(value=>value!==current).map(value=>Number.isInteger(value)&&value>current?value-1:value);
  const saved=remap([...favourites]);
  favourites.clear();saved.forEach(index=>favourites.add(index));
  cooked.splice(0,cooked.length,...remap(cooked));
  for(const key of Object.keys(plan)) plan[key]=remap(plan[key]);
  recipes.splice(current,1);current=null;sheet='';
}

function recipeAction(action){
  const [,kind,value]=action.split(':');
  const key=Number(value), recipe=recipes[current];
  const scroll=Math.max(0,...Array.from(main.querySelectorAll('.grocery-options'),list=>list.scrollTop));
  switch(kind){
    case 'actions':case 'dates':case 'delete':sheet=kind;break;
    case 'schedule':
      (plan[key]??=[]).push(current);chosenDay=key;week=Math.floor(key/7);sheet='';break;
    case 'view':chosenDay=key;week=Math.floor(key/7);view='Day';tab=2;current=null;sheet='';break;
    case 'edit':
      draft={description:'',...structuredClone(recipe),categories:[...(recipe.categories||[recipe.category].filter(Boolean))]};
      sheet='editor';break;
    case 'confirm':removeRecipe();break;
    case 'log':madeOn=recipe.madeOn||dateInput();rating=recipe.rating||0;sheet='log';break;
    case 'rate':rating=rating===key?0:key;break;
    case 'saveLog':
      Object.assign(recipe,{madeOn,rating});
      if(!cooked.includes(current)) cooked.unshift(current);
      cooked.sort((first,second)=>(recipes[second].madeOn||'').localeCompare(recipes[first].madeOn||''));
      sheet='';break;
    case 'groceries':
      selectedItems.clear();recipe.items.forEach((item,index)=>selectedItems.add(index));
      portions=1;sheet='groceries';break;
    case 'more':portions+=0.5;break;
    case 'less':portions=Math.max(0.5,portions-0.5);break;
    case 'item':if(selectedItems.has(key)) selectedItems.delete(key);else selectedItems.add(key);break;
    case 'saveItems':shop(recipe.items.filter((item,index)=>selectedItems.has(index)).map(groceryItem));sheet='';break;
  }
  render(current!==null);
  main.querySelectorAll('.grocery-options').forEach(list=>list.scrollTop=scroll);
}
