const categories = ['Dinner','Baking','Breakfast','Dessert','Sides'];
const exampleUrl = 'https://www.eefkooktzo.nl/makkelijke-moussaka/';
let draft, address, importError;

function startDraft(){
  address=importError='';
  draft={name:'',description:'',time:20,servings:2,categories:[],items:[''],steps:['']};
}

function exampleRecipe(){
  return {
    name:'Makkelijke Moussaka',photo:'moussaka',sourceUrl:exampleUrl,time:60,servings:4,
    description:'Griekse ovenschotel met laagjes aubergine, aardappel en kruidig gehakt.',
    categories:importTags.slice(),
    items:['500 g aardappelschijfjes','500 g mager rundergehakt','500 ml passata','300 ml melk','30 g roomboter','30 g bloem','2 aubergines','2 eieren','2 tenen knoflook','1 ui','1 laurierblaadje','Oregano, piment en kaneel','Olijfolie, nootmuskaat, peper en zout'],
    steps:['Verwarm de oven voor op 185 °C. Snipper de ui en hak de knoflook.','Fruit de ui en knoflook. Bak het gehakt rul met de kruiden. Voeg passata en laurier toe en laat twintig minuten sudderen.','Bak de aubergine in plakken en kook de aardappelschijfjes voor.','Maak een saus van boter, bloem en melk. Laat iets afkoelen en klop de eieren erdoor.','Bouw laagjes aardappel, aubergine en gehakt op in een ovenschaal. Verdeel de saus erover en bak tot goudbruin en gaar.']
  };
}

function recipeSheet(){
  const close=round('dismiss','Close','x');
  if(sheet==='add') return `<div class="shade"><div class="sheet recipe-sheet" role="dialog" aria-label="Add a recipe">
    <div class="row"><h2>Add a recipe</h2>${close}</div>
    <form data-form="import" novalidate>
      <label>From a website<input class="field" type="url" name="address" placeholder="https://…" value="${escapeText(address)}" autocapitalize="off" spellcheck="false"></label>
      ${importError?`<p role="alert">${importError}</p>`:''}
      <div class="row hint">Offline demo ${button('draft:example','Use example link','Use example link','link')}</div>
      <button class="wide primary">${icon('sparkles')} Import recipe</button>
    </form>
    <div class="divider">or</div>
    ${button('draft:manual','Custom recipe',`${icon('notebook-pen',24)}<span>Custom recipe<small>Write it from scratch</small></span>${icon('chevron-right')}`,'wide manual')}
  </div></div>`;

  const reviewing=sheet==='review';
  const title=reviewing?'Review import':current!==null||draft.photo?'Edit recipe':'Custom recipe';
  const tags=[...new Set([...categories,...draft.categories])];
  const chips=tags.map((tag,index)=>{
    const selected=draft.categories.includes(tag);
    return button(`draft:tag:${index}`,tag,(selected?icon('check',15):'')+escapeText(tag),selected?'selected':'',selected);
  }).join('');
  const input=(label,key,type='text')=>`<label>${label}<input class="field" name="${key}" type="${type}" value="${escapeText(draft[key])}" required ${type==='number'?'min="1" max="999"':'maxlength="120" pattern=".*\\S.*" placeholder="Give your dish a name"'}></label>`;
  const details=reviewing?`<h2>${escapeText(draft.name)}</h2>${meta(draft)}<p>${escapeText(draft.description)}</p>${button('draft:edit','Edit recipe',icon('notebook-pen',17)+'Edit recipe','link')}`:
    `${input('Recipe name','name')}<label>Description <small>Optional</small><textarea class="field" name="description" placeholder="What makes it special?">${escapeText(draft.description)}</textarea></label>
    <div class="row">${input('Time (min)','time','number')}${input('Servings','servings','number')}</div>`;
  const rows=(key,label)=>draft[key].map((text,index)=>{
    if(reviewing) return `<li>${escapeText(text)}</li>`;
    const name=`${key}-${index}`;
    const field=key==='steps'?`<textarea name="${name}" aria-label="${label} ${index+1}" required class="field" placeholder="Describe this step">${escapeText(text)}</textarea>`:
      `<input name="${name}" aria-label="${label} ${index+1}" required class="field" placeholder="e.g. 250 g ricotta" value="${escapeText(text)}">`;
    return `<div class="row entry"><b>${index+1}</b>${field}${draft[key].length>1?round(`draft:remove:${key}:${index}`,`Remove ${label} ${index+1}`,'x'):''}</div>`;
  }).join('');
  const group=(key,title,label)=>`<h3>${title}</h3>`+(reviewing?`<ol>${rows(key,label)}</ol>`:rows(key,label)+button(`draft:append:${key}`,`Add ${label}`,icon('plus',17)+`Add ${label}`,'link'));
  return `<div class="shade"><form class="sheet recipe-sheet editor" role="dialog" aria-label="${title}" data-form="editor">
    <div class="row editor-head">${round('draft:back','Back','arrow-left')}<h2>${title}</h2>${close}</div>
    <div class="editor-body">
      ${draft.photo?`<img class="detail" src="assets/${draft.photo}.jpg" alt="">`:''}${draft.sourceUrl?`<div class="hint">${icon('sparkles',16)} Example from eefkooktzo.nl</div>`:''}
      ${details}<h3>${reviewing?'Suggested categories':'Categories'}</h3><div class="chips">${chips}${button('settings:new','New category',icon('plus',16)+'New category','new-tag')}</div>
      ${group('items','Ingredients','ingredient')}${group('steps','Instructions','instruction')}
    </div>
    <footer><button class="wide primary">${icon('check')}${reviewing?'Add recipe':'Save recipe'}</button></footer>
  </form></div>`;
}

function updateDraft(field){
  field.setCustomValidity('');
  const [key,index]=field.name.split('-');
  if(key==='address') address=field.value;
  else if(index!==undefined) draft[key][index]=field.value;
  else draft[key]=field.value;
}

function draftAction([action,key,index],phone){
  let focusName;
  if(action==='example'){
    address=exampleUrl;importError='';
  }else if(action==='manual'){
    if(draft.photo) draft={name:'',description:'',time:20,servings:2,categories:[],items:[''],steps:['']};
    sheet='editor';
  }else if(action==='back'){
    sheet=current!==null?'actions':sheet==='editor'&&draft.photo?'review':'add';
  }else if(action==='edit') sheet='editor';
  else if(action==='append'){
    focusName=`${key}-${draft[key].length}`;
    draft[key].push('');
  }else if(action==='remove') draft[key].splice(Number(index),1);
  else if(action==='tag'){
    const tag=[...new Set([...categories,...draft.categories])][key];
    if(draft.categories.includes(tag)) draft.categories=draft.categories.filter(item=>item!==tag);
    else draft.categories.push(tag);
  }
  const side=phone.classList.contains('dark')?'.dark':'.light';
  render(!['manual','back','edit'].includes(action));
  if(focusName) main.querySelector(`${side} [name="${focusName}"]`).focus();
}

function submitDraft(form){
  if(sheet==='add'){
    try{
      const url=new URL(address);
      if(!['http:','https:'].includes(url.protocol)) throw new Error();
      if(!['www.eefkooktzo.nl','eefkooktzo.nl'].includes(url.hostname)||url.pathname.replace(/\/$/,'')!=='/makkelijke-moussaka'){
        importError='This offline demo only imports the example link. Try it below or write a custom recipe.';
      }else{
        draft=exampleRecipe();sheet='review';importError='';
      }
    }catch{importError='Enter a full website address starting with https:// or http://.'}
    render();return;
  }
  for(const field of form.querySelectorAll('[required]')){
    if(!field.value.trim()){
      field.setCustomValidity('Enter a value or remove this row.');field.reportValidity();return;
    }
  }
  if(current===null){reset();current=recipes.length}
  recipes[current]={...draft,name:draft.name.trim(),time:Number(draft.time),servings:Number(draft.servings)};
  checked.clear();sheet='';render();
}
