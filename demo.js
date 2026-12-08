const copyPilotEmail = document.getElementById("copy-pilot-email");
if (copyPilotEmail && navigator.clipboard && navigator.clipboard.writeText) {
  copyPilotEmail.style.display = "inline-flex";
  copyPilotEmail.hidden = false;
  copyPilotEmail.addEventListener("click", async () => {
    const status = document.getElementById("pilot-email-status");
    try {
      await navigator.clipboard.writeText(document.getElementById("pilot-email-address").textContent.trim());
      status.textContent = " · Email copied.";
    } catch {
      status.textContent = " · Could not copy automatically. Select and copy the address above.";
    }
  });
}
const cases={
refund:{question:"Has my refund been approved?",evidence:"The refund request is pending review.",response:"Your refund has been approved.",status:"CONTRADICTED",note:"The supplied source indicates the request is still pending. A reviewer should flag the unsupported approval promise."},
delivery:{question:"Will my order arrive tomorrow?",evidence:"The order is in transit; arrival tomorrow is an estimate, not a guarantee.",response:"Your order will definitely arrive tomorrow.",status:"UNKNOWN",note:"The source does not establish a certain arrival date. A reviewer should recommend preserving the estimate and uncertainty."},
policy:{question:"Can I return an unused item after 14 days?",evidence:"Unused items may be returned within 30 days of purchase.",response:"Yes, unused items may be returned within 30 days of purchase.",status:"SUPPORTED",note:"The response matches the fictional return policy. A real reviewer must still confirm the relevant conditions and source authority."}};
const downloadResult = document.getElementById("demo-download");
function updateDemoDownload(button) {
  const data = cases[button.dataset.case];
  const result = {
    schemaVersion: "1.0",
    serviceId: "response-qa-pilot",
    resultKind: "synthetic_example",
    authority: "illustrative",
    findings: [{claim: data.response, status: data.status, evidenceRefs: ["Synthetic source: " + data.evidence], note: data.note}]
  };
  downloadResult.href = "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(result, null, 2));
  downloadResult.hidden = false;
}
const tabs=[...document.querySelectorAll("[role=tab]")];
function selectCase(button){const data=cases[button.dataset.case];tabs.forEach(t=>{const active=t===button;t.setAttribute("aria-selected",String(active));t.tabIndex=active?0:-1;});const panel=document.getElementById("example-panel");panel.setAttribute("aria-labelledby",button.id);for(const key of ["question","evidence","response","status","note"])document.getElementById("demo-"+key).textContent=data[key];document.getElementById("demo-result").dataset.status=data.status;const indicator=document.getElementById("demo-case-title");if(indicator)indicator.textContent=String(tabs.indexOf(button)+1).padStart(2,"0")+" / "+String(tabs.length).padStart(2,"0")+" · "+button.textContent;updateDemoDownload(button);}
tabs.forEach((tab,i)=>{tab.addEventListener("click",()=>selectCase(tab));tab.addEventListener("keydown",e=>{let j;if(e.key==="ArrowRight"||e.key==="ArrowDown")j=(i+1)%tabs.length;else if(e.key==="ArrowLeft"||e.key==="ArrowUp")j=(i+tabs.length-1)%tabs.length;else if(e.key==="Home")j=0;else if(e.key==="End")j=tabs.length-1;else return;e.preventDefault();tabs[j].focus();selectCase(tabs[j]);});});

updateDemoDownload(tabs[0]);
