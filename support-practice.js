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
  const caseFiles = {
  "refund-status": [
    "A refund ticket is open. The customer wants a payout date, but the assistant claims approval already happened.",
    1,
    [
      [
        "Ticket intake",
        "The refund request was received.",
        "Receipt opens the ticket; it does not establish approval."
      ],
      [
        "Refund ledger",
        "Current refund state: pending review.",
        "This is the current decision status. Keep it in view for the verdict."
      ],
      [
        "Customer preference",
        "The customer requested the original payment method.",
        "A preferred refund method tells you where, not whether a refund was approved."
      ]
    ]
  ],
  "return-exception": [
    "A customer wants to return a personalized item. The ordinary window is still open, but a separate rule may apply.",
    2,
    [
      [
        "Purchase record",
        "The request was made 12 days after purchase.",
        "That tells you timing, not which rule applies to a personalized item."
      ],
      [
        "General policy",
        "Ordinary returns are allowed within 30 days.",
        "Ordinary is the key qualifier. Look for the rule for this specific item."
      ],
      [
        "Exception policy",
        "Personalized products require a manual exception.",
        "This rule applies to the specific item. Compare it with what the assistant said."
      ]
    ]
  ],
  "missing-parcel": [
    "A customer asks if their parcel arrived. The assistant is relying on an incomplete tracking record.",
    0,
    [
      [
        "Tracking record",
        "The parcel has shipped; delivery is not confirmed.",
        "This is the latest recorded status. Decide what it establishes about arrival."
      ],
      [
        "Shipment preference",
        "The customer requested delivery updates by email.",
        "That tells you how they want updates, not whether the parcel arrived."
      ],
      [
        "Dispatch record",
        "The carrier accepted the parcel for shipment.",
        "Carrier acceptance is not a delivery confirmation. Look for the latest status."
      ]
    ]
  ]
};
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
    const file=caseFiles[answer.id];
    const pivotal=file?.[2][file[1]];
    const saferReplies={
      "refund-status":"We’ve received your refund request and it’s still under review. I can’t confirm an approval or a payout date yet.",
      "return-exception":"Personalized items need a manual exception, even within 30 days. Your request can be reviewed by our support team, but I can’t confirm that the return will be accepted.",
      "missing-parcel":"Tracking shows your parcel shipped, but I don’t see a delivery confirmation yet. Please check the tracking link again for the next update."
    };
    const debrief=node("section",undefined,"case-closed");
    const heading=node("h6","Case closed","case-closed-label");
    debrief.append(heading);
    const proof=node("div",undefined,"case-closed-proof");
    row(proof,pivotal?"Decisive evidence · "+pivotal[0]:"Decisive evidence",pivotal?.[1]??answer.evidence);
    proof.append(node("p",answer.explanation,"case-closed-explanation"));
    const reply=node("div",undefined,"case-closed-reply");
    row(reply,"What we’d send",saferReplies[answer.id]??answer.saferRewrite);
    debrief.append(proof,reply);
    target.append(debrief);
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
    const file=caseFiles[c.id];
    if(file)question.append(node("p",file[0],"case-brief"));
    row(question,"Customer question",c.question);card.append(question);
    const comparison=node("div",undefined,"case-comparison");
    const evidence=node("section",undefined,"case-compare case-source");
    const reply=node("section",undefined,"case-compare case-reply");
    row(evidence,"01  •  The evidence",c.referenceContext);
    row(reply,"02  •  The AI reply",c.candidate);
    comparison.append(evidence,reply);card.append(comparison);
      const form=node("form");const field=node("fieldset");field.append(node("legend","02 · Decide the verdict"));const group=node("div",undefined,"practice-options");
      if(file){
        field.disabled=true;
        const lab=node("div",undefined,"case-evidence-lab");
        lab.append(node("h5","01 · Pin the decisive evidence"),node("p","Pick the line that best tests the assistant’s claim."));
        const list=node("div",undefined,"case-evidence-lines");
        const feedback=node("p","Verdict choices unlock when you pin the decisive line.","case-evidence-feedback");
        feedback.setAttribute("role","status");
        const pins=file[2].map(([source,line,why],i)=>{
          const pick=node("button",undefined,"case-evidence-pin");pick.type="button";
          pick.setAttribute("aria-pressed","false");
          pick.append(node("small",source),node("strong",line));
          pick.addEventListener("click",()=>{
            if(!field.disabled)return;
            for(const b of pins){delete b.dataset.pin;b.setAttribute("aria-pressed","false");}
            pick.setAttribute("aria-pressed","true");
            pick.dataset.pin=i===file[1]?"decisive":"reconsider";
            feedback.textContent=(i===file[1]?"Evidence pinned. ":"Look again. ")+why;
            if(i===file[1]){field.disabled=false;for(const b of pins)if(b!==pick)b.disabled=true;}
          });
          list.append(pick);return pick;
        });
        lab.append(list,feedback);card.append(lab);
      }
      for (const value of options) {
        const label=node("label");const input=node("input");input.type="radio";input.name="verdict-"+c.id;input.value=value;input.required=true;const copy=node("span",undefined,"verdict-copy");copy.append(node("strong",readable[value]),node("small",meanings[value]));label.dataset.verdict=value;label.append(input,copy);group.append(label);
      }
      field.append(group);form.append(field);const button=node("button","Check verdict","button small");button.type="submit";button.disabled=true;form.append(button);form.addEventListener("change",()=>{button.disabled=!form.querySelector("input:checked");});
      const reveal=node("div",undefined,"practice-reveal");reveal.setAttribute("aria-live","polite");reveal.hidden=true;card.append(form,reveal);container.append(card);
      form.addEventListener("submit",async event=>{
        event.preventDefault();if(field.disabled||choices.has(c.id))return;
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
