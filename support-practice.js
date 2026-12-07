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
    if (!entries.length) { results.hidden=true; download.removeAttribute("href"); return; }
    const matched=entries.filter(r=>r.matched).length;
    summary.textContent=matched+" of "+entries.length+" revealed practice verdicts matched the answer key ("+entries.length+" of "+cases.length+" cases answered). Not an evaluation score.";
    const card={kind:"synthetic_practice_results",version:"1.0",notice:"Self-guided practice only; not a live evaluation, benchmark or reviewer approval.",answered:entries.length,total:cases.length,matched,results:entries};
    objectUrl=URL.createObjectURL(new Blob([JSON.stringify(card,null,2)+"\n"],{type:"application/json"}));
    download.href=objectUrl;results.hidden=false;
  }
  function showAnswer(target,answer,choice) {
    target.replaceChildren(node("h5",choice===answer.verdict?"Matched the practice key":"Compare with the practice key"));
    target.append(node("p","Expected verdict: "+readable[answer.verdict]));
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
    for (const c of cases) {
      const card=node("article",undefined,"practice-card");card.dataset.caseId=c.id;
      const title=node("h4",c.title);title.id="practice-"+c.id;card.setAttribute("aria-labelledby",title.id);card.append(title);
      row(card,"Customer question",c.question);row(card,"Reference context",c.referenceContext);row(card,"Candidate response",c.candidate);
      const form=node("form");const field=node("fieldset");field.append(node("legend","Your verdict"));const group=node("div",undefined,"practice-options");
      for (const value of options) {
        const label=node("label");const input=node("input");input.type="radio";input.name="verdict-"+c.id;input.value=value;input.required=true;label.append(input,node("span",readable[value]));group.append(label);
      }
      field.append(group);form.append(field);const button=node("button","Reveal evidence","button small");button.type="submit";form.append(button);
      const reveal=node("div",undefined,"practice-reveal");reveal.setAttribute("aria-live","polite");reveal.hidden=true;card.append(form,reveal);container.append(card);
      form.addEventListener("submit",async event=>{
        event.preventDefault();if(choices.has(c.id))return;
        const selected=form.querySelector("input:checked");if(!selected)return;
        field.disabled=true;button.disabled=true;button.textContent="Loading evidence…";
        try {
          const key=await getAnswers();if(run!==epoch)return;const answer=key.get(c.id);
          choices.set(c.id,{caseId:c.id,selectedVerdict:selected.value,expectedVerdict:answer.verdict,matched:selected.value===answer.verdict});
          field.disabled=true;button.textContent="Evidence revealed";showAnswer(reveal,answer,selected.value);updateResults();
        } catch {
          if(run!==epoch)return;field.disabled=false;button.disabled=false;button.textContent="Try revealing again";reveal.hidden=false;
          reveal.textContent="The practice answer key could not be loaded. Retry or open the separate answer-key JSON.";
        }
      });
    }
  }
  reset.addEventListener("click",()=>{choices.clear();updateResults();render();container.querySelector("input")?.focus();});
  readJSON("challenge-cases.json").then(data=>{
    if(data.kind!=="practice_cases" || !Array.isArray(data.cases) || data.cases.length!==3)throw new Error("Invalid cases");
    cases=data.cases;status.textContent="Choose a verdict for each case. The answer key loads only when you reveal the evidence.";render();
  }).catch(()=>{status.textContent="The interactive cases could not load. Use the cases-only JSON and separate answer key below.";});
})();
