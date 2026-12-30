import {features,carePlans} from '../features.js';
const ids=['single','standard','professional','premium','luxury','store','advanced-store','commerce','bespoke-commerce','booking-site','custom-booking','admin-site','management','interactive','calculator','portal','dashboard','event','app','membership','saas','software'];
export const plans=ids.map(id=>{const [,name,cents,scope]=features.find(f=>f[0]===id);return {id,name,cents,scope}});
export {carePlans};
export const usd=c=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:c%100?2:0}).format(c/100);
