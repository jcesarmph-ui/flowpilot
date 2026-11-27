# FlowPilot: n8n automation for after-sales follow-up

[🇧🇷 Português](README.md) · 🇺🇸 English

This project shows how to use **n8n**, a visual automation tool, to handle everything that happens **after** a customer talks to a virtual assistant. The example is a repair-shop bot (Conserta Fácil): when a customer opens a repair request, FlowPilot records it, classifies its urgency, and alerts the team. Later steps add scheduling and reminders.

If you have never used n8n, you do not need any background. The first section explains the basics.

---

## Contents

1. [What n8n is](#1-what-n8n-is)
2. [How this project fits into the service](#2-how-this-project-fits-into-the-service)
3. [What is already done](#3-what-is-already-done)
4. [The Lead flow, step by step](#4-the-lead-flow-step-by-step)
5. [How to run it on your computer](#5-how-to-run-it-on-your-computer)
6. [Decisions and changes of course](#6-decisions-and-changes-of-course)
7. [Security](#7-security)
8. [Next steps](#8-next-steps)
9. [Repository layout](#9-repository-layout)

---

## 1. What n8n is

**n8n** (pronounced "n-eight-n") is a tool that connects different systems without writing all the code yourself. Instead of writing code that says "when this happens, do that", you **draw** the automation on a canvas by connecting blocks.

Think of Lego bricks: each block does one thing, and you snap them together.

### Concepts you need to know

| Term | What it is | Example in this project |
|---|---|---|
| **Workflow** | The whole automation, built from connected blocks. | The Lead flow. |
| **Node** | Each block in the workflow. It performs one action. | The Webhook node, the Google Sheets node. |
| **Trigger** | The first node. It says **when** the workflow starts. | The Webhook starts when a request arrives. |
| **Connection** | The line between two nodes. It carries data from one to the next. | From the Webhook to the AI node. |
| **Execution** | One complete run of a workflow, from start to end. | Each request received creates one execution. |
| **Credential** | The password or key that lets n8n access another service. It is stored in n8n, not in the code. | The Google Sheets key and the AI key. |
| **Expression** `{{ ... }}` | A piece of text that n8n replaces with the real value when it runs. | `{{ $json.body.defeito }}` becomes "Tela quebrada" (Broken screen). |
| **Webhook** | A URL that waits for an outside system to send data. | The Conserta Fácil bot sends requests to it. |

### How nodes pass data

Each node receives input data, does its work, and passes output data to the next node. The data uses **JSON**, a structured way to write information:

```json
{
  "evento": "pedido_registrado",
  "protocolo": "CF-2026-0001",
  "defeito": "Tela quebrada"
}
```

Each field has a name and a value. Any later node can read these fields with an expression, such as `{{ $json.defeito }}`. (The field names are in Portuguese because the bot is Brazilian.)

### Test and production

n8n has two modes for a webhook:

- **Test** (`/webhook-test/...`): works only while the editor is open and in "Listen for test event" mode. Use it to build the flow and inspect the data.
- **Production** (`/webhook/...`): works while the workflow is **active**, without an open editor. This is what the real system uses.

### How n8n runs here

It runs inside **Docker**, a program that runs isolated applications on your computer. That lets you install n8n with one command and remove it without leaving anything behind.

---

## 2. How this project fits into the service

Conserta Fácil is the virtual assistant. It talks to the customer, extracts the information with AI, and books the time slot. FlowPilot handles what comes **after**.

![How FlowPilot fits into Conserta Fácil](docs/img/arquitetura.svg)

The rule of the project is simple:

- **Conserta Fácil** still owns the conversation, the extraction, and the booking.
- **n8n** records the request, alerts the team, schedules, sends reminders and reports,.

This avoids doing the same thing in two places.

### The two events sent

Conserta Fácil sends events by webhook. There are two so far:

- `pedido_registrado`: a customer opened a repair request.
- `horario_reservado`: a time slot was booked for the repair.

A fictional `pedido_registrado` example is in [`samples/pedido_registrado.json`](samples/pedido_registrado.json):

```json
{
  "evento": "pedido_registrado",
  "protocolo": "CF-2026-0001",
  "criadoEm": "2026-11-23T10:30:00-03:00",
  "modelo": "Modelo Fictício X1",
  "defeito": "Tela quebrada",
  "descricao": "Cliente relatou que a tela trincou após queda. Touch ainda responde.",
  "cliente": "5511*****1234"
}
```

Note that the customer's phone number arrives already masked (`5511*****1234`). Personal data is protected before it leaves Conserta Fácil.

---

## 3. What is already done

| Step | Description | Status |
|---|---|---|
| 1 | Prerequisites: Docker, Node.js and Git installed | ✅ Done |
| 2 | GitHub repository and GitHub CLI (`gh`) set up | ✅ Done |
| 3 | n8n running in Docker and the test webhook receiving requests | ✅ Done |
| 4 | "FlowPilot - Pedidos" spreadsheet with its headers | ✅ Done |
| 5 | Google account connected to n8n (Google Sheets credential) | ✅ Done |
| 6 | Priority AI: classify the urgency of a request | ✅ Done |
| 7 | Write each request as a row in the spreadsheet through the flow | ✅ Done |
| 8 | Email alert to the team (Gmail) | ✅ Done |
| 9 | Google Calendar scheduling (`horario_reservado`) | ✅ Done |
| 10 | Reminders (every hour) and a daily report (6 p.m.) | ✅ Done: flows exported to `workflows/`. Not run in n8n yet, because Google Sheets authentication failed (EAUTH error) |
| 11 | Integration in Conserta Fácil (`notificador.mjs` module) | ✅ Code ready and tested with a local server. End-to-end test pending: active flow in n8n and Google Sheets credential (EAUTH error) |

---

## 4. The Lead flow, step by step

The Lead flow is the first one being built. It takes a request and does four things in sequence.

![Lead flow](docs/img/fluxo-lead.svg)

### Step 1: Webhook (done)

The **Webhook** node is the trigger. It creates a URL and waits for Conserta Fácil to send the request.

- Method: `POST` (the system sends data in the request body).
- Path: `flowpilot`. The final URL is `http://localhost:5678/webhook/flowpilot`.

To test without WhatsApp, the script [`scripts/testar-webhook.mjs`](scripts/testar-webhook.mjs) sends a sample request to the webhook.

### Step 2: Priority AI (done)

An AI node reads the defect and the description and replies with one word: `BAIXA` (low), `MÉDIA` (medium) or `ALTA` (high). It uses a prompt that asks for exactly that:

```text
Classifique a urgência deste pedido de conserto como BAIXA, MÉDIA ou ALTA.
Responda somente com uma dessas palavras.

Defeito: {{ $json.body.defeito }}
Descrição: {{ $json.body.descricao }}
```

The prompt is in Portuguese on purpose, because the data is in Portuguese. The `{{ ... }}` fields are replaced with the real values of the request. Note the path `$json.body.defeito`: the webhook places the data inside `body`.

### Step 3: Google Sheets (done)

Each request becomes a row in the **FlowPilot - Pedidos** spreadsheet. Row 1 holds these columns:

`evento | protocolo | criadoEm | modelo | defeito | descricao | cliente | prioridade`

The node writes a new row for each request. The `prioridade` column receives the AI classification (Step 2). The first seven columns come from the Webhook, and the last one comes from Gemini.

### Step 4: Gmail (done)

After the request is saved in the spreadsheet, the **Send a message** node emails the team the protocol, model, defect, description, priority and customer (already masked). This way, urgent cases are handled first.

The email uses the **Gmail OAuth2 API** credential. It only grants permission to send email from the chosen account, and the account's password is not stored in n8n.

### Step 5: Google Calendar (done)

The **Switch** node reads the `evento` field and separates the paths: `pedido_registrado` goes to the AI, and `horario_reservado` goes to the calendar.

The **Create an event** node (Google Calendar) creates an event on the account's main calendar, starting at `dataHora` and lasting `duracaoMinutos`. The title carries the model and the protocol, and the description carries the defect.

Test event example: [`samples/horario_reservado.json`](samples/horario_reservado.json).

---

## 5. How to run it on your computer

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) open.
- [Node.js](https://nodejs.org/) (for the test script).
- Git.

### Start n8n

In a terminal, inside the project folder:

```bash
docker compose up -d
```

Open `http://localhost:5678` in your browser. The first time, n8n asks you to create an owner account, which stays on your computer.

**Expected result:** the n8n page opens. To check that the service is running, run `curl -i http://localhost:5678/healthz`: the first line of the response should be `HTTP/1.1 200 OK`.

### Test the webhook

1. In the n8n editor, create a workflow with a **Webhook** node (`POST`, path `flowpilot`).
2. Click **Listen for test event**.
3. In the terminal:

   ```bash
   node scripts/testar-webhook.mjs samples/pedido_registrado.json
   ```

**Expected result:** `Status HTTP: 200` in the terminal, and the request appears in the n8n Webhook node.

If you get `404`, the editor was not in "Listen for test event" mode. Click it again and run the script.

---

## 6. Decisions and changes of course

Real projects change. These are the decisions made so far, and why:

- **AI: from OpenAI to Google Gemini.** The OpenAI account ran out of credits, and its API is paid per use. Google AI Studio offers a free key for Gemini models, with no credit card. The change only affects the AI node; the rest of the flow stays the same.
- **Free-tier limits.** The free quota has per-minute and per-day limits, and available models change over time. If the flow starts failing with a quota error, wait or switch models.
- **Model change.** During the project, Google withdrew `gemini-2.5-flash` from new users. The flow now uses `gemini-3.8-flash`, which was picked from the n8n model list. The AI node also retries on its own when Google answers `503` (high demand), a setting called **Retry On Fail** in the node's Settings tab.
- **Privacy on the free tier.** On the free tier, Google may use the text sent to improve its products. The data in this project is **fictional** for now. Before using it with real customer data, this must be reviewed and a paid plan with suitable terms must be used.

---

## 7. Security

- **Secrets stay out of the code.** Keys and passwords live in **n8n credentials** or in the `.env` file, which is in `.gitignore` and never goes into the repository.
- **Fictional data.** The examples in `samples/` use invented names, models and phone numbers.
- **Masked data.** The customer's phone number arrives partially hidden.
- **No screenshots with real data.** The `prints/` folder is local and is not published.

---

## 8. Next steps

1. End-to-end test of the integration, once the Google Sheets credential is fixed (Step 11).
3. Publish the exported flows, without secrets, and sanitized screenshots.

---

## 9. Repository layout

```
FLOWPILOT/
├── README.md              Portuguese version
├── README.en.md           this file (English)
├── CLAUDE.md              project instructions
├── docker-compose.yml     starts n8n with Docker
├── .env.example           variable template (no real values)
├── docs/img/              diagrams used in the READMEs
├── samples/               fictional event examples
└── scripts/
    └── testar-webhook.mjs sends an example to the webhook
```
