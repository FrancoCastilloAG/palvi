# Palvi - Sales Analytics Dashboard

Dashboard de análisis e insights comerciales para métricas B2B SaaS con visualizaciones orientadas a toma de decisiones ejecutivas.

## Cómo ejecutar el proyecto

### 1. Clonar el repositorio

```bash
git clone <repo-url>
cd palvi-sales-dashboard
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Ejecutar el proyecto

```bash
npm run dev
```

### 4. Abrir en navegador

```text
http://localhost:3000
```

---

## Decisiones Técnicas

- **Next.js 16 + React 19**: Elegido por su ecosistema moderno, SSR integrado y buena experiencia de desarrollo. Permite una aplicación rápida, escalable y con rendering eficiente para dashboards interactivos.

- **TypeScript**: Se utilizó para mantener type safety en toda la aplicación y reducir errores al trabajar con datasets dinámicos y métricas heterogéneas.

- **Tailwind CSS v4**: Framework utility-first que permite mantener consistencia visual y acelerar el desarrollo sin depender de CSS custom complejo.

- **Recharts**: Librería de gráficos declarativa para React, suficientemente flexible para series temporales, funnels y KPIs sin el overhead de soluciones más low-level como D3.

- **Arquitectura modular**: Separación por responsabilidades (`components/`, `functions/`, `types/`) para desacoplar lógica de negocio, transformaciones de métricas y visualización.

- **Datasets dinámicos**: La aplicación fue diseñada para soportar múltiples datasets (A/B/C/D) utilizando metadata y métricas genéricas, evitando lógica hardcodeada para un caso específico.

- **Uso de metadata.direction**: Las métricas interpretan automáticamente si una variación es positiva o negativa utilizando el campo `direction` entregado por el dataset, permitiendo escalar el análisis sin reglas manuales.

- **Diseño orientado a ejecutivos**: La UI fue pensada para un Head of Sales con poco tiempo de análisis, priorizando métricas accionables, alertas y tendencias rápidas de interpretar.

- **Priorización de KPIs comerciales**: Se dio mayor relevancia visual a métricas críticas como:
  - Win rate
  - Tiempo de respuesta
  - Deals ganados
  - Conversión del funnel
  - Salud del pipeline

- **Enfoque analítico**: El dashboard busca no solo visualizar datos históricos, sino también ayudar a identificar señales operacionales y comerciales relevantes mediante tendencias, comparativas y focos de atención.

---

## Segunda Iteración

- **Analytics avanzados**: Profundizar en correlaciones e insights automáticos, por ejemplo:
  - relación entre response time y win rate
  - detección automática de cuellos de botella del funnel
  - anomalías temporales
  - scoring de salud comercial
  - predicción de tendencias y conversión

- **Backend/API real**: Actualmente la aplicación utiliza datos mock locales. En una siguiente iteración conectaría el dashboard a una API o base de datos para datos en tiempo real.

- **Autenticación y roles**: Implementar login y control de acceso para distintos perfiles internos utilizando middleware de Next.js.

- **Persistencia y estado global**: Incorporar una solución como Zustand o Redux en caso de aumentar la complejidad de filtros, datasets y navegación analítica.

- **Tests automatizados**: Agregar cobertura de tests unitarios y end-to-end para componentes críticos y transformaciones de métricas.

- **Optimización y performance**:
  - caching de datos
  - code splitting dinámico
  - optimización de rendering de gráficos
  - memoización de cálculos analíticos

- **Mayor profundidad de negocio**: Incorporar métricas derivadas y KPIs más representativos para enriquecer la toma de decisiones comerciales y operacionales.