# Opening stock, setup capital and partner entry — 2026-12-02

Implemented against `D:\learning\Mobile app - My Partner accountant\SharikX2-next`.

## Delivered

- Opening stock now shows separate confirmed and pending counts/values, searchable cards with category chips and no selection checkboxes. Server rows and retained local save attempts merge by product ID; local projections never enter the confirmed total. Missing quantity/cost shows a dash, while real zero remains zero.
- Review includes all pending rows regardless of the visible search/category, with the Android 1000-row transport limit disclosed. Resuming uses the same request. A missing older request is retired through confirmed cancellation before starting another review. Back/save-later leaves the review intact; a separate cancel action resolves it.
- Editing a reviewed line requires cancellation plus a fresh unconfirmed row. Failed or already-confirmed cancellation does not open a balance editor. Finish-goods uses the server readiness/capability/token protocol, separately from stock confirmation.
- Exact opening-capital proposals follow Android `PartnerSetupInput`: seven decimal places, downward truncation for earlier shares and the exact remainder for the last. Custom capital stays explicit; final setup checks exact capital and 100% share totals before sending. Redundant decimal zeros are accepted without rounding.
- Partner entry has four steps: name/mode, money or seller capital transfers, explicit profit shares, and the server review with consent. Contribution uses a shop account; personal purchase documents the deal price separately and sends no shop cash account. Server capability and free-partner-limit flags gate entry. Draft fields survive back navigation; confirmed receipts clear the draft, including recovery paths.
- The reviewed cash/account/capital/share/retained impacts are displayed from the server. Commit keeps the existing durable request/device/revision/idempotency contract. Only Android's explicit pre-review HTTP400 rejection list may release a rejected entry request; network ambiguity stays pending.
- Partner cards expose one details action; movement is in the individual header, and addition/exit are in the list header. Optional zero balances collapse without hiding unknown balances. Entry history includes affected sellers and the incoming partner, with recorded capital before/after.
- New arithmetic, projection, wizard and statement helpers are separate modules. Build/PWA shell includes them at v192.

## Server verification

Read-only function metadata on the existing SharikX2 project confirmed the deployed partner-entry adapter/plan, goods-readiness protocol and seven-place opening capital validation. No production financial records were used or changed; no migration, schema, function or policy was deployed.

## Validation actually performed

43 focused unit tests passed, covering these models/protocols and existing journal/device safeguards. Edge and WebKit browser fixtures passed for opening stock and both entry modes, cancellation/back/consent/double-click protection, partner details/history, existing primary pages and owner accounts. Sizes 320/390/1440 and light/dark were checked. Browser RPCs were synthetic. Build, module syntax, PWA asset completeness and diff checks passed.

No physical iPhone/Safari test or real-project financial end-to-end comparison was performed. This is not a complete-app parity claim. Confirmed-stock metadata/correction UI, partner movement amendments and complete offline/local-first behavior remain separate work; the confirmed initial balance is never silently rewritten from an ordinary editor.
