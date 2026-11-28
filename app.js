// Configuration publique Supabase : ces deux valeurs peuvent être exposées au navigateur.
// La sécurité des données repose sur les politiques RLS définies dans supabase/schema.sql.
const SUPABASE_URL = '';
const SUPABASE_ANON_KEY = '';
const configured = SUPABASE_URL.startsWith('https://') && SUPABASE_ANON_KEY.length > 20;
let supabaseClient = null, mode = 'login', currentUser = null;

const $ = id => document.getElementById(id);
const money = n => Number(n || 0).toLocaleString('fr-FR') + ' FCFA';
function message(t){ $('authMessage').textContent=t; }
function showAuth(){ $('authPanel').classList.remove('hidden'); $('appPanel').classList.add('hidden'); $('logoutBtn').classList.add('hidden'); }
function showApp(user){ currentUser=user; $('authPanel').classList.add('hidden'); $('appPanel').classList.remove('hidden'); $('logoutBtn').classList.remove('hidden'); $('userEmail').textContent=user.email; refreshAll(); }
function setMode(m){mode=m;$('loginTab').classList.toggle('active',m==='login');$('signupTab').classList.toggle('active',m==='signup');$('authSubmit').textContent=m==='login'?'Se connecter':'Créer mon compte';message('');}
$('loginTab').onclick=()=>setMode('login'); $('signupTab').onclick=()=>setMode('signup');
$('authForm').onsubmit=async e=>{e.preventDefault();if(!configured){message('Configuration nécessaire : ajoute SUPABASE_URL et SUPABASE_ANON_KEY dans public/app.js après avoir créé ton projet Supabase.');return;}const email=$('email').value,password=$('password').value;$('authSubmit').disabled=true;try{let result=mode==='login'?await supabaseClient.auth.signInWithPassword({email,password}):await supabaseClient.auth.signUp({email,password});if(result.error)throw result.error;if(mode==='signup'&&!result.data.session){message('Compte créé. Vérifie ta boîte e-mail pour confirmer ton adresse, puis connecte-toi.');}else if(result.data.user)showApp(result.data.user);}catch(err){message(err.message||'Une erreur est survenue.');}finally{$('authSubmit').disabled=false;}};
$('logoutBtn').onclick=async()=>{await supabaseClient?.auth.signOut();showAuth();};
async function dbList(table){const {data,error}=await supabaseClient.from(table).select('*').order('created_at',{ascending:false});if(error)throw error;return data||[];}
async function refreshAll(){try{const [p,c,s]=await Promise.all([dbList('products'),dbList('campaigns'),dbList('sales')]);$('productCount').textContent=p.length;$('campaignCount').textContent=c.length;$('salesTotal').textContent=money(s.reduce((a,x)=>a+Number(x.amount),0));renderRows('products',p,x=>`${x.name} · ${money(x.price)}`);renderRows('campaigns',c,x=>`${x.name} · ${x.date} · ${x.channel}`);renderRows('sales',s,x=>`${x.product_name} · ${money(x.amount)}`);}catch(e){console.error(e);}}
function renderRows(table,rows,label){$(table).innerHTML=rows.map(x=>`<div class="record"><span>${escapeHtml(label(x))}</span><button class="delete" data-id="${x.id}" data-table="${table}">Supprimer</button></div>`).join('')||'<small class="muted">Aucun élément pour le moment.</small>';$(table).querySelectorAll('button').forEach(b=>b.onclick=async()=>{const {error}=await supabaseClient.from(b.dataset.table).delete().eq('id',b.dataset.id);if(error)alert(error.message);else refreshAll();});}
function escapeHtml(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
async function insert(table,values){const {error}=await supabaseClient.from(table).insert(values);if(error)alert(error.message);else refreshAll();}
$('productForm').onsubmit=e=>{e.preventDefault();insert('products',{name:$('productName').value.trim(),price:Number($('productPrice').value),description:$('productDesc').value.trim()});e.target.reset();};
$('campaignForm').onsubmit=e=>{e.preventDefault();insert('campaigns',{name:$('campaignName').value.trim(),date:$('campaignDate').value,channel:$('campaignChannel').value});e.target.reset();};
$('saleForm').onsubmit=e=>{e.preventDefault();insert('sales',{product_name:$('saleName').value.trim(),amount:Number($('saleAmount').value)});e.target.reset();};
$('generateBtn').onclick=async()=>{const payload={business:$('business').value,audience:$('audience').value,product:$('postProduct').value,benefit:$('benefit').value,platform:$('platform').value,tone:$('tone').value};$('generateBtn').disabled=true;$('aiOutput').textContent='Préparation de votre publication…';try{const r=await fetch('/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const d=await r.json();if(!r.ok)throw new Error(d.error||'Erreur IA');$('aiOutput').textContent=d.text;}catch(e){$('aiOutput').textContent=e.message;}finally{$('generateBtn').disabled=false;}};
$('copyBtn').onclick=async()=>{try{await navigator.clipboard.writeText($('aiOutput').textContent);$('copyBtn').textContent='Copié !';setTimeout(()=>$('copyBtn').textContent='Copier le texte',1500);}catch{alert('Copie non disponible sur cet appareil.');}};
if(configured){supabaseClient=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);supabaseClient.auth.getSession().then(({data})=>data.session?showApp(data.session.user):showAuth());supabaseClient.auth.onAuthStateChange((_event,session)=>session?showApp(session.user):showAuth());}else{showAuth();}
