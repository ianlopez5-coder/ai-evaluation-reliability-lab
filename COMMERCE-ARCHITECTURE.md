# Agent commerce architecture

## Available today

GitHub Pages serves public HTML, a catalogue, versioned request and result contracts, and fictional demos. A browser can generate a local enquiry draft. An authorized agent can use the same contract and email the Lab. Email starts a conversation. The Lab confirms scope, price, timing, and data handling with the customer. The evaluator, data, and review workflow stay private.

## Protocol fit

| Protocol | Future integration | Prerequisite |
| --- | --- | --- |
| [x402](https://x402.org/) | Collect payment against a specific accepted quote through an HTTPS gateway. | Implement and verify the HTTP payment challenge and settlement flow with an approved facilitator and payment policy. GitHub Pages serves static files. |
| [Coinbase Agentic.Market / Bazaar](https://www.coinbase.com/en-gb/developer-platform/discover/launches/agentic-market) | Publish a tightly scoped purchasable resource for marketplace discovery after approval. | Use the Bazaar discovery extension with input/output metadata and verify the indexing conditions with the CDP facilitator. The catalogue here is independent of Bazaar. |
| [MCP](https://modelcontextprotocol.io/specification/latest/server/tools) | Expose catalogue discovery and draft validation first. Add authenticated quote lookup and order status when a gateway exists. | Implement an MCP server and validate tool inputs and outputs. Agree authorization and confirmation behavior before exposing a tool that changes state. |
| [Agent2Agent](https://a2a-protocol.org/latest/specification/) | Exchange scoped work requests and report task status while a reviewer is working. | Run a conformant service with an Agent Card, authenticated task operations, and private artifact delivery. Use an explicit card URL where the public site lives under a project path. |

## Proposed order and delivery flow

1. **Discover.** Keep the public catalogue and enquiry open at no charge. Publish versioned schema contracts.
2. **Scope and quote.** A future authenticated gateway accepts only bounded non-confidential intake. A human approves the proposed scope and a quote with a service ID, amount, currency, expiry, and delivery terms. Customer approval binds the quote to an authorized purchasing principal.
3. **Authorize and settle.** Gate activation on owner approval. Verify buyer authority, delegated budget, quote expiry, and payment settlement server-side. Use unique quote, order, and payment references plus idempotency keys to prevent duplicate settlement or fulfilment on retry. Reconcile ambiguous settlements before reopening a quote.
4. **Fulfil privately.** Collect approved evidence through an agreed private channel with access and retention controls. A private worker queues the evaluation. A human reviewer adjudicates findings and authorizes release. Store the result behind authenticated access and log approval and delivery.
5. **Handle exceptions.** Expire quotes and escalate payment mismatches, duplicate attempts, cancellations, and failed deliveries for human handling. Make order status and entitlement checks independent of the payment adapter.

Suggested order states are `quoted → accepted → payment_pending → paid → in_review → released`, with `expired` and `cancelled` terminal outcomes and an exception path for reconciliation. Use a durable store for atomic transitions, replay protection, and traceability. Keep protocol adapters outside the private evaluator boundary.

Before activating commerce, dry-run quote authorization, expired quotes, retries, ambiguous payment states, reviewer release, and cross-account access. Confirm hosting and provider costs, geographic availability, and operational ownership with the Lab. Payments, wallet connections, marketplace listings, MCP and A2A endpoints are outside this release.
