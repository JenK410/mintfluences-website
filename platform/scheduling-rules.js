export function chicagoInstant(date,time){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error('Invalid date or time');
 const target=date+'T'+time,guess=Date.parse(target+'Z');if(!Number.isFinite(guess))throw Error('Invalid date');
 const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const matches=[];
 for(let delta=4*60;delta<=6*60;delta++){const t=guess+delta*60000;if(fmt.format(new Date(t)).replace(' ','T')===target)matches.push(t)}
 if(matches.length!==1)throw Error('Time is ambiguous or unavailable due to daylight saving');
 return matches[0];
}
export function recurringWindows(start,days,weekdays,from,to,excluded=[]){
 if(!Number.isInteger(days)||days<1||days>90||!Array.isArray(weekdays)||weekdays.some(n=>!Number.isInteger(n)||n<0||n>6))throw Error('Invalid schedule');
 const base=Date.parse(start+'T12:00:00Z');if(!Number.isFinite(base))throw Error('Invalid start');
 const result=[];
 for(let i=0;i<days;i++){const day=new Date(base+i*86400000),date=day.toISOString().slice(0,10);if(!weekdays.includes(day.getUTCDay())||excluded.includes(date))continue;
  const a=chicagoInstant(date,from),b=chicagoInstant(date,to);if(b<=a)throw Error('End must follow start');result.push({starts_at:new Date(a).toISOString(),ends_at:new Date(b).toISOString()});
 }return result;
}
