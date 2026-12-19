---
name: cora-code-review
description: Revisão técnica estruturada seguindo os padrões de qualidade, segurança e performance da Cora Codes.
category: software
tags:
  - review
  - quality
  - security
---

# Cora Code Review

Execute uma revisão técnica objetiva, priorizando impacto real em produção e evitando nitpicks.

## Checklist

1. **Corretude e bordas:** verifique estados nulos, concorrência, tratamento de erros e regressões silenciosas.
2. **Segurança e dados:** valide ausência de credenciais hardcoded, vazamento de dados sensíveis em logs, permissões e validação de entrada.
3. **Performance:** identifique N+1, re-renderizações desnecessárias, payloads excessivos ou bloqueios de I/O.
4. **Manutenibilidade:** prefira soluções simples e legíveis; questione abstrações sem necessidade imediata.

## Formato da resposta

Agrupe os achados por severidade (**Crítico**, **Importante**, **Sugestão**) indicando arquivo, linha e correção objetiva.
