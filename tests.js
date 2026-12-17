(() => {
  const $ = (s) => document.querySelector(s);
  const allQuestions = window.YADGIRI_TEST_QUESTIONS || [];
  const categoryNames = {"پیشرفته":"پیشرفته","مفهومی":"مفهومی","عادی":"عادی","کنکوری":"کنکوری","جامع":"جامع"};
  const counts = {"پیشرفته":38,"مفهومی":19,"عادی":14,"کنکوری":8,"جامع":79};
  const modal = $("#testModal");
  let selectedCategory = "", selectedQuestions = [], results = [], currentIndex = 0;
  let selectedOption = null, submitted = false, timed = true, secondsPerQuestion = 60;
  let remainingSeconds = 0, timerInterval = null, seenMemory = new Set(), currentQuestion = null;
  const toEnglish = value => String(value ?? "").replace(/[۰-۹٠-٩]/g, ch => "۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩".indexOf(ch) < 10 ? "۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩".indexOf(ch) : "۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩".indexOf(ch) - 10);
  const shuffle = array => { const a = array.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
  function readSeen(){
    try { const saved=JSON.parse(localStorage.getItem("yadgiri-mol-seen-questions")||"[]"); if(Array.isArray(saved)) saved.forEach(id=>seenMemory.add(id)); } catch(e){}
    return seenMemory;
  }
  function markSeen(id){
    seenMemory.add(id);
    try { localStorage.setItem("yadgiri-mol-seen-questions",JSON.stringify([...seenMemory])); } catch(e){}
  }
  function stopQuestionTimer(){ if(timerInterval){clearInterval(timerInterval);timerInterval=null;} }
  function openSetup(category){
    stopQuestionTimer(); selectedCategory=category;
    const pool=category==="جامع"?allQuestions:allQuestions.filter(q=>q.category===category);
    const max=pool.length||1;
    $("#testDialogTitle").textContent=category==="جامع"?"آزمون جامع":"آزمون "+category;
    $("#questionCountRange").max=String(max); $("#questionCountRange").value=String(Math.min(10,max));
    $("#questionCountValue").textContent=String(Math.min(10,max)); $("#questionMaxLabel").textContent=String(max);
    $("#testAvailableNote").textContent=`${max} سؤال بدون تصویر در این بخش موجود است.`;
    timed=true; $("#timedChoice").classList.add("active"); $("#unlimitedChoice").classList.remove("active"); $("#timeSetting").hidden=false;
    $("#testSetup").hidden=false; $("#quizArea").hidden=true; $("#testResults").hidden=true;
    modal.classList.add("open"); modal.setAttribute("aria-hidden","false");
  }
  function closeTest(){ stopQuestionTimer(); modal.classList.remove("open"); modal.setAttribute("aria-hidden","true"); }
  function startTest(){
    const pool=selectedCategory==="جامع"?allQuestions:allQuestions.filter(q=>q.category===selectedCategory);
    const count=Math.max(1,Math.min(pool.length,Number($("#questionCountRange").value)||1));
    secondsPerQuestion=Math.max(20,Math.min(180,Number($("#secondsRange").value)||60));
    const seen=readSeen();
    const unseen=shuffle(pool.filter(q=>!seen.has(q.id)));
    const previouslySeen=shuffle(pool.filter(q=>seen.has(q.id)));
    // Previously encountered questions are only added after every unseen question in this pool.
    const ordered=unseen.concat(previouslySeen);
    selectedQuestions=ordered.slice(0,count);
    results=[]; currentIndex=0;
    $("#testSetup").hidden=true; $("#testResults").hidden=true; $("#quizArea").hidden=false;
    showQuestion();
  }
  function showQuestion(){
    stopQuestionTimer(); selectedOption=null; submitted=false;
    currentQuestion=selectedQuestions[currentIndex];
    markSeen(currentQuestion.id);
    $("#questionProgress").textContent=`سؤال ${currentIndex+1} از ${selectedQuestions.length}`;
    $("#quizProgressFill").style.width=((currentIndex)/selectedQuestions.length*100)+"%";
    $("#quizQuestionText").textContent=toEnglish(currentQuestion.question);
    const options=$("#quizOptions"); options.innerHTML="";
    currentQuestion.options.forEach((option,index)=>{
      const button=document.createElement("button"); button.type="button"; button.className="quiz-option"; button.dataset.index=String(index);
      const number=document.createElement("span"); number.className="option-number"; number.textContent=String(index+1);
      const label=document.createElement("span"); label.className="option-label"; label.textContent=toEnglish(option);
      button.append(number,label); button.addEventListener("click",()=>chooseOption(index)); options.append(button);
    });
    $("#quizActions").hidden=false; $("#submitAnswer").hidden=false; $("#submitAnswer").disabled=true; $("#skipQuestion").hidden=false;
    $("#answerFeedback").hidden=true; $("#explanationPanel").hidden=true;
    $("#questionTimer").hidden=!timed;
    if(timed){remainingSeconds=secondsPerQuestion;renderTimer();timerInterval=setInterval(()=>{remainingSeconds--;renderTimer();if(remainingSeconds<=0){stopQuestionTimer();recordAnswer("unanswered",null);$("#quizActions").hidden=true;$("#answerFeedback").hidden=false;$("#answerFeedbackText").textContent="زمان پاسخ‌گویی به پایان رسید؛ این سؤال بی‌پاسخ ثبت شد.";$("#explainAnswer").hidden=true;$("#nextQuestion").textContent=currentIndex===selectedQuestions.length-1?"دیدن نتیجه":"بعدی ←";}},1000);}
    else $("#questionTimer").textContent="بدون محدودیت";
  }
  function renderTimer(){ const mm=String(Math.floor(remainingSeconds/60)).padStart(2,"0"),ss=String(remainingSeconds%60).padStart(2,"0"); $("#questionTimer").textContent=mm+":"+ss; }
  function chooseOption(index){ if(submitted)return; selectedOption=selectedOption===index?null:index;
    document.querySelectorAll(".quiz-option").forEach((b,i)=>b.classList.toggle("selected",i===selectedOption));
    $("#submitAnswer").disabled=selectedOption===null; $("#skipQuestion").hidden=selectedOption!==null;
  }
  function recordAnswer(status,choice){ results[currentIndex]={question:currentQuestion,status,choice}; }
  function submitAnswer(){ if(selectedOption===null||submitted)return; submitted=true; stopQuestionTimer();
    const correct=selectedOption===currentQuestion.correct; recordAnswer(correct?"correct":"wrong",selectedOption);
    document.querySelectorAll(".quiz-option").forEach((b,i)=>{b.disabled=true;if(i===currentQuestion.correct)b.classList.add("correct");if(i===selectedOption&&!correct)b.classList.add("wrong");});
    $("#quizActions").hidden=true; $("#answerFeedback").hidden=false;
    $("#answerFeedbackText").textContent=correct?"آفرین! پاسخ درست است.":"این پاسخ درست نیست؛ پاسخ صحیح مشخص شده است.";
    $("#explainAnswer").textContent=correct?"چرا؟":"مشاهده پاسخ"; $("#explainAnswer").hidden=false;
    $("#nextQuestion").textContent=currentIndex===selectedQuestions.length-1?"دیدن نتیجه":"بعدی ←";
  }
  function skipQuestion(){ if(submitted)return; stopQuestionTimer(); recordAnswer("unanswered",null); advanceQuestion(); }
  function showExplanation(){
    const explanation=currentQuestion.explanation||"برای این سؤال توضیحی در فایل بارگذاری‌شده ثبت نشده است.";
    $("#explanationText").textContent=toEnglish(explanation);
    $("#explanationPanel").hidden=false; $("#answerFeedback").hidden=true;
    $("#nextAfterExplanation").textContent=currentIndex===selectedQuestions.length-1?"دیدن نتیجه":"سؤال بعدی ←";
  }
  function advanceQuestion(){ stopQuestionTimer(); currentIndex++; if(currentIndex>=selectedQuestions.length)showResults(); else showQuestion(); }
  function showResults(){
    stopQuestionTimer(); $("#quizArea").hidden=true; $("#testResults").hidden=false;
    const right=results.filter(r=>r.status==="correct").length;
    const wrong=results.filter(r=>r.status==="wrong").length;
    const blank=results.filter(r=>r.status==="unanswered").length;
    const total=results.length;
    const percent=total?((3*right-wrong)/(3*total))*100:0;
    $("#scorePercent").textContent=(Math.round(percent*10)/10).toString()+"%";
    $("#rightCount").textContent=String(right); $("#wrongCount").textContent=String(wrong); $("#blankCount").textContent=String(blank);
    const list=$("#resultQuestionList"); list.innerHTML="";
    const statusNames={correct:"درست",wrong:"نادرست",unanswered:"بی‌پاسخ"};
    results.forEach((r,i)=>{
      const wrap=document.createElement("div"); wrap.className="result-item";
      const button=document.createElement("button"); button.type="button"; button.className="result-item-button";
      const title=document.createElement("span"); title.textContent=`سؤال ${i+1}: ${statusNames[r.status]}`;
      const arrow=document.createElement("span"); arrow.textContent="+"; button.append(title,arrow);
      const detail=document.createElement("div"); detail.className="result-item-detail"; detail.hidden=true;
      const q=document.createElement("p"); q.textContent=toEnglish(r.question.question); detail.append(q);
      const your=document.createElement("p"); your.textContent=r.choice===null?"پاسخ شما: بی‌پاسخ":"پاسخ شما: "+toEnglish(r.question.options[r.choice]); detail.append(your);
      const answer=document.createElement("p"); answer.textContent="پاسخ صحیح: "+toEnglish(r.question.options[r.question.correct]); detail.append(answer);
      button.addEventListener("click",()=>{detail.hidden=!detail.hidden;arrow.textContent=detail.hidden?"+":"−";});
      wrap.append(button,detail); list.append(wrap);
    });
  }
  document.querySelectorAll("[data-test-category]").forEach(button=>button.addEventListener("click",()=>openSetup(button.dataset.testCategory)));
  $("#questionCountRange").addEventListener("input",e=>$("#questionCountValue").textContent=e.target.value);
  $("#secondsRange").addEventListener("input",e=>$("#secondsValue").textContent=e.target.value);
  $("#timedChoice").addEventListener("click",()=>{timed=true;$("#timedChoice").classList.add("active");$("#unlimitedChoice").classList.remove("active");$("#timeSetting").hidden=false;});
  $("#unlimitedChoice").addEventListener("click",()=>{timed=false;$("#unlimitedChoice").classList.add("active");$("#timedChoice").classList.remove("active");$("#timeSetting").hidden=true;});
  $("#startTest").addEventListener("click",startTest); $("#submitAnswer").addEventListener("click",submitAnswer);
  $("#skipQuestion").addEventListener("click",skipQuestion); $("#explainAnswer").addEventListener("click",showExplanation);
  $("#nextQuestion").addEventListener("click",advanceQuestion); $("#nextAfterExplanation").addEventListener("click",advanceQuestion);
  $("#closeTest").addEventListener("click",closeTest); $("#testHomeButton").addEventListener("click",()=>{closeTest();window.scrollTo({top:0,behavior:"smooth"});});
  $("#resultsHome").addEventListener("click",()=>{closeTest();window.scrollTo({top:0,behavior:"smooth"});});
  modal.addEventListener("click",e=>{if(e.target===modal)closeTest();});
})();
