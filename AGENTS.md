# Mantener dev-harness

Este repositorio conserva el método común, adaptaciones y evaluaciones. Sus reglas locales no se trasladan automáticamente a los proyectos de trabajo.

- Para cambios relevantes leé [estado](docs/STATUS.md) y [decisiones](docs/DECISIONS.md). Empezá por [entrada](method/route.md).
- El método debe poder leerse sin skills ni aplicaciones. Toda regla necesaria vive en method. Las adaptaciones solo indican cómo acceder. Separá casos de producto en examples y evals.
- Mantené los enlaces Markdown relativos a archivos completos y agregá cada nuevo documento o script a la lista del build.
- Conservá el alcance. No tocar configuraciones globales ni proyectos de referencia. Probar copias aisladas, sin sobrescribir destinos. Delegación y evaluaciones con modelos requieren autorización específica previa.
- Al cerrar actualizá STATUS y registrá decisiones relevantes en DECISIONS. Explicá cambios de contrato y cómo volver. No publiques sin permiso.

## Verificar desde la raíz en PowerShell 7

```powershell
pwsh -NoProfile -File ./scripts/build.ps1
pwsh -NoProfile -File ./scripts/test.ps1
git diff --check
```

El build valida el árbol de trabajo. La suite también exporta el último commit local, por lo que hay que repetirla tras versionar los cambios. La comprobación adicional de las fuentes del caso se activa con `-PromptStudio C:\dev\PromptStudio` en test.ps1. No ejecuta código de ese proyecto. Distinguir resultados mecánicos de los [ensayos con agentes](evals/cases.md).
