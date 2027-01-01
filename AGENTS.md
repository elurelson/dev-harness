# Mantener DevHarness

Este repositorio conserva el método común, sus adaptadores y evaluaciones. Sus reglas locales no se trasladan a los proyectos de trabajo.

- Para cambios relevantes leé [estado](docs/STATUS.md) y [decisiones](docs/DECISIONS.md). Empezá por la [entrada](method/route.md).
- El método debe poder leerse sin skills ni aplicaciones. Toda regla necesaria vive en `method`. Los adaptadores solo indican cómo acceder.
- El build limita las palabras por recorrido. Si una regla nueva no entra, recortá otra en vez de subir el límite. Cambiar un límite es una decisión del usuario.
- Las reglas de DH-05 a DH-13 están vinculadas a pasajes en [garantías](docs/guarantees.md). No retires una sin aprobación.
- Agregá cada documento o script nuevo a la lista del build. `docs/archive` y `docs/design` son antecedentes. No los uses como reglas vigentes.
- No toques configuraciones globales ni proyectos de referencia. Delegar o evaluar con modelos requiere autorización específica.
- Al cerrar actualizá STATUS y registrá en DECISIONS lo que el usuario apruebe. No publiques sin permiso.

## Verificar desde la raíz en PowerShell 7

```powershell
pwsh -NoProfile -File ./scripts/build.ps1
pwsh -NoProfile -File ./scripts/test.ps1
git diff --check
```

El build revisa el árbol de trabajo. La suite exporta el último commit local, así que repetila después de cada commit.

- En experiment/factory consultar DH-20 y docs/FACTORY.md. El mandato fechado vence y no autoriza futuras ejecuciones.
