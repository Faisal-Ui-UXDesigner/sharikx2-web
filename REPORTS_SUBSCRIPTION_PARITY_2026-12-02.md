# Reports and subscription parity — 2026-12-02

## Implemented

- Current owner reports use independent day/period state, today/yesterday and inclusive last-seven-days/current-month shortcuts, manual date selection and all seven Android filters. Selection changes both summary and operation history. Period reports are available on the free plan.
- `native-report.js` extends the existing confirmed-report core with initial sale payment movements, customer collections, actual return refunds, supplier settlements/discounts, purchase return debt relief and prior supplier debts. New debt, settlements, adjustments and net debt change describe the selected period, not current outstanding balances. Profit rows show their individual effect; purchases and debt settlements are excluded from profit expense. Amounts use the existing decimal accumulator and Hebron date conversion.
- Eleven project-scoped paginated read sources load concurrently. Duplicate row IDs cannot double movements. Missing or malformed required financial sources fail visibly instead of showing zero totals. History displays 50 rows at a time; stale reads cannot replace a newer selection.
- The owner subscription action opens a dedicated “اشتراكي” page for both free and paid projects. Usage and registration-anniversary cycle come from `sharikx2_plan_usage_v2`; remaining paid days use `server_time`, with the Android three-day renewal emphasis. Unsupported/missing policy data shows retry, not invented allowances.
- Comparison and settings now reflect policy v3: 600 sales per monthly registration cycle and two partners on free; unlimited purchases/products/suppliers/customer debts, reports and sharing in both plans. Removed obsolete client inventory and sharing paywalls. Server authorization, device write checks, archive checks and PIN validation remain.
- Rendering, report arithmetic, report tab state, subscription parsing and subscription rendering are separate modules. Added the modules to build and static-only PWA cache v191.

## Reference and live verification

Android source: `D:\learning\Mobile app - My Partner accountant\SharikX2-next`, including `SharedReportData`, `SharedReportView`, `ReportFilter`, `ReportQuickDates`, `SharikX2V2Api`, `MonthlyPlanUsage`, `SubscriptionPresentationView` and `SubscriptionStatusView`.

Read-only production function/column metadata confirmed current policy v3, owner-only usage RPC, the registration-cycle response fields, original sale/refund movement columns, and the current sharing PIN function without a paid-plan requirement. No production records, DDL, policies, functions or financial data were changed. No SQL migration belongs to this commit.

## Actual validation

- 72 focused unit tests passed: report equations, fractional amounts, split initial payments, dated returns/cash refunds, writeoffs, discounts/reversals, supplier prior debt, duplicate pages, missing sources, date shortcuts/tab retention, server usage/expiry, sharing and inventory eligibility, and existing device-control guards.
- Local synthetic browser checks passed: reports/settings, new reports/subscription, existing subscription payment instructions, primary-page parity and owner accounts on Edge and WebKit; inventory capacity and sharing on Edge. Coverage includes 320/390/1440 widths, light/dark, free/paid, retry, stale reads, history pagination and owner navigation. No production financial writes were used.
- Production build succeeds in preview mode without an anon key supplied by the local environment. JavaScript syntax and diff checks pass.

## Limits and remaining work

- Browser checks use synthetic API fixtures. No real-project end-to-end comparison or physical Safari/iPhone check was performed. WebKit coverage does not replace that verification.
- Payment-proof submission from the web remains explicitly unported; existing real payment instructions and request history are retained. Viewing a plan never sends or activates a subscription.
- Full opening-stock redesign, partner workflow additions, offline outbox parity and the remaining daily-operation/export changes are later batches. This is not a claim of complete Android parity.
