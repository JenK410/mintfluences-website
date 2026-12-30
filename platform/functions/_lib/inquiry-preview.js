export function inquiryPreview(lead){
 const line=(label,v)=>label+': '+(Array.isArray(v)?v.join(', '):String(v||'Not provided').trim()||'Not provided');
 const url='https://www.mintfluences.com/owner/#inquiry-'+encodeURIComponent(lead.id);
 return ['New Mintfluences inquiry','',line('Business',lead.business),line('Contact',lead.name),line('Email',lead.email),line('Phone',lead.phone),line('Industry',lead.industry),line('Website',lead.website),line('Project type',lead.projects),line('Budget',lead.budget),line('Launch timeline',lead.launch), '',line('Requested features',lead.features),line('Goals',lead.objectives),line('Additional details',lead.details),'','Open this inquiry in your owner dashboard:',url].join('\n');
}
