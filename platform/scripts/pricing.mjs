import {developmentPlans} from '../operations.js';
import {carePlans} from '../features.js';
export const plans=developmentPlans.map(p=>({...p,cents:p.standard,scope:'Final deliverables and pricing are confirmed in a personalized quote.'}));
export {carePlans};
export const usd=c=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:c%100?2:0}).format(c/100);
