(() => {
 const p=new URLSearchParams(location.hash.slice(1)), q=new URLSearchParams(location.search);
 const type=p.get('type')||q.get('type');
 if(location.pathname.startsWith('/owner/')||location.pathname.startsWith('/login/'))return;
 if((p.has('access_token')&&['recovery','invite','signup'].includes(type))||(q.has('token_hash')&&['recovery','invite','signup'].includes(type))){
  location.replace('/owner/'+location.search+location.hash);
 }
})();
