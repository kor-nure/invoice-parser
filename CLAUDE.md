@AGENTS.md

# CLAUDE.md

Invoice parser: upload a PDF invoice, Claude extracts line items and total, the app shows every
amount in USD, EUR and GBP using live Frankfurter rates. Next.js (App Router) + TypeScript.
For setup, architecture and decisions, read [README.md](./README.md).

## Commands

```bash
npm run dev         # dev server
npm run build       # production build
npm run lint        # ESLint
npx tsc --noEmit    # type check
```

Before you finish a task, run lint, the type check and the build.

## Structure (FSD-lite)

```
src/
  app/        Next routing: page, layout, api/parse/route.ts (thin)
  features/   user actions, e.g. parse-invoice (ui, model, server)
  entities/   domain: invoice, currency (model, ui, server, lib)
  shared/     generic helpers, errors, config
```

- A layer imports only from layers below it: `app → features → entities → shared`.
- Code in a `server/` folder runs only on the server and starts with `import "server-only"`.
- Route handlers stay thin: validate input, call a feature, map errors to a response.

## Rules

- The model only extracts data from the PDF. All currency conversion and rounding happen in
  our code, never in the prompt.
- Validate the model output and every external response (Frankfurter) with Zod. Derive types
  with `z.infer`.
- When the currency is unclear, the model returns `null` and the app shows an error. Never guess.
- Supported currencies: USD, EUR, GBP. Anything else is an error, not a conversion.
- Source amounts stay exactly as on the invoice.
- `ANTHROPIC_API_KEY` is read only on the server. Never log it, never send it to the client,
  never commit `.env.local`.
- Every failure maps to a typed error with a clear user message.
- Use `@anthropic-ai/sdk` directly. No LLM frameworks.

## Workflow (OpenSpec)

A new feature or a behavior change follows these steps. Small fixes skip them.

1. Propose: `/openspec-propose` writes the proposal, specs, design and tasks.
2. Review the spec: critique it against the brief and fix it before any code.
3. Implement: `/openspec-apply-change`.
4. Self-test: the developer tests the running app by hand (every sample PDF, a non-PDF, a
   too-large file). Do not do this step; wait for their results.
5. Code review: a fresh agent or `/code-review` reviews the diff; fix, then test again.
6. Archive and document: `/openspec-archive-change`, update the README, commit.

Specs in `openspec/specs/` describe current behavior. Keep them true.
