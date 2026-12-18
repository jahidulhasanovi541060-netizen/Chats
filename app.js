/* RandomTalk frontend. Configure Supabase below after creating your project. */
const SUPABASE_URL = ""; // Example: https://xxxx.supabase.co
const SUPABASE_ANON_KEY = ""; // Public anon key only. NEVER use service_role here.
const hasBackend = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase);
const client = hasBackend ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const $ = id => document.getElementById(id);
let roomId = null, userId = null, subscription = null, count = 0, demoMode = !hasBackend;
let messages = [], blocked = JSON.parse(localStorage.getItem("rt_blocked") || "[]");
let theme = localStorage.getItem("rt_theme") || "whatsapp";
let toastTimer;
const showToast = msg => { $("toast").textContent=msg; $("toast").classList.add("show"); clearTimeout(toastTimer); toastTimer=setTimeout(()=>$("toast").classList.remove("show"),2600); };
const escapeHtml = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function setTheme(v){theme=v;document.body.classList.toggle("minimal",v==="minimal");$("themeSelect").value=v;localStorage.setItem("rt_theme",v);}
setTheme(theme);
$("ageConfirm").addEventListener("change",e=>$("enterBtn").disabled=!e.target.checked);
$("enterBtn").onclick=()=>{$("ageGate").classList.add("hidden");$("app").classList.remove("hidden");};
$("themeBtn").onclick=()=>setTheme(theme==="whatsapp"?"minimal":"whatsapp");
$("settingsBtn").onclick=()=>$("settingsDialog").showModal();
$("themeSelect").onchange=e=>setTheme(e.target.value);
$("safetyBtn").onclick=()=>$("safetyDialog").showModal();
$("searchBtn").onclick=()=>{$("searchBar").classList.toggle("hidden");$("searchInput").focus();};
$("closeSearch").onclick=()=>$("searchBar").classList.add("hidden");
$("searchInput").oninput=e=>{const q=e.target.value.toLowerCase();document.querySelectorAll(".bubble-row").forEach(el=>el.style.opacity=(!q||el.textContent.toLowerCase().includes(q))?"1":".18");};
$("emojiBtn").onclick=()=>$("emojiTray").classList.toggle("hidden");
$("emojiTray").onclick=e=>{if(e.target.textContent.trim()){$("messageInput").value+=[...e.target.textContent].find(x=>x.trim())||"";$("messageInput").focus();}};
function render(){const box=$("messages");if(!messages.length){box.innerHTML='<div class="welcome"><div class="welcome-icon">✦</div><h2>Connected</h2><p>Say hello and keep the conversation respectful.</p><span class="secure">🔒 Anonymous · Adults only · Text only</span></div>';return;}
 box.innerHTML=messages.map(m=>`<div class="bubble-row ${m.mine?"mine":"theirs"}"><div class="bubble">${escapeHtml(m.text).replace(/\n/g,"<br>")}<div class="meta">${m.mine?"You":"Stranger"} · ${new Date(m.created_at||Date.now()).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</div></div></div>`).join("");box.scrollTop=box.scrollHeight;
}
function updateCount(){ $("messageCount").textContent=`${count} / 100`; $("progressBar").style.width=Math.min(100,count)+"%"; }
function setConnected(on){["messageInput","sendBtn","emojiBtn"].forEach(id=>$(id).disabled=!on);["reportBtn","blockBtn"].forEach(id=>$(id).disabled=!on);$("startBtn").classList.toggle("hidden",on);$("nextBtn").classList.toggle("hidden",!on);$("endBtn").classList.toggle("hidden",!on);$("peerName").textContent=on?"RandomTalk user":"Not connected";$("peerStatus").textContent=on?"Connected · Anonymous":"Ready when you are";$("connection").textContent=demoMode?"Demo mode":"Connected to service";}
async function startChat(){
 if(demoMode){showToast("Demo mode: live matching starts after Supabase setup.");roomId="demo";messages=[];count=0;render();setConnected(true);showToast("Demo chat opened. Messages are stored only in this browser.");return;}
 try{const {data:auth,error:authErr}=await client.auth.signInAnonymously();if(authErr)throw authErr;userId=auth.user.id;
 const {data,error}=await client.rpc("rt_find_match");if(error)throw error;if(!data||!data.room_id){showToast("No one is available right now. Try again soon.");return;}
 roomId=data.room_id;count=0;messages=[];render();setConnected(true);
 subscription=client.channel("room-"+roomId).on("postgres_changes",{event:"INSERT",schema:"public",table:"rt_messages",filter:"room_id=eq."+roomId},payload=>{const row=payload.new;messages.push({text:row.body,mine:row.sender_id===userId,created_at:row.created_at});count++;updateCount();render();}).subscribe();
 showToast("Matched! Keep personal information private.");
 }catch(e){console.error(e);showToast("Connection error: check Supabase setup and SQL.");}
}
async function sendMessage(){const text=$("messageInput").value.trim();if(!text||!roomId)return;
 if(/(\+?\d[\d\s-]{7,}\d)|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/.test(text)){showToast("Please don't share phone numbers or email addresses.");return;}
 if(demoMode){messages.push({text,mine:true,created_at:Date.now()});count++;render();updateCount();$("messageInput").value="";return;}
 try{const {error}=await client.from("rt_messages").insert({room_id:roomId,sender_id:userId,body:text});if(error)throw error;$("messageInput").value="";}catch(e){showToast("Message could not be sent.");}
}
$("sendBtn").onclick=sendMessage;
$("messageInput").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage();}});
$("startBtn").onclick=startChat;
$("nextBtn").onclick=async()=>{await endChat();startChat();};
async function endChat(){if(subscription){await client.removeChannel(subscription);subscription=null;}if(roomId&& !demoMode){try{await client.rpc("rt_leave_room",{p_room_id:roomId});}catch(e){}}roomId=null;messages=[];count=0;updateCount();render();setConnected(false);}
$("endBtn").onclick=endChat;
$("reportBtn").onclick=()=>$("reportDialog").showModal();
$("submitReport").onclick=async e=>{e.preventDefault();if(demoMode){showToast("Demo only: report is not sent to a moderator.");$("reportDialog").close();return;}try{const {error}=await client.from("rt_reports").insert({room_id:roomId,reporter_id:userId,reason:$("reportReason").value,details:$("reportDetails").value});if(error)throw error;$("reportDialog").close();showToast("Report submitted. Thank you.");}catch(e){showToast("Report could not be submitted.");}};
$("blockBtn").onclick=()=>{if(!roomId)return;blocked.push(roomId);localStorage.setItem("rt_blocked",JSON.stringify(blocked));endChat();showToast("This chat was blocked on this device.");};
$("connection").textContent=demoMode?"Demo mode":"Connecting";
updateCount();setConnected(false);
