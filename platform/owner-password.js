(() => {
 const form=document.querySelector('#login'),status=document.querySelector('#auth-status');
 const p=new URLSearchParams(location.hash.slice(1)),q=new URLSearchParams(location.search);
 const type=p.get('type')||q.get('type');
 if(!['recovery','invite','signup'].includes(type)||(!p.get('access_token')&&!q.get('token_hash')&&!q.get('code')))return;
 if(!form){location.replace('/owner/'+location.search+location.hash);return}
 let access=p.get('access_token');
 const hash=q.get('token_hash'),code=q.get('code');
 history.replaceState(null,'',location.pathname);
 form.hidden=true;
 const setup=document.createElement('form');
 setup.innerHTML='<h2>Set your owner password</h2><p>Choose a password of at least 12 characters.</p><label>New password<input name="password" type="password" autocomplete="new-password" minlength="12" required></label><label>Confirm password<input name="confirm" type="password" autocomplete="new-password" minlength="12" required></label><button>Save password</button><p role="status"></p>';
 form.after(setup);
 const message=setup.querySelector('[role=status]'),button=setup.querySelector('button');
 const config=async()=>{const r=await fetch('/api/config');const c=await r.json();if(!c.supabaseUrl||!c.supabaseAnonKey)throw Error('Account service unavailable. Please try again.');return c};
 const ready=(async()=>{
  if(access)return;
  button.disabled=true;message.textContent='Checking your secure link…';
  try{
   const c=await config();
   const endpoint=hash?'/auth/v1/verify':'/auth/v1/token?grant_type=pkce';
   const body=hash?{token_hash:hash,type}:{auth_code:code,code_verifier:sessionStorage.getItem('sb-code-verifier')||''};
   const r=await fetch(c.supabaseUrl+endpoint,{method:'POST',headers:{apikey:c.supabaseAnonKey,'Content-Type':'application/json'},body:JSON.stringify(body)});
   const j=await r.json();if(!r.ok||!j.access_token)throw Error('This link has expired or was already used. Request a new reset link.');
   access=j.access_token;message.textContent='Secure link verified.';
  }catch(e){message.textContent=e.message;button.disabled=true;return}finally{if(access)button.disabled=false}
 })();
 setup.onsubmit=async e=>{
  e.preventDefault();await ready;if(!access)return;
  if(setup.elements.password.value!==setup.elements.confirm.value){message.textContent='Passwords do not match.';return}
  button.disabled=true;
  try{
   const c=await config();
   const r=await fetch(c.supabaseUrl+'/auth/v1/user',{method:'PUT',headers:{apikey:c.supabaseAnonKey,Authorization:'Bearer '+access,'Content-Type':'application/json'},body:JSON.stringify({password:setup.elements.password.value})});
   if(!r.ok)throw Error('Unable to save. This link may have expired. Request a new reset link.');
   access=undefined;setup.remove();form.hidden=false;status.textContent='Password saved. Sign in with your new password.';
  }catch(e){message.textContent=e.message}finally{button.disabled=false}
 };
})();
