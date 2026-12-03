<div align="center">

# 🔁 FlowPilot

🇧🇷 Português · [🇺🇸 English](README.en.md)

![n8n](https://img.shields.io/badge/n8n-EA4B71?style=for-the-badge&logo=n8n&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Gemini-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)
![Google Sheets](https://img.shields.io/badge/Google_Sheets-34A853?style=for-the-badge&logo=googlesheets&logoColor=white)
![Gmail](https://img.shields.io/badge/Gmail-EA4335?style=for-the-badge&logo=gmail&logoColor=white)
![Google Calendar](https://img.shields.io/badge/Google_Agenda-4285F4?style=for-the-badge&logo=googlecalendar&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Git](https://img.shields.io/badge/Git-F05032?style=for-the-badge&logo=git&logoColor=white)
![Claude Code](https://img.shields.io/badge/Claude_Code-D97757?style=for-the-badge&logo=anthropic&logoColor=white)

**Automação com n8n para o pós-atendimento: cada pedido de conserto é registrado, classificado por urgência, avisado à equipe e agendado, sem ninguém digitar.**

</div>

---

## 🧭 Navegação

- [🎯 Visão Geral](#-visão-geral)
- [🧩 Como se encaixa no atendimento](#-como-se-encaixa-no-atendimento)
- [⚙️ O fluxo, passo a passo](#️-o-fluxo-passo-a-passo)
- [⏰ Lembretes e relatório](#-lembretes-e-relatório)
- [🧰 Tecnologias](#-tecnologias)
- [🔐 Segurança](#-segurança)
- [🗺️ Roteiro](#️-roteiro)
- [📁 Estrutura do repositório](#-estrutura-do-repositório)

---

## 🎯 Visão Geral

O **Conserta Fácil** é um atendente virtual de assistência técnica. Ele conversa com o cliente, extrai as informações com IA e reserva o horário. O **FlowPilot** cuida de tudo o que vem **depois**.

| ❌ Problema | 💡 Solução | ✅ Resultado |
|---|---|---|
| O pedido registrado na conversa precisa ser copiado para uma planilha e a equipe precisa ser avisada | O pedido chega ao n8n por **webhook** e o fluxo registra e avisa | Nenhuma digitação, nenhum pedido esquecido |
| Todos os pedidos parecem iguais, sem saber qual atender primeiro | Uma **IA classifica a urgência** (`BAIXA`, `MÉDIA` ou `ALTA`) | A equipe atende os casos urgentes primeiro |
| Horário reservado e cobrança do dia dependem de alguém lembrar | O horário vira **evento na agenda**, com lembretes e relatório diário | O que dependia de memória acontece sozinho |

A divisão de responsabilidades é simples e evita que a mesma tarefa seja feita em dois lugares:

- **O Conserta Fácil** é dono da conversa, da extração e da reserva.
- **O n8n** registra o pedido, avisa a equipe, agenda, envia lembretes e relatórios.

---

## 🧩 Como se encaixa no atendimento

![Como o FlowPilot se encaixa no Conserta Fácil](docs/img/arquitetura.svg)

O Conserta Fácil envia dois eventos por webhook:

| Evento | Significado | Exemplo |
|---|---|---|
| `pedido_registrado` | Um cliente abriu um pedido de conserto | [`samples/pedido_registrado.json`](samples/pedido_registrado.json) |
| `horario_reservado` | Um horário foi reservado para o conserto | [`samples/horario_reservado.json`](samples/horario_reservado.json) |

Os dados pessoais são protegidos antes de sair do atendente: o telefone chega mascarado (`5511*****1234`) e os exemplos do repositório são todos fictícios.

---

## ⚙️ O fluxo, passo a passo

![Fluxo Lead](docs/img/fluxo-lead.svg)

```mermaid
flowchart LR
    A[💬 Conserta Fácil] -->|webhook| B{🔀 Evento}
    B -->|pedido_registrado| C[🤖 IA classifica<br/>a urgência]
    C --> D[📊 Linha na planilha]
    D --> E[📧 E-mail para a equipe]
    B -->|horario_reservado| F[📅 Evento na agenda]
```

| Passo | Bloco do n8n | O que faz |
|---|---|---|
| 1 | **Webhook** | Recebe o evento por `POST` e entrega os dados ao fluxo |
| 2 | **Switch** | Separa os caminhos pelo campo `evento` |
| 3 | **IA (Gemini)** | Lê o defeito e a descrição e responde `BAIXA`, `MÉDIA` ou `ALTA`; tenta de novo sozinha quando o serviço está sobrecarregado |
| 4 | **Google Sheets** | Grava uma linha por pedido: `evento · protocolo · criadoEm · modelo · defeito · descricao · cliente · prioridade` |
| 5 | **Gmail** | Avisa a equipe com protocolo, modelo, defeito, descrição, prioridade e cliente mascarado |
| 6 | **Google Agenda** | Cria o evento na data e hora reservadas, com o modelo e o protocolo no título |

<details>
<summary><b>Pedido para a IA de prioridade</b></summary>

```text
Classifique a urgência deste pedido de conserto como BAIXA, MÉDIA ou ALTA.
Responda somente com uma dessas palavras.

Defeito: {{ $json.body.defeito }}
Descrição: {{ $json.body.descricao }}
```

Os campos `{{ ... }}` são trocados pelos valores reais do pedido na hora da execução.

</details>

---

## ⏰ Lembretes e relatório

Dois fluxos complementares ficam exportados em [`workflows/`](workflows/):

| Fluxo | Quando roda | O que faz |
|---|---|---|
| `lembretes-agenda.json` | A cada hora | Envia por e-mail um lembrete de cada atendimento que começa dali a 1 hora |
| `relatorio-diario.json` | Todo dia, às 18h | Resume os pedidos do dia e envia por e-mail |

---

## 🧰 Tecnologias

| Tecnologia | Aplicação no projeto |
|---|---|
| **n8n** | Orquestra todo o fluxo: webhook, decisões, integrações |
| **Docker** | Executa o n8n isolado, sem instalação no computador |
| **Google Gemini** | Classifica a urgência do pedido |
| **Google Sheets** | Registro de todos os pedidos |
| **Gmail** | Aviso à equipe e relatório |
| **Google Agenda** | Agendamento dos atendimentos |
| **Node.js** | Script que envia pedidos de exemplo ao webhook, para testar sem depender do WhatsApp |
| **Claude Code** | Par de programação ao longo do projeto |

<details>
<summary><b>🧠 Conceitos do n8n usados</b></summary>

| Termo | O que é | Neste projeto |
|---|---|---|
| **Workflow** | A automação inteira, feita de blocos ligados | O fluxo Lead |
| **Nó** | Cada bloco, que faz uma ação | Webhook, Google Sheets, Gmail |
| **Gatilho** | O primeiro nó: diz quando o fluxo começa | O Webhook, quando chega um pedido |
| **Credencial** | Senha ou chave guardada no n8n, fora do código | Acesso ao Google e à IA |
| **Expressão** `{{ ... }}` | Texto trocado pelo valor real na execução | `{{ $json.body.defeito }}` vira "Tela quebrada" |
| **Webhook** | URL que espera um sistema externo enviar dados | Recebe os eventos do Conserta Fácil |

O webhook tem dois modos: **teste** (`/webhook-test/...`, só com o editor aberto, para ver os dados) e **produção** (`/webhook/...`, com o fluxo ativo).

</details>

<details>
<summary><b>🔀 Decisões e trocas de rota</b></summary>

- **IA: da OpenAI para o Google Gemini.** A API da OpenAI é paga por uso e a conta ficou sem créditos; o Google AI Studio oferece chave gratuita para o Gemini. A troca mudou só o nó de IA.
- **Limites do plano gratuito.** Há limite de uso por minuto e por dia, e os modelos disponíveis mudam. O Google retirou o `gemini-2.5-flash` para contas novas, e o fluxo passou a usar o `gemini-3.8-flash`.
- **Tentar de novo sozinho.** O nó de IA usa *Retry On Fail* quando o Google responde `503` (demanda alta).
- **Privacidade.** No plano gratuito o Google pode usar os textos enviados para melhorar os produtos. Os dados do projeto são fictícios; com dados reais de clientes, é preciso um plano pago com os termos adequados.

</details>

---

## 🔐 Segurança

- **Segredos fora do código:** chaves e senhas ficam nas credenciais do n8n ou em arquivo `.env`, que nunca vai para o repositório.
- **Dados fictícios:** os exemplos usam nomes, modelos e telefones inventados.
- **Dados mascarados:** o telefone do cliente chega parcialmente oculto.
- **Permissão mínima:** a credencial do Gmail só autoriza enviar e-mail pela conta escolhida.

---

## 🗺️ Roteiro

- [x] Webhook recebendo os eventos do Conserta Fácil
- [x] Planilha de pedidos
- [x] IA de prioridade (BAIXA, MÉDIA, ALTA)
- [x] Gravação de cada pedido na planilha
- [x] Aviso por e-mail à equipe
- [x] Agendamento no Google Agenda
- [x] Lembretes a cada hora e relatório diário (fluxos exportados)
- [x] Integração no Conserta Fácil, sem travar a conversa
- [ ] Execução dos lembretes e do relatório com a autenticação do Google Sheets corrigida
- [ ] Capturas de tela sanitizadas

---

## 📁 Estrutura do repositório

```
├── README.md              português
├── README.en.md           English
├── docker-compose.yml     n8n no Docker
├── .env.example           modelo de variáveis, sem valores reais
├── docs/img/              diagramas
├── samples/               eventos fictícios de exemplo
├── scripts/               envio de um pedido de exemplo ao webhook
└── workflows/             fluxos exportados do n8n (sem segredos)
```

---

<div align="center">

**Depois da conversa, o que antes dependia de alguém copiar, avisar e lembrar acontece sozinho.**

</div>
