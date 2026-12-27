let showAll=false, view='Week', editingMeal=-1, mealNote='', planMode='';

function cooking(recipe){
  const instruction=recipe.steps[step];
  const items=recipe.items.map((item,index)=>({
    id:String(index),name:item.replace(/^[\d.,½¼¾/]+\s*(?:(?:kg|g|ml|l|el|tl|tbsp|tsp|cups?)\s+)?/i,'')
  }));
  const match=cookMatcher.matchStepIngredientsDeterministic(instruction,items);
  const text=cookMatcher.splitInstructionByPhrases(instruction,match.phrases).map(segment=>{
    const words=escapeText(segment.text);
    return segment.highlighted?`<mark>${words}</mark>`:words;
  }).join('');
  const active=match.ingredientIds.map(Number);
  const others=recipe.items.map((item,index)=>index).filter(index=>!active.includes(index));
  const row=index=>{
    const done=checked.has(index);
    return button('check:'+index,recipe.items[index],`<span>${done?icon('check',16):''}</span>${escapeText(recipe.items[index])}`,'ingredient'+(done?' done':''),done);
  };
  const expanded=showAll||!active.length;
  return `<div class="cooking">
    <div class="row">${round('stop','Exit cooking','x')}<b>Step ${step+1} of ${recipe.steps.length}</b></div>
    <div class="progress"><i style="width:${100*(step+1)/recipe.steps.length}%"></i></div>
    <p class="step" aria-live="polite">${text}</p>
    ${active.length?`<div class="needed"><h2>This step</h2>${active.map(row).join('')}</div>`:''}
    ${active.length&&others.length?button('kitchen:expand','All ingredients',`All ingredients (${recipe.items.length})${icon('chevron-right',18)}`,'expand',expanded):''}
    ${!active.length?'<h2>All ingredients</h2>':''}
    ${expanded?others.map(row).join(''):''}
  </div>`;
}

const today=new Date();
const todayKey=(today.getDay()+6)%7;
const planDate=key=>new Date(today.getFullYear(),today.getMonth(),today.getDate()-todayKey+key);
const dayLabel=key=>planDate(key).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'short'});
const entries=key=>plan[key]||[];
const weekKeys=()=>days.map((day,index)=>week*7+index);
const weekRecipes=()=>weekKeys().flatMap(entries).filter(Number.isInteger);

function planner(){
  const keys=weekKeys();
  const shortDate=key=>planDate(key).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  const controls=['Week','Day'].map(label=>button('kitchen:'+label,label,label,'',view===label)).join('');
  const count=weekRecipes().length;
  return `<div class="planner">
    <div class="row"><h1>Meal plan</h1><div class="views">${controls}</div></div>
    <div class="row week">${round('prevWeek','Previous week','chevron-left')}<b>${shortDate(keys[0])} – ${shortDate(keys[6])}</b>${round('nextWeek','Next week','chevron-right')}</div>
    ${view==='Week'?keys.map(agendaRow).join(''):focusDay(keys)}
    ${count?button('weekly','Create grocery list',icon('shopping-basket')+`Shop this week · ${count} recipe${count===1?'':'s'}`,'wide primary'):'<p class="hint">Plan a recipe to build this week’s grocery list.</p>'}
  </div>`;
}

function agendaRow(key,index){
  const meals=entries(key);
  const date=`<span class="date-block ${key===todayKey?'today':''}">${days[index]}<b>${planDate(key).getDate()}</b></span>`;
  const summary=meals.map((meal,position)=>{
    const recipe=recipes[meal];
    const note=typeof meal==='string';
    const label=note?meal:recipe.name;
    return button(`kitchen:entry:${key}:${position}`,`${days[index]}: ${label}`,
      `${note?icon('notebook-pen',18):image(meal)}<span>${escapeText(label)}</span>`,note?'meal memo':'meal');
  }).join('');
  return `<div class="agenda-row">${date}<div>${summary||button('kitchen:add:'+key,'Add meal for '+days[index],icon('plus',17)+'Plan a meal','empty-slot')}</div>${meals.length?round('kitchen:day:'+key,'View '+days[index],'chevron-right','drill'):''}</div>`;
}

function focusDay(keys){
  const strip=keys.map((key,index)=>button('kitchen:day:'+key,dayLabel(key),`${days[index]}<b>${planDate(key).getDate()}</b><i class="${entries(key).length?'filled':''}"></i>`,'',chosenDay===key)).join('');
  const cards=entries(chosenDay).map((meal,index)=>{
    const action=`kitchen:entry:${chosenDay}:${index}`;
    if(typeof meal==='string') return button(action,'Edit note',icon('notebook-pen')+escapeText(meal),'wide memo');
    const recipe=recipes[meal];
    return `<article class="focus-meal">${button('open:'+meal,recipe.name,image(meal)+`<h2>${escapeText(recipe.name)}</h2>${meta(recipe)}`,'card')}${round(action,'Change meal','pencil')}</article>`;
  }).join('');
  return `<div class="day-strip">${strip}</div><h2>${dayLabel(chosenDay)}</h2>
    ${cards||`<div class="free-day">${icon('utensils',32)}<h3>What’s for dinner?</h3><p>Choose a recipe or leave a note.</p></div>`}
    ${button('kitchen:add:'+chosenDay,'Add meal or note',icon('plus',18)+'Add meal or note','wide add-meal')}`;
}

function pickerResults(){
  const indices=matchingRecipes(pickerSearch);
  if(!indices.length) return `<p>No recipes match. Try another ingredient.</p>${button('reset','Reset filters','Reset filters','wide')}`;
  return indices.map(index=>{
    const recipe=recipes[index];
    return button('kitchen:pick:'+index,recipe.name,image(index,'thumb')+`<span>${escapeText(recipe.name)}<small>${recipe.time} min</small></span>`,'line');
  }).join('');
}
function planSheet(){
  const meal=entries(chosenDay)[editingMeal];
  const title=dayLabel(chosenDay);
  const options=planMode==='Recipe'?`${recipeControls(pickerSearch)}<div class="picker-results">${pickerResults()}</div>`:'';
  let body;
  if(planMode==='manage'){
    body=`<h3>${escapeText(recipes[meal].name)}</h3>${button('kitchen:open','Open recipe',icon('book-open')+'Open recipe','wide primary')}${button('kitchen:replace','Replace recipe','Replace recipe','wide')}`;
  }else{
    body=`<div class="views">${['Recipe','Note'].map(mode=>button('kitchen:'+mode,mode,mode,'',mode===planMode)).join('')}</div>`;
    body+=planMode==='Note'?`<form data-form="mealNote"><input name="mealNote" class="field" placeholder="Dinner out, leftovers…" aria-label="Meal note" maxlength="100" required pattern=".*\\S.*" value="${escapeText(mealNote)}"><button class="wide primary">Save note</button></form>`:options;
  }
  if(editingMeal!==-1) body+=button('kitchen:remove','Remove from plan','Remove from plan','wide danger');
  return `<div class="shade"><div class="sheet meal-picker" role="dialog" aria-label="${title}"><div class="row"><h2>${title}</h2>${round('dismiss','Close','x')}</div>${body}</div></div>`;
}

function savePlanEntry(meal){
  if(meal==='') return;
  const meals=plan[chosenDay]??=[];
  if(editingMeal===-1) meals.push(meal);
  else meals[editingMeal]=meal;
  sheet='';render(true);
}

function kitchenAction(action){
  const [,kind,value,position]=action.split(':');
  const key=Number(value);
  switch(kind){
    case 'expand':showAll=!showAll;break;
    case 'Week':case 'Day':view=kind;break;
    case 'day':chosenDay=key;view='Day';break;
    case 'entry':case 'add':{
      pickerSearch=newSearch();
      chosenDay=key;editingMeal=kind==='add'?-1:Number(position);
      const meal=entries(key)[editingMeal];
      mealNote=typeof meal==='string'?meal:'';
      planMode=mealNote?'Note':meal==null?'Recipe':'manage';
      sheet='plan';break;
    }
    case 'open':current=plan[chosenDay][editingMeal];checked.clear();sheet='';break;
    case 'replace':planMode='Recipe';break;
    case 'Recipe':case 'Note':planMode=kind;break;
    case 'pick':return savePlanEntry(key);
    case 'remove':plan[chosenDay].splice(editingMeal,1);sheet='';break;
  }
  render(!['Week','Day','day','open'].includes(kind));
}
