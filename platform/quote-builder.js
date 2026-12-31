import {developmentPlans,installments} from './operations.js';
import {calculateEstimate,money} from './quote-calculator.js';
export function mountQuoteBuilder(form){
 const field=form.elements.items;field.hidden=true;
 const box=document.createElement('section');field.parentElement.replaceWith(box);box.append(field);
 const rows=document.createElement('div'),summary=document.createElement('p'),add=document.createElement('button');summary.setAttribute('role','status');add.type='button';add.textContent='Add line item';box.append(rows,add,summary);
 function values(){return [...rows.children].map(r=>({name:r.querySelector('[data-name]').value,cents:Math.round(Number(r.querySelector('[data-price]').value)*100),quantity:Number(r.querySelector('[data-qty]').value),expense:r.querySelector('[data-expense]').checked}))}
 function update(){try{const items=values();field.value=JSON.stringify(items);const p=developmentPlans.find(x=>x.id===form.elements.packageId.value);const total=calculateEstimate(p?.standard||0,items).total;summary.textContent='Standard starting estimate '+money(total)+' · '+form.elements.schedule.value.split(',').map(Number).map((v,i)=>v+'%').join(' / ')+' · First payment '+money(installments(total,0,form.elements.schedule.value.split(',').map(Number))[0])+' (server applies approved eligibility).'}catch{summary.textContent='Complete the line items to calculate.'}}
 add.onclick=()=>{const r=document.createElement('fieldset');r.innerHTML='<legend>Additional item</legend><label>Description<input data-name required maxlength="160"></label><label>Unit price USD<input data-price type="number" min="0" step=".01" required></label><label>Quantity<input data-qty type="number" min="1" max="100" value="1" required></label><label><input data-expense type="checkbox"> Third-party expense</label><button type="button">Remove</button>';r.querySelector('button').onclick=()=>{r.remove();update()};rows.append(r);update()};
 form.addEventListener('input',update);form.addEventListener('change',update);update();
 return {reset(items=[]){rows.replaceChildren();for(const i of items){add.click();const r=rows.lastElementChild;r.querySelector('[data-name]').value=i.name;r.querySelector('[data-price]').value=i.cents/100;r.querySelector('[data-qty]').value=i.quantity;r.querySelector('[data-expense]').checked=!!i.expense}update()}};
}
