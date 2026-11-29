# Reclamo Cero

Sistema de **gestión de reclamos y no conformidades** que usa **Google Sheets como base de datos**.
Registra incidentes, analiza la causa raíz, asigna responsables y acciones correctivas, y hace el seguimiento hasta verificar que el problema no se repita.

No requiere servidor ni programas: funciona con una cuenta de Google y se usa desde el computador o el celular.

![Panel de control](capturas/panel.png)

## Qué incluye

| Función | Detalle |
| --- | --- |
| Registro de incidentes | Folio automático (RNC-2026-0001), tipo, origen, área, producto, descripción, evidencia, severidad y acción inmediata |
| Plazos automáticos | Fecha límite según severidad: Crítica 3 días, Alta 7, Media 15, Baja 30 (configurable) |
| Análisis de causa raíz | 5 Porqués y diagrama de Ishikawa (6M) |
| Responsables y acciones | Acciones correctivas, preventivas, de contención o mejora, con responsable y fecha compromiso |
| Seguimiento | Estados automáticos, historial de quién hizo qué y cuándo, notas |
| Verificación de eficacia | Si las acciones no funcionaron, el registro vuelve a análisis en vez de cerrarse |
| Avisos por correo | Al asignar, al crear acciones, al quedar listo para verificar, y recordatorio diario de acciones vencidas |
| Panel e informes | Indicadores, gráficos y un informe por caso listo para imprimir o guardar en PDF |
| Formulario para clientes | Página pública sin clave; el cliente recibe su número de folio por correo |

El ciclo de cada registro:

```
Abierto → En análisis → En acción → En verificación → ¿Eficaz?
                ↑                                       │
                └──────────────── No ──────────────────┤
                                                       Sí → Cerrado
```

## Archivos

| Archivo | Qué es |
| --- | --- |
| `Codigo.gs` | El motor: crea las hojas, guarda los datos, envía correos y recordatorios |
| `Index.html` | Las pantallas de la aplicación web y el formulario para clientes |
| `capturas/` | Imágenes de referencia |

## Instalación (unos 15 minutos)

1. **Crear la planilla.** Entre a [sheets.google.com](https://sheets.google.com), cree una hoja en blanco y llámela *Reclamo Cero*.
2. **Pegar el código.** En la planilla vaya a **Extensiones → Apps Script**.
    - Borre el contenido de `Código.gs` y pegue todo el contenido de `Codigo.gs`.
    - Haga clic en **+ → HTML**, nómbrelo exactamente `Index` y pegue el contenido de `Index.html`.
    - Guarde con Ctrl + S.
3. **Instalar.** Recargue la planilla (F5). En el menú nuevo **🛠 Reclamo Cero** elija **1) Instalar o reparar el sistema** y autorice los permisos que pide Google. Si aparece "Google no ha verificado esta aplicación", use **Configuración avanzada → Ir a Reclamo Cero → Permitir**.
4. **Configurar.** En la hoja **Configuracion** complete la columna VALOR: nombre de la empresa, **clave de acceso** (viene como `1234`, cámbiela), correo del jefe de calidad y plazos. Agregue a las personas en la hoja **Responsables**.
5. **Publicar.** En Apps Script: **Implementar → Nueva implementación → Aplicación web**, con *Ejecutar como: Yo* y *Quién tiene acceso: Cualquier persona*. Copie la URL.
6. **Enlaces.** En la planilla use **🛠 Reclamo Cero → 2) Ver enlaces de la aplicación**:
    - Aplicación interna: la URL (pide nombre y clave).
    - Formulario para clientes: la URL terminada en `?vista=cliente`.

Opcional: **Cargar datos de ejemplo** para probar con 3 casos, y **Activar recordatorios diarios (8:00)**.

Al actualizar el código más adelante: pegue la nueva versión y vaya a **Implementar → Gestionar implementaciones → ✏️ → Nueva versión → Implementar** (el enlace no cambia).

## Hojas de la planilla

| Hoja | Contenido |
| --- | --- |
| Panel | Indicadores y gráficos con fórmulas (no escribir aquí) |
| Reclamos | Un registro por fila |
| Analisis | Causa raíz de cada folio (5 porqués + 6M) |
| Acciones | Acciones con responsable, fecha compromiso y estado |
| Seguimiento | Historial automático de cada folio |
| Responsables | Nombre, correo, área, cargo y si está activo |
| Configuracion | Parámetros y listas desplegables editables |

## Capturas

| Análisis de causa raíz | Formulario para clientes (celular) |
| --- | --- |
| ![Causa raíz](capturas/causa-raiz.png) | ![Formulario cliente](capturas/formulario-cliente.png) |

![Registro cerrado](capturas/registro-cerrado.png)

## Notas

- Los correos salen desde la cuenta de Google que publica la aplicación (Gmail gratuito: unos 100 al día).
- La clave de acceso se guarda en la propia planilla, no en este código. El valor `1234` es solo el inicial.
- Para incrustar el formulario en una web (Hostinger, WordPress): `<iframe src="SU-URL?vista=cliente" width="100%" height="1100" style="border:0"></iframe>`.
