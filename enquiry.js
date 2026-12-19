const form = document.getElementById("enquiry");
const draft = document.getElementById("draft");
const status = document.getElementById("draft-status");
const payload = document.getElementById("payload");
const download = document.getElementById("download");
const openMail = document.getElementById("open-mail");
const copyEnquiry = document.getElementById("copy-enquiry");
let copyText = "";
let fallback = null;
const allowedServices = new Set(["response-qa-pilot","pre-launch-review","regression-review","implementation-partnership","five-reply-human-review"]);

function clearDraft() {
  draft.hidden = true;
  copyText = "";
  if (fallback) { fallback.remove(); fallback = null; }
  payload.value = "";
  download.removeAttribute("href");
  openMail.href = "mailto:evaluationreliabilitylabs@gmail.com";
  status.textContent = "";
  for (const id of ["preview-service","preview-workflow","preview-objective"]) { const item=document.getElementById(id); if(item)item.textContent=""; }
}

const service = document.getElementById("service");
const legacyService = "complimentary-five-reply-review";
const requested = new URLSearchParams(window.location.search).get("service");
const requestedService = requested === legacyService ? "five-reply-human-review" : requested;
if (Array.from(service.options).some(option => option.value === requestedService)) {
  service.value = requestedService;
}

const humanReviewService = "five-reply-human-review";
const enquiryTitle = document.getElementById("enquiry-title");
const enquiryScope = document.getElementById("enquiry-scope");
const directEmail = document.getElementById("direct-email");
const paidScope = enquiryScope.textContent;
function subjectFor(serviceId) {
  return serviceId === humanReviewService ? "AI Reliability Lab complimentary five-reply review" : "AI Reliability Lab pilot enquiry";
}
function updateServiceCopy() {
  const humanReview = service.value === humanReviewService;
  enquiryTitle.textContent = humanReview ? "Request a complimentary five-reply review" : "Discuss an existing review scope";
  enquiryScope.textContent = humanReview ? "Describe one workflow and the issue you want checked. A human evaluator can review up to five synthetic replies from one workflow at no charge, subject to scope confirmation. Larger or other personalized reviews require agreed paid terms. Do not include the replies, customer records or private policies in this initial enquiry." : paidScope;
  directEmail.href = "mailto:evaluationreliabilitylabs@gmail.com?subject=" + encodeURIComponent(subjectFor(service.value));
  clearDraft();
}
updateServiceCopy();
service.addEventListener("change", updateServiceCopy);
form.hidden = false;
function updateCounts(){for(const [id,max] of [["workflow",120],["objective",360]]){const field=document.getElementById(id),counter=document.getElementById(id+"-count");if(field&&counter)counter.textContent=field.value.length+" / "+max;}}
updateCounts();
form.addEventListener("input",()=>{clearDraft();updateCounts();});
form.addEventListener("submit", event => {
  event.preventDefault();
  clearDraft();
  const fields = new FormData(form);
  const workflow = fields.get("workflow").trim();
  const objective = fields.get("objective").trim();

  if (!workflow || !objective || workflow.length>120 || objective.length>360 || !allowedServices.has(fields.get("serviceId")) || !document.getElementById("data-confirmation").checked) {
    status.textContent = "Choose an available service, enter a workflow and objective within the limits, and confirm non-confidential data.";
    return;
  }

  const request = {
    schemaVersion: "1.0",
    serviceId: fields.get("serviceId"),
    workflow,
    objective,
    dataClassification: "non-confidential"
  };
  const json = JSON.stringify(request, null, 2);
  const subject = encodeURIComponent(subjectFor(request.serviceId));
  const body = encodeURIComponent(json.replaceAll("\n", "\r\n") + "\r\n\r\nReply contact: ");
  copyText = "To: evaluationreliabilitylabs@gmail.com\nSubject: " + subjectFor(request.serviceId) + "\n\n" + json + "\n\nReply contact: ";
  payload.value = json;
  document.getElementById("preview-service").textContent=service.selectedOptions[0].textContent;
  document.getElementById("preview-workflow").textContent=workflow;
  document.getElementById("preview-objective").textContent=objective;
  download.href = "data:application/json;charset=utf-8," + encodeURIComponent(json);
  openMail.href = "mailto:evaluationreliabilitylabs@gmail.com?subject=" + subject + "&body=" + body;
  draft.hidden = false;
  status.textContent = "Draft ready. Copy into webmail, download the JSON or open an email draft; add your reply contact before sending.";
});

copyEnquiry.addEventListener("click", async () => {
  if (!copyText) return;
  try {
    if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("Clipboard unavailable");
    await navigator.clipboard.writeText(copyText);
    status.textContent = "Enquiry copied. Paste into webmail, add a reply contact, and review before sending.";
  } catch {
    if (!fallback) {
      fallback = document.createElement("textarea");
      fallback.id = "copy-fallback";
      fallback.readOnly = true;
      fallback.rows = 8;
      fallback.setAttribute("aria-label","Copyable email enquiry");
      draft.append(fallback);
    }
    fallback.value = copyText;
    fallback.focus(); fallback.select();
    status.textContent = "Clipboard access is unavailable. The full enquiry is selected: use your device's copy command, then paste into webmail.";
  }
});