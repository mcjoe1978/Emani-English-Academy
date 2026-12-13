import { grammar } from './grammar.js?v=grammar1';
import { VOCABULARY, VOCAB_TOPICS } from './vocabulary-data.js?v=20261212-english2';
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm";

const SUPABASE_URL = "https://tanroghoaqsjazbsvrpo.supabase.co";
const SUPABASE_KEY = "sb_publishable_ArVvHdmfT8UR6Bvdrb1Y5g_5uaX_s72";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

const $ = (id) => document.getElementById(id);
const viewIds = ["authView", "appView", "testView", "resultView"];
let currentUser = null;
let membership = null;
let testQuestions = [];
let koalaRun = null;
let koalaOpening = false;
let timerHandle = null;
let saveHandle = null;
let toastHandle = null;

function showView(id) {
  viewIds.forEach((view) => $(view).hidden = view !== id);
}
function toast(message) {
  const node = $("toast");
  node.textContent = message;
  node.classList.add("show");
  clearTimeout(toastHandle);
  toastHandle = setTimeout(() => node.classList.remove("show"), 2800);
}
function setNotice(message, isError = false) {
  const node = $("notice");
  node.textContent = message;
  node.classList.toggle("error", isError);
  node.hidden = !message;
}
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}
function niceDate(value) {
  if (!value) return "În așteptare";
  return new Intl.DateTimeFormat("ro-RO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}
function errorText(error) {
  return error?.message || "A apărut o problemă. Încearcă din nou.";
}
function setBusy(button, busy, busyText = "Se procesează…") {
  if (!button.dataset.label) button.dataset.label = button.textContent.trim();
  button.disabled = busy;
  button.textContent = busy ? busyText : button.dataset.label;
}
async function loadMembership(user) {
  const { data, error } = await supabase.from("academy_members")
    .select("user_id,role,parent_id").eq("user_id", user.id).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Contul nu este încă asociat academiei. Cere configurarea rolului de părinte sau elev.");
  return data;
}
async function loadApp() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) { showView("authView"); return; }
  currentUser = user;
  try {
    membership = await loadMembership(user);
    $("accountLabel").textContent = user.email || "Cont autentificat";
    $("accountArea").hidden = false;
    $("authView").hidden = true;
    $("appView").hidden = false;
    $("testView").hidden = true;
    $("resultView").hidden = true;
    setNotice("");
    if (membership.role === "parent") {
      $("roleLabel").textContent = "SPAȚIUL LUI LUCI";
      $("welcomeTitle").textContent = "Bună, Luci.";
      $("parentView").hidden = false;
      $("studentView").hidden = true;
      await loadParent();
    } else {
      $("roleLabel").textContent = "SPAȚIUL EMEI";
      $("welcomeTitle").textContent = "Bună, Ema!";
      $("parentView").hidden = true;
      $("studentView").hidden = false;
      await loadStudent();
    }
  } catch (error) {
    setNotice(errorText(error), true);
    $("authView").hidden = true;
    $("appView").hidden = false;
  }
}
async function loadParent() {
  const [bankRes, childrenRes, testsRes, attemptsRes] = await Promise.all([
    supabase.rpc("academy_bank_summary"),
    supabase.from("academy_members").select("user_id,role,parent_id").eq("parent_id", currentUser.id).eq("role", "student"),
    supabase.from("academy_tests").select("id,title,duration_minutes,deadline,published,student_id").eq("parent_id", currentUser.id),
    supabase.from("academy_attempts").select("id,test_id,student_id,score,submitted_at,started_at").order("started_at", { ascending: false }).limit(50)
  ]);
  if (bankRes.error) throw bankRes.error;
  if (childrenRes.error) throw childrenRes.error;
  if (testsRes.error) throw testsRes.error;
  if (attemptsRes.error) throw attemptsRes.error;

  const bank = Array.isArray(bankRes.data) ? bankRes.data[0] : bankRes.data;
  const children = childrenRes.data || [];
  const tests = testsRes.data || [];
  const attempts = attemptsRes.data || [];
  $("bankCount").textContent = bank?.approved_questions ?? 0;
  $("testCount").textContent = tests.length;
  $("generateBtn").disabled = children.length === 0 || Number(bank?.approved_questions || 0) < Number($("questionCount").value);
  $("generateBtn").title = children.length === 0 ? "Nu există încă un cont de elev asociat." :
    Number(bank?.approved_questions || 0) < Number($("questionCount").value) ? "Nu sunt suficiente întrebări aprobate pentru această variantă." : "";
  if (Number(bank?.approved_questions || 0) === 0) {
    setNotice("Banca are 500 de ciorne, dar momentan 0 întrebări aprobate. Generatorul rămâne oprit până la validarea curriculară; nu folosim automat întrebări neverificate.");
  }
  $("lastScore").textContent = attempts.find((a) => a.submitted_at)?.score ?? "—";
  $("lastScoreLabel").textContent = attempts.find((a) => a.submitted_at) ? "puncte la ultimul test încheiat" : "încă nu există teste încheiate";
  $("parentResults").innerHTML = attempts.length ? attempts.filter((a) => a.submitted_at).slice(0, 5).map((a) => {
    const test = tests.find((t) => t.id === a.test_id);
    return `<div class="result-row"><div><h3>${escapeHtml(test?.title || "Test KOALA")}</h3><p>${niceDate(a.submitted_at)}</p></div><span class="badge">${a.score ?? 0} puncte</span></div>`;
  }).join("") : '<p class="empty-state">Încă nu există rezultate. Atribuie primul test după ce banca este validată.</p>';
  $("parentTests").innerHTML = renderTests(tests, attempts, true);
}
function renderTests(tests, attempts, isParent = false) {
  if (!tests.length) return '<p class="empty-state">Nu există teste aici momentan.</p>';
  return tests.map((test) => {
    const attempt = attempts.find((a) => a.test_id === test.id);
    const status = attempt?.submitted_at ? "Finalizat" : attempt ? "Început" : test.published ? "De rezolvat" : "Ciornă";
    const action = isParent ? "" : `<button class="button button-primary" data-start-test="${test.id}" type="button">${attempt?.submitted_at ? "Vezi rezultatul" : attempt ? "Continuă" : "Începe testul"}</button>`;
    return `<article class="test-row"><div><h3>${escapeHtml(test.title)}</h3><p>${test.duration_minutes} min${test.deadline ? " · "+niceDate(test.deadline) : ""}</p></div><div class="row-right"><span class="badge">${status}</span>${action ? `<div style="margin-top:8px">${action}</div>` : ""}</div></article>`;
  }).join("");
}
function resumableTest(tests, attempts) {
  // Attempts arrive newest first. Never fall back to an older unfinished test.
  const latest = attempts[0];
  if (!latest?.started_at || latest.submitted_at) return "";
  const test = tests.find(t => t.id === latest.test_id);
  return test ? renderTests([test], [latest]) : "";
}
let studentListVersion = 0;
async function loadStudent() {
  const version = ++studentListVersion;
  const [testsRes, attemptsRes] = await Promise.all([
    supabase.from("academy_tests").select("id,title,duration_minutes,deadline,published,student_id").eq("student_id", currentUser.id).eq("published", true),
    supabase.from("academy_attempts").select("id,test_id,student_id,score,submitted_at,started_at").eq("student_id", currentUser.id).order("started_at", { ascending: false }).limit(50)
  ]);
  if (testsRes.error) throw testsRes.error;
  if (attemptsRes.error) throw attemptsRes.error;
  const tests = testsRes.data || [];
  const attempts = attemptsRes.data || [];
  if (version !== studentListVersion) return;
  $("studentTests").innerHTML = resumableTest(tests, attempts);
  $("studentResults").innerHTML = attempts.filter((a) => a.submitted_at).length
    ? attempts.filter((a) => a.submitted_at).slice(0, 8).map((a) => {
      const test = tests.find((t) => t.id === a.test_id);
      return `<div class="result-row"><div><h3>${escapeHtml(test?.title || "Test KOALA")}</h3><p>${niceDate(a.submitted_at)}</p></div><span class="badge">${a.score ?? 0} puncte</span></div>`;
    }).join("")
    : '<p class="empty-state">Rezultatele testelor tale vor apărea aici.</p>';
}
async function generateTest(event) {
  event.preventDefault();
  const button = $("generateBtn");
  const count = Number($("questionCount").value);
  setBusy(button, true, "Pregătesc testul…");
  try {
    const { data: children, error: childrenError } = await supabase.from("academy_members")
      .select("user_id").eq("parent_id", currentUser.id).eq("role", "student").limit(1);
    if (childrenError) throw childrenError;
    if (!children?.length) throw new Error("Contul Emei nu este asociat contului de părinte.");
    const { data, error } = await supabase.rpc("academy_generate_test", {
      p_student: children[0].user_id,
      p_count: count,
      p_title: $("testTitle").value.trim() || null
    });
    if (error) throw error;
    toast("Testul a fost creat și sincronizat.");
    $("testTitle").value = "";
    await loadParent();
  } catch (error) {
    setNotice(errorText(error), true);
  } finally {
    button.dataset.label = 'Generează pentru Ema ↗';
    button.disabled = false;
    await loadParent().catch(() => {});
  }
}
async function bounded(builder, ms=10000) {
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),ms);
  try {return await (typeof builder?.abortSignal === "function" ? builder.abortSignal(controller.signal) : builder);}
  finally {clearTimeout(timeout);}
}
function parseIndex(value) {
  if (typeof value !== "number" && !(typeof value === "string" && /^\d+$/.test(value))) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}
function cleanAnswers(raw, questions) {
  const clean = {};
  for (const q of questions) {
    const n = parseIndex(raw?.[q.id]);
    if (n !== null && n < q.options.length) clean[q.id] = n;
  }
  return clean;
}
function stopKoalaView() {
  clearInterval(timerHandle);
  clearTimeout(saveHandle);
  timerHandle = saveHandle = null;
  koalaRun = null;
}
function setTestNotice(run, message, error=false) {
  if (koalaRun !== run) return;
  const el = $("testNotice");
  el.textContent = message;
  el.hidden = !message;
  el.classList.toggle("error",error);
}
function draft(run) {
  try {
    sessionStorage.setItem(run.draftKey,JSON.stringify({answers:run.answers,position:run.position,uncertain:run.uncertain}));
  } catch {}
}
function clearDraft(key) {try {sessionStorage.removeItem(key);} catch {}}
async function startTest(testId) {
  if (koalaOpening || koalaRun || !currentUser || $("appView").hidden) return;
  koalaOpening = true;
  const owner = currentUser.id;
  const canOpen = () => currentUser?.id === owner && !$("appView").hidden;
  try {
    const test = await bounded(supabase.from("academy_tests").select("id,title,duration_minutes,deadline,published").eq("id",testId).single());
    if (!canOpen()) return;
    if (test.error) throw test.error;
    const att = await bounded(supabase.rpc("academy_start_test",{p_test:testId}));
    if (!canOpen()) return;
    if (att.error) throw att.error;
    const attempt = Array.isArray(att.data) ? att.data[0] : att.data;
    if (!attempt?.id) throw new Error("Testul nu a putut fi deschis.");
    let list;
    try {
      list = await bounded(supabase.from("academy_questions").select("id,position,prompt,options,skill").eq("test_id",testId).order("position"));
    } catch (error) { list={error}; }
    if (!canOpen()) return;
    const questions = list.data || [];
    const key = "emani:koala:draft:"+owner+":"+attempt.id;
    if (attempt.submitted_at) {
      clearDraft(key);
      showResult(attempt,questions);
      return;
    }
    if (list.error) throw list.error;
    if (!questions.length || questions.some(q=>!Array.isArray(q.options)||q.options.length<2)) throw new Error("Întrebările nu s-au încărcat complet.");
    const end = Date.parse(attempt.started_at)+Number(test.data.duration_minutes)*60000;
    const deadline = test.data.deadline ? Date.parse(test.data.deadline) : NaN;
    if (!Number.isFinite(end)) throw new Error("Durata testului nu a putut fi verificată.");
    const saved = cleanAnswers(attempt.answers,questions);
    let local;
    try {local=JSON.parse(sessionStorage.getItem(key));} catch {}
    const answers={...saved,...cleanAnswers(local?.answers,questions)};
    const changed=Object.keys(answers).some(id=>answers[id]!==saved[id]);
    const position=Number.isInteger(local?.position)&&local.position>=0&&local.position<questions.length?local.position:0;
    const run={id:attempt.id,owner,questions,answers,position,expires:Number.isFinite(deadline)?Math.min(end,deadline):end,draftKey:key,
      rev:changed?1:0,savedRev:0,saveFlight:null,uncertain:Boolean(local?.uncertain),sending:false,leaving:false,confirm:false};
    koalaRun=run;
    $("testTitleDisplay").textContent=test.data.title;
    setTestNotice(run,run.uncertain?"Verifică dacă testul a fost primit înainte de a trimite din nou.":"");
    showView("testView");
    renderQuestion(run);
    startTimer(run);
    if(changed&&!run.uncertain&&Date.now()<run.expires)scheduleSave(run);
  } finally {koalaOpening=false;}
}
function koalaIllustrations(text) {
  const fruitRow = '🍎 🍎 🍐 🍐 🍐 🍌';
  if (text.includes(fruitRow)) {
    const [before, after] = text.split(fruitRow);
    return escapeHtml(before) + '<span style="display:block;white-space:nowrap;font-size:clamp(24px,8vw,42px);line-height:1.4">' + fruitRow.replaceAll(' ', '') + '</span>' + escapeHtml(after);
  }
  const iconHTML = value => escapeHtml(value).replace(/\p{Extended_Pictographic}\uFE0F?/gu, icon =>
    '<span style="display:inline-block;font-size:clamp(2rem,8vw,3rem);line-height:1.2;vertical-align:middle">'+icon+'</span>');
  const chunks = String(text).split(/\n\s*\n/);
  if(chunks.length===1)return iconHTML(chunks[0]);
  return chunks.map((chunk,i)=>'<span style="display:block;'+(i?'margin-top:.45em':'')+'">'+
    iconHTML(chunk)+'</span>').join('');
}

function editable(run) {
  return koalaRun===run&&!run.sending&&!run.leaving&&!run.uncertain&&Date.now()<run.expires;
}
function renderQuestion(run) {
  if (koalaRun!==run) return;
  const q=run.questions[run.position], count=run.questions.length, answered=Object.keys(run.answers).length;
  const canEdit=editable(run);
  const remaining=Math.max(0,count-answered);
  $("questionPosition").textContent="Întrebarea "+(run.position+1)+" din "+count;
  $("questionsRemaining").textContent=remaining===0?"Nicio întrebare rămasă":
    remaining===1?"1 întrebare rămasă":remaining+" întrebări rămase";
  const progress=$("testProgress");
  progress.setAttribute("aria-valuemax",String(count));
  progress.setAttribute("aria-valuenow",String(answered));
  progress.setAttribute("aria-valuetext",answered+" din "+count+" cu răspuns");
  $("progressBar").style.width=(count?Math.round(answered/count*100):0)+"%";
  $("previousBtn").disabled=!canEdit||run.position===0;
  $("nextBtn").hidden=run.position===count-1;
  $("nextBtn").disabled=!canEdit;
  $("submitBtn").hidden=run.position!==count-1&&!run.uncertain&&Date.now()<run.expires;
  $("submitBtn").disabled=run.sending||run.leaving;
  $("submitBtn").textContent=run.sending?"Se verifică…":run.uncertain?"Verifică trimiterea":"Trimit testul";
  $("backBtn").disabled=run.sending||run.leaving;
  $("submitConfirmation").hidden=!run.confirm;
  $("submitConfirmText").textContent="Întrebări fără răspuns: "+(count-answered)+". Trimiți testul așa?";
  $("questionCard").innerHTML='<p class="eyebrow">'+escapeHtml(q.skill||"ÎNTREBARE")+'</p><h2>'+koalaIllustrations(q.prompt)+'</h2>'+
    '<div class="answer-options">'+q.options.map((o,i)=>{
      const selected=run.answers[q.id]===i;
      return '<label class="answer-option'+(selected?' selected':'')+'"><input type="radio" name="answer" value="'+i+'"'+
        (selected?' checked':'')+(canEdit?'':' disabled')+'><span>'+koalaIllustrations(o)+'</span></label>';
    }).join('')+'</div>';
  for (const input of $("questionCard").querySelectorAll('input[name="answer"]')) {
    input.addEventListener("change",()=>{
      if (!editable(run)||q!==run.questions[run.position]) return;
      run.answers[q.id]=Number(input.value);
      run.rev++;
      run.confirm=false;
      draft(run);
      renderQuestion(run);
      scheduleSave(run);
    });
  }
}
function moveKoala(delta) {
  const run=koalaRun;
  if (!run||!editable(run)) return;
  run.position=Math.min(run.questions.length-1,Math.max(0,run.position+delta));
  run.confirm=false;
  draft(run);
  renderQuestion(run);
}
function scheduleSave(run) {
  clearTimeout(saveHandle);
  saveHandle=setTimeout(()=>{
    if(koalaRun!==run||run.sending||run.leaving) return;
    saveKoala(run).catch(()=>setTestNotice(run,"Răspunsurile nu sunt încă sincronizate. Poți continua; se reîncearcă la următorul răspuns.",true));
  },run.expires-Date.now()<10000?0:450);
}
async function saveKoala(run) {
  if (koalaRun!==run||run.uncertain) return;
  if (run.saveFlight) {
    await run.saveFlight;
    if(koalaRun===run&&!run.sending&&run.savedRev<run.rev) return saveKoala(run);
    return;
  }
  if (run.savedRev>=run.rev) return;
  const rev=run.rev, snapshot={...run.answers};
  const flight=(async()=>{
    const {error}=await bounded(supabase.rpc("academy_save_answers",{p_attempt:run.id,p_answers:snapshot}));
    if(error) throw error;
    run.savedRev=rev;
    if(!run.sending&&!run.leaving&&run.rev===rev)setTestNotice(run,"Răspunsuri sincronizate.");
  })();
  run.saveFlight=flight;
  try {await flight;} finally {if(run.saveFlight===flight)run.saveFlight=null;}
}
function startTimer(run) {
  clearInterval(timerHandle);
  const tick=()=>{
    if(koalaRun!==run)return;
    const seconds=Math.max(0,Math.ceil((run.expires-Date.now())/1000));
    $("timerLabel").textContent=String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
    if(seconds===0){
      clearInterval(timerHandle);
      timerHandle=null;
      run.confirm=false;
      renderQuestion(run);
      if(!run.uncertain)void submitTest(true);
    }
  };
  timerHandle=setInterval(tick,1000);
  tick();
}
async function readReceipt(run) {
  const {data,error}=await bounded(supabase.from("academy_attempts")
    .select("id,score,submitted_at,answers").eq("id",run.id).eq("student_id",run.owner).single());
  if(error||data?.id!==run.id) throw error||new Error("Rezultat indisponibil.");
  return data;
}
async function submitTest(confirmed) {
  const run=koalaRun;
  if(!run||run.sending||run.leaving)return;
  const expired=Date.now()>=run.expires;
  if(!confirmed&&!expired&&!run.uncertain&&Object.keys(run.answers).length<run.questions.length){
    run.confirm=true;
    renderQuestion(run);
    return;
  }
  run.confirm=false;
  run.sending=true;
  clearTimeout(saveHandle);
  setTestNotice(run,run.uncertain?"Verific dacă testul a fost primit…":"Trimit răspunsurile…");
  renderQuestion(run);
  let result;
  try {
    if(run.saveFlight)await run.saveFlight.catch(()=>{});
    if(koalaRun!==run)return;
    if(run.uncertain)result=await readReceipt(run);
    if(koalaRun!==run)return;
    if(!result?.submitted_at){
      run.uncertain=true;
      draft(run);
      const {data,error}=await bounded(supabase.rpc("academy_submit_test",{p_attempt:run.id,p_answers:{...run.answers}}));
      if(error) throw error;
      result=Array.isArray(data)?data[0]:data;
      if(result?.id!==run.id||!result.submitted_at)result=await readReceipt(run);
      if(!result?.submitted_at)throw new Error("Trimitere neconfirmată.");
    }
  } catch {
    if(koalaRun!==run)return;
    try {const saved=await readReceipt(run);if(saved.submitted_at)result=saved;} catch {}
    if(koalaRun!==run)return;
    if(!result?.submitted_at){
      run.sending=false;
      setTestNotice(run,"Trimiterea nu a putut fi confirmată. Răspunsurile rămân aici. Apasă «Verifică trimiterea» după ce revine conexiunea.",true);
      renderQuestion(run);
      return;
    }
  }
  if(koalaRun!==run)return;
  clearDraft(run.draftKey);
  stopKoalaView();
  showResult(result,run.questions,expired);
}
function showResult(attempt, questions, expired=false) {
  const score=parseIndex(attempt.score),total=questions.length;
  const message=$("resultMessage");
  const description=expired?"Timpul a expirat. Punctajul se bazează pe răspunsurile înregistrate.":"Testul a fost trimis.";
  $("resultScore").textContent=score===null?"Punctaj indisponibil":total?score+" / "+total:score+" puncte";
  message.textContent=description;
  const review=document.createElement("div");
  review.setAttribute("aria-live","polite");
  $("answerReview").replaceChildren(review);
  showView("resultView");
  window.scrollTo(0,0);
  const current=()=>review.isConnected&&!$("resultView").hidden;
  const safe=value=>koalaIllustrations(typeof value==="string"?value:String(value??""));
  async function load(){
    if(!current())return;
    if(!total){review.textContent="Redeschide rezultatul din lista de teste pentru a vedea întrebările.";return;}
    review.textContent="Se încarcă răspunsurile…";
    try {
      const {data,error}=await bounded(supabase.from("academy_answer_keys").select("question_id,correct_index,explanation").in("question_id",questions.map(q=>q.id)));
      if(error)throw error;
      if(!current())return;
      const keys=new Map((data||[]).map(k=>[k.question_id,k]));
      let missing=0, correct=0;
      review.innerHTML=questions.map((q,i)=>{
        const choices=Array.isArray(q.options)?q.options:[];
        const key=keys.get(q.id),target=parseIndex(key?.correct_index),chosen=parseIndex(attempt.answers?.[q.id]);
        const hasKey=target!==null&&choices[target]!=null,hasChoice=chosen!==null&&choices[chosen]!=null;
        const right=hasKey&&hasChoice&&target===chosen,wrong=hasKey&&hasChoice&&!right;
        if(!hasKey)missing++;
        if(right)correct++;
        const label=right?"✓ Corect":wrong?"✗ Greșit":!hasChoice?"Fără răspuns":"Neverificat";
        return '<div class="review-item '+(right?'correct':wrong?'wrong':'')+'"><strong>'+(i+1)+'. '+safe(q.prompt)+'</strong><span'+
          (wrong?' style="color:#a51f31;font-weight:700"':'')+'>'+label+(hasChoice?': '+safe(choices[chosen]):'')+'</span><br>'+
          (hasKey?'<span>Răspuns corect: '+safe(choices[target])+'</span>':'<span>Cheia de răspuns nu este disponibilă.</span>')+
          (hasKey&&key?.explanation?'<br><span>'+escapeHtml(key.explanation)+'</span>':'')+'</div>';
      }).join('');
      message.textContent=description+(missing?" Unele chei lipsesc; punctajul afișat este cel înregistrat.":score!==null&&score!==correct?" Punctajul înregistrat diferă de răspunsurile verificate.":score===total&&correct===total?" Ai răspuns corect la toate.":"");
    } catch {
      if(!current())return;
      review.textContent="Testul rămâne trimis. Nu am putut încărca explicațiile.";
      control(review,"Reîncearcă afișarea răspunsurilor",()=>{void load();});
    }
  }
  void load();
}
async function returnHome() {
  const run=koalaRun;
  if(run?.sending||run?.leaving)return;
  if(run){
    run.leaving=true;
    run.confirm=false;
    clearTimeout(saveHandle);
    renderQuestion(run);
    try {if(!run.uncertain)await saveKoala(run);}
    catch {
      if(koalaRun!==run)return;
      run.leaving=false;
      setTestNotice(run,"Răspunsurile nu sunt încă sincronizate. Reîncearcă după ce revine conexiunea.",true);
      renderQuestion(run);
      return;
    }
    if(koalaRun!==run)return;
    if(!run.uncertain)clearDraft(run.draftKey);
  }
  const fromResult=!$("resultView").hidden;
  stopKoalaView();
  showView("appView");
  if(fromResult)window.scrollTo(0,0);
  await (membership.role==="parent"?loadParent():loadStudent());
}
$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("loginForm").querySelector('button[type="submit"]');
  setBusy(button, true, "Se conectează…");
  $("authMessage").textContent = "";
  try {
    const { error } = await supabase.auth.signInWithPassword({
      email: $("email").value.trim(), password: $("password").value
    });
    if (error) throw error;
    $("password").value = "";
    await loadApp();
  } catch (error) {
    $("authMessage").textContent = errorText(error);
  } finally { button.dataset.label = "Autentificare →"; button.disabled = false; }
});
$("generateForm").addEventListener("submit", generateTest);
$("questionCount").addEventListener("change", () => loadParent().catch((e) => setNotice(errorText(e), true)));
$("signOutBtn").addEventListener("click", async () => { stopKoalaView(); await supabase.auth.signOut(); currentUser = null; membership = null; $("accountArea").hidden = true; showView("authView"); });
$("previousBtn").addEventListener("click", () => moveKoala(-1));
$("nextBtn").addEventListener("click", () => moveKoala(1));
$("submitBtn").addEventListener("click", () => {void submitTest(false);});
$("submitConfirmedBtn").addEventListener("click", () => {void submitTest(true);});
$("submitCancelBtn").addEventListener("click", () => {if(koalaRun){koalaRun.confirm=false;renderQuestion(koalaRun);}});
$("backBtn").addEventListener("click", () => returnHome().catch((e) => setNotice(errorText(e), true)));
for (const id of ["resultBackTopBtn","resultBackBtn"]) {
  $(id).addEventListener("click", () => returnHome().catch((e) => setNotice(errorText(e), true)));
}
document.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-start-test]");
  if (!button || koalaOpening) return;
  button.disabled = true;
  try { await startTest(button.dataset.startTest); }
  catch (error) { setNotice(errorText(error), true); }
  finally {button.disabled = false;}
});
supabase.auth.onAuthStateChange((_event, session) => {
  if (session?.user && !currentUser) queueMicrotask(() => loadApp());
});
loadApp().catch((error) => { showView("authView"); $("authMessage").textContent = errorText(error); });


const practiceButton = document.createElement('button');
practiceButton.type = 'button';
practiceButton.className = 'button button-primary';
practiceButton.textContent = 'Simulare\nKOALA';
practiceButton.addEventListener('click', async () => {
  setBusy(practiceButton, true, 'Se generează…');
  try {
    const { data, error } = await bounded(supabase.rpc('academy_generate_test', {
      p_student: currentUser.id, p_count: 35, p_title: 'Simulare KOALA · ' + new Date().toLocaleString('ro-RO')
    }),15000);
    if (error) throw error;
    const test=Array.isArray(data)?data[0]:data;
    if (!test?.test_id || Number(test.item_count)!==35 || Number(test.duration_minutes)!==45) throw new Error("Simularea de 35 de întrebări nu a putut fi confirmată.");
    ++studentListVersion;
    $("studentTests").replaceChildren();
    await startTest(test.test_id);
  } catch (error) { setNotice(errorText(error), true); }
  finally { setBusy(practiceButton, false); }
});


$('questionCount').replaceChildren(new Option('35 întrebări · 45 minute','35'));
const panel = document.createElement('section');
$('studentTests').before(panel);
function shuffle(items){ const copy=[...items]; for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy; }
function control(host,label,click){const b=document.createElement('button');b.type='button';b.className='button button-primary';b.textContent=label;b.onclick=click;host.append(b);return b;}
const menu=document.createElement('div'), exercise=document.createElement('div');panel.append(menu,exercise);
menu.className='practice-menu';
menu.append(practiceButton);
control(menu,'Simulare\nCambridge',moversHome);
control(menu,'A1 Vocabulary',()=>{
  const queues=new Map();
  const remaining=[];queues.set('all',remaining);
  // Merge identical cards across the two source lists without collapsing different meanings.
  const cardsByKey=new Map(Object.values(VOCABULARY).flat().map(card=>[JSON.stringify(card),card]));
  const cardBank=[...cardsByKey.values()].sort((a,b)=>a[0].localeCompare(b[0],'en'));
  const label=(tag,value,parent)=>{
    const node=document.createElement(tag);node.textContent=value;parent.append(node);return node;
  };
  const clean=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const variants=value=>clean(value).replace(/\([^)]*\)/g,'').split(/\s*[\/;,]\s*/).map(x=>x.trim()).filter(Boolean);
  function selection(){
    exercise.replaceChildren();
    label('h3','A1 Vocabulary',exercise);
    const info=label('p','',exercise);
    const actions=document.createElement('div');exercise.append(actions);
    const begin=control(actions,'Practise 10 cards',()=>round());
    control(actions,'View the full list',()=>study());
    function update(){
      info.textContent=cardBank.length+' cards. Names are for reading only.';
      begin.textContent=remaining.length&&remaining.length<10?'Practise '+remaining.length+(remaining.length===1?' card':' cards'):'Practise 10 cards';
    }
    update();
  }
  function study(){
    exercise.replaceChildren();
    label('h3','Full vocabulary list · A1',exercise);
    control(exercise,'Back to Vocabulary',selection);
    const field=document.createElement('label');field.textContent='Search in English or Romanian';
    const query=document.createElement('input');query.type='search';query.autocomplete='off';
    query.placeholder='Try “pencil” or “animals”';field.append(query);exercise.append(field);
    const count=label('p','',exercise);count.setAttribute('aria-live','polite');
    const list=document.createElement('div');exercise.append(list);
    const source=Object.values(VOCABULARY).flat();
    const topics=VOCAB_TOPICS.map(([title,section,indices])=>{
      const members=new Set(indices.map(i=>cardsByKey.get(JSON.stringify(source[i]))));
      return {title,section,cards:cardBank.filter(c=>members.has(c))};
    });
    function draw(){
      const q=clean(query.value.trim());
      const found=new Set();
      let heading='';
      list.replaceChildren();
      for(const {title,section,cards} of topics){
        const rows=cards.filter(([en,ro,hint])=>!q||clean(title+' '+en+' '+ro+' '+hint).includes(q));
        if(!rows.length)continue;
        if(heading!==section){heading=section;label('h3',section,list);}
        const group=document.createElement('details');
        group.className='vocab-topic';
        const summary=label('summary',title,group);
        label('span',String(rows.length),summary);
        const entries=document.createElement('ul');
        for(const card of rows){
          found.add(card);
          const [en,ro,hint]=card;
          const item=label('li','',entries);
          label('strong',en,item).lang='en';
          item.append((hint?' ('+hint+')':'')+' — ');
          label('span',ro,item).lang='ro';
        }
        const practice=cards.filter(c=>c[3]!=='name');
        if(practice.length){
          if(!queues.has(title))queues.set(title,[]);
          control(group,'Practise '+title,()=>round(practice,title,queues.get(title)));
        }
        group.append(entries);group.open=!!q;list.append(group);
      }
      count.textContent=!found.size?'No matches. Try another word.':
        found.size+' of '+cardBank.length+' unique cards. Some appear in more than one group.';
    }
    query.oninput=draw;draw();
  }
  function round(bank=cardBank.filter(card=>card[3]!=='name'),topic='',remaining=queues.get('all')){
    if(!remaining.length)remaining.push(...shuffle(bank));
    const cards=remaining.splice(0,10);
    let at=0,score=0;
    function ask(){
      exercise.replaceChildren();
      if(at===cards.length){
        label('h3','Round complete!',exercise);
        label('p','Score: '+score+' of '+cards.length,exercise);
        control(exercise,'Practise more cards',()=>round(bank,topic,remaining));
        control(exercise,'Back to Vocabulary',selection);
        return;
      }
      const [en,ro,hint,kind]=cards[at];
      control(exercise,'Back to Vocabulary',()=>{
        remaining.unshift(...cards.slice(at));
        selection();
      });
      label('p',(topic||'A1')+' · '+(at+1)+'/'+cards.length,exercise);
      label('h3','What does “'+en+'” mean?',exercise);
      if(hint)label('p','Context: '+hint,exercise);
      const answers=new Set(cardBank.filter(row=>row[0].toLowerCase()===en.toLowerCase())
        .flatMap(row=>variants(row[1])));
      const candidates=[...shuffle(bank.filter(row=>row[0]!==en)),...shuffle(cardBank.filter(row=>row[3]!=='name'&&row[0]!==en&&!bank.includes(row)))];
      const pool=kind?[...candidates.filter(row=>row[3]===kind),...candidates]:candidates;
      const wrong=[];
      for(const row of pool){
        const alternatives=variants(row[1]);
        if(wrong.includes(row[1])||row[1]===ro||alternatives.some(x=>answers.has(x)))continue;
        wrong.push(row[1]);
        for(const v of alternatives)answers.add(v);
        if(wrong.length===2)break;
      }
      const buttons=[];
      for(const value of shuffle([ro,...wrong])){
        buttons.push(control(exercise,value,()=>{
          for(const b of buttons){
            b.disabled=true;
            const right=b.textContent===ro;
            if(right||b.textContent===value){
              b.style.background=right?'#146740':'#a51f31';
              b.style.color='white';b.style.opacity='1';
              b.textContent=(right?'✓ ':'✗ ')+b.textContent;
            }
          }
          const correct=value===ro;
          if(correct)score++;
          at++;
          const feedback=label('p',correct?'Correct!':'Correct answer: '+ro+'.',exercise);
          feedback.setAttribute('role','status');
          control(exercise,'Next',ask);
          void Promise.resolve(supabase.from('academy_practice_log')
            .insert({mode:'Vocabular',concept:en,correct}))
            .then(({error})=>{if(error&&feedback.isConnected)feedback.append(' Your progress could not be saved.');})
            .catch(()=>{if(feedback.isConnected)feedback.append(' Your progress could not be saved.');});
        }));
        buttons.at(-1).lang='ro';
      }
    }
    ask();
  }
  selection();
});

const grammarSessions=new Map();
control(menu,'A1–A2 Grammar',()=>{
  const root=document.createElement('section');
  root.lang='en';root.className='grammar';
  exercise.replaceChildren(root);
  function add(tag,text,parent=root){
    const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
  }
  function page(title){
    root.replaceChildren();
    const heading=add('h3',title);heading.tabIndex=-1;heading.focus({preventScroll:true});
    if(root.getBoundingClientRect().top<0)root.scrollIntoView({block:'start'});
  }
  const owner=currentUser.id;
  const cacheKey='emani:grammar:history:1:'+owner;
  const legacy=new Map([['are / is',13],['A sau an?',2],['has / have',11],['play / plays',11],['There is sau there are?',16]]);
  const concepts=new Map();
  for(const t of grammar){
    concepts.set(t.title,{topic:t.id});
    t.groups.forEach((g,rule)=>g.forEach((q,i)=>{
      const name=t.title+' | '+rule+'.'+i;
      concepts.set(name,{topic:t.id,rule,q});
      q.concept=name;
    }));
  }
  for(const [name,topic] of legacy)concepts.set(name,{topic});
  let sync='Loading your progress…';
  if(!grammarSessions.has(owner)){
    let saved=[];
    try{saved=JSON.parse(localStorage.getItem(cacheKey));}catch{}
    grammarSessions.set(owner,Array.isArray(saved)?saved.filter(r=>r&&concepts.has(r.concept)):[]);
  }
  const history=grammarSessions.get(owner);
  function merge(rows){
    const unique=new Map();
    for(const row of [...rows,...history]){
      if(concepts.has(row.concept)&&typeof row.correct==='boolean'&&!unique.has(row.id))unique.set(row.id,row);
    }
    const sizes=new Map();
    const trimmed=[...unique.values()].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)).filter(row=>{
      const id=concepts.get(row.concept).topic;
      sizes.set(id,(sizes.get(id)||0)+1);
      return sizes.get(id)<=10;
    });
    history.splice(0,history.length,...trimmed);
    try{localStorage.setItem(cacheKey,JSON.stringify(history.filter(r=>!r.pending)));}catch{}
  }
  const recent=t=>history.filter(r=>concepts.get(r.concept).topic===t.id);
  async function loadHistory(){
    try{
      for(let offset=0;currentUser?.id===owner;offset+=500){
        const {data,error}=await bounded(supabase.from('academy_practice_log')
          .select('id,concept,correct,created_at').eq('student_id',owner).eq('mode','Gramatică')
          .order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+499));
        if(error)throw error;
        merge(data);
        if(data.length<500||history.length===grammar.length*10)break;
      }
      sync='';
    }catch{sync='Could not load online progress. Using results on this device.';}
    refresh();
  }
  let refresh=()=>{};
  function adaptiveSet(last){
    const used=new Set(last),chosen=[],perTopic=new Map(),perRule=new Map();
    const ranked=shuffle(grammar).flatMap(t=>{
      const rows=recent(t);
      const errors=rows.reduce((n,r,i)=>n+(r.correct?0:10-i),0);
      return shuffle(t.groups).map(group=>{
        const attempts=rows.filter(r=>group.includes(concepts.get(r.concept).q));
        const latest=attempts[0];
        const gap=latest&&!latest.correct?100:0;
        const pool=shuffle(group).filter(q=>!used.has(q.prompt));
        const seen=q=>attempts.some(r=>r.concept===q.concept);
        pool.sort((a,b)=>Number(seen(a))-Number(seen(b))+2*(Number(a.concept===latest?.concept)-Number(b.concept===latest?.concept)));
        return {t,group,pool,priority:gap+(latest?.correct?0:errors),coverage:rows.length};
      });
    });
    function take(item,max){
      const {t,group,pool}=item;
      if(!pool.length||(perTopic.get(t)||0)>=max||(perRule.get(group)||0)>=2)return;
      chosen.push(pool.shift());
      perTopic.set(t,(perTopic.get(t)||0)+1);
      perRule.set(group,(perRule.get(group)||0)+1);
    }
    // Reserve at least four questions for less practised lessons.
    ranked.sort((a,b)=>b.priority-a.priority);
    for(let pass=0;pass<2;pass++)for(const item of ranked){
      if(chosen.length<6&&item.priority)take(item,3);
    }
    ranked.sort((a,b)=>a.coverage-b.coverage);
    for(const item of ranked)if(chosen.length<10)take(item,1);
    return shuffle(chosen);
  }
  function home(){
    page('A1–A2 Grammar');
    const note=add('p','');
    control(root,'Adaptive test · 10 questions',()=>start(null,true));
    const status=add('small','');status.setAttribute('role','status');
    control(root,'Mixed test · 10 questions',()=>start());
    const search=add('input','');search.type='search';search.placeholder='Find a lesson';search.setAttribute('aria-label','Find a lesson');
    const count=add('p','');count.setAttribute('role','status');
    add('p','Each bar shows how many of your last 10 answers in that lesson were correct.');
    const list=add('div','');
    function draw(){
      list.replaceChildren();
      const query=search.value.trim().toLowerCase();
      const matches=grammar.filter(t=>(t.title+' '+t.rule+' '+t.groups.map(g=>g[0].why).join(' ')).toLowerCase().includes(query));
      count.textContent=matches.length?matches.length+' of '+grammar.length+' lessons':'No lessons found. Try another word.';
      for(const topic of matches){
        const group=add('details','',list);group.className='vocab-topic';
        const summary=add('summary',topic.title,group);
        const info=add('small','',summary);
        const rows=recent(topic),right=rows.filter(r=>r.correct).length;
        info.textContent=rows.length?right+' / '+rows.length+' correct · '+Math.round(100*right/rows.length)+'%':'Not started';
        if(rows.length){
          const bar=add('progress','',summary);
          bar.max=rows.length;bar.value=right;bar.setAttribute('aria-label',topic.title+' accuracy');
        }
        add('p',topic.rule,group);
        add('p','Example: '+topic.example,group);
        control(group,'Practise · 10 questions',()=>start(topic));
      }
    }
    refresh=()=>{
      if(!list.isConnected)return;
      status.textContent=sync;
      note.textContent=history.some(r=>!r.correct)?'Your adaptive test reviews tricky rules and includes new practice.':'Try an adaptive test. Start with a mix of lessons and see what to practise next.';
      const open=[...list.querySelectorAll('details[open]')].map(g=>g.querySelector('summary').firstChild.textContent);
      draw();
      for(const g of list.children)if(open.includes(g.querySelector('summary').firstChild.textContent))g.open=true;
    };
    search.oninput=draw;refresh();
    const source=add('a','Explore A1–A2 grammar on British Council LearnEnglish');
    source.href='https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2';
    source.target='_blank';source.rel='noopener noreferrer';
  }
  function complete(q){
    return q.prompt.replace('___',q.choices[0]==='no article'?'':q.choices[0]).replace(/ +/g,' ');
  }
  function start(topic,adaptive=false){
    const key='emani:grammar:v1:'+owner+':'+(adaptive?'adaptive':topic?.id??'mixed');
    let last=[];
    try{const data=JSON.parse(localStorage.getItem(key));if(Array.isArray(data))last=data;}catch{}
    const fresh=pool=>shuffle(pool.filter(q=>!last.includes(q.prompt)));
    const questions=adaptive?adaptiveSet(last):topic?shuffle(topic.groups.flatMap(group=>fresh(group).slice(0,2))):
      shuffle(grammar).slice(0,10).map(t=>fresh(t.groups.flat())[0]);
    try{localStorage.setItem(key,JSON.stringify(questions.map(q=>q.prompt)));}catch{}
    const mistakes=[];
    let index=0,unsaved=false;
    const warning=()=>{if(!root.querySelector('.save-warning'))add('p','Some answers could not be saved. You can keep practising.').className='save-warning';};
    function show(){
      const q=questions[index];
      if(!q){
        page('Score: '+(10-mistakes.length)+' / 10');
        add('p',mistakes.length?'Let’s review your answers.':'Excellent! All 10 answers are correct.');
        control(root,'New test',()=>start(topic,adaptive));
        if(!adaptive)control(root,'Adaptive test · 10 questions',()=>start(null,true));
        control(root,'Back to Grammar',home);
        for(const [card,answer] of mistakes){
          add('h4',card.title);
          add('p',card.prompt);
          add('p','Your answer: '+answer).className='incorrect';
          add('strong',complete(card));
          add('p',card.why);
        }
        if(unsaved)warning();
        return;
      }
      page(q.title);
      const progress=add('progress','');progress.max=10;progress.value=index;progress.setAttribute('aria-label','Questions answered');
      add('p','Question '+(index+1)+' of 10');
      add('h4',q.prompt);
      const answers=add('div','');answers.className='grammar-options';
      const feedback=add('div','');feedback.setAttribute('role','status');
      let locked=false;
      for(const choice of shuffle(q.choices)){
        control(answers,choice,()=>{
          if(locked)return;
          locked=true;
          const correct=choice===q.choices[0];
          if(!correct)mistakes.push([q,choice]);
          for(const btn of answers.children){
            btn.disabled=true;
            const right=btn.textContent===q.choices[0];
            if(right||btn.textContent===choice){
              btn.classList.add(right?'right':'wrong');
              btn.prepend(right?'✓ ':'✗ ');
            }
          }
          progress.value=++index;
          add('strong',correct?'Correct!':'Correct answer: '+q.choices[0],feedback);
          add('p',complete(q),feedback);add('p',q.why,feedback);
          const next=control(feedback,index===10?'See results':'Next',show);
          if(next.getBoundingClientRect().bottom>innerHeight)feedback.scrollIntoView({block:'nearest'});
          const fail=()=>{unsaved=true;pending.pending=false;merge([]);if(feedback.isConnected)warning();};
          const pending={pending:true,id:crypto.randomUUID(),concept:q.concept,correct,created_at:new Date().toISOString()};
          merge([pending]);
          if(currentUser?.id!==owner){fail();return;}
          bounded(supabase.from('academy_practice_log').insert({student_id:owner,mode:'Gramatică',concept:q.concept,correct})
            .select('id,concept,correct,created_at').single()).then(({data,error})=>{
              if(error||!data){fail();return;}
              const pos=history.indexOf(pending);if(pos!==-1)history.splice(pos,1);
              merge([data]);
            }).catch(fail);
        });
      }
      control(root,'Back to Grammar',home).classList.add('grammar-back');
    }
    show();
  }
  home();
  void loadHistory();
});
// Original Movers practice: a picnic in the park.
function moversHome() {
  exercise.innerHTML = '<h3>Cambridge</h3><p>A picnic in the park · Antrenament EMANI</p>';
  control(exercise,'Reading & Writing',()=>{
    exercise.innerHTML='<h3>Read and write one word</h3><p style="font-size:2rem" aria-label="A picnic basket with three pears and two apples">🧺　🍐🍐🍐　🍎🍎</p><p>Lucy and Ben take this basket to the park. Lucy wants to share the green fruit with her friends.</p><label>Complete the sentence: Lucy wants to share the <input aria-label="Missing word" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="one word">.</label>';
    const input=exercise.querySelector('input');
    let retried=false; const hint=document.createElement('p');exercise.append(hint);
    const b=control(exercise,'Verifică',()=>{if(!input.value.trim()){input.focus();return;} const ok=input.value.trim().toLowerCase()==='pears'; if(!ok&&!retried){retried=true;hint.textContent='Privește fructele verzi. Scrie numele lor în engleză, la plural. Mai încearcă o dată.';input.select();return;} b.disabled=true;input.disabled=true;moversResult('Reading',retried?'picnic-pears-hint':'picnic-pears',ok,ok?'Corect! Pears.':'Răspuns corect: pears. Sunt mai multe pere, deci folosim pluralul.');});
  });
  control(exercise,'Listening',()=>{
    const lines=['Shall we meet at the playground, Lucy?', 'It is very busy there today, Ben. Let us meet by the lake.', 'Good idea! I will bring the picnic basket.'];
    const options=['At the playground','By the lake','At school'];
    const answer='By the lake';
    exercise.innerHTML='<h3 lang="en">Listen to Lucy and Ben</h3><p lang="en">Where will they meet?</p>';
    const audio=document.createElement('audio');
    audio.preload='none';
    audio.src='./assets/movers-picnic-listening.mp3';
    exercise.append(audio);
    const status=document.createElement('p');
    status.setAttribute('role','status');
    status.textContent='Ascultă dialogul până la capăt înainte să alegi.';
    let played=false, retried=false, done=false;
    const play=control(exercise,'▶ Ascultă dialogul',async()=>{
      if(done)return;
      play.disabled=true;
      status.textContent='Se încarcă dialogul…';
      try {
        if(audio.error)audio.load();
        if(audio.ended)audio.currentTime=0;
        await audio.play();
      } catch (_) { audioError(); }
    });
    exercise.append(status);
    const choices=document.createElement('div');
    choices.lang='en';
    exercise.append(choices);
    const buttons=options.map(word=>control(choices,word,()=>{
      if(!played||done)return;
      const ok=word===answer;
      if(!ok&&!retried){
        retried=true;
        status.textContent='Mai încearcă o dată. Ascultă unde propune Lucy să se întâlnească.';
        return;
      }
      done=true;
      audio.pause();
      play.disabled=true;
      buttons.forEach(b=>b.disabled=true);
      status.textContent='';
      const transcript=document.createElement('details');
      const summary=document.createElement('summary');
      summary.textContent='Vezi transcrierea';
      transcript.append(summary,...lines.map((line,i)=>{const p=document.createElement('p');p.lang='en';p.textContent=(i===1?'Lucy: ':'Ben: ')+line;return p;}));
      exercise.append(transcript);
      moversResult('Listening',retried?'picnic-lake-hint':'picnic-lake',ok,ok?(retried?'Corect la a doua încercare: By the lake.':'Corect din prima: By the lake.'):'Răspuns corect: By the lake.');
    }));
    buttons.forEach(b=>b.disabled=true);
    function audioError(){
      if(done||!audio.isConnected)return;
      play.disabled=false;
      play.textContent='Încearcă redarea din nou';
      status.textContent='Dialogul nu s-a putut reda. Verifică sunetul și conexiunea, apoi încearcă din nou.';
    }
    audio.addEventListener('playing',()=>{
      if(!done&&audio.isConnected)status.textContent='Ascultă dialogul până la capăt.';
    });
    audio.addEventListener('pause',()=>{
      if(done||audio.ended||audio.error||!audio.isConnected)return;
      play.disabled=false;
      play.textContent='▶ Continuă ascultarea';
      status.textContent='Redarea s-a oprit. Apasă ca să continui.';
    });
    audio.addEventListener('ended',()=>{
      if(done||!audio.isConnected)return;
      played=true;
      play.disabled=false;
      play.textContent='▶ Ascultă din nou';
      buttons.forEach(b=>b.disabled=false);
      status.textContent='Acum alege locul întâlnirii.';
    });
    audio.addEventListener('error',audioError);
    const observer=new MutationObserver(()=>{
      if(!audio.isConnected){audio.pause();observer.disconnect();}
    });
    observer.observe(exercise,{childList:true});
  });
  control(exercise,'Speaking · Exersează singură',()=>basketSpeaking(0));
}
function assessBasketSpeech(heard, step) {
  const t = heard.toLowerCase().replace(/[’‘]/g, "'").replace(/\bbascket\b/g,'basket')
    .replace(/[^a-z0-9']+/g,' ').trim().replace(/\bbasket no (?=\d|one\b|two\b)/g,'basket number ');
  if (!t || /\b(no|not|never|without|zero|none)\b|n't\b/.test(t)) return 'unverified';
  const target = step ? /\bpears?\b/ : /\bapples?\b/;
  const other = step ? /\bapples?\b/ : /\bpears?\b/;
  if (other.test(t)) return 'fruit';
  if (!target.test(t)) return 'unverified';

  // A number directly before the fruit describes quantity, even in "first basket two apples".
  const rest = t.replace(/\b(first|second|1st|2nd) one\b/g,'$1 basket').replace(/\b(two|2) (?=(?:(?:red|green|yellow) )?(?:apples?|pears?)\b)/g,'paircount ');
  if (/\b(one|three|four|five|six|seven|eight|nine|ten|\d+) (?:red |green |yellow )?(?:apples?|pears?)\b/.test(rest)) return 'quantity';
  let wrongBasket = false;
  const words = rest.replace(/\bbasket (?:number )?(one|two|\d+)\b|\b(first|1st|second|2nd|third|3rd|other)\b/g, (_,number,ordinal)=>{
    const valid = step ? ['second','2nd','two','2'] : ['first','1st','one','1'];
    if (!valid.includes(number || ordinal)) wrongBasket=true;
    return ' ';
  }).trim();
  if (wrongBasket) return 'basket';
  if (/\b(one|three|four|five|six|seven|eight|nine|ten|\d+)\b/.test(words)) return 'quantity';
  // Keep unrelated statements and ambiguous transcripts out of automatic scoring.
  const allowed = new Set("i can see that there are is there's there're they they're the in inside has contains basket apples apple pears pear and here paircount two red green yellow".split(' '));
  if (words.split(/\s+/).some(w=>!allowed.has(w))) return 'unverified';
  return 'correct';
}
let appleSpeechAttempted=false;
function basketSpeaking(step) {
  const appleMobile=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const fruit = step ? 'pears' : 'apples';
  const basket = step ? 'second' : 'first';
  const model = 'There are two '+fruit+' in the '+basket+' basket.';
  exercise.innerHTML = '<h3 lang="en">Describe the baskets · '+(step+1)+'/2</h3><p style="font-size:2rem" role="img" aria-label="Coșurile unu și doi, fiecare cu câte două fructe">1 · 🧺 🍎 🍎<br>2 · 🧺 🍐 🍐</p><p lang="en">What fruit can you see in the '+basket+' basket?</p><p>Spune numele fructelor sau răspunde într-o propoziție. Aplicația verifică textul transcris, nu pronunția.</p><p role="status"></p>';
  const status = exercise.querySelector('[role=status]');
  const feedback = document.createElement('p');
  feedback.setAttribute('aria-live','polite');
  const row = document.createElement('div'); exercise.append(feedback,row);
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let timer;
  function readyForRetry(){
    mic.disabled=false;
    mic.textContent='Vorbește din nou';
    if(appleMobile)keyboard.style.display='none';
  }
  function waitForSpeech(current, delay) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!active || rec !== current) return;
      stop();
      readyForRetry();
      if (!heard) status.textContent='Nu am primit un răspuns. Apasă „Vorbește din nou” sau „Exersează fără microfon”.';
    }, delay);
  }
  let rec = null, heard = '', mic, confirm, active = true;
  function stop() {
    clearTimeout(timer);
    if (!rec) return;
    const old = rec; rec = null;
    old.onstart = old.onresult = old.onerror = old.onend = null;
    try { old.abort(); } catch { /* The browser may have stopped already. */ }
  }
  const observer = new MutationObserver(() => { if (!row.isConnected) { active=false; stop(); observer.disconnect(); } });
  observer.observe(exercise,{childList:true});
  const finish = verified => {
    if(!active)return;
    active = false; stop(); observer.disconnect(); row.replaceChildren();
    moversResult('Speaking',verified?'picnic-'+basket:'picnic-repeat',verified?true:null,
      verified?'Ai identificat fructul corect! Într-o propoziție poți spune: '+model:'Ai exersat după model. Răspunsul oral nu a fost verificat.',
      step===0?()=>basketSpeaking(1):moversHome,step===0?'Continuă cu al doilea coș':'Înapoi la Cambridge');
  };
  function practiceWithoutMic() {
    stop(); row.replaceChildren();
    status.textContent = 'Spune răspunsul cu voce tare, apoi compară-l cu modelul.';
    feedback.textContent = 'Verifică singură: ai numit fructul din coșul cerut? Dacă ai spus o propoziție, ai folosit «There are» pentru două fructe?';
    const details=document.createElement('details');
    const summary=document.createElement('summary');summary.textContent='Arată modelul de răspuns';
    const example=document.createElement('p');example.lang='en';example.textContent=model;
    details.append(summary,example); row.append(details);
    if (window.speechSynthesis && window.SpeechSynthesisUtterance) control(row,'Ascultă modelul',()=>{
      window.speechSynthesis.cancel();
      const u=new SpeechSynthesisUtterance(model);
      u.lang='en-GB'; u.rate=.8;
      u.onerror=()=>{details.open=true;};
      window.speechSynthesis.speak(u);
    });
    control(row,'Am comparat cu modelul',()=>finish(false));
    control(row,'Încearcă din nou',()=>basketSpeaking(step));
  }
  const field=document.createElement('input');
  field.type='text';field.lang='en-GB';field.autocomplete='off';field.autocapitalize='off';
  field.spellcheck=false;field.placeholder='Your answer';field.setAttribute('aria-label','Răspuns în engleză');
  field.style.cssText='display:block;width:100%;font-size:17px;margin:12px 0;padding:12px';
  field.hidden=true;field.style.display='none';
  row.append(field);
  function dictate(){
    stop();feedback.textContent='';
    if(!field.hidden&&field.value.trim())heard=field.value.trim();
    status.textContent=(heard?'Răspuns anterior: „'+heard+'”. ':'')+
      'Alege tastatura engleză și apasă microfonul de pe tastatură. Spune răspunsul sau scrie-l aici.';
    field.value='';field.hidden=false;field.style.display='block';
    confirm.hidden=true;
    mic.disabled=false;mic.textContent='Vorbește din nou';keyboard.style.display='none';
    field.focus();
    field.scrollIntoView({block:'center'});
  }
  field.oninput=()=>{confirm.hidden=!field.value.trim();feedback.textContent='';};
  field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&field.value.trim()){e.preventDefault();confirm.click();}};
  const keyboardFirst=()=>!Recognition||(appleMobile&&appleSpeechAttempted);
  mic=control(row,keyboardFirst()?'Dictează de la tastatură':'Vorbește în engleză',()=>{
    if(!field.hidden||(!rec&&keyboardFirst())){dictate();return;}
    if(appleMobile)appleSpeechAttempted=true;
    if(rec) { try {waitForSpeech(rec, 5000); rec.stop();} catch {stop(); mic.textContent='Vorbește din nou'; status.textContent='Apasă din nou sau folosește modelul.';} return; }
    window.speechSynthesis?.cancel(); heard=''; confirm.hidden=true; feedback.textContent='';
    try {
      const current = new Recognition(); rec=current; current.lang='en-GB'; current.interimResults=false; current.continuous=false;
      status.textContent='Pornesc microfonul… Așteaptă mesajul „Te ascult”.';
      mic.textContent='Oprește ascultarea';
      waitForSpeech(current, 20000);
      current.onstart=()=>{
        if (!active || rec!==current || heard) return;
        status.textContent='Te ascult…';
        waitForSpeech(current, 15000);
      };
      current.onresult=e=>{
        if (!active||rec!==current) return;
        heard=e.results?.[0]?.[0]?.transcript?.trim() || '';
        status.textContent=heard?'Telefonul a transcris: „'+heard+'”. Dacă nu asta ai spus, încearcă din nou.':'Nu am primit o transcriere.';
        confirm.hidden=!heard;
        if (heard) {
          // A final result can arrive before the browser releases the microphone.
          mic.disabled=true;
          mic.textContent='Se încheie ascultarea…';
          current.onresult=current.onerror=current.onstart=null;
          waitForSpeech(current,3000);
          try { current.stop(); } catch { /* Wait for end or the fallback timer. */ }
        }
      };
      current.onerror=e=>{
        if (!active||rec!==current) return;
        const denied=['not-allowed','service-not-allowed','audio-capture'].includes(e.error);
        status.textContent=denied?'Microfonul nu e disponibil. Verifică permisiunea sau exersează fără el.':'Telefonul nu a putut transcrie. Încearcă din nou sau folosește modelul.';
        stop(); mic.textContent='Vorbește din nou';
      };
      current.onend=()=>{
        if (!active||rec!==current) return;
        clearTimeout(timer); rec=null; readyForRetry();
        if(!heard) status.textContent='Nu am auzit un răspuns. Încearcă din nou sau folosește modelul.';
      };
      current.start();
    } catch {stop(); mic.textContent='Vorbește din nou'; status.textContent='Microfon indisponibil. Poți continua după model.';}
  });
  confirm=control(row,'Verifică răspunsul transcris',()=>{
    const answer=field.hidden?heard:field.value.trim();
    if(!answer)return;
    field.blur();
    const verdict=assessBasketSpeech(answer,step);
    if(verdict==='correct') {finish(true);return;}
    confirm.hidden=true;
    feedback.textContent={
      basket:'Transcrierea indică alt coș. Privește coșul '+(step+1)+' și încearcă din nou.',
      fruit:'Transcrierea numește alt fruct. Privește coșul '+(step+1)+' și numește fructul.',
      quantity:'Privește din nou coșul '+(step+1)+' și numără fructele. Poți spune și doar numele fructului.',
      unverified:'Nu am putut verifica formularea. Spune doar numele fructului sau compară cu modelul.'
    }[verdict];
  });
  confirm.hidden=true;
  const keyboard=control(row,'Dictează sau scrie',dictate);
  if(keyboardFirst())keyboard.style.display='none';
  control(row,'Exersează fără microfon',practiceWithoutMic);
}
async function moversResult(skill,concept,correct,message,next=moversHome,label='Înapoi la Cambridge'){
  const result=document.createElement('p');
  result.setAttribute('role','status');
  result.textContent=message;
  exercise.append(result);
  control(exercise,label,next);
  const saving=document.createElement('p');
  saving.setAttribute('role','status');
  saving.textContent='Se salvează progresul…';
  exercise.append(saving);
  try {
    const {error}=await supabase.from('academy_practice_log').insert({mode:'Movers '+skill,concept,correct});
    if(saving.isConnected)saving.textContent=error?'Progresul nu s-a putut salva. Poți continua.':'Progres salvat.';
  } catch {
    if(saving.isConnected)saving.textContent='Progresul nu s-a putut salva. Poți continua.';
  }
}
