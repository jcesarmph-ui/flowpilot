<div align="center">

# 🔁 FlowPilot

[🇧🇷 Português](README.md) · 🇺🇸 English

![n8n](https://img.shields.io/badge/n8n-EA4B71?style=for-the-badge&logo=n8n&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Gemini-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)
![Google Sheets](https://img.shields.io/badge/Google_Sheets-34A853?style=for-the-badge&logo=googlesheets&logoColor=white)
![Gmail](https://img.shields.io/badge/Gmail-EA4335?style=for-the-badge&logo=gmail&logoColor=white)
![Google Calendar](https://img.shields.io/badge/Google_Calendar-4285F4?style=for-the-badge&logo=googlecalendar&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Git](https://img.shields.io/badge/Git-F05032?style=for-the-badge&logo=git&logoColor=white)
![Claude Code](https://img.shields.io/badge/Claude_Code-D97757?style=for-the-badge&logo=anthropic&logoColor=white)

**n8n automation for after-sales follow-up: every repair request is recorded, ranked by urgency, announced to the team and scheduled, with no one typing.**

</div>

---

## 🧭 Navigation

- [🎯 Overview](#-overview)
- [🧩 How it fits into the service](#-how-it-fits-into-the-service)
- [⚙️ The flow, step by step](#️-the-flow-step-by-step)
- [⏰ Reminders and report](#-reminders-and-report)
- [🧰 Technologies](#-technologies)
- [🔐 Security](#-security)
- [🗺️ Roadmap](#️-roadmap)
- [📁 Repository structure](#-repository-structure)

---

## 🎯 Overview

**Conserta Fácil** is a virtual assistant for a repair shop. It talks to the customer, extracts the details with AI and books the time slot. **FlowPilot** handles everything that happens **afterwards**.

| ❌ Problem | 💡 Solution | ✅ Result |
|---|---|---|
| A request opened in the chat must be copied to a spreadsheet and the team must be told | The request reaches n8n through a **webhook** and the flow records it and notifies the team | No retyping, no forgotten request |
| All requests look alike, so nobody knows which to handle first | An **AI ranks the urgency** (`BAIXA` low, `MÉDIA` medium or `ALTA` high) | The team handles urgent cases first |
| Booked slots and daily follow-up depend on someone remembering | The slot becomes a **calendar event**, with reminders and a daily report | What depended on memory now happens by itself |

The split of responsibilities is simple and avoids doing the same task in two places:

- **Conserta Fácil** owns the conversation, the extraction and the booking.
- **n8n** records the request, notifies the team, schedules, and sends reminders and reports.

---

## 🧩 How it fits into the service

![How FlowPilot fits into Conserta Fácil](docs/img/arquitetura.svg)

Conserta Fácil sends two events through a webhook:

| Event | Meaning | Example |
|---|---|---|
| `pedido_registrado` | A customer opened a repair request | [`samples/pedido_registrado.json`](samples/pedido_registrado.json) |
| `horario_reservado` | A time slot was booked for the repair | [`samples/horario_reservado.json`](samples/horario_reservado.json) |

Personal data is protected before it leaves the assistant: the phone number arrives masked (`5511*****1234`) and every example in the repository is fictional.

---

## ⚙️ The flow, step by step

![Lead flow](docs/img/fluxo-lead.svg)

```mermaid
flowchart LR
    A[💬 Conserta Fácil] -->|webhook| B{🔀 Event}
    B -->|pedido_registrado| C[🤖 AI ranks<br/>the urgency]
    C --> D[📊 Spreadsheet row]
    D --> E[📧 Email to the team]
    B -->|horario_reservado| F[📅 Calendar event]
```

| Step | n8n node | What it does |
|---|---|---|
| 1 | **Webhook** | Receives the event by `POST` and hands the data to the flow |
| 2 | **Switch** | Splits the paths by the `evento` field |
| 3 | **AI (Gemini)** | Reads the defect and description and answers `BAIXA`, `MÉDIA` or `ALTA`; retries by itself when the service is overloaded |
| 4 | **Google Sheets** | Writes one row per request: `evento · protocolo · criadoEm · modelo · defeito · descricao · cliente · prioridade` |
| 5 | **Gmail** | Notifies the team with ticket number, model, defect, description, priority and masked customer |
| 6 | **Google Calendar** | Creates the event at the booked date and time, with model and ticket number in the title |

<details>
<summary><b>Prompt for the priority AI</b></summary>

```text
Classifique a urgência deste pedido de conserto como BAIXA, MÉDIA ou ALTA.
Responda somente com uma dessas palavras.

Defeito: {{ $json.body.defeito }}
Descrição: {{ $json.body.descricao }}
```

(The prompt is in Portuguese because the service speaks Portuguese.) The `{{ ... }}` fields are replaced by the real values of the request at run time.

</details>

---

## ⏰ Reminders and report

Two complementary flows are exported in [`workflows/`](workflows/):

| Flow | When it runs | What it does |
|---|---|---|
| `lembretes-agenda.json` | Every hour | Emails a reminder for each appointment that starts one hour later |
| `relatorio-diario.json` | Every day at 6 pm | Summarizes the day's requests and sends them by email |

---

## 🧰 Technologies

| Technology | Role in the project |
|---|---|
| **n8n** | Orchestrates the whole flow: webhook, decisions, integrations |
| **Docker** | Runs n8n isolated, with nothing installed on the computer |
| **Google Gemini** | Ranks the urgency of each request |
| **Google Sheets** | Record of every request |
| **Gmail** | Team notice and report |
| **Google Calendar** | Scheduling of the appointments |
| **Node.js** | Script that sends sample requests to the webhook, to test without depending on WhatsApp |
| **Claude Code** | Pair programmer throughout the project |

<details>
<summary><b>🧠 n8n concepts used</b></summary>

| Term | What it is | In this project |
|---|---|---|
| **Workflow** | The whole automation, made of linked blocks | The Lead flow |
| **Node** | Each block, which performs one action | Webhook, Google Sheets, Gmail |
| **Trigger** | The first node: says when the flow starts | The Webhook, when a request arrives |
| **Credential** | A password or key stored in n8n, outside the code | Access to Google and to the AI |
| **Expression** `{{ ... }}` | Text replaced by the real value at run time | `{{ $json.body.defeito }}` becomes "Cracked screen" |
| **Webhook** | A URL that waits for an external system to send data | Receives the events from Conserta Fácil |

The webhook has two modes: **test** (`/webhook-test/...`, only with the editor open, to see the data) and **production** (`/webhook/...`, with the flow active).

</details>

<details>
<summary><b>🔀 Decisions and changes of course</b></summary>

- **AI: from OpenAI to Google Gemini.** The OpenAI API is pay-per-use and the account ran out of credits; Google AI Studio offers a free key for Gemini. The change touched only the AI node.
- **Free-tier limits.** There are per-minute and per-day usage limits, and the available models change. Google withdrew `gemini-2.5-flash` for new accounts, so the flow moved to `gemini-3.8-flash`.
- **Retry by itself.** The AI node uses *Retry On Fail* when Google answers `503` (high demand).
- **Privacy.** On the free tier Google may use the submitted text to improve its products. The project data is fictional; with real customer data a paid plan with suitable terms is needed.

</details>

---

## 🔐 Security

- **Secrets outside the code:** keys and passwords live in n8n credentials or in a `.env` file, which never goes into the repository.
- **Fictional data:** the examples use invented names, models and phone numbers.
- **Masked data:** the customer's phone number arrives partly hidden.
- **Minimum permission:** the Gmail credential only allows sending email from the chosen account.

---

## 🗺️ Roadmap

- [x] Webhook receiving the events from Conserta Fácil
- [x] Requests spreadsheet
- [x] Priority AI (low, medium, high)
- [x] Each request written to the spreadsheet
- [x] Email notice to the team
- [x] Scheduling in Google Calendar
- [x] Hourly reminders and daily report (flows exported)
- [x] Integration into Conserta Fácil, without blocking the conversation
- [ ] Reminders and report running with the Google Sheets authentication fixed
- [ ] Sanitized screenshots

---

## 📁 Repository structure

```
├── README.md              Portuguese
├── README.en.md           English
├── docker-compose.yml     n8n in Docker
├── .env.example           variables template, no real values
├── docs/img/              diagrams
├── samples/               fictional sample events
├── scripts/               sends a sample request to the webhook
└── workflows/             n8n flows exported (no secrets)
```

---

<div align="center">

**After the conversation, what used to depend on someone copying, notifying and remembering now happens by itself.**

</div>
