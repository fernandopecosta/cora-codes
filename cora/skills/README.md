# Cora Codes — Skills da Empresa

Coloque aqui as skills oficiais da empresa em subpastas com um arquivo `SKILL.md` seguindo o padrão YAML frontmatter:

```markdown
---
name: minha-skill
description: Descrição curta do que a skill faz e quando o agente deve usá-la.
category: software
tags:
  - internal
  - standards
---

# Instruções da Skill

Descreva passo a passo como o agente deve executar a tarefa...
```

## Modelo Híbrido (Embutido + Sincronizado)

O Cora Codes carrega skills automaticamente com a seguinte ordem de prioridade (maior vence):

1. **Skills do projeto atual** (`.claude/skills/`, `.agents/skills/`, `.cursor/skills/`)
2. **Diretório local customizado** via variável `CORA_SKILLS_DIR`
3. **Repositório Git de skills da empresa** sincronizado automaticamente quando `CORA_SKILLS_REPO_URL` estiver definido (armazenado em `<home>/cora-skills/`)
4. **Skills embutidas no app** (`cora/skills/` neste repositório)

Para adicionar ferramentas MCP pré-configuradas para o time, edite `cora/mcp-presets.json`.
