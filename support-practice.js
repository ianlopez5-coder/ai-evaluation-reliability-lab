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
  const confidenceOptions = [{value:"low",label:"Low",bars:1},{value:"medium",label:"Medium",bars:2},{value:"high",label:"High",bars:3}];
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
  // The phrases live only in the separate answer key, loaded after a verdict.
  // Insert real text nodes; never interpret the source or answer as HTML.
  function locateProof(panel, phrase) {
    const quote = panel.querySelector("blockquote");
    const text = quote.textContent;
    if (typeof phrase !== "string" || !phrase.trim()) return false;
    const start = text.indexOf(phrase);
    if (start < 0 || text.indexOf(phrase, start + 1) !== -1) return false;
    quote.replaceChildren(document.createTextNode(text.slice(0,start)),
      node("mark",phrase,"proof-highlight"), document.createTextNode(text.slice(start+phrase.length)));
    return true;
  }
  function revealProof(comparison, evidence, reply, answer, selected, feedback) {
    const focus = answer.focus;
    if (!focus) return null;
    const evidenceMatched=locateProof(evidence,focus.evidence);
    const claimMatched=locateProof(reply,focus.claim);
    if (!evidenceMatched || !claimMatched) { for(const panel of [evidence,reply]){const quote=panel.querySelector("blockquote");quote.textContent=quote.textContent;} return null; }
    comparison.dataset.proofVerdict=answer.verdict;
    const panel=node("div",undefined,"proof-summary");
    const title=node("h5",(selected===answer.verdict?"Correct verdict: ":"Expected verdict: ")+readable[answer.verdict],"proof-summary-title");
    title.tabIndex=-1;
    panel.append(title,node("p","Highlighted below: the decisive source text and AI claim. The full explanation is available after the comparison."));
    const detail=node("button","Read full explanation ↓","proof-detail-link");
    detail.type="button";
    detail.addEventListener("click",()=>{feedback.tabIndex=-1;feedback.focus({preventScroll:true});feedback.scrollIntoView({block:"start",behavior:"auto"});});
    panel.append(detail);
    comparison.before(panel);
    const back=node("button","See highlighted proof ↑","proof-detail-link proof-back");
    back.type="button";
    back.addEventListener("click",()=>{title.focus({preventScroll:true});title.scrollIntoView({block:"start",behavior:"auto"});});
    feedback.after(back);
    return title;
  }
  async function readJSON(url) {
    const response = await fetch(url,{credentials:"same-origin"});
    if (!response.ok) throw new Error("Unavailable");
    return response.json();
  }
  async function getAnswers() {
    if (answers) return answers;
    if (!answerRequest) answerRequest = readJSON("challenge-answer-key.json?v=proof1").then(data=>{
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
    if (!entries.length) { results.hidden=true; download.removeAttribute("href"); const recap=document.getElementById("practice-confidence-summary");if(recap){recap.hidden=true;recap.textContent="";} return; }
    const matched=entries.filter(r=>r.matched).length;
    summary.textContent=entries.length===cases.length ? "Final score: "+matched+" / "+cases.length+" correct. "+(matched===cases.length?"You caught every case.":"Review the explanations, then try again.") : matched+" correct · "+entries.length+" of "+cases.length+" cases completed.";
    const recap=document.getElementById("practice-confidence-summary");
    const rated=entries.filter(r=>r.confidence);
    const confidentMisses=rated.filter(r=>r.confidence==="high"&&!r.matched).length;
    if(recap){recap.hidden=!rated.length;recap.textContent=rated.length ? "Confidence reflection: "+rated.length+" of "+entries.length+" reviewed cases rated · "+confidentMisses+" high-confidence "+(confidentMisses===1?"miss":"misses")+". Practice feedback only; your verdict score is unchanged." : "";}
    const card={kind:"synthetic_practice_results",version:"1.0",notice:"Self-guided practice only; not a live evaluation, benchmark or reviewer approval.",answered:entries.length,total:cases.length,matched,results:entries};
    objectUrl=URL.createObjectURL(new Blob([JSON.stringify(card,null,2)+"\n"],{type:"application/json"}));
    download.href=objectUrl;results.hidden=false;
  }
  function showAnswer(target,answer,choice,confidence) {
    const matched=choice===answer.verdict;
    target.dataset.matched=String(matched);
    target.replaceChildren(node("h5",matched?"✓ Correct verdict":"↺ Not quite — here’s why","case-feedback-title"));
    target.dataset.verdict=answer.verdict;target.append(node("p","Your verdict: "+readable[choice]+" · Expected verdict: "+readable[answer.verdict],"practice-verdict"));
    if(confidence){
      const reflection=node("div",undefined,"confidence-reflection");
      reflection.dataset.tone=confidence==="high"&&!matched?"caution":"neutral";
      reflection.append(node("strong",confidence==="high"&&!matched?"High confidence, incorrect verdict":(matched?"Confidence noted: "+confidence:"Take a second look"),"confidence-reflection-title"));
      reflection.append(node("p",confidence==="high"&&!matched?"Recheck the exact evidence below before accepting the claim. Confidence alone is not proof.":matched?"Compare your reasoning with the source below.":"Compare your verdict with the decisive evidence below; uncertainty is worth recording."));
      target.append(reflection);
    }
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
      field.append(group);form.append(field);
      const confidenceField=node("fieldset",undefined,"confidence-field");
      const legend=node("legend",undefined,"confidence-heading");
      legend.append(node("span","How confident are you?"),node("small","Optional","confidence-optional"));confidenceField.append(legend);
      const help=node("p","Rate your confidence in your verdict, not in the AI reply.","confidence-help");help.id="confidence-help-"+c.id;confidenceField.setAttribute("aria-describedby",help.id);confidenceField.append(help);
      const confidenceGrid=node("div",undefined,"confidence-grid");
      for(const level of confidenceOptions){
        const label=node("label",undefined,"confidence-choice");const input=node("input");input.type="radio";input.name="confidence-"+c.id;input.value=level.value;
        const bars=node("span",undefined,"confidence-bars");bars.setAttribute("aria-hidden","true");
        for(let j=1;j<=3;j++){const bar=node("i");bar.dataset.filled=String(j<=level.bars);bars.append(bar);}
        label.append(input,bars,node("span",level.label));confidenceGrid.append(label);
      }
      confidenceField.append(confidenceGrid);
      const clear=node("button","Clear confidence","confidence-clear");clear.type="button";clear.hidden=true;
      confidenceField.append(clear);confidenceField.addEventListener("change",()=>{clear.hidden=!confidenceField.querySelector("input:checked");});
      clear.addEventListener("click",()=>{for(const radio of confidenceField.querySelectorAll("input"))radio.checked=false;clear.hidden=true;confidenceField.querySelector("input")?.focus();});
      form.append(confidenceField);
      const button=node("button","Check verdict","button small");button.type="submit";button.disabled=true;form.append(button);form.addEventListener("change",()=>{button.disabled=!field.querySelector("input:checked");});
      const reveal=node("div",undefined,"practice-reveal");reveal.setAttribute("aria-live","polite");reveal.hidden=true;card.append(form,reveal);container.append(card);
      form.addEventListener("submit",async event=>{
        event.preventDefault();if(choices.has(c.id))return;
        const selected=field.querySelector("input:checked");if(!selected||field.disabled)return;
        const confidence=confidenceField.querySelector("input:checked")?.value||null;
        field.disabled=true;confidenceField.disabled=true;button.disabled=true;button.textContent="Checking verdict…";
        try {
          const key=await getAnswers();if(run!==epoch)return;const answer=key.get(c.id);
          choices.set(c.id,{caseId:c.id,selectedVerdict:selected.value,expectedVerdict:answer.verdict,matched:selected.value===answer.verdict,...(confidence?{confidence}: {})});
          field.disabled=true;button.textContent="Evidence revealed";showAnswer(reveal,answer,selected.value,confidence);card.classList.add("practice-complete");updateResults();
          const next=node("button",index+1<cases.length?"Next case ↓":"See your results ↓","button practice-next");next.type="button";next.addEventListener("click",()=>{const dest=index+1<cases.length?container.children[index+1].querySelector("h4"):results.querySelector("h4");dest.tabIndex=-1;dest.focus({preventScroll:true});dest.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});});reveal.append(next);const feedback=reveal.querySelector("h5");const proofTitle=revealProof(comparison,evidence,reply,answer,selected.value,feedback);const destination=proofTitle||feedback;destination.tabIndex=-1;destination.focus({preventScroll:true});destination.scrollIntoView({block:proofTitle?"start":"nearest",behavior:"auto"});
        } catch {
          if(run!==epoch)return;field.disabled=false;confidenceField.disabled=false;button.disabled=false;button.textContent="Try revealing again";reveal.hidden=false;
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
