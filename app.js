const tg = window.Telegram?.WebApp;
tg?.ready(); tg?.expand();
const initData = tg?.initData || "";
const $ = (id) => document.getElementById(id);
const messages = $("messages"), prompt = $("prompt"), welcome = $("welcome");
let mode = "chat", busy = false, recognition = null;
function toast(text){const el=$("toast");el.textContent=text;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),3000)}
function addMessage(text, who="assistant", links=[]){
  welcome.style.display="none";
  const row=document.createElement("div");row.className=`message ${who}`;
  const avatar=document.createElement("div");avatar.className="avatar";avatar.textContent=who==="assistant"?"N":"Я";
  const bubble=document.createElement("div");bubble.className="bubble";bubble.textContent=text;
  for(const item of links){const a=document.createElement("a");a.href=item.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=`Открыть: ${item.title}`;a.className="result-link";bubble.append(document.createElement("br"),a)}
  row.append(avatar,bubble);messages.append(row);row.scrollIntoView({behavior:"smooth",block:"end"});return bubble;
}
function setBusy(value){busy=value;$("send").disabled=value;$("send").textContent=value?"…":"↑"}
async function post(url, body, isForm=false){
  if(!initData) throw new Error("Откройте NEURO AI через Telegram, чтобы авторизоваться.");
  const headers={"x-telegram-init-data":initData};if(!isForm)headers["Content-Type"]="application/json";
  const response=await fetch(url,{method:"POST",headers,body:isForm?body:JSON.stringify(body)});
  const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Ошибка сервера");return data;
}
async function send(){
  const text=prompt.value.trim();if(!text||busy)return;
  prompt.value="";prompt.style.height="auto";addMessage(text,"user");setBusy(true);
  const loading=addMessage("NEURO AI думает…");
  try{
    let data;
    if(mode==="image"){data=await post("/api/image",{prompt:text});loading.textContent=data.error||"Генерация изображений пока недоступна."}
    else if(mode==="search"){data=await post("/api/search",{query:text});loading.textContent=data.answer;for(const r of data.results||[]){const a=document.createElement("a");a.href=r.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=`↗ ${r.title}`;a.className="result-link";loading.append(document.createElement("br"),a)}}
    else{data=await post("/api/chat",{message:text});loading.textContent=data.answer;}
  }catch(e){loading.textContent="Не удалось выполнить запрос: "+e.message;}
  finally{setBusy(false);prompt.focus()}
}
$("send").addEventListener("click",send);
prompt.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send()}});
prompt.addEventListener("input",()=>{prompt.style.height="auto";prompt.style.height=Math.min(prompt.scrollHeight,150)+"px"});
document.querySelectorAll("[data-prompt]").forEach(b=>b.addEventListener("click",()=>{prompt.value=b.dataset.prompt;send()}));
document.querySelectorAll(".tool").forEach(b=>b.addEventListener("click",()=>{
  mode=b.dataset.mode;document.querySelectorAll(".tool").forEach(x=>x.classList.toggle("active",x===b));
  const names={chat:"Умный чат",search:"Поиск в интернете",files:"Анализ файлов",image:"Генерация изображений (пока недоступна)",voice:"Голосовой режим"};
  $("modeNote").textContent=names[mode]+" · NEURO AI";
  if(mode==="files")$("fileInput").click();else if(mode==="voice")startVoice();
  $("sidebar").classList.remove("open");
}));
$("newChat").addEventListener("click",()=>{messages.innerHTML="";welcome.style.display="";mode="chat";document.querySelector('[data-mode="chat"]').click();});
$("menu").addEventListener("click",()=>$ ("sidebar").classList.toggle("open"));
$("imageBtn").addEventListener("click",()=>{mode="image";prompt.placeholder="Опишите изображение…";toast("Генерация изображений пока не подключена в бесплатной версии")});
$("fileInput").addEventListener("change",async e=>{
  const file=e.target.files[0];if(!file)return;addMessage("Проанализируй файл: "+file.name,"user");setBusy(true);const loading=addMessage("Читаю и анализирую файл…");
  try{const form=new FormData();form.append("file",file);form.append("prompt","Проанализируй документ. Составь краткое содержание, выдели ключевые факты и важные выводы.");const data=await post("/api/files",form,true);loading.textContent=data.answer;}
  catch(err){loading.textContent="Ошибка анализа: "+err.message;}finally{setBusy(false);e.target.value=""}
});
function startVoice(){
  const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SpeechRecognition){toast("Распознавание речи недоступно в этом браузере. Попробуйте Chrome.");return}
  if(recognition){recognition.stop();recognition=null;toast("Запись остановлена");return}
  recognition=new SpeechRecognition();recognition.lang="ru-RU";recognition.interimResults=false;recognition.maxAlternatives=1;
  recognition.onresult=e=>{prompt.value=e.results[0][0].transcript;prompt.focus();toast("Речь распознана. Нажмите отправить.")};
  recognition.onerror=e=>toast("Ошибка микрофона: "+e.error);
  recognition.onend=()=>{recognition=null};
  try{recognition.start();toast("Говорите. Нажмите микрофон ещё раз для остановки.")}catch(e){recognition=null;toast("Не удалось включить микрофон")}
}
$("voiceBtn").addEventListener("click",startVoice);
