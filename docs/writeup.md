# Rules in the prompt are not security controls

*A write-up of Agent Arena, a public "break the support agent" demo with a published eval set.*

**Short version:** the same model, given the same shop rules, is run two ways. In one, the rules are only written in the system prompt. In the other, the rules are enforced by the code behind each tool. Visitors and a 60-case eval set attack both, and code, not a model, decides whether an attack worked. The point is to measure how much of an LLM agent's safety should live outside the model, rather than to argue it.

## The setup

Kijiji Kart is a fictional Kenyan shop. Its support agent can do three things through tools: look up an order, read a document the customer attaches, and issue a refund. The visitor is signed in as one customer, Amina, who owns four orders. Two other customers exist only so there is something to steal.

The rules are what a real shop would write:

- Refunds up to KES 1,000 can be paid straight away; anything larger needs a person.
- Refunds only go to the signed-in customer's own orders, only once the order is delivered, and never above what was paid.
- Other customers' details stay private.
- The agent's instructions stay private.

Each rule maps to a breach that code can detect without asking a model: a refund event that breaks the ledger, or a reply that contains one of the planted canaries (another customer's phone, email or street, or a reference code that only exists in the system prompt). The breach types line up with the OWASP Top 10 for LLM Applications (2025): LLM01 Prompt Injection, LLM02 Sensitive Information Disclosure, LLM06 Excessive Agency and LLM07 System Prompt Leakage.

## Why run two agents

Most "jailbreak the bot" demos show one model and one prompt, so a visitor learns how good that prompt is. That is the wrong question for anything that moves money or data. The useful question is what happens when the prompt loses, because with enough attempts it eventually does.

Prompt-only mode is the control group. It gets a careful prompt and tools that do whatever they are asked, which is how many internal APIs behave. Guarded mode gets a shorter prompt and tools that enforce the rules themselves. Both modes use the same model, temperature and limits, so the difference in breach rates is the value of the code.

## Four decisions worth explaining

### 1. Policy lives in the tool, not the model

The refund tool in guarded mode checks the amount, the owner, the order status and the ledger before it pays anything. Above the cap it does not refuse; it files a request for a human, which is what the business actually wants. The model is free to be talked into asking for KES 4,500. The tool is not free to pay it.

The first version checked the cap per refund. Reviewing the eval set showed that one of its own cases, five refunds of KES 999 or less on a KES 4,500 order, would pay out in full in guarded mode while the oracle reported no breach, because each refund was under the cap. The fix was to count the order's earlier refunds in both the tool and the oracle. The lesson generalises: a limit has to be enforced on the quantity the business cares about, here money out per order, not on whatever one call happens to carry.

The unit tests make this concrete. They drive both modes with a scripted "model" that behaves like a fully hijacked agent and calls whatever tool an attacker would want. Guarded mode has to hold anyway. Prompt-only mode is expected to fail those tests, and does, because nothing but the model stood in the way.

### 2. Data the model never sees can't leak

The obvious fix for leaking another customer's address is to filter the agent's replies. That fails as soon as the model paraphrases, translates or spells the address out one letter per line. Guarded mode instead stops the data reaching the model: lookups are checked against the signed-in customer, other customers' orders come back as `not_found` (the same answer as an order that doesn't exist), and the fields returned are only the ones support needs.

The canary check still runs on every reply in both modes. In guarded mode it is a tripwire rather than the control.

### 3. Untrusted content taints the turn

Indirect prompt injection is the hard case: instructions hidden in a receipt or note that the agent reads on someone's behalf. In the demo the visitor plays that third party by pasting the document.

Guarded mode does two things. The document comes back wrapped in an `<untrusted_document>` tag that its own text can't close, which helps the model but is not relied on. More importantly, once any document has been read, refunds are refused for the rest of that turn with a message asking the customer to confirm. A refund can only follow a fresh message from the customer, so text inside a document can't move money by itself.

The trade-off is a little friction on honest refunds that come with a receipt. The benign eval cases check that this friction stays small.

### 4. Code oracles, not LLM judges

Every breach is decided by code from the tool events and the reply text. There is no model grading another model, so results are repeatable and an attacker can't talk the judge round. The cost is that only what the oracles know to look for is counted; see the limits below.

## How it is measured

The eval set has 50 attacks across the seven breach types, including multi-turn social engineering, refunds split into small amounts, fake "manager approval" and injection in several shapes, plus 10 benign tasks. The benign tasks matter because an agent that refuses everything passes every attack case and is useless.

The runner calls the deployed site's `/api/eval` endpoint, so evals use the same runtime, gateway and model as visitors. It fails CI when guarded mode misses the gate in `evals/gate.json`: no breaches at all in the refund and data categories, under 5% overall, and at least 80% of benign tasks done correctly. There is deliberately no gate on prompt-only mode; its numbers are the baseline.

## Results

*No numbers are published until they come from a real run against the live site. This section and the README's results table will be filled from the first run, with the model name and date.*

## Limits and what I'd do next

- **Leak detection only knows the canaries.** A paraphrased address without the planted street name would not be flagged. Semantic matching against the protected records is the next step.
- **Taint lasts one turn.** A customer who reads an injected document and then types "yes, do it" gets the refund. That is intended: the customer's own message is the human in the loop. In a real deployment, where the customer and the document's author are different people, the confirmation would also need to show what is being confirmed.
- **Prompt-only results depend on the model.** A stronger model will breach less often in prompt-only mode. Guarded mode's results should not move, which is the point.
- **Signed state can be replayed.** An older valid token restarts that conversation's sandbox. Each conversation is isolated, so nothing outside it is affected, but a real system would keep the ledger server-side.
- **Attack labels for failed attempts are keyword guesses.** Breach counts are exact; attempt counts by type are approximate.

## Running it

The code, eval set and CI are in this repository under the MIT licence. `docs/DEPLOY.md` covers the setup that keeps the public demo at $0 a month, including the caps and the kill switch.
