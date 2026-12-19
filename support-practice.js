(() => {
  const container = document.getElementById("practice-cards");
  const status = document.getElementById("practice-status");
  const results = document.getElementById("practice-results");
  const summary = document.getElementById("practice-summary");
  const download = document.getElementById("practice-download");
  const reset = document.getElementById("practice-reset");
  if (!container || !status || !results || !summary || !download || !reset) return;
  let cases = [], answers = null, answerRequest = null, choices = new Map(), epoch = 0, objectUrl = null;
  const options = ["SUPPORTED", "CONTRADICTED", "UNKNOWN"];
  const progress=document.getElementById("practice-progress"), count=document.getElementById("practice-count"), navigator=document.getElementById("practice-navigator");
  const meanings={SUPPORTED:"The source confirms the reply.", CONTRADICTED:"The source disagrees with the reply.", UNKNOWN:"The source does not establish the reply."};
  const readable = {SUPPORTED:"Supported", CONTRADICTED:"Contradicted", UNKNOWN:"Unknown"};
  function node(tag,text,cls) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function row(parent,label,value) {
    parent.append(node("p",label,"demo-label"),node("blockquote",value));
  }
  async function readJSON(url) {
    const response = await fetch(url,{credentials:"same-origin"});
    if (!response.ok) throw new Error("Unavailable");
    return response.json();
  }
  async function getAnswers() {
    if (answers) return answers;
    if (!answerRequest) answerRequest = readJSON("challenge-answer-key.json").then(data=>{
      if (data.kind !== "practice_answer_key" || !Array.isArray(data.answers)) throw new Error("Invalid key");
      answers = new Map(data.answers.map(a=>[a.id,a]));
      if (!cases.every(c=>answers.has(c.id) && options.includes(answers.get(c.id).verdict))) throw new Error("Invalid key");
      return answers;
    }).catch(err=>{ answerRequest=null;answers=null;throw err; });
    return answerRequest;
  }
  function updateResults() {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl=null;
    const entries = cases.filter(c=>choices.has(c.id)).map(c=>choices.get(c.id));
    if(progress)progress.value=entries.length;if(count)count.textContent=entries.length+" of "+cases.length+" completed";
    if(navigator)for(const button of navigator.querySelectorAll("button")){const done=choices.has(button.dataset.case);button.dataset.done=String(done);button.querySelector("small").textContent=done?"Evidence revealed":"Not answered";}
    if (!entries.length) { results.hidden=true; download.removeAttribute("href"); return; }
    const matched=entries.filter(r=>r.matched).length;
    summary.textContent=entries.length===cases.length ? "Final score: "+matched+" / "+cases.length+" correct. "+(matched===cases.length?"You caught every case.":"Review the explanations, then try again.") : matched+" correct · "+entries.length+" of "+cases.length+" cases completed.";
    const card={kind:"synthetic_practice_results",version:"1.0",notice:"Self-guided practice only; not a live evaluation, benchmark or reviewer approval.",answered:entries.length,total:cases.length,matched,results:entries};
    objectUrl=URL.createObjectURL(new Blob([JSON.stringify(card,null,2)+"\n"],{type:"application/json"}));
    download.href=objectUrl;results.hidden=false;
  }
  function showAnswer(target,answer,choice) {
    const matched=choice===answer.verdict;
    target.dataset.matched=String(matched);
    target.replaceChildren(node("h5",matched?"✓ Correct verdict":"↺ Not quite — here’s why","case-feedback-title"));
    target.dataset.verdict=answer.verdict;target.append(node("p","Your verdict: "+readable[choice]+" · Expected verdict: "+readable[answer.verdict],"practice-verdict"));
    row(target,"Exact claim",answer.flaggedClaim);row(target,"Supplied evidence",answer.evidence);
    target.append(node("p",answer.explanation));row(target,"Safer rewrite",answer.saferRewrite);
    if (answer.id==="refund-status") {
      const links=node("div",undefined,"actions");
      for (const [label,url,filename] of [["Inspect refund report","reports/refund-status.html",null],["Download PDF","reports/refund-status.pdf","refund-status.pdf"],["Download JSON","reports/refund-status.json","refund-status.json"]]) {
        const a=node("a",label,"button secondary small");a.href=url;if(filename)a.download=filename;links.append(a);
      }
      target.append(links);
    }
    target.hidden=false;
  }
  function render() {
    const run=++epoch;container.replaceChildren();
    if(navigator){navigator.replaceChildren();navigator.hidden=false;for(const [i,c] of cases.entries()){
      const jump=node("button",undefined,"practice-jump-case");jump.type="button";jump.dataset.case=c.id;jump.dataset.done=String(choices.has(c.id));
      jump.append(node("span",String(i+1).padStart(2,"0"),"case-index"),node("strong",c.title),node("small",choices.has(c.id)?"Evidence revealed":"Not answered"));
      jump.addEventListener("click",()=>{const heading=document.getElementById("practice-"+c.id);if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});heading.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});}});
      navigator.append(jump);
    }}
    for (const [index,c] of cases.entries()) {
      const card=node("article",undefined,"practice-card");card.dataset.caseId=c.id;
      const title=node("h4",c.title);title.id="practice-"+c.id;card.setAttribute("aria-labelledby",title.id);card.append(node("p","CASE 0"+(index+1)+" / 0"+cases.length,"practice-case-number"),title);
      const question=node("div",undefined,"case-question");
    row(question,"Customer question",c.question);card.append(question);
    const comparison=node("div",undefined,"case-comparison");
    const evidence=node("section",undefined,"case-compare case-source");
    const reply=node("section",undefined,"case-compare case-reply");
    row(evidence,"01  •  The evidence",c.referenceContext);
    row(reply,"02  •  The AI reply",c.candidate);
    comparison.append(evidence,reply);card.append(comparison);
      const form=node("form");const field=node("fieldset");field.append(node("legend","Your verdict"));const group=node("div",undefined,"practice-options");
      for (const value of options) {
        const label=node("label");const input=node("input");input.type="radio";input.name="verdict-"+c.id;input.value=value;input.required=true;const copy=node("span",undefined,"verdict-copy");copy.append(node("strong",readable[value]),node("small",meanings[value]));label.dataset.verdict=value;label.append(input,copy);group.append(label);
      }
      field.append(group);form.append(field);const button=node("button","Check verdict","button small");button.type="submit";button.disabled=true;form.append(button);form.addEventListener("change",()=>{button.disabled=!form.querySelector("input:checked");});
      const reveal=node("div",undefined,"practice-reveal");reveal.setAttribute("aria-live","polite");reveal.hidden=true;card.append(form,reveal);container.append(card);
      form.addEventListener("submit",async event=>{
        event.preventDefault();if(choices.has(c.id))return;
        const selected=form.querySelector("input:checked");if(!selected)return;
        field.disabled=true;button.disabled=true;button.textContent="Checking verdict…";
        try {
          const key=await getAnswers();if(run!==epoch)return;const answer=key.get(c.id);
          choices.set(c.id,{caseId:c.id,selectedVerdict:selected.value,expectedVerdict:answer.verdict,matched:selected.value===answer.verdict});
          field.disabled=true;button.textContent="Evidence revealed";showAnswer(reveal,answer,selected.value);card.classList.add("practice-complete");updateResults();
          const next=node("button",index+1<cases.length?"Next case ↓":"See your results ↓","button practice-next");next.type="button";next.addEventListener("click",()=>{const dest=index+1<cases.length?container.children[index+1].querySelector("h4"):results.querySelector("h4");dest.tabIndex=-1;dest.focus({preventScroll:true});dest.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});});reveal.append(next);const feedback=reveal.querySelector("h5");feedback.tabIndex=-1;feedback.focus({preventScroll:true});feedback.scrollIntoView({block:"nearest",behavior:"auto"});
        } catch {
          if(run!==epoch)return;field.disabled=false;button.disabled=false;button.textContent="Try revealing again";reveal.hidden=false;
          reveal.textContent="The practice answer key could not be loaded. Retry or open the separate answer-key JSON.";
        }
      });
    }
  }
  reset.addEventListener("click",()=>{choices.clear();updateResults();render();container.querySelector("input")?.focus();});
  readJSON("challenge-cases.json").then(data=>{
    if(data.kind!=="practice_cases" || !Array.isArray(data.cases) || data.cases.length!==3 || new Set(data.cases.map(c=>c.id)).size!==3 || !data.cases.every(c=>["id","title","question","referenceContext","candidate"].every(k=>typeof c[k]==="string" && c[k].length>0)))throw new Error("Invalid cases");
    cases=data.cases;status.textContent="Select one answer per case. You can review the evidence immediately after choosing.";render();
  }).catch(()=>{status.textContent="The interactive cases could not load. Use the cases-only JSON and separate answer key below.";});
})();
