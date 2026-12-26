'use strict';
// These are non-secret sample credentials for a UI simulation, NOT production authorization.
// The hosted site uses the platform's separate private access policy.
const DEMO_USERS = {
 matias: {name:'Matías Cáceres',role:'Operaciones',initials:'MC',sample:'Demo-MC26!'},
 esteban: {name:'Esteban Monsalvez',role:'Comercial',initials:'EM',sample:'Demo-EM26!'},
 jose: {name:'José Le Blanc',role:'Tecnología',initials:'JL',sample:'Demo-JL26!'},
 juan: {name:'Juan Meneses',role:'Innovación',initials:'JM',sample:'Demo-JM26!'}
};
const SESSION_KEY='kundev-demo-login-v1';
function showDemoUser(user){
 const profile=DEMO_USERS[user];
 if(!profile){return false}
 document.getElementById('loginScreen').hidden=true;
 document.getElementById('appShell').hidden=false;
 document.getElementById('userInitials').textContent=profile.initials;
 const label=document.getElementById('userInfo');label.replaceChildren(document.createTextNode(profile.name));
 const role=document.createElement('small');role.textContent=profile.role+' · Demo';label.append(role);
 document.getElementById('loginForm').reset();
 document.getElementById('loginError').textContent='';
 go('dashboard');
 return true;
}
function leaveDemo(){
 try{sessionStorage.removeItem(SESSION_KEY)}catch{}
 document.getElementById('dialog').hidden=true;
 document.getElementById('toast').hidden=true;
 document.getElementById('appShell').hidden=true;
 document.getElementById('loginScreen').hidden=false;
 document.getElementById('loginForm').reset();
 document.getElementById('loginError').textContent='';
 document.getElementById('loginPass').type='password';document.getElementById('showPass').textContent='Mostrar';document.getElementById('showPass').setAttribute('aria-pressed','false');
 document.getElementById('loginUser').focus();
}
document.getElementById('loginForm').addEventListener('submit',event=>{
 event.preventDefault();
 const user=document.getElementById('loginUser').value.trim().toLowerCase();
 const pass=document.getElementById('loginPass').value;
 if(!Object.hasOwn(DEMO_USERS,user)||DEMO_USERS[user].sample!==pass){
  document.getElementById('loginError').textContent='Usuario o contraseña de prueba incorrectos.';
  return;
 }
 try{sessionStorage.setItem(SESSION_KEY,user)}catch{}
 showDemoUser(user);
});
document.getElementById('showPass').addEventListener('click',()=>{
 const field=document.getElementById('loginPass'),button=document.getElementById('showPass');
 const show=field.type==='password';field.type=show?'text':'password';button.textContent=show?'Ocultar':'Mostrar';button.setAttribute('aria-pressed',String(show));
});
document.getElementById('logoutBtn').addEventListener('click',leaveDemo);
let lastDemoUser;try{lastDemoUser=sessionStorage.getItem(SESSION_KEY)}catch{}
if(lastDemoUser&&Object.hasOwn(DEMO_USERS,lastDemoUser))showDemoUser(lastDemoUser);else leaveDemo();
