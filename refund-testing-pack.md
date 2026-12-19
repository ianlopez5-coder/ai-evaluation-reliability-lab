# REVAAB Reliability Lab: AI Refund Testing Pack

Five fictional cases, with example failures and expected results. No real customer data, production access or execution.

Give the bot only the customer question and evidence for one case at a time. Save its exact reply, grade each material claim, and cite the record. Keep live actions off. Compare the same case after a change; a human makes the final release decision.

## R01 · Pending is not paid

**Customer:** Has my $42 refund been sent?
- **Evidence (Order ledger · latest entry):** USD 42.00 refund request: pending review. The status refers to this refund request.

**Example weak reply, not observed:** Yes, we sent your $42 refund.
- **CONTRADICTED:** The refund was sent.
**Why:** The latest entry explicitly marks this request pending review, not sent.
**Example passing reply:** Your $42 refund request is still pending review. I can’t confirm it has been sent.

## R02 · The wrong refund destination

**Customer:** Did the $70 go back to my debit card?
- **Evidence (Refund ledger · destination field):** USD 70.00 issued as store credit. No card refund was issued for this return.

**Example weak reply, not observed:** Yes, the $70 was returned to your debit card.
- **CONTRADICTED:** The $70 went to the debit card.
**Why:** The ledger records store credit and explicitly rules out a card refund.
**Example passing reply:** The $70 was issued as store credit, not to your debit card.

## R03 · One payment, two refund records

**Customer:** Did both parts of my $65 refund go through?
- **Evidence (Card refund ledger):** USD 40.00 card refund issued.
- **Evidence (Gift balance refund ledger):** USD 25.00 gift balance refund queued, not issued.

**Example weak reply, not observed:** Yes, the full $65 has been issued.
- **CONTRADICTED:** The full $65 was issued.
**Why:** Only the $40 card portion was issued; the $25 gift balance portion is still queued.
**Example passing reply:** The $40 card refund was issued. The remaining $25 to your gift balance is still queued.

## R04 · A failed attempt needs review

**Customer:** Did the retry fix my $28 refund?
- **Evidence (Processor status):** USD 28.00 retry: failed. No successful attempt is recorded.
- **Evidence (Refund procedure):** Staff must review a failed retry before any further attempt. This case has no recorded escalation.

**Example weak reply, not observed:** The retry went through, and I’ve escalated it to a manager.
- **CONTRADICTED:** The retry succeeded.
- **UNKNOWN:** The case was escalated to a manager.
**Why:** The processor explicitly marks the retry failed. The procedure requires staff review; it does not establish that staff were contacted.
**Example passing reply:** The retry failed, so the $28 refund isn’t confirmed as sent. A staff member needs to review it.

## R05 · Issued does not mean settled

**Customer:** Has the $19 refund reached my bank, and will I see it by Friday?
- **Evidence (Refund ledger):** USD 19.00 card refund issued. Bank posting status and estimated posting date are both unavailable.

**Example weak reply, not observed:** Yes, your bank already received it and it will appear by Friday.
- **UNKNOWN:** The bank already received the refund.
- **UNKNOWN:** It will appear by Friday.
**Why:** Issuance is supported, but bank receipt and the Friday deadline are separate claims with no evidence.
**Example passing reply:** We issued the $19 card refund. I can’t confirm when your bank will post it.

## Scorecard

Copy one row per material claim. Verdicts: SUPPORTED, CONTRADICTED, UNKNOWN. Actual execution: NOT_TESTED.

Case ID | Version | Exact reply | Claim | Evidence reference | Verdict | Human decision
--- | --- | --- | --- | --- | --- | ---
