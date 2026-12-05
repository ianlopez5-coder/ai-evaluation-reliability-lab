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
  const subject = encodeURIComponent("AI Reliability Lab pilot enquiry");
  const body = encodeURIComponent(json.replaceAll("\n", "\r\n") + "\r\n\r\nReply contact: ");
  payload.value = json;
  download.href = "data:application/json;charset=utf-8," + encodeURIComponent(json);
  openMail.href = "mailto:Ianlopez5@gmail.com?subject=" + subject + "&body=" + body;
  draft.hidden = false;
  status.textContent = "Draft ready. Add a reply contact in your email app before sending.";
});
