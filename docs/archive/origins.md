# Procedencia y compatibilidad · 2026-12-12

> Documento histórico de v0.2, fuera del recorrido de lectura. El original con sus enlaces está en la revisión `f70b290`.

Base de diseño en el árbol local de Prompt Studio, revisión `9727c25065dd278457e4a1e8eac68b6f2320ea89` con cambios locales. Para distinguirlos, prefijos SHA-256 de los bytes observados en docs:

| Archivo | Huella | Uso |
| --- | --- | --- |
| DEV-HARNESS-V0.1.md | 6980E2FA7AC00CED | encargo |
| DECISIONS.md | 23BD73041152F119 | ADR-028, ramas 4 a 10, prevalecen sobre ejemplos |
| STATUS.md | C0F291A48D30B3EC | vigencia, revisión y pausa al cierre |
| MODEL-GUIDANCE-AUDIT.md | 344FF1312651E8D7 | evidencia posterior sobre el contrato de salida |
| HARNESS-RESEARCH.md | AEDCE87A69D3AA32 | experimentos y ciclos |
| HARNESS-DISTRIBUTION.md | BDE997AABD156B84 | auditoría local, orígenes y cinco casos |
| PRODUCT-AUDIT.md | 4F6CA6B0802C50E0 | caso de traspaso |

La lectura inicial de STATUS.md tenía huella C00A32F52A72A1C7. Durante el trabajo se añadió la auditoría de guías. La revisión de 6.3 no cambió. El ensayo de referencia usa la lectura de cierre. Otras entradas de esa serie:

| Archivo | Huella |
| --- | --- |
| AGENTS.md | D5050CCD291972C2 |
| PromptCompiler.cs | 8A51DC3DEFC95D01 |
| ChatGptBridgePolicy.cs | 35F61ACDDBED0B16 |
| DocumentLoader.cs | CEC8193C648FBD94 |

De `skills/dev-harness/SKILL.md` de Prompt Studio, última modificación `c558be2dc58389a60674d98de863db9db7a948fd`, se conserva el mapa 0–6 y la consulta progresiva. Se reemplazan los tres carriles, la inicialización por CLI y las derivaciones obligatorias para admitir consultas directas y proyectos sin aplicación.

## Especialidades opcionales

Referencias conceptuales, sin copiar ni instalar paquetes. Huellas SHA-256 abreviadas de los SKILL.md observados en la carpeta personal .agents/skills. Los commits de instalación provienen del inventario de distribución, sin afirmar igualdad con upstream ni cobertura de archivos auxiliares.

| Nombre | Huella | Revisión de origen y alcance |
| --- | --- | --- |
| diagnosing-bugs | AA87B0AC245C6D1B | mattpocock/skills `1fffdf0c54d934d4cde43044cdf7477ec5284dfd`. Señal reproducible y prueba de hipótesis |
| tdd | 969583080CAF842A | mismo commit de mattpocock/skills. Comportamiento público. Si falta codebase-design o code-review, usar estándares y revisión propia |
| domain-modeling | D0AD21EF16C6D77E | origen sin acreditar. Usar vocabulario y casos límite sin imponer archivos nuevos |
| codebase-design | 2C20617F87EC8AF6 | origen sin acreditar. Usar términos de diseño. Omitir el procedimiento opcional con múltiples agentes sin autorización |
| grilling | F0596F6B01BF1585 | origen sin acreditar. La versión local pide todas las preguntas y delegar hechos. Conservar solo dependencias entre decisiones y recomendación, con el ritmo de entrada |

En la sesión de construcción figuran las cinco. La auditoría de Antigravity solo identifica rutas para tdd y diagnosing-bugs de este grupo. Una ruta no prueba activación. La versión antigua de dev-harness tampoco se presupone disponible. Ante otra revisión, comparar instrucciones y dependencias antes de adoptarla. Las reglas del proyecto y los permisos siguen vigentes.
