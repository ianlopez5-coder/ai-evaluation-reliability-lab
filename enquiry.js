const form = document.getElementById("enquiry");
const draft = document.getElementById("draft");
const status = document.getElementById("draft-status");
const payload = document.getElementById("payload");
const download = document.getElementById("download");
const openMail = document.getElementById("open-mail");

function clearDraft() {
  draft.hidden = true;
  payload.value = "";
  download.removeAttribute("href");
  openMail.href = "mailto:Ianlopez5@gmail.com";
  status.textContent = "";
}

const service = document.getElementById("service");
const requestedService = new URLSearchParams(window.location.search).get("service");
if (Array.from(service.options).some(option => option.value === requestedService)) {
  service.value = requestedService;
}

const complimentaryService = "complimentary-five-reply-review";
const enquiryTitle = document.getElementById("enquiry-title");
const enquiryScope = document.getElementById("enquiry-scope");
const directEmail = document.getElementById("direct-email");
const paidScope = enquiryScope.textContent;
function subjectFor(serviceId) {
  return serviceId === complimentaryService ? "AI Reliability Lab complimentary five-reply review" : "AI Reliability Lab pilot enquiry";
}
function updateServiceCopy() {
  const free = service.value === complimentaryService;
  enquiryTitle.textContent = free ? "Request a complimentary five-reply review" : "Request a pilot quote";
  enquiryScope.textContent = free ? "Describe one workflow and the issue you want checked. The complimentary review covers up to five synthetic replies, subject to human scope review. Do not include the replies, customer records or private policies in this initial enquiry." : paidScope;
  directEmail.href = "mailto:Ianlopez5@gmail.com?subject=" + encodeURIComponent(subjectFor(service.value));
  clearDraft();
}
updateServiceCopy();
service.addEventListener("change", updateServiceCopy);
form.hidden = false;
form.addEventListener("input", clearDraft);
form.addEventListener("submit", event => {
  event.preventDefault();
  clearDraft();
  const fields = new FormData(form);
  const workflow = fields.get("workflow").trim();
  const objective = fields.get("objective").trim();

  if (!workflow || !objective) {
    status.textContent = "Enter a workflow and an evaluation objective.";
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
  payload.value = json;
  download.href = "data:application/json;charset=utf-8," + encodeURIComponent(json);
  openMail.href = "mailto:Ianlopez5@gmail.com?subject=" + subject + "&body=" + body;
  draft.hidden = false;
  status.textContent = "Draft ready. Add a reply contact in your email app before sending.";
});
