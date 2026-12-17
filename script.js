const $ = (s) => document.querySelector(s);
const modal = $("#pomodoroModal");
const timerDisplay = $("#timerDisplay");
const startPause = $("#startPause");
const progress = $("#timerProgress");
const modes = {focus:25, short:5, long:30};
let alarmOn = true, musicOn = false, alarmVolume = 0.65, songVolume = 0.5, alarmContext = null;
const pomodoroMusic = new Audio("assets/sounds/pomodoro.mp3");
pomodoroMusic.loop = true;
pomodoroMusic.preload = "auto";
pomodoroMusic.volume = songVolume;
let mode = "focus", remaining = modes.focus * 60, total = remaining, running = false, interval = null, focusRounds = 0;
const pad = n => String(n).padStart(2,"0");
function renderTimer(){
  timerDisplay.textContent = `${pad(Math.floor(remaining/60))}:${pad(remaining%60)}`;
  progress.style.transform = `scaleX(${total ? remaining/total : 1})`;
  $("#mobileTimer").textContent = timerDisplay.textContent;
  $("#floatingTimer span").textContent = pad(Math.floor(remaining/60));
}
function setMode(next){
  pauseTimer(); mode = next; remaining = modes[mode]*60; total = remaining;
  document.querySelectorAll(".timer-tab").forEach(b=>b.classList.toggle("active",b.dataset.mode===mode));
  

renderTimer();
}
function pauseTimer(){running=false;clearInterval(interval);interval=null;startPause.textContent="شروع";}
function playAlarm(){
  if(!alarmOn || alarmVolume<=0)return;
  try{const ctx=alarmContext||(alarmContext=new (window.AudioContext||window.webkitAudioContext)());if(ctx.state==="suspended")ctx.resume();const now=ctx.currentTime;[0,0.28,0.56].forEach((offset,i)=>{const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type="sine";osc.frequency.value=[660,880,660][i];gain.gain.setValueAtTime(0,now+offset);gain.gain.linearRampToValueAtTime(alarmVolume*0.22,now+offset+0.025);gain.gain.exponentialRampToValueAtTime(0.001,now+offset+0.22);osc.connect(gain);gain.connect(ctx.destination);osc.start(now+offset);osc.stop(now+offset+0.24);});}catch(e){console.warn("Alarm unavailable",e);}
}
function startTimer(){
  if(running){pauseTimer();return;}
  try{alarmContext=alarmContext||(window.AudioContext?new AudioContext():new webkitAudioContext());alarmContext.resume();}catch(e){}
  running=true;startPause.textContent="مکث";
  interval=setInterval(()=>{
    if(remaining>0){remaining--;renderTimer();}
    else{
      pauseTimer();
      playAlarm();
      if(mode==="focus"){focusRounds++; if(focusRounds%4===0){$("#timerNote").textContent="چهار نوبت تمرکز کامل شد؛ زمان استراحت بلند است.";setMode("long");}
      else {$("#timerNote").textContent="آفرین! زمان یک استراحت کوتاه است.";setMode("short");}}
      else {$("#timerNote").textContent="استراحت تمام شد؛ آماده تمرکز بعدی؟";setMode("focus");}
    }
  },1000);
}
function openModal(){modal.classList.add("open");modal.setAttribute("aria-hidden","false");}
function setAlarm(on){
  alarmOn=on;const button=$("#alarmToggle");button.setAttribute("aria-pressed",String(on));button.setAttribute("aria-label",on?"خاموش کردن زنگ پایان":"روشن کردن زنگ پایان");button.title=on?"زنگ پایان روشن است":"زنگ پایان خاموش است";button.textContent=on?"♩":"♪";
}
function closeModal(){modal.classList.remove("open");modal.setAttribute("aria-hidden","true");}
["#openPomodoro","#heroPomodoro","#floatingTimer","#mobileTimer"].forEach(s=>$(s).addEventListener("click",openModal));
$("#closePomodoro").addEventListener("click",closeModal);
modal.addEventListener("click",e=>{if(e.target===modal)closeModal();});
document.querySelectorAll(".timer-tab").forEach(b=>b.addEventListener("click",()=>setMode(b.dataset.mode)));
startPause.addEventListener("click",startTimer);
$("#restartTimer").addEventListener("click",()=>{pauseTimer();remaining=modes[mode]*60;total=remaining;renderTimer();});
$("#settingsToggle").addEventListener("click",()=>{$("#settingsPanel").hidden=!$("#settingsPanel").hidden;});
$("#volumeSlider").addEventListener("input",e=>{
  songVolume=Number(e.target.value)/100;
  pomodoroMusic.volume=songVolume;
  $("#volumeValue").value=e.target.value+"%";
});
$("#alarmVolumeSlider").addEventListener("input",e=>{alarmVolume=Number(e.target.value)/100;$("#alarmVolumeValue").value=e.target.value+"%";});
$("#alarmToggle").addEventListener("click",()=>setAlarm(!alarmOn));
$("#musicToggle").addEventListener("click",async()=>{
  const b=$("#musicToggle");
  if(musicOn){
    pomodoroMusic.pause();
    musicOn=false;
  }else{
    try{
      pomodoroMusic.volume=songVolume;
      await pomodoroMusic.play();
      musicOn=true;
    }catch(error){
      console.warn("Pomodoro music could not play:",error);
      $("#timerNote").textContent="پخش موسیقی ممکن نشد؛ وجود فایل pomodoro.mp3 و مسیر آن را بررسی کنید.";
      musicOn=false;
    }
  }
  b.setAttribute("aria-pressed",String(musicOn));
  b.setAttribute("aria-label",musicOn?"خاموش کردن موسیقی":"روشن کردن موسیقی");
  b.title=musicOn?"موسیقی روشن":"موسیقی خاموش";
  b.classList.toggle("active",musicOn);
});
$("#saveSettings").addEventListener("click",()=>{
  modes.focus=Math.max(1,Number($("#focusMinutes").value)||25);
  modes.short=Math.max(1,Number($("#shortMinutes").value)||5);
  modes.long=Math.max(1,Number($("#longMinutes").value)||30);
  remaining=modes[mode]*60;total=remaining;renderTimer();$("#settingsPanel").hidden=true;
});
$("#fullscreenToggle").addEventListener("click",async()=>{
  const el=$(".pomodoro-modal");
  try{if(!document.fullscreenElement)await el.requestFullscreen();else await document.exitFullscreen();}catch(e){$("#timerNote").textContent="تمام‌صفحه در این مرورگر در دسترس نیست.";}
});
let drag=false,offsetX=0,offsetY=0;
const floater=$("#floatingTimer");
floater.addEventListener("pointerdown",e=>{drag=true;const r=floater.getBoundingClientRect();offsetX=e.clientX-r.left;offsetY=e.clientY-r.top;floater.setPointerCapture(e.pointerId);});
floater.addEventListener("pointermove",e=>{if(!drag)return;const x=Math.min(innerWidth-58,Math.max(0,e.clientX-offsetX));const y=Math.min(innerHeight-58,Math.max(0,e.clientY-offsetY));floater.style.left=x+"px";floater.style.top=y+"px";floater.style.right="auto";floater.style.bottom="auto";});
floater.addEventListener("pointerup",()=>drag=false);
/* Short, navigable lesson decks */
(()=>{
 const decks={
 concept:{name:"مفهوم مول",slides:[
  ["چرا به مول نیاز داریم؟",`<p>اتم‌ها و مولکول‌ها آن‌قدر کوچک‌اند که نمی‌توانیم آن‌ها را مستقیم بشماریم.</p><p>برای پیدا کردن تعداد ذرات، از <strong>جرم نمونه</strong> و جرم هر ذره کمک می‌گیریم.</p><div class="slide-callout">در شیمی، مول راهی برای شمارش تعداد بسیار زیادی ذره است.</div>`],
  ["از جرم تا تعداد",`<p>برای شمارش مهره‌ها، جرم ظرف خالی را از جرم ظرفِ پر کم می‌کنیم؛ سپس جرم خالص را بر جرم یک مهره تقسیم می‌کنیم.</p><div class="slide-equation">تعداد مهره‌ها = جرم کل ÷ جرم هر مهره</div><p>همین ایده را برای ذرات سازنده مواد نیز به کار می‌بریم.</p>`],
  ["جرم اتم‌ها چقدر کوچک است؟",`<p>جرم یک اتم بسیار ناچیز است. برای نمونه، جرم یک اتم هیدروژن تقریباً برابر است با:</p><span class="slide-number">1.66 × 10⁻²⁴ g</span><p>به همین دلیل شمارش مستقیم اتم‌ها ممکن نیست و از روش‌های غیرمستقیم استفاده می‌کنیم.</p>`],
  ["واحد جرم اتمی",`<p>برای بیان جرم اتم‌ها از واحدی کوچک به نام <strong>واحد جرم اتمی</strong> استفاده می‌کنیم.</p><div class="slide-equation">1 amu = 1.66 × 10⁻²⁴ g</div><p>یک amu برابر یک‌دوازدهم جرم یک اتم کربن-۱۲ تعریف می‌شود.</p>`],
  ["مول یعنی چه؟",`<p>به تعداد <strong>6.02 × 10²³</strong> عدد از هر نوع ذره، یک مول از آن ذره می‌گویند.</p><div class="slide-number">6.02 × 10²³</div><p>ذره می‌تواند اتم، مولکول، یون، پروتون یا الکترون باشد.</p>`],
  ["عدد آووگادرو",`<p>عدد 6.02 × 10²³ را <strong>عدد آووگادرو</strong> می‌نامند و با نماد Nₐ نشان می‌دهند.</p><div class="slide-equation">Nₐ = 6.02 × 10²³</div><p>این عدد برای یک مول از هر نوع ذره ثابت است.</p>`],
  ["یک مول از ذرات مختلف",`<div class="slide-pills"><span dir="ltr">1 mol C</span><span dir="ltr">1 mol CO₂</span><span><bdi dir="ltr">1 mol</bdi> <bdi dir="rtl">یون</bdi></span></div><p>هر سه نمونه بالا شامل <bdi dir="ltr">6.02 × 10²³</bdi> ذره از نوع نوشته‌شده هستند.</p><div class="slide-callout mint">مول واحد شمارش ذرات است؛ مانند دوجین که به معنی <bdi dir="ltr">12</bdi> عدد است.</div>`],
  ["مرور سریع",`<p>مول، تعداد مشخصی از ذرات را بیان می‌کند؛ این ذرات می‌توانند اتم، مولکول یا یون باشند.</p><p>عدد آووگادرو برابر <bdi dir="ltr">6.02 × 10²³</bdi> است و نماد آن Nₐ است.</p><div class="slide-callout"><bdi dir="ltr">1 mol = 6.02 × 10²³</bdi> ذره</div>`]
 ]},
 mass:{name:"جرم مولی",slides:[
  ["جرم مولی چیست؟",`<p><strong>جرم مولی</strong> جرم یک مول از یک ماده است.</p><p>نماد آن M یا Mᵥ و واحد آن گرم بر مول (g/mol) است.</p><div class="slide-equation">جرم مولی = جرم یک مول ماده</div>`],
  ["جرم اتمی و جرم مولی",`<p>جرم یک اتم بر حسب amu بیان می‌شود؛ جرم یک مول از همان اتم بر حسب گرم بر مول بیان می‌شود.</p><div class="slide-callout">مقدار عددی جرم اتمی و جرم مولی یک عنصر برابر است، اما واحد و مفهوم آن‌ها متفاوت است.</div>`],
  ["یک نمونه از عناصر",`<div class="slide-pills"><span>کربن: 12</span><span>آهن: 56</span><span>لیتیم: 7</span></div><p>برای مثال، جرم مولی آهن 56 g/mol است؛ یعنی جرم یک مول اتم آهن ۵۶ گرم است.</p>`],
  ["جرم مولی ترکیب‌ها",`<p>برای محاسبه جرم مولی یک ترکیب، جرم اتمی همه اتم‌های سازنده را با توجه به تعدادشان جمع می‌کنیم.</p><p>عدد پایین هر نماد شیمیایی، تعداد آن اتم را نشان می‌دهد.</p><div class="slide-callout mint">تعداد هر اتم × جرم اتمی آن؛ سپس جمع همه مقدارها.</div>`],
  ["مثال: آب",`<p>فرمول آب H₂O است؛ یعنی هر مولکول آب دو اتم هیدروژن و یک اتم اکسیژن دارد.</p><div class="slide-equation">(2 × 1) + (1 × 16) = 18</div><p>جرم مولی آب برابر <strong>18 g/mol</strong> است.</p>`],
  ["مثال: اتانول",`<p>فرمول اتانول C₂H₅OH است؛ در هر مولکول آن ۲ کربن، ۶ هیدروژن و ۱ اکسیژن وجود دارد.</p><div class="slide-equation">(2 × 12) + (6 × 1) + 16 = 46</div><p>جرم مولی اتانول: <strong>46 g/mol</strong></p>`],
  ["مثال: دی‌اکسید گوگرد",`<p>در SO₂ یک اتم گوگرد و دو اتم اکسیژن وجود دارد.</p><div class="slide-equation">32 + (2 × 16) = 64</div><p>جرم مولی SO₂ برابر <strong>64 g/mol</strong> است.</p>`],
  ["سه مفهوم را جدا نگه دار",`<p><strong>جرم:</strong> جرم نمونه، معمولاً بر حسب گرم.</p><p><strong>جرم اتمی:</strong> جرم یک اتم، بر حسب amu.</p><p><strong>جرم مولی:</strong> جرم یک مول ماده، بر حسب g/mol.</p><div class="slide-callout">جرم اتمی و جرم مولی از نظر عددی برابرند، نه از نظر واحد.</div>`],
  ["تمرین تعاملی",`<p>حالا می‌توانی خودت مقدارها و واحدها را انتخاب کنی و تبدیل‌های مختلف را انجام بدهی.</p><button class="lesson-lab-link" type="button" data-open-lab>رفتن به صفحه یادگیری تعاملی ←</button>`]
 ]},
 problems:{name:"مسائل مول",slides:[
  ["مسائل مول را چطور حل کنیم؟",`<p>در این درس، به‌جای حفظ فرمول‌ها از <strong>کسر تبدیل</strong> استفاده می‌کنیم.</p><p>هر بار کسری می‌سازیم که واحد نامطلوب را حذف و واحد خواسته‌شده را باقی بگذارد.</p><div class="slide-callout mint">واحدها را مثل عامل‌های ریاضی ساده کن.</div>`],
  ["کسر تبدیل چیست؟",`<p>کسر تبدیل، کسری برابر با یک است؛ صورت و مخرج آن دو بیان برابر از یک مقدارند.</p><div class="slide-equation"><bdi dir="ltr">1 mol C / 12 g C</bdi></div><p>این کسر برای تبدیل گرم کربن به مول کربن کاربرد دارد.</p>`],
  ["مثال: گرم به مول",`<p>در ۰٫۶ گرم کربن چند مول کربن وجود دارد؟ جرم یک مول کربن ۱۲ گرم است.</p><div class="slide-equation"><bdi dir="ltr">0.6 g C × (1 mol C / 12 g C)</bdi></div><div class="slide-callout mint"><bdi dir="ltr">0.05 mol C</bdi></div>`],
  ["از مول به گرم",`<p>برای تبدیل مول به گرم، کسر را طوری می‌چینیم که mol در مخرج و گرم در صورت باشد.</p><div class="slide-equation"><bdi dir="ltr">1 mol C × (12 g C / 1 mol C)</bdi></div><p>واحد مول حذف می‌شود و گرم باقی می‌ماند.</p>`],
  ["مثال: مول به گرم",`<p>جرم ۰٫۲۵ مول کربن چقدر است؟</p><div class="slide-equation"><bdi dir="ltr">0.25 mol C × (12 g C / 1 mol C)</bdi></div><div class="slide-callout mint"><bdi dir="ltr">3 g C</bdi></div>`],
  ["از مول به تعداد ذره",`<p>هر یک مول از هر نوع ذره شامل عدد آووگادرو ذره است.</p><div class="slide-equation"><bdi dir="ltr">6.02 × 10²³ particles / 1 mol</bdi></div><p>برای تبدیل مول به ذره، مول باید در مخرج کسر قرار بگیرد.</p>`],
  ["مثال: اتم‌های کربن",`<p>در ۰٫۴ مول کربن چند اتم وجود دارد؟</p><div class="slide-equation"><bdi dir="ltr">0.4 mol C × (6.02 × 10²³ atoms C / 1 mol C)</bdi></div><div class="slide-callout mint"><bdi dir="ltr">2.408 × 10²³ atoms C</bdi></div>`],
  ["از تعداد ذره به مول",`<p>برای تبدیل تعداد ذرات به مول، کسر را برعکس می‌کنیم تا تعداد ذرات در مخرج قرار بگیرد.</p><div class="slide-equation"><bdi dir="ltr">1 mol / 6.02 × 10²³ particles</bdi></div>`],
  ["از گرم تا تعداد اتم",`<p>برای تبدیل گرم به تعداد اتم، دو کسر تبدیل را پشت سر هم می‌نویسیم: اول گرم به مول، سپس مول به اتم.</p><div class="slide-pills"><span>گرم</span><span>← مول</span><span>← اتم</span></div>`],
  ["مثال: اتم‌های روی",`<p>در ۱۳ گرم روی چند اتم وجود دارد؟ جرم مولی روی ۶۵ گرم بر مول است.</p><div class="slide-equation"><bdi dir="ltr">13 g Zn × (1 mol Zn / 65 g Zn) × (6.02 × 10²³ atoms Zn / 1 mol Zn)</bdi></div><div class="slide-callout mint"><bdi dir="ltr">1.204 × 10²³ atoms Zn</bdi></div>`],
  ["از تعداد اتم تا گرم",`<p>اگر تعداد اتم داده شده باشد، ابتدا تعداد اتم را به مول و سپس مول را به گرم تبدیل می‌کنیم.</p><div class="slide-pills"><span>اتم</span><span>← مول</span><span>← گرم</span></div>`],
  ["مثال: جرم مس",`<p>جرم نمونه‌ای با ۹٫۰۳ × ۱۰²¹ اتم مس را پیدا کن. جرم مولی مس ۶۴ گرم بر مول است.</p><div class="slide-equation"><bdi dir="ltr">9.03 × 10²¹ atoms Cu × (1 mol Cu / 6.02 × 10²³ atoms Cu) × (64 g Cu / 1 mol Cu)</bdi></div><div class="slide-callout mint"><bdi dir="ltr">0.96 g Cu</bdi></div>`],
  ["مولکول‌های دواتمی",`<p>کلر به صورت مولکول دواتمی <bdi dir="ltr">Cl₂</bdi> وجود دارد. جرم مولی هر مولکول از مجموع جرم اتم‌های سازنده به دست می‌آید.</p><div class="slide-equation"><bdi dir="ltr">35.5 g/mol × 2 = 71 g/mol</bdi></div>`],
  ["مثال: مولکول‌های کلر",`<p>در ۷٫۱ گرم <bdi dir="ltr">Cl₂</bdi> چند مولکول وجود دارد؟</p><div class="slide-equation"><bdi dir="ltr">7.1 g Cl₂ × (1 mol Cl₂ / 71 g Cl₂) × (6.02 × 10²³ molecules Cl₂ / 1 mol Cl₂)</bdi></div><div class="slide-callout mint"><bdi dir="ltr">6.02 × 10²² molecules Cl₂</bdi></div>`],
  ["تعداد اتم‌ها در هر مولکول",`<p>برای یافتن تعداد کل اتم‌ها، تعداد اتم‌های هر مولکول را بشمار.</p><p>هر مولکول <bdi dir="ltr">SO₂</bdi> شامل یک اتم گوگرد و دو اتم اکسیژن است؛ در مجموع سه اتم.</p><div class="slide-callout"><bdi dir="ltr">1 molecule SO₂ = 3 atoms</bdi></div>`],
  ["مثال: اتم‌های SO₂",`<p>در ۰٫۲۵ مول <bdi dir="ltr">SO₂</bdi> چند اتم وجود دارد؟</p><div class="slide-equation"><bdi dir="ltr">0.25 mol SO₂ × (3 mol atoms / 1 mol SO₂) × (6.02 × 10²³ atoms / 1 mol atoms)</bdi></div><div class="slide-callout mint"><bdi dir="ltr">4.515 × 10²³ atoms</bdi></div>`],
  ["واحدها را حذف کن",`<p>در هر کسر، واحدی که در صورت و مخرج تکرار شده حذف می‌شود.</p><p>در پایان باید فقط واحدی باقی بماند که سؤال خواسته است.</p><div class="slide-callout coral">اگر واحد نهایی درست نیست، جهت یکی از کسرها را بررسی کن.</div>`],
  ["تمرین تعاملی",`<p>اکنون خودت ماده، مقدار و واحد مبدأ و مقصد را انتخاب کن و تبدیل را انجام بده.</p><button class="lesson-lab-link" type="button" data-open-lab>رفتن به صفحه یادگیری تعاملی ←</button>`]
 ]} };
 const modal=document.getElementById("lessonModal");
 if(!modal)return;
 let active=null,index=0;
 const fa=n=>String(n).replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[d]);
 const $id=id=>document.getElementById(id);
 function render(){
  const deck=decks[active],slide=deck.slides[index];
  $id("lessonDeckName").textContent=deck.name;
  $id("lessonKicker").textContent="درس‌نامه "+String(active==="concept"?1:active==="mass"?2:3);
  $id("lessonSlideEyebrow").textContent="بخش "+String(index+1);
  $id("lessonSlideTitle").textContent=slide[0];
  $id("lessonSlideContent").innerHTML=slide[1];
  // Render conversion factors as true stacked fractions (khatte kasri), not slash notation.
  $id("lessonSlideContent").querySelectorAll(".slide-equation").forEach(box=>{
    box.querySelectorAll("bdi").forEach(node=>{
      const raw=node.textContent;
      const converted=raw.replace(/\(([^()]+?)\s*\/\s*([^()]+?)\)/g,(match,num,den)=>`<span class="stacked-fraction"><span>${num.trim()}</span><i></i><span>${den.trim()}</span></span>`);
      if(converted!==raw)node.innerHTML=converted;
    });
  });
  const walker=document.createTreeWalker($id("lessonSlideContent"),NodeFilter.SHOW_TEXT);const textNodes=[];while(walker.nextNode())if(/[0-9۰-۹٠-٩]/.test(walker.currentNode.nodeValue)&&!walker.currentNode.parentElement.closest("bdi"))textNodes.push(walker.currentNode);
  textNodes.forEach(node=>{const value=node.nodeValue,frag=document.createDocumentFragment(),re=/[0-9۰-۹٠-٩]+(?:[.,٫][0-9۰-۹٠-٩]+)?(?:\s*[×x]\s*10[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+)?/gu;let last=0,m;while((m=re.exec(value))){if(m.index>last)frag.append(document.createTextNode(value.slice(last,m.index)));const b=document.createElement("bdi");b.dir="ltr";b.textContent=m[0];frag.append(b);last=re.lastIndex;}if(last<value.length)frag.append(document.createTextNode(value.slice(last)));node.replaceWith(frag);});
  $id("lessonCount").textContent=String(index+1)+" / "+String(deck.slides.length);
  $id("lessonPrev").disabled=index===0;
  $id("lessonNext").textContent=index===deck.slides.length-1?(active==="mass"||active==="problems"?"رفتن به صفحه یادگیری تعاملی":"پایان"):"بعدی";
  $id("lessonProgress").innerHTML=deck.slides.map((_,i)=>`<span class="${i<index?"done":i===index?"current":""}"></span>`).join("");
 }
 function open(key){active=key;index=0;render();modal.classList.add("open");modal.setAttribute("aria-hidden","false");document.body.style.overflow="hidden";}
 function close(){modal.classList.remove("open");modal.setAttribute("aria-hidden","true");document.body.style.overflow="";}
 document.querySelectorAll("[data-lesson]").forEach(card=>card.addEventListener("click",e=>{e.preventDefault();open(card.dataset.lesson);}));
 $id("closeLesson").addEventListener("click",close);
 modal.addEventListener("click",e=>{if(e.target===modal)close();});
 $id("lessonPrev").addEventListener("click",()=>{if(index>0){index--;render();}});
 $id("lessonNext").addEventListener("click",()=>{if(index<decks[active].slides.length-1){index++;render();}else if(active==="mass"||active==="problems"){close();document.getElementById("interactiveLab").classList.add("open");document.getElementById("interactiveLab").setAttribute("aria-hidden","false");document.body.style.overflow="hidden";}else close();});
 $id("lessonSlideContent").addEventListener("click",e=>{if(e.target.closest("[data-open-lab]")){$id("lessonModal").classList.remove("open");$id("lessonModal").setAttribute("aria-hidden","true");document.body.style.overflow="";document.getElementById("interactiveLab").classList.add("open");document.getElementById("interactiveLab").setAttribute("aria-hidden","false");document.body.style.overflow="hidden";}});
 document.addEventListener("keydown",e=>{
  if(!modal.classList.contains("open"))return;
  if(e.key==="Escape")close();
  if(e.key==="ArrowLeft"&&index<decks[active].slides.length-1){index++;render();}
  if(e.key==="ArrowRight"&&index>0){index--;render();}
 });
})();

renderTimer();

// Decorative homepage deck animation: not clickable and does not reveal answers.
const deckQuestions=["مول چیست؟","عدد آووگادرو چیست؟","جرم مولی چیست؟","در یک مول آب چند مول اتم هیدروژن وجود دارد؟"];
let deckIndex=0;
function cycleDeck(){
  const card=$("#deckFront");
  card.classList.add("lift");
  setTimeout(()=>{
    deckIndex=(deckIndex+1)%deckQuestions.length;
    $("#deckQuestion").textContent=deckQuestions[deckIndex];
    $("#deckCount").textContent=String(deckIndex+1).padStart(2,"0")+" / 25";
    card.classList.remove("lift");
  },650);
}
setInterval(cycleDeck,3200);


/* Free-positioning chemistry worksheet */
(()=>{
  const byId=id=>document.getElementById(id);
  const modal=byId("notebookModal"), canvas=byId("nbCanvas");
  if(!modal||!canvas)return;
  const storeKey="yadgiri-chemistry-notebook-v1";
  let objects=[],selected=null,zoom=1,undoStack=[],redoStack=[],dragging=null;
  const save=()=>{try{localStorage.setItem(storeKey,JSON.stringify(objects));}catch(e){}};
  const snapshot=()=>{undoStack.push(JSON.stringify(objects));if(undoStack.length>40)undoStack.shift();redoStack=[];};
  const load=()=>{try{objects=JSON.parse(localStorage.getItem(storeKey)||"[]");}catch(e){objects=[];}render();};
  function render(){
    canvas.querySelectorAll(".nb-object").forEach(n=>n.remove());
    const hint=byId("nbHint");hint.style.display=objects.length?"none":"block";
    objects.forEach(o=>{
      const el=document.createElement("div");el.className="nb-object"+(selected===o.id?" selected":"");el.dataset.id=o.id;
      el.style.left=o.x+"px";el.style.top=o.y+"px";el.style.fontSize=(o.size||19)+"px";
      if(o.type==="fraction"){
        el.innerHTML='<div class="nb-fraction"><input aria-label="صورت کسر" placeholder="صورت"><span class="fraction-line"></span><input aria-label="مخرج کسر" placeholder="مخرج"></div>';
        const inputs=el.querySelectorAll("input");inputs[0].value=o.num||"";inputs[1].value=o.den||"";
        inputs.forEach((inp,i)=>inp.addEventListener("input",()=>{o[i?"den":"num"]=inp.value;snapshotDebounced();save();}));
      }else{
        el.textContent=o.text;
        if(o.type==="editable") {el.contentEditable="true";el.addEventListener("input",()=>{o.text=el.textContent;save();});}
      }
      const del=document.createElement("button");del.className="nb-object-delete";del.textContent="×";del.title="حذف";del.addEventListener("click",e=>{e.stopPropagation();snapshot();objects=objects.filter(x=>x.id!==o.id);selected=null;save();render();});el.appendChild(del);
      el.addEventListener("pointerdown",e=>{
        if(e.target.tagName==="INPUT"||e.target.isContentEditable||e.target===del)return;
        selected=o.id;render();const node=canvas.querySelector(`[data-id="${o.id}"]`);const rect=canvas.getBoundingClientRect();
        dragging={id:o.id,startX:e.clientX,startY:e.clientY,origX:o.x,origY:o.y,scale:zoom};node.setPointerCapture(e.pointerId);e.preventDefault();
      });
      el.addEventListener("pointermove",e=>{
        if(!dragging||dragging.id!==o.id)return;
        o.x=Math.max(0,dragging.origX+(e.clientX-dragging.startX)/zoom);
        o.y=Math.max(0,dragging.origY+(e.clientY-dragging.startY)/zoom);
        el.style.left=o.x+"px";el.style.top=o.y+"px";
      });
      el.addEventListener("pointerup",()=>{if(dragging){snapshot();dragging=null;save();}});
      el.addEventListener("click",()=>{selected=o.id;});
      canvas.appendChild(el);
    });
  }
  let debounce;
  function snapshotDebounced(){clearTimeout(debounce);debounce=setTimeout(()=>snapshot(),500);}
  function addObject(text,x,y,type="text",extra={}){
    snapshot();const id="nb"+Date.now()+Math.random().toString(16).slice(2,6);
    objects.push({id,text,x:Math.max(8,x),y:Math.max(8,y),type,size:19,...extra});selected=id;save();render();
  }
  function insert(text,type="text"){
    const x=selected?((objects.find(o=>o.id===selected)?.x||40)+100):40;
    const y=selected?((objects.find(o=>o.id===selected)?.y||40)+35):45;
    if(text==="fraction")addObject("",x,y,"fraction",{num:"",den:""});
    else addObject(text,x,y,type);
  }
  byId("openNotebook").addEventListener("click",()=>{modal.classList.add("open");modal.setAttribute("aria-hidden","false");});
  byId("closeNotebook").addEventListener("click",()=>{modal.classList.remove("open");modal.setAttribute("aria-hidden","true");});
  modal.addEventListener("click",e=>{if(e.target===modal){modal.classList.remove("open");modal.setAttribute("aria-hidden","true");}});
  document.querySelectorAll("[data-insert]").forEach(b=>{
    b.addEventListener("click",()=>insert(b.dataset.insert));
    b.addEventListener("dragstart",e=>{e.dataTransfer.setData("text/plain",b.dataset.insert);e.dataTransfer.effectAllowed="copy";});
  });
  canvas.addEventListener("dragover",e=>e.preventDefault());
  canvas.addEventListener("drop",e=>{e.preventDefault();const massData=e.dataTransfer.getData("application/x-element-mass");const text=e.dataTransfer.getData("text/plain");if(!text)return;const r=canvas.getBoundingClientRect();const x=(e.clientX-r.left)/zoom,y=(e.clientY-r.top)/zoom;if(massData){const d=JSON.parse(massData);addObject(`1 mol ${d.sym} = ${d.mass} g`,x,y);}else if(text==="fraction")addObject("",x,y,"fraction",{num:"",den:""});else addObject(text,x,y);});
  byId("numberKeys").addEventListener("click",e=>{const b=e.target.closest("[data-key]");if(!b)return;const k=b.dataset.key;if(k==="clear"){snapshot();objects=objects.filter(o=>o.id!==selected);selected=null;save();render();}else if(k==="⌫"){const o=objects.find(o=>o.id===selected);if(o){snapshot();o.text=(o.text||"").slice(0,-1);save();render();}}else insert(k);});
  byId("nbClear").addEventListener("click",()=>{if(!confirm("تمام محتوای این برگه پاک شود؟"))return;snapshot();objects=[];selected=null;save();render();});
  byId("nbUndo").addEventListener("click",()=>{if(!undoStack.length)return;redoStack.push(JSON.stringify(objects));objects=JSON.parse(undoStack.pop());selected=null;save();render();});
  byId("nbRedo").addEventListener("click",()=>{if(!redoStack.length)return;undoStack.push(JSON.stringify(objects));objects=JSON.parse(redoStack.pop());selected=null;save();render();});
  byId("nbZoomIn").addEventListener("click",()=>setZoom(Math.min(1.5,zoom+.1)));
  byId("nbZoomOut").addEventListener("click",()=>setZoom(Math.max(.6,zoom-.1)));
  function setZoom(v){zoom=v;canvas.style.transform=`scale(${zoom})`;canvas.style.transformOrigin="top left";byId("nbZoomLabel").textContent=Math.round(zoom*100)+"%";canvas.parentElement.style.paddingBottom=(760*(zoom-1))+"px";}
  function popup(id){document.querySelectorAll(".nb-popup").forEach(p=>p.classList.remove("open"));byId(id).classList.add("open");}
  byId("openPeriodic").addEventListener("click",()=>popup("periodicPopup"));
  byId("openCalc").addEventListener("click",()=>popup("calculatorPopup"));
  document.querySelectorAll("[data-close-popup]").forEach(b=>b.addEventListener("click",()=>byId(b.dataset.closePopup).classList.remove("open")));
  document.querySelectorAll(".nb-popup .nb-popup-head").forEach(head=>{
    let moving=null;const panel=head.closest(".nb-popup");
    head.addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;const r=panel.getBoundingClientRect(),a=byId("notebookModal").querySelector(".notebook-app").getBoundingClientRect();panel.style.transform="none";panel.style.left=(r.left-a.left)+"px";panel.style.top=(r.top-a.top)+"px";panel.style.right="auto";moving={x:e.clientX,y:e.clientY,left:r.left-a.left,top:r.top-a.top};head.setPointerCapture(e.pointerId);});
    head.addEventListener("pointermove",e=>{if(!moving)return;const app=byId("notebookModal").querySelector(".notebook-app"),maxX=app.clientWidth-panel.offsetWidth,maxY=app.clientHeight-panel.offsetHeight;panel.style.left=Math.max(0,Math.min(maxX,moving.left+e.clientX-moving.x))+"px";panel.style.top=Math.max(0,Math.min(maxY,moving.top+e.clientY-moving.y))+"px";});
    head.addEventListener("pointerup",()=>moving=null);head.addEventListener("pointercancel",()=>moving=null);
  });

  // Periodic table data: atomic number, symbol, English name, average atomic mass, category, group, period.
  const raw=[
  [1,"H","Hydrogen","1.008","nonmetal",1,1],[2,"He","Helium","4.0026","noble",18,1],
  [3,"Li","Lithium","6.94","alkali",1,2],[4,"Be","Beryllium","9.0122","alkaline",2,2],[5,"B","Boron","10.81","metalloid",13,2],[6,"C","Carbon","12.011","nonmetal",14,2],[7,"N","Nitrogen","14.007","nonmetal",15,2],[8,"O","Oxygen","15.999","nonmetal",16,2],[9,"F","Fluorine","18.998","halogen",17,2],[10,"Ne","Neon","20.180","noble",18,2],
  [11,"Na","Sodium","22.990","alkali",1,3],[12,"Mg","Magnesium","24.305","alkaline",2,3],[13,"Al","Aluminium","26.982","post",13,3],[14,"Si","Silicon","28.085","metalloid",14,3],[15,"P","Phosphorus","30.974","nonmetal",15,3],[16,"S","Sulfur","32.06","nonmetal",16,3],[17,"Cl","Chlorine","35.45","halogen",17,3],[18,"Ar","Argon","39.948","noble",18,3],
  [19,"K","Potassium","39.098","alkali",1,4],[20,"Ca","Calcium","40.078","alkaline",2,4],[21,"Sc","Scandium","44.956","transition",3,4],[22,"Ti","Titanium","47.867","transition",4,4],[23,"V","Vanadium","50.942","transition",5,4],[24,"Cr","Chromium","51.996","transition",6,4],[25,"Mn","Manganese","54.938","transition",7,4],[26,"Fe","Iron","55.845","transition",8,4],[27,"Co","Cobalt","58.933","transition",9,4],[28,"Ni","Nickel","58.693","transition",10,4],[29,"Cu","Copper","63.546","transition",11,4],[30,"Zn","Zinc","65.38","transition",12,4],[31,"Ga","Gallium","69.723","post",13,4],[32,"Ge","Germanium","72.630","metalloid",14,4],[33,"As","Arsenic","74.922","metalloid",15,4],[34,"Se","Selenium","78.971","nonmetal",16,4],[35,"Br","Bromine","79.904","halogen",17,4],[36,"Kr","Krypton","83.798","noble",18,4],
  [37,"Rb","Rubidium","85.468","alkali",1,5],[38,"Sr","Strontium","87.62","alkaline",2,5],[39,"Y","Yttrium","88.906","transition",3,5],[40,"Zr","Zirconium","91.224","transition",4,5],[41,"Nb","Niobium","92.906","transition",5,5],[42,"Mo","Molybdenum","95.95","transition",6,5],[43,"Tc","Technetium","98","transition",7,5],[44,"Ru","Ruthenium","101.07","transition",8,5],[45,"Rh","Rhodium","102.91","transition",9,5],[46,"Pd","Palladium","106.42","transition",10,5],[47,"Ag","Silver","107.868","transition",11,5],[48,"Cd","Cadmium","112.414","transition",12,5],[49,"In","Indium","114.818","post",13,5],[50,"Sn","Tin","118.710","post",14,5],[51,"Sb","Antimony","121.760","metalloid",15,5],[52,"Te","Tellurium","127.60","metalloid",16,5],[53,"I","Iodine","126.904","halogen",17,5],[54,"Xe","Xenon","131.293","noble",18,5],
  [55,"Cs","Caesium","132.905","alkali",1,6],[56,"Ba","Barium","137.327","alkaline",2,6],[57,"La","Lanthanum","138.905","lanthanide",3,9],[58,"Ce","Cerium","140.116","lanthanide",4,9],[59,"Pr","Praseodymium","140.908","lanthanide",5,9],[60,"Nd","Neodymium","144.242","lanthanide",6,9],[61,"Pm","Promethium","145","lanthanide",7,9],[62,"Sm","Samarium","150.36","lanthanide",8,9],[63,"Eu","Europium","151.964","lanthanide",9,9],[64,"Gd","Gadolinium","157.25","lanthanide",10,9],[65,"Tb","Terbium","158.925","lanthanide",11,9],[66,"Dy","Dysprosium","162.500","lanthanide",12,9],[67,"Ho","Holmium","164.930","lanthanide",13,9],[68,"Er","Erbium","167.259","lanthanide",14,9],[69,"Tm","Thulium","168.934","lanthanide",15,9],[70,"Yb","Ytterbium","173.045","lanthanide",16,9],[71,"Lu","Lutetium","174.967","lanthanide",17,9],
  [72,"Hf","Hafnium","178.49","transition",4,6],[73,"Ta","Tantalum","180.948","transition",5,6],[74,"W","Tungsten","183.84","transition",6,6],[75,"Re","Rhenium","186.207","transition",7,6],[76,"Os","Osmium","190.23","transition",8,6],[77,"Ir","Iridium","192.217","transition",9,6],[78,"Pt","Platinum","195.084","transition",10,6],[79,"Au","Gold","196.967","transition",11,6],[80,"Hg","Mercury","200.592","transition",12,6],[81,"Tl","Thallium","204.38","post",13,6],[82,"Pb","Lead","207.2","post",14,6],[83,"Bi","Bismuth","208.980","post",15,6],[84,"Po","Polonium","209","post",16,6],[85,"At","Astatine","210","halogen",17,6],[86,"Rn","Radon","222","noble",18,6],
  [87,"Fr","Francium","223","alkali",1,7],[88,"Ra","Radium","226","alkaline",2,7],[89,"Ac","Actinium","227","actinide",3,10],[90,"Th","Thorium","232.038","actinide",4,10],[91,"Pa","Protactinium","231.036","actinide",5,10],[92,"U","Uranium","238.029","actinide",6,10],[93,"Np","Neptunium","237","actinide",7,10],[94,"Pu","Plutonium","244","actinide",8,10],[95,"Am","Americium","243","actinide",9,10],[96,"Cm","Curium","247","actinide",10,10],[97,"Bk","Berkelium","247","actinide",11,10],[98,"Cf","Californium","251","actinide",12,10],[99,"Es","Einsteinium","252","actinide",13,10],[100,"Fm","Fermium","257","actinide",14,10],[101,"Md","Mendelevium","258","actinide",15,10],[102,"No","Nobelium","259","actinide",16,10],[103,"Lr","Lawrencium","266","actinide",17,10],
  [104,"Rf","Rutherfordium","267","transition",4,7],[105,"Db","Dubnium","268","transition",5,7],[106,"Sg","Seaborgium","269","transition",6,7],[107,"Bh","Bohrium","270","transition",7,7],[108,"Hs","Hassium","277","transition",8,7],[109,"Mt","Meitnerium","278","transition",9,7],[110,"Ds","Darmstadtium","281","transition",10,7],[111,"Rg","Roentgenium","282","transition",11,7],[112,"Cn","Copernicium","285","transition",12,7],[113,"Nh","Nihonium","286","post",13,7],[114,"Fl","Flerovium","289","post",14,7],[115,"Mc","Moscovium","290","post",15,7],[116,"Lv","Livermorium","293","post",16,7],[117,"Ts","Tennessine","294","halogen",17,7],[118,"Og","Oganesson","294","noble",18,7]
  ];
  const grid=byId("periodicGrid");
  raw.forEach(([z,sym,name,rawMass,cat,group,period])=>{
    const mass=Math.round(Number(rawMass));
    const b=document.createElement("button");b.className=`nb-element nb-cat-${cat}`;b.type="button";b.draggable=true;b.dataset.symbol=sym;b.dataset.mass=mass;b.dataset.name=name;
    b.style.gridColumn=group;b.style.gridRow=period;
    b.innerHTML=`<span class="nb-element-top"><span>${z}</span><span class="nb-element-mass" draggable="true" title="جرّ برای درج رابطه جرم مولی">${mass}</span></span><strong class="nb-element-symbol">${sym}</strong><span class="nb-element-name">${name}</span>`;
    const massHandle=b.querySelector(".nb-element-mass");
    massHandle.addEventListener("dragstart",e=>{e.stopPropagation();e.dataTransfer.setData("application/x-element-mass",JSON.stringify({sym,mass}));e.dataTransfer.setData("text/plain",`1 mol ${sym} = ${mass} g`);e.dataTransfer.effectAllowed="copy";});
    b.addEventListener("mouseenter",()=>b.style.transform="scale(1.09)");
    b.addEventListener("mouseleave",()=>{if(!b.classList.contains("active"))b.style.transform="";});
    b.addEventListener("click",()=>{
      grid.querySelectorAll(".active").forEach(x=>x.classList.remove("active"));b.classList.add("active");
      byId("elementDetail").innerHTML=`<b>${sym} · ${name}</b><span>عدد اتمی: ${z}　 |　 جرم اتمی میانگین: ${mass} u</span><div class="nb-detail-actions"><button type="button" data-add-symbol>درج نماد ${sym}</button><button type="button" data-add-mass>درج رابطه جرم مولی</button></div>`;
      byId("elementDetail").querySelector("[data-add-symbol]").addEventListener("click",()=>insert(sym));
      byId("elementDetail").querySelector("[data-add-mass]").addEventListener("click",()=>insert(`1 mol ${sym} = ${mass} g`));
    });
    b.addEventListener("dragstart",e=>{e.dataTransfer.setData("text/plain",sym);e.dataTransfer.setData("application/x-element-mass",JSON.stringify({sym,mass}));e.dataTransfer.effectAllowed="copy"});
    grid.appendChild(b);
  });
  // Calculator with a restricted arithmetic parser (no eval or arbitrary code execution).
  const display=byId("calcDisplay");
  let calcExpr="";
  function tokenize(s){const clean=s.replace(/×/g,"*").replace(/÷/g,"/").replace(/−/g,"-").replace(/\s/g,"");if(!/^[0-9+\-*/().^]*$/.test(clean))throw Error("عبارت نامعتبر");const tokens=clean.match(/(?:\d+\.?\d*|\.\d+)|[()+\-*/^]/g)||[];if(tokens.join("")!==clean)throw Error("عبارت نامعتبر");return tokens;}
  function calculate(s){
    const t=tokenize(s);let i=0;
    function primary(){if(t[i]==="+"){i++;return primary()}if(t[i]==="-"){i++;return -primary()}if(t[i]==="("){i++;const v=expr();if(t[i++]!==")")throw Error("پرانتز ناقص");return v}const v=Number(t[i++]);if(!Number.isFinite(v))throw Error("عدد نامعتبر");return v;}
    function power(){let v=primary();if(t[i]==="^"){i++;v=Math.pow(v,power())}return v}
    function term(){let v=power();while(t[i]==="*"||t[i]==="/"){const op=t[i++],r=power();v=op==="*"?v*r:v/r}return v}
    function expr(){let v=term();while(t[i]==="+"||t[i]==="-"){const op=t[i++],r=term();v=op==="+"?v+r:v-r}return v}
    if(!t.length)throw Error("عبارتی وارد کنید");const result=expr();if(i!==t.length||!Number.isFinite(result))throw Error("عبارت نامعتبر");return result;
  }
  function updateDisplay(){display.value=calcExpr||"0";}
  byId("calcKeys").addEventListener("click",e=>{
    const b=e.target.closest("[data-calc]");if(!b)return;const k=b.dataset.calc;
    if(k==="AC")calcExpr="";
    else if(k==="⌫")calcExpr=calcExpr.slice(0,-1);
    else if(k==="±"){try{calcExpr=String(-calculate(calcExpr));}catch(err){calcExpr=calcExpr.startsWith("-")?calcExpr.slice(1):"-"+calcExpr;}}
    else if(k==="10^")calcExpr+="10^";
    else if(k==="="){try{calcExpr=String(Number(calculate(calcExpr).toPrecision(12)));}catch(err){display.value="خطا";return;}}
    else if(k==="insert"){try{insert(String(Number(calculate(calcExpr).toPrecision(12))));}catch(err){display.value="ابتدا محاسبه کنید";return;}}
    else calcExpr+=k;
    updateDisplay();
  });
  display.addEventListener("input",()=>{calcExpr=display.value;});
  display.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();try{calcExpr=String(calculate(calcExpr));updateDisplay();}catch(err){display.value="خطا";}}});
  load();
})();
