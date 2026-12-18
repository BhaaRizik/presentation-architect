// The eight end-to-end scenarios. Each runs the real agent team headlessly via pa-orchestrator.
import path from 'node:path';
import os from 'node:os';
const FIX = path.join(os.homedir(), 'presentation-architect', 'tests', 'e2e', 'fixtures');
export const CASES = [
  { id: 't1-business-strategy', web: true, title: 'FreshWay retail media decision', prompt:
`Create a board presentation for the executive team of FreshWay, a fictional mid-size European grocery chain (~400 stores, EUR 6bn revenue), on whether to launch a retail media network in 2027. Research the retail media market independently on the internet (research mode B — INTERNET_RESEARCH): market size and growth in Europe, examples of grocers who launched retail media networks, margin profile, success factors and risks. The CEO wants a clear recommendation. English. Exactly 15 slides. 20-minute slot. FreshWay's own numbers are not available: do not invent company financials — frame company-specific figures as assumptions to validate.` },
  { id: 't2-tech-architecture', web: false, title: 'Checkout to event-driven architecture', prompt:
`Technical architecture presentation for the engineering leadership of an online retailer (CTO + 6 engineering managers, 25 minutes): migrating the monolithic checkout to an event-driven architecture. All content is provided here — no research:
- Today: Java monolith, single PostgreSQL, 1.2M orders/month, p95 checkout latency 2.8 s at peak, 3 outages in 2026 caused by payment-provider timeouts cascading into the monolith.
- Target: Checkout API, Order, Payment, Inventory and Notification services; Kafka event bus; transactional outbox; orchestrated saga for payment + inventory reservation; database per service; idempotency keys on all commands.
- Migration: strangler fig in 4 phases over 12 months (1: outbox + events from the monolith; 2: notification + inventory extracted; 3: payment service + saga; 4: order service, monolith checkout retired).
- Key decisions: Kafka over RabbitMQ (replay, per-key ordering), orchestration over choreography for payments (visibility, compensation), idempotency keys.
- Risks: eventual consistency visible in UI, team skills, dual writes during migration, observability.
Recommend the slide count. Use architecture diagrams heavily, including before/after and a phase-by-phase build-up.` },
  { id: 't3-academic-bayes', web: true, title: 'Bayes theorem lecture', prompt:
`Lecture slides for first-year university students (non-math majors) introducing Bayes' theorem and reasoning under uncertainty. 45-minute lecture including one in-class exercise and a short recap quiz. Use internet research (research mode B) only to find 2–4 authoritative references to cite and one real, well-documented example of base-rate neglect; worked examples may use clearly labelled hypothetical numbers. Recommend the slide count. Visual explanations (frequency trees / icon arrays) are preferred over formulas alone.` },
  { id: 't4-urls-only', web: true, title: 'James Webb Space Telescope', prompt:
`Create a 10-minute presentation for a high-school astronomy club: what the James Webb Space Telescope is, how it works, and what it has discovered so far. Use ONLY these sources — research mode A, USER_PROVIDED_SOURCES:
https://en.wikipedia.org/wiki/James_Webb_Space_Telescope
https://science.nasa.gov/mission/webb/
https://www.esa.int/Science_Exploration/Space_Science/Webb
Do not use any other sources and do not search the web.` },
  { id: 't5-uploaded-only', web: false, title: 'Harbor Logistics Q3 2026 operations review', prompt:
`Prepare the Q3 2026 operations review for Harbor Logistics' leadership meeting (15 minutes). Use ONLY these files — research mode D, UPLOADED_MATERIALS_ONLY:
${['q3-2026-operations-report.pdf', 'harbor-kpis-q3-2026.xlsx', 'customer-feedback-q3-2026.docx', 'q2-2026-operations-review.pptx', 'weekly-shipments-q3-2026.csv'].map((f) => path.join(FIX, 'harbor-q3', f)).join('\n')}
Compare Q3 with Q2 and with the Q3 commitments, show regional differences, and propose the Q4 focus.` },
  { id: 't6-hybrid', web: true, title: 'Scaling heat pumps in Lindvik municipal housing', prompt:
`Presentation for the Lindvik city council climate committee on scaling heat pumps across the municipal housing portfolio. 12 minutes plus questions.
Primary material: the council briefing notes ${path.join(FIX, 'heat-pumps', 'municipal-briefing-notes.md')} and this source: https://www.iea.org/energy-system/buildings/heat-pumps
Research mode C — HYBRID_RESEARCH. You are authorized to search the internet ONLY for (a) European heat-pump sales/market statistics 2023–2025 and (b) evidence on heat-pump performance in multi-apartment buildings in cold climates. Clearly distinguish council material from external sources and flag conflicts.` },
  { id: 't7-arabic-rtl', web: false, title: 'برنامج المكتبة الرقمية', lang: 'ar', prompt:
`أعدّ عرضًا تقديميًا باللغة العربية الفصحى مدته ١٠ دقائق لمجلس إدارة جمعية تعليمية غير ربحية حول إطلاق برنامج «المكتبة الرقمية» لطلاب المدارس في المناطق الريفية. جميع المعلومات مقدَّمة من المستخدم — لا بحث خارجي:
- المرحلة التجريبية (٢٠٢٦): 12 مدرسة، 3,400 طالب، 1,150 جهازًا لوحيًا، ومكتبة من 2,800 كتاب إلكتروني وموارد تعليمية مفتوحة (Open Educational Resources – OER).
- النتائج بعد فصل دراسي واحد: ارتفع متوسط القراءة الأسبوعية من 38 إلى 71 دقيقة لكل طالب؛ 82% من المعلمين أفادوا بتحسن المشاركة؛ أكبر عائق: ضعف تغطية Wi-Fi في 5 مدارس.
- الخطة: التوسع إلى 60 مدرسة خلال 3 سنوات (20 مدرسة سنويًا)، الميزانية الإجمالية 1.8 مليون ريال: الأجهزة 45%، المحتوى والتراخيص 25%، الاتصال بالإنترنت 18%، تدريب المعلمين 12%.
- المطلوب من المجلس: اعتماد ميزانية السنة الأولى (620 ألف ريال) والموافقة على شراكة مع مزوّد اتصالات.
أريد رسمًا بيانيًا بمحاور من اليمين إلى اليسار، وخطًا زمنيًا للتوسع، وأرقامًا متحركة للمؤشرات الرئيسية.` },
  { id: 't8-motion-diagrams', web: false, title: 'What happens when you press Enter', prompt:
`A 12-minute developer-conference talk: "What happens when you press Enter" — the journey of an HTTPS request: DNS resolution, TCP handshake, TLS 1.3 handshake, HTTP/2 request, CDN edge cache hit/miss, origin, response, and browser rendering. Cinematic motion profile. Make heavy, purposeful use of animation and diagrams: step-by-step diagram build-ups, connector drawing, morph transitions between zoom levels (whole journey → one hop → back), a sequence diagram for the handshakes, and an animated latency timeline (waterfall). No research: use standard protocol knowledge; any timing numbers must be labelled illustrative.` }
];
