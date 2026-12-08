<p align="center">
  <a href="https://github.com/Deeven-Seru/vigilant">
    <img src="./packages/twenty-front/public/images/vigilant-logo.svg" width="110px" alt="Vigilant logo" />
  </a>
</p>

<h1 align="center">Vigilant CRM</h1>
<p align="center"><strong>Enterprise Revenue, Service &amp; Operations CRM — Built by Deeven Seru</strong></p>

<p align="center">
  <a href="https://github.com/Deeven-Seru/vigilant">Repository</a> ·
  <a href="#roadmap">Salesforce-Parity Roadmap</a> ·
  <a href="#stack">Stack</a> ·
  <a href="#local-development">Local Development</a>
</p>

---

## Overview

**Vigilant** is an enterprise SaaS CRM forked from Twenty CRM and built by **Deeven Seru**, combining modern customizable object modeling, workflows, AI agents, and MCP support with an enterprise roadmap targeting full Sales, Service, Platform, Analytics, and Security capabilities.

## Included Baseline Capabilities

- Custom objects, fields, relations (including many-to-many), and dynamic page layouts
- Dashboards, charts, and widgets
- Workflows with branching logic and AI steps
- Email campaigns, email/calendar sync, and call recording integration
- AI agents and Model Context Protocol (MCP) support
- Field-level permissions, 2FA, SSO, and audit logs

## Roadmap

### Phase 1 — Core Sales, Service, Platform, Analytics & Security
- **Sales**: Lead object & conversion flow, Products & Price Books, Quotes & Quote PDFs, Collaborative Pipeline Forecasting (quotas, categories, overrides), Multi-currency exchange rates & rollups
- **Service**: Case management, queues, escalation rules, SLAs / entitlements / milestones, Knowledge Base
- **Platform**: Approval processes, declarative validation rules, formula & roll-up summary fields, Record Types
- **Analytics**: Custom report builder & report types, time-in-stage & stage history reporting, scheduled report subscriptions
- **Security**: Role hierarchy & sharing rules, enhanced event monitoring & field-level encryption

### Phase 2 — Advanced GTM, Engagement & Automation
- Territory management, CPQ / revenue management, Orders / Contracts / Invoicing, Opportunity teams & splits
- Sales engagement cadences, predictive lead & opportunity scoring, campaign attribution
- Lead nurture journeys, landing pages & web-to-lead forms, omni-channel routing & live chat

### Phase 3 — Ecosystem, Field Service, Mobile & Industry Clouds
- Customer & partner portals, sandboxes with data copy, app marketplace extensions
- Native CTI telephony, field service scheduling, offline mobile apps, industry data models & commerce

## Stack

- TypeScript & Nx monorepo (`yarn@4.18.1`, Node `26.x`)
- **Backend**: NestJS, TypeORM, BullMQ, PostgreSQL, Redis, GraphQL
- **Frontend**: React, Jotai, Linaria, Lingui, Vite

## Local Development

```bash
bash packages/twenty-utils/setup-dev-env.sh   # Postgres/Redis + DB init
yarn install
yarn start                                    # front + server + worker
```

## License

Built on top of Twenty CRM (`AGPL-3.0`). See [`LICENSE`](./LICENSE) for upstream licensing terms.
