// Envia um arquivo JSON de exemplo (samples/) ao webhook do n8n.
// Permite testar os fluxos sem depender do WhatsApp.
//
// Uso (a partir da pasta do projeto):
//   node scripts/testar-webhook.mjs samples/pedido_registrado.json
//   node scripts/testar-webhook.mjs samples/pedido_registrado.json http://localhost:5678/webhook/flowpilot

import { readFile } from 'node:fs/promises';

const [, , arquivo, urlArg] = process.argv;

if (!arquivo) {
  console.error('Uso: node scripts/testar-webhook.mjs <arquivo.json> [url]');
  process.exit(1);
}

// Padrão: URL de teste do n8n (/webhook-test/), que só funciona com o editor aberto em "Listen for test event".
const url = urlArg ?? 'http://localhost:5678/webhook-test/flowpilot';

const corpo = await readFile(arquivo, 'utf8');

const resposta = await fetch(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: corpo,
  signal: AbortSignal.timeout(10_000),
});

console.log(`Status HTTP: ${resposta.status}`);
console.log(await resposta.text());
