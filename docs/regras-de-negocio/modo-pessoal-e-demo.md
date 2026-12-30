# Modo pessoal e demo

Origem: `main`.

O banco tem dois modos: `personal` e `demo`. Toda tabela de dado financeiro leva a coluna `mode`. Uma consulta de um modo não devolve linha do outro.

## Pessoal

Dados reais deste computador. Único modo em que a Pluggy sincroniza, grava conexão e importa conta, lançamento e investimento.

Credencial e itemId valem para o modo pessoal.

## Demo

Dados fictícios criados na primeira abertura, se ainda não houver conta demo. Servem para explorar o app.

A sincronização recusa o modo demo. Conexão nova também é recusada fora do pessoal.

No preview público (`ALLOW_PUBLIC_PREVIEW=true`), o app fica só no demo. Pedido com `mode=personal` também devolve o demo. Não há banco em disco.

O MCP aceita `mode=demo` nas ferramentas de lista e de escrita. O padrão, se o modo vier omitido, é `personal`. Na conversa, passe o modo atual. Não misture os dois modos na mesma resposta.

## O que não atravessa

Categoria, regra, lançamento, conta, meta, plano e recorrência de um modo não alteram o outro.

Trocar para demo não apaga o pessoal. Trocar para pessoal não mostra o fictício.

## IA

Se a pessoa estiver no demo, diga isso antes de falar de banco conectado. Não proponha sincronizar a Pluggy no demo.
