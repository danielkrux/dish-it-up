let profilePage='', promptType='', categoryName='', editingIndex=-1;
let dinnerTag='Dinner', importTags=['Dinner','Breakfast'];

function countRecipes(tag){
  const count=recipes.filter(recipe=>(recipe.categories||[recipe.category]).includes(tag)).length;
  return `${count} recipe${count===1?'':'s'}`;
}

function settingsPage(){
  if(profilePage==='deleted'||profilePage==='signedOut'){
    const removed=profilePage==='deleted';
    const label=removed?'Reset demo':'Sign back in';
    return `<div class="outcome">${icon(removed?'user-round-x':'log-out',44)}<h1>${removed?'Account deleted':'Signed out'}</h1><p>${removed?'This was a preview. Your real account and data are unchanged.':'Your cookbook is still here. Sign back in to continue the demo.'}</p>${button(removed?'settings:reset':'settings:profile',label,label,'wide primary')}</div>`;
  }
  const root=profilePage==='home';
  const header=`<div class="settings-head">${button(root?'settings:profile':'settings:home',root?'Account':'Settings',icon('chevron-left')+(root?'Account':'Settings'),'link')}</div>`;
  if(profilePage==='privacy'||profilePage==='terms'){
    return header+`<div class="reading"><h1>${profilePage==='privacy'?'Privacy Policy':'Terms & Conditions'}</h1>${legalPages[profilePage]}</div>`;
  }
  if(profilePage==='categories'){
    return header+heading('Categories')+`<p>Organize your cookbook. A recipe can belong to more than one category.</p>`+
      (categories.length?categories.map((name,index)=>`<div class="tag-row">${icon('tag')}<div><b>${escapeText(name)}</b><small>${countRecipes(name)}</small></div>${round('settings:rename:'+index,'Rename '+name,'pencil')}${round('settings:remove:'+index,'Delete '+name,'trash-2','danger')}</div>`).join(''):
      `<div class="outcome">${icon('tags',38)}<h2>No categories yet</h2><p>Add a category to group recipes by meal, occasion or cuisine.</p></div>`);
  }
  const row=(action,symbol,label,style='')=>button('settings:'+action,label,`${icon(symbol,21)}<span>${label}</span>${icon('chevron-right',18)}`,'setting '+style);
  return header+heading('Settings')+`<div class="settings-list">
    <h2>Cookbook</h2>${row('categories','tags','Manage categories')}
    <h2>About</h2>${row('privacy','shield-check','Privacy Policy')}${row('terms','file-text','Terms & Conditions')}
    <h2>Account</h2>${row('signout','log-out','Sign out')}${row('delete','user-round-x','Delete account','danger')}
    <p class="hint">Preview only. Your real account won’t change.</p></div>`;
}

function settingsPrompt(){
  const tag=categories[editingIndex];
  const editing=promptType==='rename';
  const form=editing||promptType==='new';
  const titles={new:'New category',rename:'Rename category',remove:'Delete category?',delete:'Delete account?',signout:'Sign out?'};
  const title=titles[promptType];
  const cancel=button('settings:cancel','Cancel','Cancel','wide');
  let content;
  if(form){
    const label=editing?'Save changes':sheet?'Create & select':'Create category';
    content=`<form data-form="category"><label>Category name<input class="field" name="categoryName" value="${escapeText(categoryName)}" maxlength="36" placeholder="e.g. Weeknight meals" autocomplete="off"></label><div role="alert" class="prompt-error"></div><button class="wide primary">${label}</button></form>`;
  }else{
    const signout=promptType==='signout';
    const message=promptType==='remove'?`Remove <b>${escapeText(tag)}</b> from your cookbook? ${countRecipes(tag)==='0 recipes'?'No recipes use this category.':`It will be removed from ${countRecipes(tag)}. The recipes will stay in your cookbook.`}`:
      signout?'Your recipes and meal plans will be waiting when you sign back in.':'This permanently deletes your account and its data, including recipes, meal plans and groceries. This can’t be undone.';
    const label=signout?'Sign out':promptType==='remove'?'Delete category':'Delete account';
    content=`<p>${message}</p>${promptType==='remove'?'':'<p class="hint">Demo only · No real account changes</p>'}${button('settings:confirm',label,label,'wide '+(signout?'primary':'destructive'))}`;
  }
  return `<div class="shade"><div class="sheet settings-prompt" role="dialog" aria-modal="true" aria-label="${title}"><div class="row"><h2>${title}</h2>${round('settings:cancel','Close','x')}</div>${content}${cancel}</div></div>`;
}

function closePrompt(){
  promptType='';categoryName='';editingIndex=-1;render(true);
}

function changeCategory(next){
  const previous=categories[editingIndex];
  const update=tags=>tags.map(tag=>tag===previous?next:tag).filter(Boolean);
  if(next) categories[editingIndex]=next;
  else categories.splice(editingIndex,1);
  for(const recipe of recipes){
    if(recipe.categories) recipe.categories=update(recipe.categories);
    else if(recipe.category===previous) recipe.category=next;
  }
  importTags=update(importTags);
  if(category===previous) category=next||'All';
  if(dinnerTag===previous){
    dinnerTag=next;
    if(!next&&filter==='Dinner') filter='All';
  }
}

function saveCategory(){
  const name=categoryName.trim().replace(/\s+/g,' ');
  const duplicate=categories.some((tag,index)=>index!==editingIndex&&tag.toLowerCase()===name.toLowerCase());
  const error=!name?'Enter a category name.':duplicate?'That category already exists.':name.toLowerCase()==='all'?'Choose a name other than All.':'';
  if(error){
    main.querySelectorAll('.prompt-error').forEach(node=>node.textContent=error);
    return;
  }
  if(promptType==='rename') changeCategory(name);
  else{
    categories.push(name);
    if(sheet) draft.categories.push(name);
  }
  closePrompt();
}

function settingsAction(action,phone){
  const [,target,index]=action.split(':');
  if(target==='cancel') return closePrompt();
  if(target==='reset') return location.reload();
  if(target==='confirm'){
    if(promptType==='remove'){
      changeCategory(null);
      return closePrompt();
    }
    profilePage=promptType==='delete'?'deleted':'signedOut';
    promptType='';
  }else if(['new','rename','remove','delete','signout'].includes(target)){
    promptType=target;
    editingIndex=index===undefined?-1:Number(index);
    categoryName=target==='rename'?categories[editingIndex]:'';
    const side=phone.classList.contains('dark')?'.dark':'.light';
    render(true);
    const prompt=main.querySelector(`${side} .settings-prompt`);
    (prompt.querySelector('input')||prompt.querySelector('button')).focus({preventScroll:true});
    return;
  }else profilePage=target==='profile'?'':target;
  render();
}
