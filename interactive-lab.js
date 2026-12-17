(()=>{
 const $=id=>document.getElementById(id);
 const lab=$('interactiveLab'); if(!lab)return;
 const NA=6.02e23;
 const elements=[
  ['H',1,1.008],['He',2,4.003],['Li',3,6.94],['Be',4,9.012],['B',5,10.81],['C',6,12.011],['N',7,14.007],['O',8,15.999],['F',9,18.998],['Ne',10,20.18],['Na',11,22.99],['Mg',12,24.305],['Al',13,26.982],['Si',14,28.085],['P',15,30.974],['S',16,32.06],['Cl',17,35.45],['Ar',18,39.948],['K',19,39.098],['Ca',20,40.078]
 ];
 const atomic=Object.fromEntries(elements.map(([s,z,m])=>[s,{z,m:Math.round(m)}]));
 const baseSpecies=elements.map(([s,z,m])=>({id:'el:'+s,label:s,formula:s,composition:{[s]:1},charge:0,molarMass:Math.round(m),kind:'atom',electrons:z}));
 const species=[...baseSpecies,
  {id:'mol:CO2',label:'CO₂',formula:'CO₂',composition:{C:1,O:2},charge:0,molarMass:44,electrons:22,kind:'molecule'},
  {id:'mol:H2O',label:'H₂O',formula:'H₂O',composition:{H:2,O:1},charge:0,molarMass:18,electrons:10,kind:'molecule'},
  {id:'mol:NH3',label:'NH₃',formula:'NH₃',composition:{N:1,H:3},charge:0,molarMass:17,electrons:10,kind:'molecule'},
  {id:'mol:CH4',label:'CH₄',formula:'CH₄',composition:{C:1,H:4},charge:0,molarMass:16,electrons:10,kind:'molecule'},
  {id:'mol:SO2',label:'SO₂',formula:'SO₂',composition:{S:1,O:2},charge:0,molarMass:64,electrons:32,kind:'molecule'},
  {id:'ion:Na+',label:'Na⁺',formula:'Na⁺',composition:{Na:1},charge:1,molarMass:23,electrons:10,kind:'ion'},
  {id:'ion:Cl-',label:'Cl⁻',formula:'Cl⁻',composition:{Cl:1},charge:-1,molarMass:35,electrons:18,kind:'ion'},
  {id:'ion:Ca2+',label:'Ca²⁺',formula:'Ca²⁺',composition:{Ca:1},charge:2,molarMass:40,electrons:18,kind:'ion'},
  {id:'ion:O2-',label:'O²⁻',formula:'O²⁻',composition:{O:1},charge:-2,molarMass:16,electrons:10,kind:'ion'}
 ];
 let activeInput=true,custom=[] ,composition={};
 const getSpecies=id=>species.find(x=>x.id===id)||custom.find(x=>x.id===id);
 const fmt=n=>{if(!Number.isFinite(n))return '—';if(n===0)return '0';const a=Math.abs(n);if(a>=1e6||a<0.0001){const parts=n.toExponential(4).split('e'),exp=parts[1].replace('+','').replace('-','⁻').replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);return `${parts[0]} × 10${exp}`;}return Number(n.toPrecision(7)).toLocaleString('en-US',{maximumSignificantDigits:7});};
 function fillSelect(sel,items,selected){sel.innerHTML=items.map(x=>`<option value="${x.id}">${x.label}</option>`).join('');if(selected)sel.value=selected;}
 const options=()=>[...species,...custom];
 function fillAll(){fillSelect($('labInputSpecies'),options(),'el:C');fillSelect($('labOutputSpecies'),options(),'el:C');fillSelect($('builderElement'),baseSpecies);fillSelect($('ionBase'),options(),'el:Na');}
 function renderUnitVisibility(){['labInputUnit','labOutputUnit'].forEach((id,i)=>{const unit=$(id).value;$(i?'labOutputSpecies':'labInputSpecies').hidden=unit==='electron';});}
 function calc(){
  renderUnitVisibility();const err=$('labError'),out=$('labOutputNumber');err.textContent='';
  const rawValue=String($('labInputNumber').value).trim();if(!rawValue){err.textContent='یک عدد وارد کنید.';out.textContent='—';return;}const value=Number(rawValue.replace(/,/g,''));if(!Number.isFinite(value)){err.textContent='عدد ورودی معتبر نیست.';out.textContent='—';return;}
  const iu=$('labInputUnit').value,ou=$('labOutputUnit').value;
  const src=iu==='electron'?null:getSpecies($('labInputSpecies').value),dst=ou==='electron'?null:getSpecies($('labOutputSpecies').value);
  if(iu!=='electron'&&!src||ou!=='electron'&&!dst){err.textContent='لطفاً ذره را انتخاب کنید.';out.textContent='—';return;}
  if(iu==='molecule'&&src.kind==='atom'){err.textContent='برای واحد molecule باید یک مولکول یا یون انتخاب کنید.';out.textContent='—';return;}
  if(iu==='atom'&&src.kind!=='atom'){err.textContent='برای واحد atom یک عنصر انتخاب کنید؛ مولکول را به‌عنوان ذره انتخاب نکنید.';out.textContent='—';return;}
  if(ou==='molecule'&&dst.kind==='atom'){err.textContent='برای واحد molecule باید یک مولکول یا یون انتخاب کنید.';out.textContent='—';return;}
  if(ou==='atom'&&dst.kind!=='atom'){err.textContent='برای واحد atom یک عنصر انتخاب کنید.';out.textContent='—';return;}
  let sourceEntities=0;
  if(iu==='electron') sourceEntities=value;
  else if(iu==='mol')sourceEntities=value*NA;
  else if(iu==='g')sourceEntities=(value/src.molarMass)*NA;
  else sourceEntities=value;
  let targetEntities=sourceEntities;
  if(iu==='electron'){
    if(ou==='electron')targetEntities=value;
    else {if(!dst.electrons){err.textContent='تعداد الکترون‌های این ذره مشخص نیست.';out.textContent='—';return;}targetEntities=value/dst.electrons;}
  }else if(ou==='electron'){
    targetEntities=sourceEntities*src.electrons;
  }else if(src.id!==dst.id){
    const shared=Object.keys(src.composition).filter(sym=>dst.composition[sym]);
    if(shared.length===0){err.textContent='این دو ذره عنصر مشترکی ندارند؛ این تبدیل مستقیم تعریف نشده است.';out.textContent='—';return;}
    const ratios=shared.map(sym=>src.composition[sym]/dst.composition[sym]);
    if(ratios.some(r=>Math.abs(r-ratios[0])>1e-10)){err.textContent='چند عنصر مشترک با نسبت‌های متفاوت وجود دارد؛ برای جلوگیری از تبدیل مبهم، یک ذره سازنده مشترک انتخاب کنید.';out.textContent='—';return;}
    targetEntities=sourceEntities*ratios[0];
  }
  let result=targetEntities;
  if(ou==='mol')result=targetEntities/NA;
  else if(ou==='g')result=(targetEntities/NA)*dst.molarMass;
  else if(ou==='electron')result=targetEntities;
  out.textContent=fmt(result);
  $('labExplanation').innerHTML=`<bdi dir="ltr">${fmt(value)} ${iu==='g'?'g':iu}</bdi> ${iu==='electron'?'الکترون':src?`از ${src.label}`:''} به <bdi dir="ltr">${ou}</bdi> ${ou==='electron'?'الکترون':dst?`از ${dst.label}`:''} تبدیل شد.`;
 }
 function open(){lab.classList.add('open');lab.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';calc();}
 function close(){lab.classList.remove('open');lab.setAttribute('aria-hidden','true');document.body.style.overflow='';}
 $('closeLab').addEventListener('click',close);lab.addEventListener('click',e=>{if(e.target===lab)close();});
 document.querySelectorAll('[data-open-lab]').forEach(b=>b.addEventListener('click',open));
 ['labInputUnit','labOutputUnit','labInputSpecies','labOutputSpecies'].forEach(id=>$(id).addEventListener('change',calc));
 $('labKeypad').addEventListener('click',e=>{const b=e.target.closest('[data-lab-key]');if(!b)return;const k=b.dataset.labKey,el=$('labInputNumber');let v=el.value;if(k==='clear')v='';else if(k==='⌫')v=v.slice(0,-1);else if(k==='×10ⁿ')v+='e';else if(k==='−')v+='-';else v+=k;el.value=v;calc();});
 function renderComposition(){const target=$('moleculeComposition');const keys=Object.keys(composition);target.innerHTML=keys.length?keys.map(s=>`<span class="lab-chip"><bdi dir="ltr">${s}${composition[s]>1?composition[s]:''}</bdi><button type="button" data-remove-element="${s}" aria-label="حذف ${s}">×</button></span>`).join(''):'هنوز عنصری اضافه نشده است.';}
 $('addElement').addEventListener('click',()=>{
  const selected=getSpecies($('builderElement').value);
  const symbol=selected&&selected.kind==='atom'?Object.keys(selected.composition)[0]:null;
  const count=Math.floor(Math.max(1,Math.min(99,Number($('builderCount').value)||1)));
  if(!symbol||!Object.prototype.hasOwnProperty.call(atomic,symbol)){
   $('labCustomStatus').textContent='لطفاً یک عنصر معتبر انتخاب کنید.';
   return;
  }
  composition[symbol]=(composition[symbol]||0)+count;
  $('labCustomStatus').textContent='';
  renderComposition();
 });
 $('moleculeComposition').addEventListener('click',e=>{const b=e.target.closest('[data-remove-element]');if(!b)return;delete composition[b.dataset.removeElement];renderComposition();});
 function formulaFor(comp){const keys=Object.keys(comp);keys.sort((a,b)=>{if(keys.includes('C')){if(a==='C')return -1;if(b==='C')return 1;if(a==='H'&&b!=='C')return -1;if(b==='H'&&a!=='C')return 1;}return elements.findIndex(x=>x[0]===a)-elements.findIndex(x=>x[0]===b);});return keys.map(s=>s+String(comp[s]).replace(/\d/g,d=>'₀₁₂₃₄₅₆₇₈₉'[d])).join('');}
 function makeSpecies(comp,charge=0,kind='molecule'){
  const formula=formulaFor(comp),mass=Object.entries(comp).reduce((a,[s,n])=>a+atomic[s].m*n,0),electrons=Object.entries(comp).reduce((a,[s,n])=>a+atomic[s].z*n,0)-charge;
  const suffix=charge?(Math.abs(charge)>1?String(Math.abs(charge)).replace(/\d/g,d=>'₀₁₂₃₄₅₆₇₈₉'[d]):'')+(charge>0?'⁺':'⁻'):'';
  if(electrons<0)throw new Error('اندازه بار مثبت نمی‌تواند از تعداد پروتون‌ها بیشتر باشد.');
  return {id:`custom:${Date.now()}:${Math.random()}`,label:formula+suffix,formula:formula+suffix,composition:{...comp},charge,molarMass:mass,electrons,kind};
 }
 function addCustom(item){custom.push(item);fillAll();$('labCustomStatus').innerHTML=`<bdi dir="ltr">${item.label}</bdi> به فهرست ذرات اضافه شد.`;$('labInputSpecies').value=item.id;$('labOutputSpecies').value=item.id;calc();}
 $('generateMolecule').addEventListener('click',()=>{
  const status=$('labCustomStatus');
  try{
   const entries=Object.entries(composition).filter(([sym,count])=>Object.prototype.hasOwnProperty.call(atomic,sym)&&Number.isInteger(Number(count))&&Number(count)>0);
   if(!entries.length){status.textContent='ابتدا عنصر را از فهرست انتخاب کنید و دکمه «افزودن» را بزنید.';return;}
   const formulaComposition=Object.fromEntries(entries.map(([sym,count])=>[sym,Number(count)]));
   const item=makeSpecies(formulaComposition,0,'molecule');
   custom.push(item);
   fillAll();
   $('labInputSpecies').value=item.id;
   $('labOutputSpecies').value=item.id;
   composition={};
   renderComposition();
   calc();
   status.innerHTML=`مولکول <bdi dir="ltr">${item.label}</bdi> ساخته شد و به فهرست ذرات اضافه شد.`;
  }catch(error){
   console.error('Molecule creation failed:',error);
   status.textContent=error.message||'ساخت مولکول انجام نشد؛ دوباره تلاش کنید.';
  }
 });
 $('generateIon').addEventListener('click',()=>{const base=getSpecies($('ionBase').value);if(!base){$('labCustomStatus').textContent='ذره پایه را انتخاب کنید.';return;}const mag=Math.max(1,Math.min(8,Number($('ionCharge').value)||1)),charge=mag*Number($('ionSign').value);try{addCustom(makeSpecies(base.composition,charge,'ion'));}catch(e){$('labCustomStatus').textContent=e.message;}});
 document.querySelectorAll('[data-builder-tab]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-builder-tab]').forEach(x=>x.classList.toggle('active',x===b));$('moleculeBuilder').hidden=b.dataset.builderTab!=='molecule';$('ionBuilder').hidden=b.dataset.builderTab!=='ion';}));
 fillAll();renderComposition();calc();
 // Note lesson, intentionally split into short readable cards.
 const noteSlides=[
  ['دو مفهوم متفاوت','جرم مولی یک اتم با جرم مولی مولکولی که آن اتم در ساختارش حضور دارد، یکسان نیست. جرم مولی مولکول از مجموع جرم مولی اتم‌های سازنده آن به دست می‌آید.'],
  ['یک مول مولکول یعنی چه؟','یک مول CO₂ یعنی 6.02 × 10²³ مولکول CO₂؛ نه یک مول اتم. هر مولکول CO₂ از یک اتم کربن و دو اتم اکسیژن تشکیل شده است.'],
  ['تعداد مول اتم‌ها','در یک مول CO₂، یک مول اتم کربن و دو مول اتم اکسیژن وجود دارد. بنابراین در مجموع سه مول اتم داریم.'],
  ['مثال: آب','در یک مول H₂O، دو مول اتم هیدروژن و یک مول اتم اکسیژن وجود دارد؛ در مجموع سه مول اتم.'],
  ['مثال حل‌شده: اکسیژن در CO₂','در 22 گرم CO₂ چند اتم اکسیژن وجود دارد؟ ابتدا 22 g CO₂ را با کسر تبدیل 1 mol CO₂ / 44 g CO₂ به 0.5 mol CO₂ تبدیل می‌کنیم.'],
  ['ادامه مثال','سپس 0.5 mol CO₂ × (2 mol O / 1 mol CO₂) = 1 mol O. در پایان: 1 mol O × (6.02 × 10²³ atoms O / 1 mol O) = 6.02 × 10²³ اتم اکسیژن.']
 ];
 let noteIndex=0;const note=$('molarNoteModal');
 function renderNote(){const [title,body]=noteSlides[noteIndex];const safeBody=body.replace(/\d+(?:\.\d+)?(?:\s*[×x]\s*10[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+)?/g,'<bdi dir="ltr">$&</bdi>');$('molarNoteSlides').innerHTML=`<p class="note-step">بخش ${noteIndex+1}</p><h3>${title}</h3><p>${safeBody}</p>`;$('molarNoteCount').textContent=`${noteIndex+1} / ${noteSlides.length}`;$('molarNotePrev').disabled=noteIndex===0;$('molarNoteNext').textContent=noteIndex===noteSlides.length-1?'پایان':'بعدی';}
 function openNote(){noteIndex=0;renderNote();note.classList.add('open');note.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';}
 function closeNote(){note.classList.remove('open');note.setAttribute('aria-hidden','true');document.body.style.overflow='';}
 $('openMolarNote').addEventListener('click',openNote);$('closeMolarNote').addEventListener('click',closeNote);const noteLabButton=$('openLabFromNote');if(noteLabButton)noteLabButton.addEventListener('click',()=>{closeNote();open();});note.addEventListener('click',e=>{if(e.target===note)closeNote();});$('molarNotePrev').addEventListener('click',()=>{if(noteIndex>0){noteIndex--;renderNote();}});$('molarNoteNext').addEventListener('click',()=>{if(noteIndex<noteSlides.length-1){noteIndex++;renderNote();}else closeNote();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(lab.classList.contains('open'))close();if(note.classList.contains('open'))closeNote();}});
})();
