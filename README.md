# FlowPilot: automação com n8n para o pós-atendimento

🇧🇷 Português · [🇺🇸 English](README.en.md)

Este projeto mostra como usar o **n8n**, uma ferramenta de automação visual, para cuidar de tudo o que acontece **depois** que um cliente fala com um atendente virtual. O exemplo é um bot de assistência técnica (o Conserta Fácil): quando um cliente registra um pedido de conserto, o FlowPilot anota o pedido, classifica a urgência, avisa a equipe e, em etapas seguintes, agenda e envia lembretes.

Se você nunca usou n8n, não precisa saber nada antes. A primeira seção explica tudo.

---

## Sumário

1. [O que é n8n](#1-o-que-é-n8n)
2. [Como este projeto se encaixa no atendimento](#2-como-este-projeto-se-encaixa-no-atendimento)
3. [O que já está pronto](#3-o-que-já-está-pronto)
4. [O fluxo Lead, passo a passo](#4-o-fluxo-lead-passo-a-passo)
5. [Como rodar no seu computador](#5-como-rodar-no-seu-computador)
6. [Decisões e trocas de rota](#6-decisões-e-trocas-de-rota)
7. [Segurança](#7-segurança)
8. [Próximos passos](#8-próximos-passos)
9. [Estrutura do repositório](#9-estrutura-do-repositório)

---

## 1. O que é n8n

**n8n** (pronuncia-se "n-eight-n") é uma ferramenta que liga sistemas diferentes sem você precisar programar tudo do zero. Em vez de escrever código para dizer "quando isto acontecer, faça aquilo", você **desenha** a automação numa tela, ligando blocos.

Pense em peças de Lego: cada bloco faz uma coisa, e você encaixa um no outro.

### Os conceitos que você precisa conhecer

| Termo | O que é | Exemplo neste projeto |
|---|---|---|
| **Workflow** (fluxo) | A automação inteira, feita de blocos ligados entre si. | O fluxo Lead. |
| **Nó** (node) | Cada bloco do fluxo. Ele faz uma ação. | O nó Webhook, o nó Google Sheets. |
| **Gatilho** | O primeiro nó. Ele diz **quando** o fluxo começa. | O Webhook começa quando chega um pedido. |
| **Conexão** | A linha entre dois nós. Ela leva os dados de um para o outro. | Do Webhook para a IA. |
| **Execução** | Uma vez que o fluxo rodou, do início ao fim. | Cada pedido recebido gera uma execução. |
| **Credencial** | A senha ou chave que dá ao n8n acesso a outro serviço. Fica guardada no n8n, não no código. | A chave do Google Sheets e a chave da IA. |
| **Expressão** `{{ ... }}` | Um pedaço de texto que o n8n troca pelo valor real na hora de rodar. | `{{ $json.body.defeito }}` vira "Tela quebrada". |
| **Webhook** | Uma URL que fica esperando um sistema externo enviar dados. | O Conserta Fácil envia o pedido para ela. |

### Como um nó recebe e passa dados

Cada nó recebe dados de entrada, faz o trabalho e entrega dados de saída para o próximo nó. Os dados chegam no formato **JSON**, que é uma forma organizada de escrever informações:

```json
{
  "evento": "pedido_registrado",
  "protocolo": "CF-2026-0001",
  "defeito": "Tela quebrada"
}
```

Cada campo tem um nome (`evento`, `protocolo`, `defeito`) e um valor. Qualquer nó seguinte pode usar esses campos com uma expressão, como `{{ $json.defeito }}`.

### Teste e produção

O n8n tem dois modos para o webhook:

- **Teste** (`/webhook-test/...`): só funciona com o editor aberto, em "Listen for test event". Serve para você montar e ver os dados.
- **Produção** (`/webhook/...`): funciona com o fluxo **ativo**, sem precisar de editor aberto. É o que o sistema real usa.

### Como o n8n roda

Aqui ele roda dentro do **Docker**, um programa que executa aplicativos isolados no seu computador. Assim você instala o n8n com um comando e pode apagar tudo sem deixar sujeira.

---

## 2. Como este projeto se encaixa no atendimento

O Conserta Fácil é o atendente virtual. Ele conversa com o cliente, extrai as informações com IA e reserva o horário. O FlowPilot cuida do que vem **depois**.

![Como o FlowPilot se encaixa no Conserta Fácil](docs/img/arquitetura.svg)

A regra do projeto é simples:

- **O Conserta Fácil** continua dono da conversa, da extração e da reserva.
- **O n8n** registra o pedido, avisa a equipe, agenda, envia lembretes e relatórios.

Essa divisão evita que a mesma coisa seja feita em dois lugares.

### Os dois eventos enviados

O Conserta Fácil envia eventos por webhook. Por enquanto, existem dois:

- `pedido_registrado`: um cliente abriu um pedido de conserto.
- `horario_reservado`: um horário foi reservado para o conserto.

Um exemplo fictício de `pedido_registrado` está em [`samples/pedido_registrado.json`](samples/pedido_registrado.json):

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

Repare que o telefone do cliente já chega mascarado (`5511*****1234`). Dados pessoais são protegidos antes de sair do Conserta Fácil.

---

## 3. O que já está pronto

| Etapa | Descrição | Status |
|---|---|---|
| 1 | Pré-requisitos: Docker, Node.js e Git instalados | ✅ Concluída |
| 2 | Repositório no GitHub e GitHub CLI (`gh`) configurado | ✅ Concluída |
| 3 | n8n rodando no Docker e webhook de teste recebendo pedidos | ✅ Concluída |
| 4 | Planilha "FlowPilot - Pedidos" com os cabeçalhos | ✅ Concluída |
| 5 | Conta Google conectada ao n8n (credencial do Google Sheets) | ✅ Concluída |
| 6 | IA de prioridade: classificar a urgência do pedido | ✅ Concluída |
| 7 | Gravar cada pedido como linha na planilha pelo fluxo | ✅ Concluída |
| 8 | Aviso por e-mail à equipe (Gmail) | ✅ Concluída |
| 9 | Agendamento no Google Agenda (`horario_reservado`) | ✅ Concluída |
| 10 | Lembretes (a cada hora) e relatório diário (18h) | ✅ Concluída: fluxos exportados em `workflows/`. Execução no n8n não testada, pois a autenticação do Google Sheets falhou (erro EAUTH) |
| 11 | Integração no Conserta Fácil (módulo `notificador.mjs`) | ✅ Código pronto e testado com servidor local. Teste ponta a ponta pendente: fluxo ativo no n8n e credencial do Google Sheets (erro EAUTH) |

---

## 4. O fluxo Lead, passo a passo

O fluxo Lead é o primeiro que estamos montando. Ele recebe um pedido e faz quatro coisas em sequência.

![Fluxo Lead](docs/img/fluxo-lead.svg)

### Passo 1: Webhook (pronto)

O nó **Webhook** é o gatilho. Ele cria uma URL e fica esperando o Conserta Fácil enviar o pedido.

- Método: `POST` (o sistema envia dados no corpo da requisição).
- Caminho: `flowpilot`. A URL final fica `http://localhost:5678/webhook/flowpilot`.

Para testar sem depender do WhatsApp, o script [`scripts/testar-webhook.mjs`](scripts/testar-webhook.mjs) envia um pedido de exemplo para o webhook.

### Passo 2: IA de prioridade (pronto)

Um nó de IA lê o defeito e a descrição e responde uma palavra: `BAIXA`, `MÉDIA` ou `ALTA`. Ele usa um prompt que pede exatamente isso:

```text
Classifique a urgência deste pedido de conserto como BAIXA, MÉDIA ou ALTA.
Responda somente com uma dessas palavras.

Defeito: {{ $json.body.defeito }}
Descrição: {{ $json.body.descricao }}
```

Os campos `{{ ... }}` são trocados pelos valores reais do pedido. Repare que o caminho é `$json.body.defeito`, porque o webhook coloca os dados dentro de `body`.

### Passo 3: Google Sheets (pronto)

Cada pedido vira uma linha na planilha **FlowPilot - Pedidos**. A planilha tem estas colunas, na linha 1:

`evento | protocolo | criadoEm | modelo | defeito | descricao | cliente | prioridade`

O nó grava uma linha nova a cada pedido. A coluna `prioridade` recebe a classificação da IA (Passo 2). As sete primeiras colunas vêm do Webhook, e a última vem do Gemini.

### Passo 4: Gmail (pronto)

Depois de gravar o pedido na planilha, o nó **Send a message** envia um e-mail à equipe com o protocolo, o modelo, o defeito, a descrição, a prioridade e o cliente (já mascarado). Assim, os casos urgentes são atendidos primeiro.

O e-mail usa a credencial **Gmail OAuth2 API**. Ela libera apenas o envio de e-mail pela conta escolhida, e a senha da conta não fica no n8n.

### Passo 5: Google Agenda (pronto)

O nó **Switch** lê o campo `evento` e separa os caminhos: `pedido_registrado` segue para a IA, e `horario_reservado` segue para a agenda.

O nó **Create an event** (Google Agenda) cria um evento na agenda principal da conta, começando em `dataHora` e durando `duracaoMinutos`. O título leva o modelo e o protocolo, e a descrição leva o defeito.

Exemplo de evento de teste: [`samples/horario_reservado.json`](samples/horario_reservado.json).

---

## 5. Como rodar no seu computador

### Pré-requisitos

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) aberto.
- [Node.js](https://nodejs.org/) (para o script de teste).
- Git.

### Subir o n8n

No terminal, dentro da pasta do projeto:

```bash
docker compose up -d
```

Abra `http://localhost:5678` no navegador. Na primeira vez, o n8n pede para criar uma conta de dono, que fica só no seu computador.

**Resultado esperado:** a página do n8n abre. Para conferir se o serviço está no ar, rode `curl -i http://localhost:5678/healthz`: a primeira linha da resposta deve ser `HTTP/1.1 200 OK`.

### Testar o webhook

1. No editor do n8n, crie um workflow com um nó **Webhook** (`POST`, caminho `flowpilot`).
2. Clique em **Listen for test event**.
3. No terminal:

   ```bash
   node scripts/testar-webhook.mjs samples/pedido_registrado.json
   ```

**Resultado esperado:** `Status HTTP: 200` no terminal, e o pedido aparece no nó Webhook do n8n.

Se der `404`, o editor não estava em "Listen for test event". Clique de novo e rode o script.

---

## 6. Decisões e trocas de rota

Projetos reais mudam. Estas são as decisões tomadas até aqui, com o motivo:

- **IA: da OpenAI para o Google Gemini.** A conta OpenAI ficou sem créditos, e a API é paga por uso. O Google AI Studio oferece uma chave gratuita para os modelos Gemini, sem cartão de crédito. A troca só muda o nó de IA; o restante do fluxo continua igual.
- **Limites do plano gratuito.** A cota gratuita tem limite de uso por minuto e por dia, e os modelos disponíveis mudam. Se o fluxo parar de responder com erro de cota, é preciso esperar ou trocar o modelo.
- **Troca de modelo.** Durante o projeto, o Google retirou o `gemini-2.5-flash` para novas contas. O fluxo passou a usar o `gemini-3.8-flash`, escolhido na lista de modelos do n8n. O nó de IA também tenta de novo sozinho quando o Google responde `503` (demanda alta), uma configuração chamada **Retry On Fail**, na aba Settings do nó.
- **Privacidade no plano gratuito.** No plano gratuito, o Google pode usar os textos enviados para melhorar os produtos. Os dados deste projeto hoje são **fictícios**. Antes de usar com dados de clientes reais, é preciso revisar isso e usar um plano pago com os termos adequados.

---

## 7. Segurança

- **Segredos ficam fora do código.** Chaves e senhas ficam nas **credenciais do n8n** ou no arquivo `.env`, que está no `.gitignore` e nunca vai para o repositório.
- **Dados fictícios.** Os exemplos em `samples/` usam nomes, modelos e telefones inventados.
- **Dados mascarados.** O telefone do cliente chega parcialmente oculto.
- **Sem capturas com dados reais.** A pasta `prints/` é local e não é publicada.

---

## 8. Próximos passos

1. Teste ponta a ponta da integração, depois que a credencial do Google Sheets for corrigida (Etapa 11).
3. Publicar os fluxos exportados, sem segredos, e capturas de tela sanitizadas.

---

## 9. Estrutura do repositório

```
FLOWPILOT/
├── README.md              este arquivo (português)
├── README.en.md           English version
├── CLAUDE.md              instruções do projeto
├── docker-compose.yml     sobe o n8n no Docker
├── .env.example           modelo de variáveis (sem valores reais)
├── docs/img/              diagramas usados no README
├── samples/               exemplos fictícios de eventos
└── scripts/
    └── testar-webhook.mjs envia um exemplo para o webhook
```
