import type { BaseTranslation } from '../i18n-types';

const es = {
  // Landing
  landing: {
    badge: 'Disponible para Web, iOS y Android',
    hero_title_1: 'Gestiona y rebalancea tu cartera de',
    hero_title_gradient: 'ETFs y Fondos Indexados',
    hero_subtitle: 'La herramienta gratuita y privada del inversor indexado. Calcula tu rebalanceo en segundos, sigue tus aportaciones y dividendos, y mantén tu estrategia bajo control sin que tus datos salgan de tu navegador.',
    cta_primary: 'Empezar gratis',
    cta_demo: 'Probar Demo Interactiva',
    cta_how: 'Ver cómo funciona →',
    mock_capital: 'Capital Total',
    mock_return: 'Rentabilidad',
    mock_status: 'Estado',
    mock_rebalance: 'Rebalancear',
    mock_buy: 'COMPRAR',
    mock_ok: 'OK',
    mock_sell: 'VENDER',
  },
  // Navegación
  nav: {
    features: 'Características',
    how_it_works: 'Cómo funciona',
    why_us: 'Por qué CoreBalance',
    faq: 'FAQ',
    blog: 'Blog',
    dashboard: 'Ir al Dashboard',
    demo: 'Probar Demo',
    start_free: 'Empezar gratis',
    pricing: 'Precios',
    login: 'Iniciar sesión',
    signup: 'Crear cuenta',
    product: 'Producto',
    legal: 'Legal',
    community: 'Comunidad',
    aria_features: 'Ir a la sección de características de CoreBalance',
    aria_how_it_works: 'Ver cómo funciona el rebalanceo de carteras',
    aria_why_us: 'Conocer la historia y por qué usar CoreBalance',
    aria_faq: 'Ver preguntas frecuentes sobre inversión pasiva y rebalanceo',
    aria_blog: 'Ir al blog de inversión de CoreBalance',
    tools: 'Herramientas',
    aria_tools: 'Ver las herramientas gratuitas de CoreBalance',
    aria_dashboard: 'Ir a tu panel de control de inversiones',
    aria_demo: 'Probar demostración interactiva de rebalanceo de cartera',
    aria_start_free: 'Empezar a rebalancear tu cartera gratis',
    aria_menu_open: 'Abrir menú de navegación',
    aria_menu_close: 'Cerrar menú de navegación',
    aria_cta_how: 'Ver explicación de cómo funciona el rebalanceo de carteras',
    changelog: 'Novedades',
  },
  // Features
  features: {
    eyebrow: 'Características',
    title: 'Todo lo que necesitas para tu',
    title_gradient: 'inversión pasiva',
    subtitle: 'CoreBalance está diseñado para simplificar la vida del inversor indexado de largo plazo.',
    item_rebalance_title: 'Rebalanceo Inteligente',
    item_rebalance_desc: 'Calcula exactamente cuánto comprar de cada activo para volver a tu estrategia ideal.',
    item_tracking_title: 'Seguimiento en Tiempo Real',
    item_tracking_desc: 'Precios actualizados automáticamente para que siempre sepas el valor de tu cartera.',
    item_privacy_title: 'Privacidad por Diseño',
    item_privacy_desc: 'Tus datos son tuyos. Modo incógnito para mostrar tu cartera sin revelar cifras sensibles.',
    item_crisis_title: 'Simulador de Crisis',
    item_crisis_desc: '¿Qué pasaría si el mercado cae un 30%? Prepárate mentalmente para la volatilidad.',
    item_projections_title: 'Proyecciones a Futuro',
    item_projections_desc: 'Visualiza cómo crecerá tu patrimonio basándote en tus aportaciones y rentabilidad esperada.',
    item_broker_title: 'Multi-Broker',
    item_broker_desc: 'Importa tus operaciones desde MyInvestor, DeGiro, Interactive Brokers y más.',
    item_ledger_title: 'Libro de Transacciones',
    item_ledger_desc: 'Registra compras, ventas, dividendos y traspasos. Tu precio medio de compra siempre al día, sin hojas de cálculo.',
    item_cash_title: 'Cuentas Remuneradas',
    item_cash_desc: 'Añade tus depósitos y cuentas remuneradas con su interés: se devengan a diario y cuentan en tu asignación.',
    item_currency_title: 'Multi-divisa',
    item_currency_desc: 'Cartera en euros, dólares o libras, con conversión automática del tipo de cambio.',
  },
  // Comparison
  comparison: {
    title: 'La alternativa a',
    title_gradient: 'Portfolio Performance',
    title_and: 'y Excel',
    subtitle: 'CoreBalance es el gestor de cartera gratuito y privado que hace el trabajo sucio por ti, para que te centres en lo que importa: tu libertad financiera.',
    col_feature: 'Funcionalidad',
    col_excel: 'Excel / Google Sheets',
    col_others: 'Otras Apps',
    item_prices_title: 'Actualización de precios',
    item_prices_excel: 'Manual (tedioso)',
    item_prices_others: 'Retrasada / Pago',
    item_prices_core: 'Automática y Gratis',
    item_calc_title: 'Cálculo de rebalanceo',
    item_calc_excel: 'Fórmulas complejas',
    item_calc_others: 'Básico',
    item_calc_core: 'Optimizado',
    item_privacy_title: 'Privacidad',
    item_privacy_excel: 'Local, pero expuesta',
    item_privacy_others: 'Tus datos en sus servidores',
    item_privacy_core: 'Tus datos son tuyos',
    item_ease_title: 'Facilidad de uso',
    item_ease_excel: 'Sólo para expertos',
    item_ease_others: 'Compleja',
    item_ease_core: 'Intuitiva',
    item_ledger_title: 'Historial y precio medio',
    item_ledger_excel: 'Fórmulas manuales frágiles',
    item_ledger_others: 'Solo en planes de pago',
    item_ledger_core: 'Automático y gratis',
    item_currency_title: 'Multi-divisa',
    item_currency_excel: 'Conversión manual',
    item_currency_others: 'Limitada',
    item_currency_core: 'EUR / USD / GBP automático',
    see_full: 'Ver comparativa completa:',
  },
  // Why Us
  why_us: {
    eyebrow: 'La historia',
    title: 'Por qué creé',
    story_p1: 'Como inversor indexado, me pasaba horas cada mes peleándome con hojas de cálculo para calcular cuánto debía aportar a cada fondo para mantener mi estrategia 90/10 o 80/20.',
    story_p2: 'Buscaba una herramienta que fuera {highlight:string}. No quería dar mis contraseñas bancarias a terceros ni pagar cuotas mensuales por algo que debería ser básico.',
    story_p2_highlight: 'sencilla, rápida y privada',
    story_p3: 'Así nació CoreBalance: una herramienta creada por un inversor para inversores. Sin florituras innecesarias, centrada en lo que de verdad importa: mantener el rumbo de tu estrategia de inversión.',
    author_role: 'Creador de CoreBalance',
    exp_native_title: 'Experiencia Nativa',
    exp_native_desc: 'Diseñado para sentirse como una app nativa en tu móvil, pero con la facilidad de acceso de una web.',
    exp_evolution_title: 'Evolución Constante',
    exp_evolution_desc: 'Añadimos mejoras cada semana basadas en el feedback real de la comunidad de inversores.',
  },
  // How it works
  how_it_works: {
    eyebrow: 'Proceso',
    title: 'Tu rebalanceo en',
    title_gradient: '3 pasos',
    subtitle: 'Sin fórmulas complejas ni errores de cálculo. Directo al grano.',
    step1_title: 'Define tu estrategia',
    step1_desc: 'Elige tus fondos o ETFs y asigna el peso ideal para cada uno (ej. 70% MSCI World, 30% Emerging Markets).',
    step2_title: 'Registra tus posiciones',
    step2_desc: 'Introduce tus participaciones actuales o importa tu historial de transacciones desde tu broker.',
    step3_title: 'Rebalancea',
    step3_desc: 'Indica cuánto vas a invertir este mes y CoreBalance te dirá exactamente cuánto comprar de cada activo.',
  },
  // How to rebalance
  how_to_rebalance: {
    eyebrow: 'Guía de Optimización',
    title: '¿Cómo rebalancear mi cartera de',
    title_gradient: 'MyInvestor gratis',
    subtitle: 'Aprende el proceso paso a paso para optimizar tu asset allocation de forma manual, privada y 100% libre de costes con nuestra calculadora.',
    step1_title: 'Configura tus fondos objetivo',
    step1_desc: 'Entra en CoreBalance y añade tus fondos indexados o ETFs con sus porcentajes objetivo de asignación de activos (ej. 80% MSCI World y 20% Renta Fija Global).',
    step2_title: 'Introduce tus posiciones actuales',
    step2_desc: 'Registra el saldo o número de participaciones actuales que posees en MyInvestor (o tu comercializadora preferida) para cada activo de tu cartera.',
    step3_title: 'Calcula la aportación o ajuste',
    step3_desc: 'Introduce el importe de tu aportación periódica mensual o marca la opción para ajustar tus pesos actuales. CoreBalance calculará las compras necesarias al céntimo.',
    step4_title: 'Ejecuta los traspasos o compras gratis',
    step4_desc: 'Sigue las instrucciones calculadas por CoreBalance y realiza las compras o traspasos (exentos de impuestos en España) directamente en tu cuenta de MyInvestor.',
    note_title: 'Optimización Fiscal Inteligente',
    note_desc: 'En España, el rebalanceo mediante {link:string} entre fondos indexados está {bold:string} (diferimiento fiscal). CoreBalance te indica las compras óptimas para que aproveches esta ventaja al máximo sin pagar peajes fiscales innecesarios.',
    note_link: 'traspasos',
    note_bold: 'exento de tributación',
  },
  // FAQ
  faq: {
    eyebrow: 'Guía Rápida',
    title: 'Inversión Inteligente:',
    title_gradient: 'El Rebalanceo',
    subtitle: 'El rebalanceo no es solo una tarea técnica, es la {bold:string} más potente del inversor indexado. Su objetivo no es maximizar el beneficio a corto plazo, sino {bold2:string}.',
    subtitle_bold: 'estrategia de defensa',
    subtitle_bold2: 'controlar el riesgo',
    card1_title: 'Vende caro, compra barato',
    card1_desc: 'Al rebalancear, trasladas beneficios de los activos que han sobre-rendido hacia aquellos que están infravalorados respecto a tu plan inicial.',
    card2_title: 'Mantén tu perfil de riesgo',
    card2_desc: 'Si tu plan es 80% acciones y 20% bonos, y las acciones suben hasta el 90%, tu cartera es ahora mucho más volátil de lo que decidiste originalmente.',
    card3_title: 'Traspasos en España',
    card3_desc: 'Recuerda que en España los traspasos entre fondos de inversión están exentos de tributación, lo que hace que el rebalanceo sea fiscalmente ultra-eficiente.',
    faq_eyebrow: 'FAQ',
    faq_title: 'Preguntas Frecuentes',
    q1_q: '¿Qué es el rebalanceo de cartera?',
    q1_a: 'Es el proceso de ajustar los pesos de tus activos para volver a tu estrategia inicial. Con el tiempo, unos activos suben más que otros, alterando tu nivel de riesgo. Rebalancear te obliga a vender caro y comprar barato de forma disciplinada.',
    q2_q: '¿Cuándo es necesario rebalancear?',
    q2_a: 'Existen dos estrategias comunes: por calendario (ej. cada 6 meses) o por bandas de desviación (ej. cuando un activo se desvía más de un 5% de su peso objetivo). CoreBalance te ayuda a identificar estos momentos al instante.',
    q3_q: '¿Cómo garantiza CoreBalance mi privacidad?',
    q3_a: "A diferencia de otras apps, CoreBalance es 'Local-First'. Tus datos financieros se guardan exclusivamente en tu navegador (IndexedDB). No hay servidores que guarden tu cartera, ni necesitas vincular tus cuentas bancarias.",
    q4_q: '¿Es compatible con MyInvestor o Indexa Capital?',
    q4_a: 'Sí, es el complemento perfecto. Puedes importar tu cartera mediante CSV o introducir tus posiciones manualmente para calcular el rebalanceo exacto que necesitas ejecutar en tu comercializadora.',
    q5_q: '¿Es gratis? ¿Necesito registrarme?',
    q5_a: 'Sí, es gratis y de código abierto, y no requiere registro: los datos viven en tu navegador. Crear cuenta es opcional y solo sirve para sincronizar entre dispositivos.',
    q6_q: '¿Puedo llevar el historial de compras, ventas y dividendos?',
    q6_a: 'Sí. Con el modo Ledger registras cada compra, venta, dividendo o traspaso, y CoreBalance calcula automáticamente tu precio medio de compra ponderado y tus participaciones actuales.',
    q7_q: '¿Puedo incluir cuentas remuneradas o depósitos?',
    q7_a: 'Sí. Puedes añadir cuentas remuneradas y depósitos indicando su tipo de interés: los intereses se devengan a diario y se integran en el valor y la asignación de tu cartera.',
    q8_q: '¿Funciona si mis fondos cotizan en dólares o libras?',
    q8_a: 'Sí. CoreBalance es multi-divisa (EUR, USD y GBP): convierte automáticamente los precios con el tipo de cambio actualizado para que veas toda tu cartera en tu moneda base.',
  },
  // CTA
  cta: {
    title: 'Empieza a optimizar tu cartera',
    title_gradient: 'hoy mismo',
    subtitle: 'Únete a cientos de inversores que ya confían en CoreBalance para gestionar su patrimonio.',
    no_credit: 'No requiere tarjeta de crédito · 100% Privado',
  },
  // Footer
  footer: {
    tagline: 'Tu centro de mandos para una gestión de activos inteligente y equilibrada.',
    privacy: 'Privacidad',
    terms: 'Términos',
    cookies: 'Cookies',
    report_bug: 'Reportar un error',
    support_project: 'Apoya el proyecto',
    contact: 'Contacto',
    made_with: 'Hecho con ❤️ para la comunidad inversora.',
    legal_notice: 'CoreBalance es una herramienta informativa. No constituye asesoramiento financiero.',
  },
  // SEO
  seo: {
    title: 'CoreBalance — Gestiona y rebalancea tu cartera indexada',
    description: 'Gratis, privada y sin registro. Calcula tu rebalanceo en segundos y mantén tu estrategia bajo control sin que tus datos salgan del navegador.',
    og_title: 'CoreBalance — Gestiona y rebalancea tu cartera indexada',
    og_description: 'Gestiona tu cartera de fondos indexados y ETFs: rebalanceo inteligente, libro de transacciones y seguimiento en tiempo real. Gratis y sin registro.',
  },
  // Dashboard
  dashboard: {
    total_value_label: 'Capital Global',
    invested_label: 'Invertido',
    returns_label: 'Rentabilidad',
    daily_change_label: 'Cambio Hoy',
    efficiency_label: 'Eficiencia (TER)',
    summary_aria: 'Resumen de tu capital global',
    breakdown_returns_title: 'Rentabilidad por cartera',
    breakdown_today_title: 'El cambio de hoy, por cartera',
    breakdown_invested: 'Aportado',
    movers_title: 'Lo que más lo mueve hoy',
    unpriced_label: 'Sin cotización ({count:number}) y fuera de estas cifras — aportado',
    portfolio: 'Cartera',
    add_asset: 'Añadir activo',
    per_year: '/año',
    isin: 'ISIN',
    ter: 'TER',
    holdings: 'Participaciones',
    cash_balance: 'Saldo en cuenta',
    avg_cost: 'Coste Medio',
    market_state_unknown: 'Estado de mercado desconocido',
    price: 'Precio',
    value_total: 'Valor Total',
    today: 'Hoy',
    ytd: 'YTD',
    mtd: 'MTD',
    month_1: '1M',
    total: 'Total',
    estimated_cost: 'Coste Est.',
    last_update: 'Actualizado: {date|dateTime}',
    total_value: 'Valor total: {value|currency}',
    daily_change: 'Variación hoy: {value|percent}',
    // Standalone formatters
    currency: '{0|currency}',
    percent: '{0|percent}',
    dateTime: '{0|dateTime}',
    shortDate: '{0|shortDate}',
    compactNumber: '{0|compactNumber}',
  },
  privacy: {
    title: 'Política de Privacidad',
    updated: 'Última actualización: {date|shortDate}',
    seo_desc: 'Consulta nuestra política de privacidad. En CoreBalance priorizamos tu seguridad y privacidad utilizando almacenamiento local por defecto.',
    sections: {
      s1_title: '1. Responsable del Tratamiento',
      s1_content: 'El responsable del tratamiento de sus datos personales es un desarrollador individual con residencia en España. Puede contactar conmigo a través del {contactLink:string}.',
      s2_title: '2. Datos que recogemos',
      s2_content: 'Para el funcionamiento de CoreBalance, tratamos las siguientes categorías de datos:',
      s2_list: [
        '<strong>Datos de Identificación:</strong> Correo electrónico (facilitado a través de Google Auth o registro directo en Firebase).',
        '<strong>Datos de Sesión:</strong> Identificadores únicos de usuario, fecha de último acceso y tokens de sesión gestionados por Firebase Authentication.',
        '<strong>Datos Financieros:</strong> Información sobre activos, participaciones, precios de compra y objetivos de cartera introducidos voluntariamente por el usuario. Si no inicia sesión, se quedan en su navegador: a nuestro servidor solo le llegan los identificadores de sus activos, para pedir los precios.',
        '<strong>Datos de Contacto:</strong> El correo, el asunto y el mensaje que escriba en el formulario de contacto, junto con el navegador que usa.',
        '<strong>Datos Técnicos:</strong> La dirección IP, para limitar abusos, y estadísticas de visitas agregadas y sin cookies.'
      ],
      s3_title: '3. Finalidad del Tratamiento',
      s3_content: 'Sus datos son tratados exclusivamente para:',
      s3_list: [
        'Permitirle el acceso y uso de la aplicación CoreBalance.',
        'Sincronizar su cartera entre diferentes dispositivos.',
        'Realizar los cálculos de rebalanceo y proyecciones financieras solicitadas.',
        'Mantener la seguridad de su cuenta y prevenir accesos no autorizados.',
        'Responder a los mensajes que nos envíe.',
        'Medir de forma agregada las visitas y el rendimiento de la web.'
      ],
      s4_title: '4. Base Legal',
      s4_content: 'Tratamos sus datos en base a la <strong>ejecución de un contrato</strong> (los Términos y Condiciones que acepta al usar la app) y su <strong>consentimiento explícito</strong> al registrarse y subir su información financiera.',
      s5_title: '5. Destinatarios y Proveedores de Servicios',
      s5_content: 'No vendemos ni cedemos sus datos a terceros. Sin embargo, utilizamos proveedores de infraestructura esenciales:',
      s5_list: [
        '<strong>Google Firebase (Irlanda/EE.UU.):</strong> Base de datos (Firestore) y autenticación. Google cumple con las Cláusulas Contractuales Tipo de la UE para transferencias internacionales.',
        '<strong>Vercel (EE.UU.):</strong> Alojamiento de la web y estadísticas de visitas y de rendimiento (Web Analytics y Speed Insights), sin cookies.',
        '<strong>Upstash:</strong> Contador de peticiones por dirección IP, que caduca solo, para limitar abusos.',
        '<strong>Resend (EE.UU.):</strong> Envío del correo cuando usa el formulario de contacto.',
        '<strong>Yahoo Finance y Financial Times:</strong> Consultamos en ellos los precios desde nuestro servidor. Solo reciben el identificador del activo, nunca quién lo pide.'
      ],
      s6_title: '6. Retención de Datos',
      s6_content: 'Conservaremos sus datos mientras mantenga su cuenta activa. Si decide eliminar su cuenta, sus datos personales y financieros serán borrados de nuestras bases de datos activas inmediatamente (salvo copias de seguridad residuales que se eliminan en ciclos automáticos de 30 días).',
      s7_title: '7. Sus Derechos',
      s7_content: 'Como usuario en la UE, le ampara el RGPD para ejercer sus derechos de:',
      s7_list: [
        '<strong>Acceso:</strong> Saber qué datos tenemos.',
        '<strong>Rectificación:</strong> Corregir datos erróneos.',
        '<strong>Supresión (Derecho al Olvido):</strong> Solicitar el borrado de sus datos.',
        '<strong>Portabilidad:</strong> Descargar sus datos en un formato legible.',
        '<strong>Oposición y Limitación:</strong> En casos específicos previstos por la ley.'
      ],
      s7_contact: 'Para ejercer estos derechos, utilice el {contactLink:string}. Si cree que no los hemos atendido, puede reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).',
      s8_title: '8. Seguridad',
      s8_content: 'CoreBalance utiliza medidas de seguridad técnicas avanzadas proporcionadas por Firebase, incluyendo cifrado en tránsito (SSL/TLS) y en reposo.'
    }
  },
  terms: {
    title: 'Términos y Condiciones de Uso',
    updated: 'Última actualización: {date|shortDate}',
    seo_desc: 'Lee nuestros términos y condiciones de uso. Conoce las condiciones bajo las cuales puedes usar el gestor de carteras indexadas CoreBalance.',
    sections: {
      s1_title: '1. Descripción del Servicio',
      s1_content: 'CoreBalance es una herramienta web diseñada para ayudar a inversores particulares a gestionar, analizar y rebalancear sus carteras de fondos indexados, ETFs y otros activos financieros. El servicio permite el registro de posiciones, el cálculo de aportaciones necesarias para mantener una estrategia determinada y la visualización de métricas de rendimiento.',
      s2_title: '2. Aviso Legal y Limitación de Responsabilidad',
      s2_disclaimer_title: 'IMPORTANTE:',
      s2_disclaimer_content: 'CoreBalance NO constituye asesoramiento financiero, de inversión ni fiscal.',
      s2_content: 'Toda la información mostrada es puramente orientativa y educativa. Los cálculos se basan en datos introducidos por el usuario y precios de mercado que pueden sufrir retrasos o inexactitudes.',
      s2_content2: 'El titular de la aplicación no se hace responsable de ninguna pérdida financiera, decisión de inversión errónea o perjuicio derivado del uso de esta herramienta. Usted invierte siempre bajo su propia responsabilidad.',
      s3_title: '3. Uso de la Aplicación',
      s3_content: 'Al utilizar CoreBalance, usted se compromete a:',
      s3_list: [
        'Proporcionar información veraz en el registro de sus activos.',
        'No utilizar la plataforma para fines ilícitos o fraudulentos.',
        'No intentar vulnerar la seguridad de la aplicación ni realizar ingeniería inversa.'
      ],
      s4_title: '4. Propiedad Intelectual',
      s4_content: 'El código fuente (exceptuando bibliotecas de código abierto), el diseño, la marca CoreBalance y los contenidos originales son propiedad exclusiva de su creador. Queda prohibida la reproducción total o parcial del software para fines comerciales sin autorización expresa.',
      s5_title: '5. Registro y Cuentas',
      s5_content: 'El acceso a las funciones de sincronización requiere la creación de una cuenta a través de Google o email. Usted es responsable de mantener la confidencialidad de su sesión. Nos reservamos el derecho de suspender cuentas que infrinjan estos términos.',
      s6_title: '6. Modificaciones',
      s6_content: 'Me reservo el derecho de modificar el servicio o estos términos en cualquier momento para adaptarlos a nuevas funcionalidades o cambios legislativos. El uso continuado de la app tras un cambio implica la aceptación de los nuevos términos.',
      s7_title: '7. Ley Aplicable y Jurisdicción',
      s7_content: 'Estos términos se rigen por la <strong>legislación española</strong>. Para cualquier controversia legal, las partes se someten a los juzgados y tribunales de la ciudad de residencia del titular en España, renunciando a cualquier otro fuero.',
      s8_title: '8. Contacto',
      s8_content: 'Si tiene dudas sobre estos términos, puede contactarme a través del {contactLink:string}.'
    }
  },
  cookies: {
    title: 'Política de Cookies',
    updated: 'Última actualización: {date|shortDate}',
    seo_desc: 'Consulta nuestra política de cookies. Conoce qué cookies utilizamos para garantizar la seguridad y funcionalidad técnica en CoreBalance.',
    sections: {
      s1_title: '1. ¿Qué es una cookie?',
      s1_content: 'Una cookie es un pequeño fichero de texto que se almacena en su navegador cuando visita casi cualquier página web. Su utilidad es que la web sea capaz de recordar su visita cuando vuelva a navegar por esa página.',
      s2_title: '2. Cookies utilizadas en CoreBalance',
      s2_content: 'Siguiendo las directrices de la Agencia Española de Protección de Datos y la normativa europea, procedemos a detallar el uso de cookies que hace esta web. CoreBalance utiliza una política de <strong>mínima intrusión</strong>.',
      s2_subtitle: 'Cookies Técnicas y Estrictamente Necesarias',
      s2_content2: 'Estas cookies son esenciales para el funcionamiento de la app y no requieren su consentimiento previo según la Directiva ePrivacy (excepción para servicios solicitados por el usuario).',
      s2_table_headers: ['Cookie', 'Origen', 'Finalidad', 'Duración'],
      s2_table_data: [
        { name: '__session / firebase_auth', origin: 'Google Firebase', purpose: 'Mantener la sesión del usuario autenticado.', duration: 'Sesión / Persistente' },
        { name: 'bypassLanding', origin: 'CoreBalance (sessionStorage)', purpose: 'Recordar que el usuario ha solicitado entrar al dashboard en la pestaña actual.', duration: 'Sesión' },
        { name: 'lang', origin: 'CoreBalance', purpose: 'Recordar el idioma elegido.', duration: '1 año' },
        { name: 'corebalance_*', origin: 'CoreBalance (localStorage)', purpose: 'Guardar en su navegador la cartera, el tema y las preferencias.', duration: 'Hasta que se borre' }
      ],
      s3_title: '3. Cookies de Terceros y Analítica',
      s3_content: 'CoreBalance <strong>no utiliza</strong> cookies de publicidad, seguimiento comportamental ni marketing de terceros.',
      s3_content2: 'Podemos utilizar herramientas de analítica básica proporcionadas por <strong>Vercel Analytics</strong> o <strong>Speed Insights</strong> para medir el rendimiento de la web. Estas herramientas están configuradas para ser lo más respetuosas posible con la privacidad, utilizando en su mayoría datos agregados y anónimos.',
      s4_title: '4. Cómo desactivar las cookies',
      s4_content: 'Usted puede restringir, bloquear o borrar las cookies de CoreBalance utilizando su navegador. En cada navegador la operativa es diferente:',
      s4_list: ['Chrome', 'Edge', 'Firefox', 'Safari'],
      s4_note: 'Tenga en cuenta que si desactiva las cookies técnicas, es posible que no pueda iniciar sesión ni usar las funciones principales de la aplicación.',
      s5_title: '5. Notas Adicionales',
      s5_content: 'Ni esta web ni sus representantes legales se hacen responsables ni del contenido ni de la veracidad de las políticas de privacidad que puedan tener los terceros mencionados en esta política de cookies (como Google).'
    }
  },
  // Errores y estados
  common: {
    loading: 'Cargando...',
    error_generic: 'Ha ocurrido un error inesperado.',
    retry: 'Reintentar',
    save: 'Guardar',
    cancel: 'Cancelar',
    delete: 'Eliminar',
    close: 'Cerrar',
    contact_form: 'formulario de contacto',
  },
  // Support
  support: {
    title_bug: 'Reportar un error',
    title_contact: 'Contacto',
    message_sent: '¡Mensaje enviado!',
    thanks_feedback: 'Gracias por tu feedback. Nos pondremos en contacto contigo pronto en {email:string}.',
    subtitle: 'Cuéntanos qué necesitas y te responderemos lo antes posible.',
    label_email: 'Tu Email',
    label_subject: 'Asunto',
    placeholder_subject_bug: '¿Qué error has encontrado?',
    placeholder_subject_contact: '¿En qué podemos ayudarte?',
    label_description: 'Descripción',
    placeholder_description_bug: 'Describe los pasos para reproducir el error...',
    placeholder_description_contact: 'Escribe aquí tu mensaje...',
    btn_send: 'Enviar mensaje',
    sending: 'Enviando...',
  },
  // Sync
  sync: {
    title: 'Sincronización Local',
    subtitle: 'Tus datos viven en este navegador. Elige cómo sincronizarlos.',
    tab_json: 'Archivo JSON',
    tab_qr: 'Código QR (P2P)',
    desc_json: 'Exporta un archivo de respaldo o restaura uno existente de forma manual.',
    btn_download: 'Descargar Backup',
    btn_restore: 'Restaurar Backup',
    status_reading: 'Leyendo archivo...',
    status_invalid_format: 'El archivo no tiene un formato de CoreBalance válido.',
    status_success: '¡Datos importados con éxito!',
    status_ledger_unread: 'no se ha podido leer tu libro de movimientos de la nube y el respaldo estaría incompleto. Vuelve a intentarlo.',
    copies_title: 'Versiones guardadas en este navegador',
    copies_desc: 'Se apartaron al cargar otra versión de tu cartera. Descárgalas y restáuralas si te falta algo.',
    btn_download_copy: 'Descargar la del {date:string}',
    status_export_success: '¡Archivo descargado con éxito!',
    status_export_error: 'Error al exportar: {error:string}',
    status_import_error: 'Error al importar: {error:string}',
    desc_p2p: 'Transfiere tus datos a otro dispositivo al instante. Sin servidores, sin esperas.',
    qr_preparing: 'Preparando datos...',
    qr_too_large: 'Datos muy extensos ({size:string} KB). La cámara no podrá leer un QR tan denso. Usa "Archivo JSON".',
    qr_scanned: 'Escanea este QR con la cámara de tu móvil.',
    qr_error: 'Error: {error:string}',
    step_1: 'Abre la {bold:string} de tu móvil',
    step_1_bold: 'cámara',
    step_2: 'Apunta al código QR de arriba',
    step_3: 'Toca el enlace — se abrirá la app y te pedirá confirmación',
    qr_note_history: 'El QR lleva tus activos y tu libro de operaciones. El historial de patrimonio no viaja: el otro dispositivo lo reconstruye solo con los precios.',
    /**
     * ⚠️ Aquí vivían `p2p_or` y `btn_scan` («Escanear desde este dispositivo»), y ese
     * botón prometía algo que la app no puede hacer: `qrcode` genera códigos, no los
     * lee. Encima navegaba a `/sync`, que no existía, así que te echaba de la app a un
     * 404. Se quitó en vez de dejarlo: un botón que no puede funcionar es peor que no
     * tener botón.
     */
    receive_title: 'Traer una cartera a este dispositivo',
    receive_reading: 'Leyendo el código...',
    receive_invalid: 'Este enlace no contiene una cartera de CoreBalance válida. Vuelve a generar el QR desde el otro dispositivo.',
    receive_empty: 'El enlace no trae datos. Genera el QR desde Sincronización, en el otro dispositivo.',
    /*
     * Tres cifras etiquetadas y no una frase con plurales: con tres números en una
     * sola cadena, la forma plural de typesafe-i18n se ata al último argumento y sale
     * «1 activos». Además así se lee de un vistazo, que es lo que hace falta antes de
     * pulsar algo irreversible.
     */
    receive_label_assets: 'Activos',
    receive_label_transactions: 'Operaciones',
    receive_label_edits: 'Ajustes de participaciones',
    receive_warning: 'Esto {bold:string} de este dispositivo por la que traes. Lo que tengas aquí ahora quedará guardado en «Sincronizar dispositivos».',
    receive_warning_bold: 'reemplaza la cartera',
    receive_confirm: 'Reemplazar y abrir la cartera',
    receive_cancel: 'Cancelar y dejarlo como está',
    receive_importing: 'Importando...',
    receive_done: 'Listo. Abriendo tu cartera...',
    receive_error: 'No se ha podido importar: {error:string}',
  },
  // Ledger
  ledger: {
    active: 'Modo Ledger Activo',
    manual: 'Modo Manual',
    desc_active: 'Las participaciones se calculan sumando las transacciones.',
    desc_manual: 'Usando participaciones y precio medio introducidos a mano.',
    btn_deactivate: 'Desactivar',
    btn_activate: 'Activar Ledger',
    btn_add_tx: '+ Añadir',
    btn_save_tx: 'Guardar Transacción',
    btn_save_changes: 'Guardar Cambios',
    title_edit_tx: 'Editar Transacción',
    aviso_descubierto: 'Con esta operación salen {shares:string} participaciones que el libro no tiene a esa fecha. Si te falta por apuntar una compra o el saldo inicial, añádelo: sin eso, el coste no sale bien.',
    falta_cambio: 'Falta el cambio de {divisa:string} a euros. Escríbelo: es el del día de la operación.',
    picker_year: 'Elige el año',
    title_currency_from_asset: 'La divisa la determina el activo',
    title_history: 'Historial de Operaciones',
    title_open_ledger: 'Ver el libro de operaciones',
    empty_history: 'No hay transacciones registradas',
    notice_manual: 'Estás usando el {bold:string}. Los datos de este activo se gestionan desde la pantalla anterior.',
    notice_manual_bold: 'Modo Manual',
    notice_manual_sub: 'Activa el {bold:string} si quieres llevar un registro detallado de tus compras y ventas para calcular automáticamente el coste medio y las plusvalías.',
    notice_manual_sub_bold: 'Modo Ledger',
    confirm_delete: '¿Eliminar esta transacción?',
    type_buy: 'Compra',
    type_sell: 'Venta',
    type_dividend: 'Dividendo',
    type_transfer_in: 'Traspaso recibido',
    type_transfer_out: 'Traspaso enviado',
    // El tipo que había antes de la 1.22.0 y que sigue escrito en las carteras guardadas.
    type_transfer: 'Traspaso recibido',
    type_initial_balance: 'Saldo Inicial',
    label_type: 'Tipo',
    label_date: 'Fecha',
    label_shares: 'Participaciones',
    label_price: 'Precio Unit.',
    label_fees: 'Comisiones',
    label_currency: 'Divisa / FX',
    title_fx_rate: 'Tipo de cambio a EUR',

    // --- Traspaso entre fondos ---
    btn_traspasar: 'Traspasar a otro fondo',
    title_traspaso: 'Traspasar a otro fondo',
    label_desde: 'Desde',
    label_hacia: 'Hacia',
    elegir_destino: 'Elige el fondo de destino',
    cambiar_destino: 'Cambiar',
    tienes_participaciones: 'tienes {shares:string} part. · {valor:string}',
    grupo_sin_tributar: 'Sin tributar — traspaso entre fondos',
    grupo_tributa: 'Esto sería un reembolso y tributa',
    label_cuanto: 'Cuánto',
    cuanto_todo: 'Todo',
    cuanto_importe: 'Un importe',
    cuanto_participaciones: 'Participaciones',
    ajustar_precios: 'Ajustar el precio de salida',
    label_precio_salida: 'Valor liquidativo de reembolso',
    label_como_queda: 'Cómo queda este fondo',
    label_participaciones_totales: 'Participaciones totales',
    label_coste_medio_final: 'Coste medio',
    nota_como_queda:
      'Cópialo de tu banco tal cual. Los valores liquidativos de un traspaso se fijan días después de la orden, así que estas dos cifras son las únicas que puedes saber con certeza — y con ellas cuadra solo.',
    resumen_dos_costes:
      'Tu banco dirá que en el destino hay {suscrito:string} invertidos, y la app enseñará esa misma cifra. A efectos fiscales, en cambio, arrastra {fiscal:string} de valor de adquisición (art. 94), que es sobre lo que tributarás el día que vendas. Las dos son correctas y contestan a preguntas distintas.',
    resumen_participaciones:
      'Vendes {salen:string} participaciones de {origen:string} y compras {entran:string} de {destino:string}.',
    resumen_sin_tributar: 'No tributas: es un traspaso entre fondos (art. 94 LIRPF).',
    resumen_reembolso:
      'Esto tributa: reembolsar un fondo para comprar algo que no es un fondo es una venta.',
    resumen_venta: 'Esto tributa: es una venta, no un traspaso.',
    resumen_coste_heredado:
      'Heredas {coste:string} de coste de una compra del {fecha:string}, así que tu plusvalía latente viaja con el dinero.',
    resumen_sin_libro:
      'Este fondo no tiene movimientos apuntados, así que no hay coste que heredar: el destino empezará contando desde el precio de hoy.',
    resumen_parcial:
      'El libro solo cubre parte de estas participaciones, así que el coste heredado ({coste:string}) es incompleto.',
    btn_confirmar_traspaso: 'Traspasar {importe:string}',
    aviso_destino_manual:
      '{destino:string} está en Modo Manual. Para apuntarle el traspaso hay que pasarlo a Modo Ledger, y se le creará un saldo inicial con lo que tiene ahora.',
    aviso_origen_manual:
      'Este activo está en Modo Manual. Actívale el Modo Ledger para poder apuntar traspasos.',
    hacia_fondo: '→ {fondo:string}',
    desde_fondo: '← {fondo:string}',
    confirm_delete_par:
      'Esto es una de las dos patas de un traspaso con {fondo:string}. ¿Eliminar las dos?',
    toast_traspaso_hecho: 'Traspaso apuntado en los dos fondos',
    toast_saldo_sembrado: 'Hemos apuntado lo que ya tenías como saldo inicial, con fecha de hoy. Edítalo si sabes cuándo y a cuánto lo compraste.',
  },
  // Ficha del activo
  ficha: {
    tab_ficha: 'Ficha',
    tab_libro: 'Libro',

    tipo_fund: 'Fondo de inversión',
    tipo_etf: 'ETF',
    tipo_equity: 'Acción',
    tipo_cash: 'Efectivo',
    tipo_other: 'Sin clasificar',
    traspasable_si: 'Puedes traspasarlo a otro fondo sin tributar',
    traspasable_no: 'Cambiarlo por otra cosa es una venta, y tributa',
    traspasable_desconocido: 'No sabemos qué es, así que no te decimos si se puede traspasar',

    indice_title: 'Qué replica',
    indice_fuente: 'Posiciones leídas de {fuente:string} el {fecha:string}',
    indice_pesos_fecha: 'Pesos a {fecha:string}',
    indice_estimado: 'Estos pesos son una estimación sin verificar contra el folleto',
    regiones_title: 'Por región',
    sectores_title: 'Por sector',
    mayores_title: 'Sus mayores posiciones',
    mayores_nota: 'Es el top diez del índice, así que la cola no se ve: lo que tengas de cada empresa es al menos esto.',
    sin_indice: 'No tenemos identificado qué índice replica. Puedes decírselo desde Gestionar cartera.',

    coste_title: 'Lo que te cuesta',
    coste_anual: 'Al año, sobre lo que tienes ahora',

    fiscal_title: 'Si vendieras hoy',
    fiscal_plusvalia: 'Plusvalía latente',
    fiscal_perdida: 'Pérdida latente',
    fiscal_factura: 'Lo que pagarías',
    fiscal_coste: 'Valor de adquisición',
    fiscal_desde: 'Tu participación más antigua es de {fecha:string}',
    fiscal_estimacion: 'Estimación con FIFO y la escala del ahorro vigente desde {desde:number}, comprobada en {anio:number}. No es asesoramiento fiscal.',
    fiscal_parcial: 'Tu libro no cubre todas las participaciones, así que esto es un mínimo.',
    fiscal_sin_libro: 'Para calcular esto hace falta el libro de operaciones de este activo, con las fechas y los precios de cada compra.',
    fiscal_sin_libro_cta: 'Ver el libro',

    recompra_title: 'Si vendes con pérdidas',
    recompra_ventana: 'Tienes una ventana de {meses:number} meses: si recompras algo homogéneo dentro de ella, la pérdida se difiere.',
    recompra_bloqueada: 'Ya has comprado dentro de la ventana, así que esa pérdida no compensaría este ejercicio. No se pierde: se difiere.',
    recompra_dias: 'Faltan {dias:number} días para poder recomprar sin diferirla.',

    solape_title: 'Con qué se pisa',
    solape_fondos: 'Fondos que apuntan a lo mismo',
    solape_fondos_nota: 'Es el dinero que, estimado, apunta a las mismas empresas por los dos lados.',
    solape_empresas: 'Empresas que también te llegan por otro sitio',
    solape_tambien: 'También por {donde:string}',

    datos_title: 'Dividendos y resultados',
    dividendo_anual: 'Dividendo anual',
    dividendo_rentabilidad: 'Rentabilidad por dividendo',
    dividendo_ultimo: 'Último pago',
    dividendo_proximo: 'Próximo pago',
    resultados_proximos: 'Próximos resultados',
    resultados_aprox: 'Fecha aproximada: la fuente admite un margen de un par de días.',
    datos_fuente: 'Dividendos y resultados según Yahoo Finance, que es de donde la app toma los precios. Si alguna cifra no cuadra con la de tu bróker, es lo que publica la fuente.',
    datos_no_disponibles: 'Yahoo Finance no cubre este activo, así que no tenemos ni dividendos ni resultados.',
    datos_cargando: 'Buscando…',
  },
  // Manage Assets
  manage: {
    title: 'Gestionar Cartera',
    subtitle: 'Añade, elimina y configura los activos de tu portfolio',
    btn_equalize: 'Igualar',
    btn_equalize_title: 'Repartir equitativamente',
    title_core: 'Cartera Principal',
    desc_core: 'Activos con peso objetivo para rebalanceo',
    title_stocks: 'Acciones Individuales',
    desc_stocks: 'Acciones y posiciones especulativas',
    title_satellite: 'Cartera Conservadora',
    desc_satellite: 'Renta fija, monetarios, mixtos',
    btn_save: 'Guardar Cartera y Volver',
    confirm_delete: '¿Eliminar "{name:string}" ({ticker:string}) de tu cartera?',
    label_name: 'Nombre',
    label_ter: 'TER %',
    label_int: 'INT %',
    label_instrument_type: 'Tipo',
    itype_fund: 'Fondo de inversión',
    itype_etf: 'ETF',
    itype_equity: 'Acción',
    itype_cash: 'Efectivo',
    itype_other: 'Otro',
    label_index: 'Índice que replica',
    index_none: 'Ninguno / no lo sé',
    tooltip_config: 'Configurar cuenta',
    tooltip_ter: 'Editar TER',
    btn_config: 'Config',
    btn_ter: 'TER',
    btn_ledger: 'Ledger',
    option_core_short: 'P.',
    option_satellite_short: 'C.',
    option_stocks_short: 'A.',
    tooltip_move: 'Mover a otra cartera',
    lock_weight: 'Bloquear peso',
    unlock_weight: 'Desbloquear peso',
  },
  // Search
  search: {
    title: 'Añadir Activo',
    subtitle: 'Busca en Yahoo Finance → {category:string}',
    placeholder: 'Buscar por nombre, ticker o ISIN...',
    no_results: 'No se encontraron resultados para "{query:string}"',
    no_results_hint: 'Prueba con otro nombre, ticker o ISIN',
    hint_chars: 'Escribe al menos 2 caracteres para buscar',
    hint_examples: 'Ej: "MSCI World", "AAPL", "IE00B4L5Y983"',
    btn_manual: 'Crear "{query:string}" como saldo en efectivo',
    manual_name: 'Cuenta manual',
    btn_done: 'Listo, volver a la cartera',
    badge_added: 'Añadido',
    badge_add: 'Añadir',
  },
  // Import
  import: {
    title: 'Importar Cartera',
    subtitle_upload: 'Sube el CSV de tu bróker',
    subtitle_mapping: 'Configura las columnas de tu archivo',
    subtitle_resolving: 'Buscando activos en Yahoo Finance...',
    subtitle_preview: 'Revisa y confirma las posiciones',
    subtitle_direction: 'Este archivo no dice si cada orden entra o sale',
    subtitle_done: '¡Importación completada!',
    upload_title: 'Arrastra tu archivo CSV aquí',
    upload_hint: 'o haz clic para seleccionarlo',
    guide_title: '¿Qué archivo necesito?',
    guide_text: 'Puedes importar el CSV de {bold:string}. Solo asegúrate de que el archivo contenga al menos estas columnas:',
    guide_text_bold: 'cualquier bróker',
    guide_col_id: 'Identificador:',
    guide_col_id_desc: ' ISIN (ej: IE00B4L5Y983) o Ticker (ej: VOO).',
    guide_col_shares: 'Cantidad:',
    guide_col_shares_desc: ' Número de acciones o participaciones.',
    guide_col_cost: 'Precio/Coste (Opcional):',
    guide_col_cost_desc: ' Para calcular tu rentabilidad.',
    guide_note: '💡 Tras subirlo, tú mismo indicarás qué columna es cada dato.',
    privacy_note: '🔒 Tu archivo se procesa 100% en tu navegador. No se sube a ningún servidor.',
    resolving_count: 'Identificando {count:number} activos...',
    resolving_hint: 'Buscando tickers en Yahoo Finance',
    assets_identified: 'Activos Identificados',
    add_to: 'Añadir a:',
    warnings_resolve: 'Algunos activos podrían no haberse encontrado.',
    summary_banner: 'Se importarán {positions:number} posiciones y se han omitido {skipped:number} filas, cada una con su motivo.',
    btn_hide_details: '▲ Ocultar detalle',
    btn_show_details: '▼ Ver filas omitidas',
    skipped_line: 'Línea {row:number}',
    skipped_more: '... y {count:number} filas más',
    select_all: 'Seleccionar todo',
    selected_count: '{selected:number} de {total:number} seleccionados',
    not_found: 'No encontrado',
    update_badge: 'Actualizar',
    placeholder_ticker: 'Ticker Yahoo (ej: IWDA.AS)',
    done_title: '{count:number} activos importados',
    done_ledger: '{count:number} de ellos con su libro de operaciones: llevan las fechas y los precios de cada compra, así que tienes cálculo fiscal FIFO y el histórico real de tu patrimonio.',
    done_no_ledger_currency: '{count:number} sin libro, porque sus operaciones no están en euros y el fichero no trae el cambio de cada día. Entran con sus participaciones y su coste medio, pero sin cálculo fiscal ni histórico.',
    done_no_ledger_history: '{count:number} sin libro, porque al fichero le faltan operaciones: las que trae no explican lo que tienes. Entran con sus participaciones y su coste medio. Con el historial completo tendrías también el cálculo fiscal.',
    done_hint: 'Los precios se actualizarán automáticamente en unos segundos.',
    btn_import_assets: 'Importar {count:number} activos',
    // Paso de dirección: el fichero no distingue entrada de salida
    dir_title: 'Tu archivo no distingue compras de ventas',
    dir_explain: 'Este export no trae columna de tipo de operación y todas las cifras vienen en positivo, así que un reembolso y una suscripción son la misma fila. Las hemos apuntado todas como compras. Si alguna fue una salida, márcala: si no, tu posición saldrá de más.',
    dir_explain_double: 'Ojo, el error sale al doble: una salida apuntada como compra no es que no reste, es que suma.',
    dir_suggest_title: '¿Esto fue un traspaso?',
    dir_suggest_detail: 'Salieron {amountOut:string} de {from:string} el {dateOut:string}, y {amountIn:string} entraron en {to:string} {days:number} días después.',
    dir_suggest_confirm: 'Sí, es un traspaso',
    dir_suggest_undo: 'Marcado como traspaso · deshacer',
    dir_suggest_cost: 'El coste medio que verás en {to:string} será el de tu banco, el importe suscrito. Y por debajo, a efectos fiscales, hereda {cost:string} de valor de adquisición y la fecha de tu participación más antigua (art. 94 LIRPF): eso es lo que tributará el día que vendas, y es lo que hace que el panel de Hacienda no te diga «plusvalía 0 €» justo después de traspasar.',
    dir_suggest_no_cost: 'No podemos saber qué coste viaja, porque el archivo no trae las compras antiguas de {from:string}. El destino entra con el importe suscrito, como hasta ahora.',
    dir_row_in: 'Entra',
    dir_row_out: 'Sale',
    dir_transfer_badge: 'Traspaso',
    dir_result_title: 'Cómo queda cada fondo',
    dir_result_line: '{shares:string} part. · coste medio {avgCost:string}',
    dir_compare_hint: '👉 Compara estas cifras con las de tu banco antes de seguir. Si no cuadran, es que falta alguna salida por marcar.',
    // ColumnMapper
    mapper_hint: 'Asigna cada campo a una columna de tu archivo para que podamos importar los datos correctamente.',
    mapper_coverage: 'Cobertura estimada del mapeo: {score:number}%.',
    mapper_warning: '⚠️ Algunas columnas podrían no coincidir del todo. Por favor, revísalas.',
    mapper_success: '✓ Todo parece correcto.',
    col_not_available: 'No disponible',
    col_select: 'Seleccionar columna...',
    col_auto_generate: 'Auto-generar',
    col_not_available_zero: 'No disponible (0)',
    col_auto_eur: 'Auto (EUR)',
    col_not_available_simple: 'No disponible (Posición simple)',
    col_auto_buy: 'Auto (Signo / Compra)',
    col_isin: 'ISIN',
    col_ticker: 'Ticker / Símbolo',
    col_shares: 'Cantidad (Acciones)',
    col_name: 'Nombre Activo',
    col_cost: 'Precio Medio / Coste',
    col_currency: 'Divisa',
    col_date: 'Fecha (Historiales)',
    col_type: 'Tipo Operación (Buy/Sell)',
    preview_title: 'Vista previa de los datos:',
    btn_back: 'Atrás',
    btn_continue: 'Continuar',
  },
  // Toasts
  toasts: {
    portfolio_exported: 'Cartera exportada correctamente',
    fill_all_fields: 'Por favor, rellena todos los campos',
    send_error: 'Error al enviar el mensaje. Inténtalo de nuevo.',
    asset_reclassified: 'Activo reclasificado',
    portfolio_saved: 'Cartera guardada correctamente',
    no_free_assets: 'No hay activos libres para compensar el ajuste de peso',
    asset_deleted: 'Activo eliminado',
    shares_greater_than_zero: 'Las participaciones deben ser mayores a 0',
    sin_cambio_traspaso: 'No tenemos ahora el cambio de {divisa:string} a euros y sin él el coste quedaría mal. Prueba dentro de un momento.',
    sin_precio_libro: 'No tenemos ahora el precio de este activo, así que no sabemos en qué divisa está. Prueba dentro de un momento.',
    transaction_added: 'Transacción añadida',
    transaction_updated: 'Transacción modificada',
    transaction_deleted: 'Transacción eliminada',
    invalid_file_type: 'Solo se aceptan archivos CSV, TSV o TXT',
    file_too_large: 'El archivo es demasiado grande (máx. 1 MB)',
    broker_detected: 'Bróker detectado: {brokerName:string}',
    mapping_loaded: 'Se ha cargado tu mapeo anterior para este formato',
    no_positions_found: 'No se encontraron posiciones en el archivo',
    category_weight_limit: 'La cartera {catName:string} ya suma {weight:string}%. Ajusta los pesos antes de importar más activos.',
    asset_added: '"{assetName:string}" añadido correctamente',
    save_error: 'Error al guardar los datos en la nube',
    sync_conflict: 'Otro dispositivo cambió tu cartera mientras tanto. Se ha cargado su versión y la tuya está guardada en «Sincronizar dispositivos».',
    sync_local_set_aside: 'Tu cuenta tenía otra versión de la cartera y se ha cargado esa. La de este navegador está guardada en «Sincronizar dispositivos».',
    delete_account_error: 'No se ha podido completar la eliminación de la cuenta. Vuelve a intentarlo.',
    sync_remote_change: 'Tu cartera se ha actualizado desde otro dispositivo.',
    load_error: 'Error al cargar los datos desde la nube',
    // Dice explícitamente que no se ha borrado nada: el usuario está viendo su
    // cartera con menos movimientos de los que tiene, y sin esa frase la lectura
    // natural es que se han perdido.
    ledger_load_failed: 'No se pudo leer tu libro de movimientos de la nube. Se mantiene el de este dispositivo; no se ha borrado nada.',
    login_error: 'Error al iniciar sesión',
  },
  // Clasificación de cambios manuales en las participaciones
  edits: {
    title: 'Has pasado de {before:string} a {after:string} en {ticker:string}. ¿Qué ha pasado?',
    btn_sold: 'He vendido {shares:string}',
    btn_bought: 'He comprado {shares:string}',
    btn_correction: 'Corregía el dato',
    btn_transfer: 'Traspaso a otra cuenta',
    date_toggle: 'Otra fecha',
    date_label: '¿Cuándo ocurrió?',
    why_it_matters: 'Una venta baja tu patrimonio pero no tu rentabilidad. Una corrección no cambia ninguna de las dos.',
    pending_one: '1 cambio sin clasificar',
    pending_many: '{count:number} cambios sin clasificar',
    pending_hint: 'Mientras no los clasifiques se tratan como correcciones, así que no inventan pérdidas.',
    pending_open: 'Revisar',
    pending_close: 'Cerrar',
    classified: 'Cambio registrado',
  },
  // Dashboard
  db: {
    tab_assets: 'Activos',
    tab_rebalance: 'Estrategia',
    tab_charts: 'Gráficos',
    error_connection_title: 'Error de conexión',
    swipe_hint: '← Desliza para ver más →',
    chart_actual_strategy: 'Estrategia actual',
    chart_global_weight: 'Peso Global (Categorías)',
    chart_global_detail: 'Detalle Global',
    chart_historic_title: 'Evolución del Patrimonio',
    /*
     * Los rótulos de la columna de herramientas. La partición no es de maquetación:
     * el primer grupo habla de la cartera del usuario y el segundo de supuestos suyos.
     */
    tools_group_portfolio: 'Tu cartera',
    tools_group_simulate: 'Simular',
    chart_label_total: 'Total',
    chart_label_core: 'Principal',
    chart_label_stocks: 'Acciones',
    chart_label_satellite: 'Conservadora',
    chart_label_invested: 'Invertido',
    chart_performance_pct: 'Rendimiento (%)',
    chart_label_return: 'Rentabilidad',
    chart_label_gain: 'Ganancia',
    chart_mode_value_title: 'Patrimonio: cuánto tienes',
    chart_mode_twr_title: 'Rentabilidad: cómo se han comportado tus activos',
    chart_mode_gain_title: 'Ganancia sobre el capital aportado',
    chart_flow_in: 'Aportación',
    chart_flow_out: 'Salida',
    chart_flow_not_loss: 'no es una pérdida',
    chart_estimated_short: 'Tramo estimado',
    chart_estimated_note: 'El tramo discontinuo está reconstruido a partir del precio del activo, asumiendo que ya tenías esas participaciones antes de que la app empezara a registrar cambios.',
    chart_estimated_note_index: 'El tramo discontinuo es una estimación: de esos días no hay valor liquidativo de tus fondos, así que se ha reconstruido con la evolución del índice que replican. La forma es la del mercado; el importe exacto de cada día, no.',
    chart_gaps_note: 'Los días guardados sin desglose por categoría aparecen cortados en lugar de rellenados.',
    chart_twr_hint: 'Aportar o vender no mueve esta línea: solo la mueve el precio de tus activos.',
    drift_title: 'Tu desviación, día a día',
    drift_subtitle: 'Cuánto tiempo llevas fuera de banda, no solo dónde estás hoy',
    drift_empty_no_targets: 'Ponle un peso objetivo a los activos de tu cartera principal y aquí verás cómo se separa cada uno.',
    drift_empty_no_history: 'Aún no hay historial con desglose por activo. Este gráfico se irá llenando según la app registre días.',
    drift_all_in_band: 'Todo dentro de banda',
    drift_out_streak: 'Fuera de banda desde hace {days:number} días',
    drift_out_today: 'Algo se ha salido de banda hoy',
    drift_axis: 'Puntos porcentuales respecto a tu objetivo',
    composition_title: 'Composición',
    composition_subtitle: 'Cuánto pesa cada posición y a qué distancia está de su objetivo',
    composition_subtitle_no_targets: 'Cuánto pesa cada posición sobre tu patrimonio',
    composition_in_band: 'en banda',
    band_legend: 'Banda de tolerancia ±{pp:number} pp',
    composition_legend_target: 'Tu objetivo',
    composition_empty: 'Añade posiciones para ver de qué se compone tu cartera.',
    maps_fold_title: 'Mapas del detalle',
    maps_fold_sub: 'Desviación por bloque · Qué hay dentro de tus fondos',
    maps_fold_open: 'Abrir',
    maps_fold_close: 'Cerrar',
    composition_row_title: '{name:string} · {value:string} · {weight:string} de tu patrimonio',
    chart_mode_split_title: 'Tu dinero contra el del mercado',
    chart_label_contributed: 'Lo que pusiste',
    chart_label_market: 'Lo que puso el mercado',
    chart_split_hint: 'Lo de abajo es tu dinero y lo de arriba lo que ha puesto el mercado encima. Si la franja de arriba no crece, la cartera sube porque aportas, no porque rinda.',
    chart_range_ytd: 'YTD',
    chart_range_all: 'Todo',
    chart_range_short: 'Todavía no hay tanto historial: se muestra desde el primer día registrado.',
    chart_range_capped: 'El gráfico reconstruye los últimos {days:number} días. Tienes historial anterior guardado, pero no se puede reconstruir día a día.',
    timing_title: 'El coste de tu timing',
    timing_assets: 'Tus activos',
    timing_you: 'Tu cartera',
    timing_cost: 'Tus activos rindieron {assets:string} en el periodo. Tu forma de aportar te dejó {you:string}. Esa diferencia de {delta:string} es cuándo pusiste el dinero, no dónde.',
    timing_gain: 'Tus activos rindieron {assets:string} en el periodo y tu forma de aportar te dejó {you:string}. Has ganado {delta:string} por acertar con el momento de las aportaciones.',
    timing_neutral: 'Tus aportaciones no han cambiado tu rentabilidad de forma apreciable en este periodo.',
    timing_unavailable: 'Hace falta al menos una aportación o una venta en el periodo para poder comparar.',
    timing_period_note: 'Medido sobre los {days:number} días con datos reales, sin anualizar.',
    legal_disclaimer: '<strong>Aviso Legal:</strong> CoreBalance es una herramienta puramente informativa y educativa. No constituye asesoramiento financiero, de inversión ni fiscal. Los datos mostrados pueden sufrir retrasos o ser inexactos. El desarrollador no se hace responsable de posibles pérdidas financieras derivadas del uso de esta aplicación. Invierte siempre bajo tu propia responsabilidad.',
    footer_tagline: 'Tu centro de mandos para una gestión de activos inteligente y equilibrada.',
    changelog_trigger: 'v1.24.2 🚀',
    tutorial_trigger: '🎓 Tutorial',
    footer_made_with: 'Hecho con ❤️ para la comunidad inversora',
    reclassify_stocks: 'Acciones Individuales',
    reclassify_satellite: 'Cartera Conservadora',
    reclassify_core: 'Cartera Principal',
    cat_stocks_short: 'Acc',
    cat_satellite_short: 'Cons',
    cat_core_short: 'Core',
    empty_state_title: 'Aún no tienes activos',
    empty_state_desc: 'Esta sección está vacía. Ve a "Gestionar Cartera" para añadir nuevos activos y empezar a estructurar tu patrimonio.',
    trend_7days_tooltip: 'Tendencia últimos 7 días',
    view_cards: 'Vista Tarjetas',
    view_compact: 'Vista Compacta',
    view_toggle_tooltip: 'Cambiar vista',
    avg_cost_tooltip: 'Coste Medio',
    target_tooltip_value: 'Objetivo: {target:string}',
    target_tooltip_none: 'Sin objetivo',
    interest_tooltip: 'Interés Anual Remunerado',
    ter_tooltip: 'Total Expense Ratio',
    perf_filter_tooltip: 'Haz clic para cambiar entre YTD, MTD y 1M',
    performance_label: 'Rendimiento',
    ledger_active_tooltip: 'Modo Ledger activo (haz clic para ver historial)',
    pwa_install_title: 'Instalar CoreBalance',
    pwa_install_desc: 'Accede más rápido como app nativa.',
    pwa_install_btn: 'Instalar',
    pwa_install_later: 'Ahora no',
    pwa_update_title: 'Nueva versión disponible',
    pwa_update_desc: 'Recarga cuando te venga bien. Tus datos no se tocan.',
    pwa_update_btn: 'Recargar',
    pwa_update_later: 'Luego',
  },
  // Rebalance Panel
  rebalance_panel: {
    title: 'Rebalanceo por Aportación',
    subtitle: 'Distribuye tu nueva inversión',
    input_label: 'Nueva Aportación Mensual',
    input_placeholder: 'Introduce una cantidad para calcular',
    recommended_heading: 'Distribución Recomendada',
    shares_to_buy: '+{shares:string} títulos',
    convergence_heading: 'Convergencia de Pesos',
    legend_actual: 'Actual',
    legend_after: 'Tras aportación',
    legend_target: 'Objetivo',
    new_capital: 'Nuevo Capital Total',
  },
  // Rebalanceo consciente del impuesto (traspasos)
  traspaso: {
    title: 'Rebalanceo sin pasar por Hacienda',
    subtitle: 'Lo que puedes mover gratis y lo que te cuesta',
    balanced: 'Tu cartera ya está en su objetivo. No hay nada que mover.',
    no_prices: 'Esperando precios para poder calcular el plan.',
    free_heading: 'Sin coste fiscal',
    taxable_heading: 'Obliga a vender y tributa',
    kind_traspaso: 'Traspaso',
    kind_reembolso: 'Reembolso',
    kind_venta: 'Venta',
    kind_efectivo: 'Desde efectivo',
    kind_traspaso_hint: 'Fondo a fondo: hay diferimiento fiscal, así que no tributas nada hoy.',
    kind_reembolso_hint: 'El destino no es un fondo de inversión, así que esto es un reembolso y tributa.',
    kind_venta_hint: 'Los ETF y las acciones están fuera del régimen de traspaso: hay que vender.',
    kind_efectivo_hint: 'Mover efectivo no transmite nada, así que no genera ganancia patrimonial.',
    sell_shares: '−{shares:string} part.',
    buy_shares: '+{shares:string} part.',
    gain_label: 'Plusvalía',
    loss_label: 'Pérdida',
    tax_label: 'Impuesto est.',
    summary_tax: 'Coste fiscal total estimado',
    sin_calcular: 'Sin calcular',
    tax_incomplete: 'Falta sumar lo que pagarías por las ventas de las que no conocemos la compra.',
    summary_deviation: 'Desviación máxima: {before:string} → {after:string}',
    comparison_heading: 'Contra la vía de solo aportar',
    comparison_months: 'Aportando {contribution:string} al mes tardarías {months:number} meses en llegar a lo mismo.',
    comparison_month_one: 'Aportando {contribution:string} al mes llegarías a lo mismo en un mes.',
    comparison_free_verdict: 'Y este plan no te cuesta nada, así que esperar no te ahorra impuestos: solo tiempo desviado.',
    comparison_unknown_verdict: 'No podemos decirte si compensa esperar: falta saber cuánto pagarías por alguna de las ventas.',
    comparison_cost_verdict: 'Corregir hoy te cuesta {tax:string}. Esperar es gratis, pero son {months:number} meses fuera de objetivo.',
    comparison_no_contribution: 'Configura tu aportación mensual en el panel de arriba y te digo cuánto tardaría la vía lenta.',
    comparison_never: 'Con la aportación actual no llegarías a la banda objetivo ni en veinte años.',
    loss_blocked_title: 'Esta pérdida no la podrías compensar todavía',
    loss_blocked_desc: 'Has comprado {ticker:string} dentro de la ventana de {months:number} meses de la regla antiaplicación (art. 33.5 LIRPF). Si vendes ahora en pérdidas, la pérdida no se pierde —se declara igual— pero no compensa ganancias hasta que vendas definitivamente las participaciones recompradas. Si esperas {days:number} días más, la pérdida ya no queda bloqueada y compensa en el ejercicio en que vendas.',
    loss_blocked_window: 'La ventana es de dos meses para ETF y acciones, y de un año para participaciones de fondos, que no cotizan en mercado.',
    partial_gain: 'Plusvalía aproximada: falta historial de compras en el libro de transacciones, así que el valor de adquisición está incompleto.',
    unknown_cost: 'Esta venta tributa, pero no sabemos cuánto: el activo no tiene libro de operaciones, así que falta a qué precio lo compraste.',
    btn_apuntar: 'Apuntar este traspaso en el libro',
    excluded: 'Fuera del plan: {tickers:string}. La app no sabe cómo tributan, así que no propone moverlos.',
    band_note: 'Se considera «en objetivo» una desviación de menos de un punto porcentual.',
    disclaimer: '<strong>Estimación, no una liquidación.</strong> No conoce el resto de tu base del ahorro de este año, ni tus pérdidas pendientes de compensar de ejercicios anteriores, ni tu situación personal. Los tipos usados son los de la base del ahorro vigentes desde {since:number}, comprobados en {year:number}. Contrasta con tu asesor antes de mover nada.',
    sources_label: 'Base legal',
    sources_body: 'art. 94 LIRPF (traspasos entre IIC), art. 37.2 (FIFO para valores homogéneos), art. 33.5 f) y g) (regla antiaplicación) y arts. 66 y 76 (tipos de la base del ahorro, estatal y autonómico).',
  },
  // Gráficos, común
  charts: {
    other_slices: 'Otros ({count:number})',
    donut_aria: 'Gráfico de anillo con {count:number} porciones. Los valores están en la lista contigua.',
    expand: 'Ampliar',
    collapse: 'Reducir',
  },
  // Mapa de desviación
  treemap: {
    title: 'Mapa de desviación',
    subtitle: 'El tamaño es el peso real; el color, la distancia a tu objetivo',
    // Cuando ningún bloque tiene objetivos —una cartera recién importada, donde todo
    // nace con `targetWeight: 0`— el subtítulo de arriba afirma algo falso: el color
    // no mide ninguna distancia porque no hay contra qué medirla.
    subtitle_no_targets: 'El tamaño es el peso real; el color, a qué cartera pertenece. Fija objetivos para ver la desviación',
    empty: 'Añade activos con posiciones para ver el mapa.',
    legend_on: 'En objetivo',
    legend_over: 'Por encima',
    legend_under: 'Por debajo',
    legend_no_target: 'Sin objetivo',
    tooltip: '{name:string}: {weight:string} de tu cartera, objetivo {target:string}',
    tooltip_no_target: '{name:string}: {weight:string} de tu cartera, sin objetivo fijado',
    // En un bloque que no se mide, «sin objetivo fijado» acusa de un descuido que no
    // existe: las acciones individuales no tienen objetivo *como tal*. Ahí el tooltip
    // dice solo el peso, igual que el mapa no escribe nada en la celda.
    tooltip_weight_only: '{name:string}: {weight:string} de tu cartera',
  },
  // Transparencia del subyacente
  lookthrough: {
    title: 'Qué tienes de verdad',
    subtitle: 'La exposición que hay dentro de tus fondos',
    empty: 'Añade fondos o ETF indexados para ver tu exposición real.',
    tab_regions: 'Por región',
    tab_sectors: 'Por sector',
    region_us: 'Estados Unidos',
    region_canada: 'Canadá',
    region_eurozone: 'Zona euro',
    region_uk: 'Reino Unido',
    region_europe_other: 'Resto de Europa',
    region_japan: 'Japón',
    region_pacific_ex_japan: 'Pacífico (sin Japón)',
    region_emerging_asia: 'Asia emergente',
    region_emerging_other: 'Resto de emergentes',
    sector_tech: 'Tecnología',
    sector_financials: 'Financiero',
    sector_healthcare: 'Salud',
    sector_consumer_disc: 'Consumo discrecional',
    sector_industrials: 'Industrial',
    sector_communication: 'Comunicación',
    sector_consumer_staples: 'Consumo básico',
    sector_energy: 'Energía',
    sector_materials: 'Materiales',
    sector_utilities: 'Servicios públicos',
    sector_real_estate: 'Inmobiliario',
    uncovered: '{amount:string} sin analizar ({tickers:string}): acciones sueltas, efectivo o activos cuyo índice no reconocemos.',
    no_sector: '{amount:string} de renta fija se cuenta por región pero no por sector.',
    coverage_note: 'Los porcentajes son sobre lo analizado ({amount:string}), no sobre tu patrimonio total.',
    notes_summary: 'Cómo se ha calculado esto',
    as_of: 'Pesos de índice a fecha {date:string}, tomados de las fichas oficiales de cada índice.',
    estimated_warning: 'Los pesos de {indices:string} son una estimación sin ficha contrastada, así que tómalos como orden de magnitud.',
    disclaimer: 'Estimación calculada a nivel de índice, no de posición individual: sirve para ver a qué estás expuesto, no como composición exacta de tu cartera.',
  },
  // Concentración real: solapamiento a nivel de empresa sobre toda la cartera
  concentracion: {
    title: 'Solapamiento real',
    subtitle: 'Toda tu cartera junta, empresa por empresa',
    empty: 'Añade fondos indexados o acciones para ver tu concentración real.',
    headline: 'Al menos {amount:string} de tu cartera, un {pct:string}, llega a la misma empresa por más de un camino.',
    headline_none: 'Ninguna empresa te llega por dos caminos a la vez.',
    ranking_heading: 'Empresa por empresa',
    at_least: 'al menos {pct:string}',
    source_fund: '{amount:string} dentro de {ticker:string}',
    source_direct: '{amount:string} en directo',
    badge_direct_and_fund: 'La tienes suelta y dentro de un fondo',
    badge_two_funds: 'Te llega por dos fondos',
    show_all: 'Ver las {count:string} empresas',
    show_less: 'Ver solo las mayores',
    funds_heading: 'Y estos fondos tuyos se pisan entre ellos',
    fund_row: '{a:string} y {b:string} apuntan a las mismas empresas por unos {amount:string}, un {pct:string} de tu patrimonio.',
    fund_row_bonds: '{a:string} y {b:string} cubren la misma deuda por unos {amount:string}, un {pct:string} de tu patrimonio.',
    fund_same_index: 'Los dos replican el mismo índice: es duplicación completa.',
    notes_summary: 'Qué se ha mirado y qué no',
    floor_note: 'Todas las cifras son un mínimo. De cada índice se ven sus mayores posiciones, nunca la cola, así que tu exposición real a una empresa solo puede ser mayor que la que sale aquí.',
    coverage_row: 'De {index:string} se ve un {pct:string} del índice.',
    no_company_data: '{amount:string} sin datos de empresa ({tickers:string}): pequeña capitalización y renta fija, donde un top diez no dice nada sobre concentración.',
    outside: '{amount:string} fuera del análisis ({tickers:string}): efectivo, cripto o fondos cuyo índice no reconocemos.',
    as_of: 'Mayores posiciones de cada índice leídas el {date:string}.',
    disclaimer: 'Estimación a nivel de índice, no la composición exacta de tus fondos.',
  },
  // Projections
  projections: {
    title: 'Proyección de Futuro',
    subtitle: 'Libertad financiera estimada',
    simulation_base: 'Capital Base de Simulación',
    real_portfolio: 'Cartera real',
    custom_capital: 'Personalizado',
    savings: 'Aportación',
    annual_interest: 'Interés Anual',
    horizon: 'Horizonte',
    years: '{years:number} años',
    estimated_capital: 'Capital estimado en {years:number} años',
    total_investment: 'Inversión Total',
    generated_interest: 'Intereses Generados',
    disclaimer: 'Rendimientos pasados no garantizan resultados futuros. Estimación basada en aportación constante.',
    volatility: 'Volatilidad anual',
    scenario_median: 'Escenario central en {years:number} años',
    scenario_range: 'En 8 de cada 10 simulaciones acabas entre {low:string} y {high:string}.',
    legend_median: 'Mediana',
    legend_p80: '8 de cada 10',
    legend_p50: '5 de cada 10',
    legend_contributed: 'Lo que habrás aportado',
    sim_note: 'Cono de {paths:number} simulaciones. La línea central compone al interés que has elegido; el ancho lo marca la volatilidad.',
    legend_invested: 'Aportado',
    legend_profit: 'Revalorización',
    axis_years: 'Años',
    /*
     * Lo que la cabecera enseña con el panel cerrado, y son los SUPUESTOS, no la
     * conclusión. La mediana a veinte años en una cabecera plegada —sin cono, sin
     * leyenda y sin las tres cifras que la relativizan— es la misma frase que este
     * repo ya retiró por ser «la mentira más educada de la app»: decía «tendrás
     * 702.854,19 €» cuando quería decir «si aciertas el 7 % los 240 meses seguidos».
     */
    assumption: '{ret:string} % · {years:string} años',
  },
  // Crisis Simulator
  crisis_simulator: {
    title: 'Simulador de Crisis',
    subtitle: '¿Qué pasa si el mercado cae?',
    edu_title: 'Simulador de Caídas e Impacto del DCA',
    recovery_label: 'Recuperación',
    edu_text: 'Esta herramienta simula el impacto instantáneo (drawdown) de caídas severas del mercado sobre tu patrimonio. Compara visualmente cómo realizar aportaciones periódicas constantes (DCA) reduce de manera sustancial el tiempo necesario para recuperar tu dinero original, amortiguando las pérdidas temporales mediante compras a precios rebajados.',
    initial_capital: 'Capital Inicial',
    market_drop: 'Caída del Mercado',
    dca_contribution: 'Aportación DCA',
    expected_return: 'Interés Esperado',
    after_drop: 'Tras caída',
    without_dca: 'Sin DCA',
    with_dca: 'Con DCA',
    time_saved: 'Tiempo ahorrado',
    months: '{months:number} meses',
    less_wait: 'Menos de espera',
    never: 'Nunca',
    total_dca: 'Total aportado vía DCA: {total:string}',
    original_capital: 'Capital original',
    axis_months: 'Meses desde la caída',
    /* El supuesto, no el resultado: ver `projections.assumption`. */
    assumption: 'caída {drop:string} %',
    crises: {
      dotcom: {
        recovery: '7 años',
        desc: 'Estallido de la burbuja tecnológica. El Nasdaq se hundió un 78% y el S&P 500 un 49%. Tardó unos 7 años en volver a máximos históricos.',
      },
      lehman: {
        recovery: '5,5 años',
        desc: 'Crisis financiera global por hipotecas subprime. El S&P 500 cayó un 56% y la recuperación se demoró unos 5 años y medio en un entorno recesivo.',
      },
      covid: {
        recovery: '5 meses',
        desc: 'Pánico inicial por pandemia y confinamientos. Desplome instantáneo de un 34% seguido de una recuperación récord de solo 5 meses apoyada por bancos centrales.',
      },
    },
  },
  // Onboarding Tour
  tour: {
    btn_next: 'Siguiente ➔',
    btn_prev: '⬅ Anterior',
    btn_done: 'Listo',
    btn_done_startup: 'Vamos allá',
    steps: {
      // Recorrido de arranque: cartera vacía, el único objetivo es meter datos.
      start_welcome: {
        title: 'Tu cartera está vacía',
        description: 'Nada de lo que ves tiene datos todavía. Te enseño el camino corto para meterla: son dos pasos.',
      },
      start_manage: {
        title: 'Todo empieza aquí',
        description: 'Este botón abre la gestión de tu cartera: añadir activos, fijar cuánto quieres que pese cada uno e importar desde tu bróker.',
      },
      start_import: {
        title: 'Lo más rápido: tu extracto del bróker',
        description: 'Sube el CSV de MyInvestor, DEGIRO, Trading 212 o Interactive Brokers y se rellena solo, con el precio medio ya calculado. Si prefieres ir a mano, «Buscar activo» está justo encima.',
      },
      // Recorrido completo: solo cuando los paneles tienen cifras que mirar.
      summary: {
        title: 'Tu patrimonio, de un vistazo',
        description: 'Lo que tienes, lo que has aportado y la diferencia entre las dos cosas. Los precios se actualizan solos cada 30 segundos.',
      },
      categories: {
        title: 'Tres carteras, una estrategia',
        description: 'Principal, conservadora y acciones individuales. Cada una lleva sus propios pesos objetivo y su desviación, y el rebalanceo se calcula dentro de cada una por separado.',
      },
      rebalance: {
        title: 'Cuánto comprar este mes',
        description: 'Escribe tu aportación y te dice cuánto va a cada activo para acercarte al objetivo sin vender nada.',
      },
      tax: {
        title: 'Y si no quieres esperar meses',
        description: 'Entre fondos de inversión, mover dinero no tributa en España. Este panel calcula el movimiento exacto hasta tu objetivo y lo que costaría en impuestos: muchas veces, cero. Despliégalo para ver el plan.',
      },
      maps: {
        title: 'Qué tienes de verdad',
        description: 'Este mapa colorea cada activo según lo lejos que está de su objetivo. En el panel siguiente, «Qué tienes de verdad» abre tus fondos por dentro: en qué regiones y sectores estás en realidad, y si dos de ellos apuntan a las mismas empresas.',
      },
      manage: {
        title: 'Cuando quieras cambiar algo',
        description: 'Desde aquí ajustas los pesos objetivo, añades activos, activas el libro de transacciones o importas de tu bróker. Este tutorial puedes relanzarlo cuando quieras desde el pie de página.',
      },
      // Cierre del recorrido cuando lo que se está viendo es la cartera de ejemplo.
      // En demo no existe el botón de gestionar —el `Header` lo esconde— y además no
      // habría nada que gestionar: lo siguiente de verdad es salir y montar la tuya.
      demo_exit: {
        title: 'Esto es una cartera de ejemplo',
        description: 'Los números que has visto son inventados, para que el panel tenga algo que enseñar. Sal de la demostración y monta la tuya: se queda en este dispositivo, sin cuenta ni registro. Este tutorial se relanza cuando quieras desde el pie de página.',
      },
    },
  },
  // Demo Ribbon
  demo_ribbon: {
    badge: 'MODO DEMO',
    text: 'Estás explorando CoreBalance con una cartera de ejemplo. {bold:string}',
    text_bold: 'Tus datos reales están a salvo.',
    exit_btn: 'Salir de Demo',
  },
  // Donation
  donation: {
    title: 'Apoya el proyecto',
    tooltip_amount: 'Apoya el proyecto con {amount:number}€',
    tooltip_other: 'Apoya el proyecto con otro importe',
    btn_other: 'Otro',
  },
  // Changelog Modal
  changelog_modal: {
    title: 'Historial de Cambios',
    close_aria: 'Cerrar modal',
    btn_understand: 'Entendido',
    releases: {
      v1_24_2: {
        date: '29 de Diciembre, 2026',
        badge: 'Decir lo que no se sabe',
        changes: [
          '🧾 **El panel fiscal ya no dice «0 €» cuando no sabe cuánto pagarías.** Si vendes algo sin libro de operaciones, falta a qué precio lo compraste: ahora lo dice, en vez de asegurar que el plan no cuesta nada.',
          '📖 **Activar el libro ya no deja el activo a cero.** Lo que tenías entra como saldo inicial y luego puedes corregir la fecha y el precio.',
          '📥 **Al importar de Interactive Brokers ya no se pierden operaciones.** Si el buscador encontraba el activo con otro ticker, entraba sin su libro.',
          '💬 **Y se avisa de qué activos entran sin libro y por qué**: operaciones en otra divisa o un historial incompleto.',
          '🗓️ **Los tramos del IRPF dicen desde cuándo están en vigor** y cuándo se comprobaron, para que no parezcan caducados al cambiar de año.',
          '⚖️ **Comparativa con Indexa Capital al día**: sus tarifas de diciembre de 2026 y su mínimo real, 1.000 €.'
        ]
      },
      v1_24_1: {
        date: '29 de Diciembre, 2026',
        badge: 'Repaso a fondo de los cálculos',
        changes: [
          '💱 **Una divisa sin cambio conocido ya no cuenta como si fuera euros.** Cien coronas suecas sumaban cien euros. Ahora se pide su cambio, y si no llega, la posición sale sin valorar en vez de mal valorada. El libro tampoco lo inventa: te lo pide.',
          '🇺🇸 **Con la app en dólares o libras, lo invertido y el panel de Hacienda ya cuadran.** Lo apuntado en el libro va en euros y se mezclaba sin convertir. El panel fiscal enseña siempre euros, que es en lo que se declara.',
          '📅 **La regla antiaplicación cuenta meses de calendario.** Usaba un mes medio y podía decirte que ya podías recomprar uno o dos días antes de tiempo.',
          '📥 **Interactive Brokers: «1,200» son mil doscientas acciones.** Se leían 1,2. Y los cambios de divisa del extracto ya no entran como si fueran un activo.',
          '🏦 **Una cuenta creada a mano ya no enseña todo su saldo como beneficio.** Las que tuvieras se corrigen solas.',
          '📈 **Las acciones de EE. UU. añadidas desde el buscador vuelven a contar en el panel fiscal**, y el dividendo de las que pagan menos de un 1 % ya no sale multiplicado por cien.',
          '✍️ **El libro avisa si vendes más de lo que tienes apuntado**, y al editar un traspaso ya no aparece el tipo en blanco.',
          '☀️ **En el tema claro se ven todas las líneas de los gráficos.** Lo aportado, la mediana de la proyección y el simulador sin aportaciones se pintaban en blanco sobre blanco.',
          '📱 **En el móvil ya se ve entero el paso de columnas al importar un CSV.** La mitad de los campos quedaba fuera de la pantalla, igual que el valor total del libro y el peso objetivo.',
        ]
      },
      v1_24_0: {
        date: '29 de Diciembre, 2026',
        badge: 'Tu cartera ya no se pierde al sincronizar',
        changes: [
          '🛟 **Cuando dos versiones de tu cartera no coinciden, la que no se queda se guarda aparte.** Antes, si el móvil y el ordenador chocaban, una de las dos desaparecía con un simple aviso. Ahora las tres últimas quedan en «Sincronización», listas para descargar.',
          '👤 **Iniciar sesión en un ordenador donde habías hecho pruebas ya no sustituye la cartera de tu cuenta.** Mandaba la que se hubiera tocado más tarde, y era casi siempre la de prueba.',
          '📒 **Las operaciones del libro se juntan en vez de reemplazarse.** Una compra apuntada en el móvil podía borrarse en cuanto el ordenador guardaba otra cosa.',
          '💾 **Exportar e importar tu copia funciona sin iniciar sesión**, y los dos botones generan el mismo fichero. También se pueden restaurar las copias antiguas, incluidas las del menú, que la app rechazaba.',
          '🚪 **Al cerrar sesión no queda tu cartera en el navegador**, y si hay algo que todavía no se ha subido, te pregunta antes.',
          '🔒 **Al pasar la cartera por QR, su contenido podía acabar en las estadísticas de visitas.** Se elimina de la dirección antes de medir nada.',
        ]
      },
      v1_23_2: {
        date: '28 de Agosto, 2026',
        badge: 'Dos dispositivos a la vez dejan de pisarse',
        changes: [
          '🛡️ **Arreglada una pérdida de datos con la sesión abierta en dos sitios.** Si tenías la app abierta en el ordenador y en el móvil con la misma cuenta, la pestaña que llevaba rato abierta **no volvía a leer la nube nunca**: enseñaba lo de hace horas y, en cuanto guardaba cualquier cosa, subía ese estado viejo encima del bueno. El cambio que acababas de hacer en el otro dispositivo desaparecía, y al recargar aparecía el dato antiguo en los dos.',
          '📡 **Ahora los cambios llegan solos, sin recargar.** Tocas algo en el ordenador y el móvil se actualiza en cuanto ocurre, aunque lleve horas abierto.',
          '🔒 **Y ninguna sesión puede escribir encima de lo que no ha leído.** Cada guardado dice qué versión creía tener y se rechaza si la nube ha avanzado entretanto; entonces se recarga lo último y se te avisa, en vez de pisarlo en silencio.',
          '🕐 **De paso, el desempate deja de depender de la hora de cada aparato.** Antes se comparaban dos relojes distintos, así que un móvil adelantado un minuto ganaba llevando datos viejos. Ahora se compara un contador de versiones, que es el mismo para todos.',
        ]
      },
      v1_23_1: {
        date: '28 de Agosto, 2026',
        badge: 'El coste medio vuelve a ser el que dice tu banco',
        changes: [
          '💶 **El coste medio de un fondo traspasado ya coincide con el de tu extracto.** En la 1.23.0 la app enseñaba el valor de adquisición que arrastra el traspaso (art. 94) en la casilla del coste medio, así que decía 12,58 € donde el banco decía 13,41 €: una cifra correcta pero **que no aparece en ningún papel que tengas**, o sea imposible de comprobar. La fuente de la verdad de «cuánto me costó esto» es tu gestora, y ahora es lo que se enseña.',
          '🧾 **Lo fiscal no se pierde, solo deja de mezclarse.** El valor de adquisición heredado sigue guardado y sigue siendo lo que usa el panel de IRPF y la ficha del activo — que es lo que impide que te digan «plusvalía 0 €» justo después de traspasar. Son dos cifras que contestan a dos preguntas, y ahora cada una vive donde le toca. Cuando difieren, el resumen del traspaso te lo dice con las dos cantidades.',
          '✏️ **Y editar el precio de una entrada de traspaso vuelve a hacer algo.** Antes ese campo era decorativo: lo cambiabas, salía el aviso de «actualizado» y el coste medio se quedaba igual, sin nada que explicara por qué. Así se encontró todo esto.',
          '📉 **Arreglado el histórico: un traspaso de salida sumaba participaciones en vez de restarlas.** Cien compradas y cuarenta traspasadas fuera daban ciento cuarenta. Eso inflaba todo tu patrimonio pasado en el gráfico de evolución y metía un escalón hacia arriba en la línea de «lo que has aportado» — dinero que nunca entró. Venía de la 1.22.0.',
        ]
      },
      v1_23_0: {
        date: '28 de Agosto, 2026',
        badge: 'Tu CSV ya no cuela una salida como si fuera una compra',
        changes: [
          '⚠️ **Si tu banco exporta las órdenes sin decir cuáles son salidas, ahora te lo dice en vez de suponerlo.** Hay exports —el de «Órdenes» de MyInvestor es el que lo ha destapado— cuyas columnas son fecha, ISIN, importe, participaciones y estado, y nada más: un reembolso y una suscripción son literalmente la misma fila. La app suponía compra y se callaba, sin un aviso ni una fila descartada. Medido con un fichero real de catorce órdenes: el fondo quedaba con 1.141 participaciones donde el banco decía 1.024.',
          '➗ **Y el error salía al doble.** Una salida apuntada como compra no es que no reste: es que suma. Por cada participación que se fue, sobraban dos.',
          '✍️ **Hay un paso nuevo antes de importar, y enseña las cifras en vivo.** Ves cada orden con su fecha y su importe, marcas cuáles fueron salidas, y debajo va cambiando cómo queda cada fondo —participaciones y coste medio— para que lo compares con la pantalla de tu banco **antes** de que se escriba nada.',
          '🔄 **Y si dos de esas órdenes eran un traspaso, la app te lo propone.** Sale dinero de un fondo y entra en otro pocos días después por un importe parecido: eso tiene pinta de traspaso, así que te lo pregunta. Nunca lo da por hecho — una pareja inventada te fabricaría un diferimiento que no existe. Y solo lo propone entre fondos, porque un fondo que se reembolsa para comprar un ETF tributa aunque el origen sea un fondo.',
          '🏛️ **Confirmado el traspaso, el coste viaja como debe.** El fondo de destino hereda el valor y la fecha de adquisición del origen (art. 94 LIRPF) en vez de nacer al precio del día. Ojo a una consecuencia que se ve: la casilla de «invertido» de tu banco y la de la app dirán cifras distintas, y las dos son correctas — la de la app es la que tributará.',
          '📄 **Arreglado también en el export de «Movimientos», que sí trae el tipo:** una fila de «Traspaso salida» entraba como venta y te realizaba una plusvalía que el art. 94 difiere. Un impuesto inventado en el panel de IRPF, sin error en ninguna parte.',
        ]
      },
      v1_22_0: {
        date: '27 de Agosto, 2026',
        badge: 'Traspasa de un fondo a otro en un solo gesto',
        changes: [
          '🔄 **Un traspaso entre fondos se apunta una vez, no dos.** Antes tenías que abrir el libro del fondo de origen, apuntar una venta, abrir el del destino y apuntar la entrada — con dos cifras de participaciones que tenías que sacar tú dividiendo por dos valores liquidativos. Ahora eliges el fondo de destino, dices «todo» o cuánto, y la app escribe las dos patas enlazadas.',
          '👀 **Y se ve de qué fondo a qué fondo en todo momento.** Los dos fondos con su nombre y su icono, uno encima del otro, con el importe en la flecha. En la lista de movimientos cada pata nombra al otro fondo, así que abras el libro que abras sigue estando claro por dónde se movió el dinero.',
          '🏛️ **La lista de destinos te dice el precio fiscal antes de elegir, no después.** Los fondos van agrupados bajo «sin tributar» y los ETF y las acciones bajo «esto sería un reembolso y tributa». Nada está bloqueado: un reembolso es legítimo, solo cuesta.',
          '⚠️ **Y lo más importante, que no se ve: tu plusvalía latente ya viaja con el dinero.** En un traspaso el precio y la fecha a la que compraste pasan al fondo nuevo (art. 94 LIRPF) — eso es el diferimiento. Hasta ahora la app apuntaba la entrada al precio del día, así que la ficha del fondo de destino te decía «plusvalía 0 €, impuesto 0 €» justo después de traspasar. Un número falso, que es peor que no dar número. Ahora hereda el coste y la fecha, y con ella la ventana de recompra de doce meses ya no se reinicia.',
          '📌 **Desde el panel de Hacienda, un botón para apuntar el traspaso que ya te propone.** El plan estaba calculado desde hace meses y no se podía ejecutar sin repetirlo a mano.',
          '🌗 **Arreglado: el desplegable de compra, venta y traspaso no se veía en modo oscuro.** Texto blanco sobre blanco, medido 1,00 de contraste: las opciones estaban ahí y no se leían. Era cosa de los diecisiete desplegables de la app, no solo de ese.',
        ]
      },
      v1_21_0: {
        date: '25 de Agosto, 2026',
        badge: 'Cada activo tiene por fin su ficha',
        changes: [
          '🔍 **Toca el icono de cualquier activo y ahora te cuenta qué es.** Qué índice replica, en qué se reparte por región y por sector, y cuáles son sus diez mayores posiciones. La app ya sabía todo esto para pintar los mapas; lo que no hacía era decírtelo activo por activo.',
          '🏛️ **Y si puedes traspasarlo sin pagar a Hacienda.** Solo un fondo se traspasa con la plusvalía diferida; un ETF que replique el mismo índice, no. Ahora lo dice cada activo en su ficha, en una línea.',
          '🧮 **Cuánto te costaría venderlo hoy.** Plusvalía latente por FIFO, la factura que saldría con la escala del ahorro, y —si vas en pérdidas— cuántos días faltan para poder recomprar sin que se te difiera. Para esto hace falta el libro de operaciones del activo: si no lo tienes, te lo dice en vez de enseñarte un cero.',
          '🔗 **Con qué se pisa lo que tienes.** Qué otros fondos tuyos apuntan a las mismas empresas y cuánto dinero se duplica, mirado desde la posición que estás abriendo.',
          '💰 **Dividendos y, en las acciones, la próxima fecha de resultados.** Estos datos ya llegaban con los precios y se tiraban a la basura; ahora se guardan un día y se piden solo cuando abres una ficha, así que no cuestan ni una petición extra si no la abres. **Y dicen de dónde salen**: son de Yahoo Finance, así que si una cifra no cuadra con la de tu bróker sabes a quién mirar. Si Yahoo no cubre un activo, te lo dice por su nombre en vez de soltar un «no hay datos» que parece un fallo nuestro.',
          '🏷️ **El coste anual del activo aparece también en la vista compacta.** Estaba solo en la vista de tarjetas, así que cambiar de vista hacía desaparecer la cifra — y la compacta es justo la que se usa para comparar posiciones, que es cuando el coste importa.'
        ]
      },
      v1_20_2: {
        date: '25 de Agosto, 2026',
        badge: 'Menos ruido y nombres que se entienden',
        changes: [
          '📱 **En el móvil, el importador se salía de su propia caja.** «Arrastra tu archivo CSV aquí» aparecía por debajo del recuadro de puntos, encima de lo que venía detrás. La caja se encogía para caber en la pantalla y el texto se derramaba fuera; ahora la ventana se desplaza, que es lo que tenía que pasar. En el ordenador no se veía porque ahí cabía.',
          '🔤 **«Lo que más lo mueve hoy» ya no te habla en tickers.** Donde ponía `VWCE` ahora pone «Vanguard FTSE All-World», y donde ponía un ISIN, el nombre del fondo. Si no te sabes tus tickers de memoria, la lista pasa de ser un jeroglífico a una respuesta.',
          '🔄 **Fuera el botón de refrescar de la cabecera.** No hacía nada que no estuviera ya pasando: los precios se actualizan solos cada 30 segundos y, al volver a la pestaña, al instante. La hora de la última actualización sigue ahí al lado, y si alguna vez falla la conexión aparece un «Reintentar» justo donde sirve.'
        ]
      },
      v1_20_1: {
        date: '25 de Agosto, 2026',
        badge: 'El formulario de movimientos deja de cerrarse solo',
        changes: [
          '✍️ **Añadías un movimiento a un fondo y el formulario se cerraba solo a los pocos segundos**, borrando lo que estuvieras escribiendo. La causa era la actualización de precios: cada 30 segundos la app refrescaba las cotizaciones y, de paso, reiniciaba el formulario que tenías abierto. Ya no. **Nunca se perdió ningún movimiento guardado**: lo que se perdía era lo que aún no habías guardado.',
          '📅 **Y el calendario se comía el primer clic.** Con el selector de fecha abierto, tu primer clic en cualquier sitio —incluido «Guardar Transacción»— solo servía para cerrar el calendario, así que había que pulsar dos veces. Ahora un clic hace las dos cosas.',
          '📜 **El libro de operaciones se abre desde cualquier activo.** En la vista de tarjetas solo aparecía si ese activo ya tenía el modo libro activado… y el interruptor para activarlo está dentro del propio libro. Toca el icono del activo y se abre siempre.',
          '⌨️ **Escape cierra el libro**, como el resto de ventanas de la app. Y salir del importador de CSV con Escape ya no descarta los cambios que tuvieras a medias en «Gestionar activos», que es lo que hacía hasta ahora sin avisar.',
          '📊 **En el importador ya puedes dejar una columna sin asignar.** Elegías «No disponible» y el desplegable volvía solo a la sugerencia anterior, una y otra vez.'
        ]
      },
      v1_20_0: {
        date: '21 de Agosto, 2026',
        badge: 'Las cifras de arriba se abren por cartera',
        changes: [
          '📂 **Toca «Rentabilidad» en la barra de arriba y se abre.** Cuánto llevas ganado en la cartera principal, en tus acciones y en la conservadora, con lo que has aportado a cada una. Las tres cifras **suman exactamente** la de arriba: es un desglose de tu rentabilidad, no tres números puestos debajo.',
          '📉 **Y «Cambio hoy» te dice qué lo está moviendo.** Además del cambio del día en cada cartera, las tres posiciones que más pesan hoy en esa cifra — ordenadas por lo que mueven de verdad, así que una caída de 300 € va antes que una subida de 20.',
          '📱 **En el móvil, lo que se abre se ve.** El desglose acababa por debajo del borde de la pantalla y la lista de posiciones quedaba fuera, sin nada que te dijera que estaba ahí. Ahora la página se asoma solo lo justo para que quepa, y en pantalla grande no se mueve nada.',
          '🙈 **Y en tema claro había una línea invisible.** La minigráfica de «Invertido» estaba pintada de blanco sobre el fondo blanco de su propia tarjeta. Ninguna de las tres comprobaciones automáticas de contraste podía verla, porque el color no estaba en el sitio donde miran.'
        ]
      },
      v1_19_1: {
        date: '19 de Agosto, 2026',
        badge: 'Tus cambios llegan al móvil, y los iconos aciertan',
        changes: [
          '☁️ **Si habías iniciado sesión, los cambios de tu cartera no estaban subiendo a la nube.** Cambiabas los pesos en el ordenador y en el móvil seguías viendo la cartera de antes, aunque los dos estuvieran en la misma cuenta. **No se perdió nada**: todo seguía guardado en el navegador donde hiciste el cambio, y en cuanto abras la app ahí, se sube solo.',
          '🔍 **La causa: un activo sin índice reconocido —una acción suelta, un fondo poco común— tumbaba el guardado entero.** No fallaba «esa parte»: el servidor rechazaba la cartera completa por un solo campo vacío. Ahora esos campos se limpian antes de enviar.',
          '🔔 **Y un guardado que falla ya se ve.** Hasta ahora solo quedaba constancia en la consola del navegador, que es como no dejar ninguna: por eso esto pudo estar semanas pasando sin que nada lo dijera.',
          '🏷️ **Los iconos de tus activos ya dicen lo que son.** Un indexado global llevaba escudo de «defensivo» por una razón tonta: los proveedores acortan los nombres —«Dev Wld», «EmergMkts», «Ultr Shrt»— y ninguna regla los reconocía, así que el fondo caía en la última red. Ahora se mira **el índice que replica**, que la app ya sabía y no usaba, y el escudo se queda solo para los fondos de defensa.',
          '🌐 **Y adiós a las banderitas.** Windows no las dibuja: las pinta como dos letras estrechas. En su lugar hay globos —mundo, América, Europa, Asia—, que se ven igual en cualquier aparato y dicen lo mismo.'
        ]
      },
      v1_19_0: {
        date: '19 de Agosto, 2026',
        badge: 'La columna de herramientas, rehecha',
        changes: [
          '🧰 **Las herramientas ya te dicen algo sin abrirlas.** Antes eran cinco fichas iguales y tres de ellas no decían ni una cifra hasta que las desplegabas. Ahora el rebalanceo enseña tu aportación, el panel de Hacienda lo que te costaría mover, y el solapamiento cuánto de tu cartera acaba en la misma empresa.',
          '🗂️ **Y están separadas en dos grupos, «tu cartera» y «simular», porque no hablan de lo mismo.** Los tres primeros salen de tus datos. La proyección y el simulador de crisis salen de los deslizadores que tú mueves, así que enseñan **sus supuestos** —«7 % · 20 años», «caída −40 %»— y no un número con pinta de dato. Una mediana a veinte años en una cabecera es una promesa disfrazada de cifra.',
          '📌 **Se abre una herramienta a la vez, y con eso la columna te acompaña.** Al dejar de crecer sin límite se queda fija mientras haces scroll por los gráficos, que es lo que hacía falta para poder mirar una cosa y otra sin perder el sitio.',
          '✏️ **Iconos dibujados en vez de emoji.** Un emoji lo pinta la fuente de cada sistema operativo, así que cambiaba de estilo según el aparato; ahora los cinco son del mismo trazo y toman el color del tema.',
          '🧹 Por debajo: el armazón de esos cinco paneles estaba escrito cinco veces (**513 líneas** repetidas) y ahora vive en un solo sitio. De paso salieron tres cosas que no se veían: el panel de Hacienda enseñaba una cifra de dinero **sin difuminar** en modo privado, el tutorial podía señalar una cabecera cerrada, y las pruebas de contraste solo miraban uno de los cinco paneles.'
        ]
      },
      v1_18_0: {
        date: '18 de Agosto, 2026',
        badge: 'Cuánto de tu cartera es la misma empresa',
        changes: [
          '🧩 **Panel nuevo: cuánto de tu dinero acaba en la misma empresa.** Suma lo que llevas dentro de cada fondo y lo que tienes en acciones sueltas, y te lo dice empresa por empresa sobre tu patrimonio total: «al menos un 7,3 % en Apple: 6.000 € en directo y 2.470 € más dentro de tu MSCI World». Está en la columna de herramientas, junto al plan de traspaso.',
          '🔍 **Hasta ahora solo se comparaban los fondos entre ellos, y tus acciones se quedaban literalmente «sin analizar».** El caso más claro era la propia cartera de ejemplo de la app: un MSCI World y, aparte, Apple, Microsoft, Amazon y Alphabet, que son cuatro de sus mayores posiciones. No salía ni un aviso.',
          '🏦 **Y la cartera conservadora tampoco podía dar ninguno**, porque faltaba la regla que dice que la deuda pública de la zona euro ya va dentro de un agregado global. Ahora está, y también las dos que faltaban del IBEX 35 contra el World y el All-World.',
          '⚖️ **Todas las cifras son un mínimo, y el panel lo dice sin letra pequeña.** De cada índice se ven sus mayores posiciones, nunca la cola, así que tu exposición real solo puede ser mayor que la que sale. Debajo te enseña qué parte de cada índice está mirando —de un 21 % del MSCI Europe a un 78 % del IBEX— y qué se queda fuera: la pequeña capitalización y la renta fija, donde un top diez no dice nada, y el efectivo.',
          '🔤 **Las clases de acción de una empresa cuentan como una.** Tu Alphabet es tu Alphabet, llegue por la clase A o por la C; y un Apple comprado en Fráncfort se reconoce por su ISIN. Los códigos se verificaron uno a uno contra la fuente, porque un código mal puesto no deja un hueco: le atribuye tu dinero a otra empresa.',
          '🧪 **38 casos nuevos**, incluida la cartera de ejemplo entera, y la lista de empresas se comprueba sola: si una posición apunta a una empresa que no existe en el registro, la suite se pone roja.'
        ]
      },
      v1_17_3: {
        date: '16 de Agosto, 2026',
        badge: 'El tutorial ya señala a donde dice',
        changes: [
          '🧭 **El tutorial apuntaba a sitios equivocados, y en cuatro de sus seis paradas.** Cuando llegaba a explicar los mapas señalaba a una esquina vacía, porque los mapas están plegados y él no los abría; en el móvil el sitio correcto quedaba fuera de la pantalla; el paso que enseña a importar el CSV buscaba un botón antes de que el panel se abriera; y si estabas viendo la cartera de ejemplo, el último paso señalaba a un botón que en la demo ni existe. Ahora cada parada prepara su destino —abre el panel, cambia de pestaña, despliega lo que haga falta— y espera a que esté ahí antes de señalarlo.',
          '📖 **Y de paso los paneles se abren solos al explicarlos.** Antes el tutorial resaltaba la cabecera cerrada de «Cuánto comprar este mes» mientras el texto hablaba del contenido que no se veía.',
          '🧪 **Un caso nuevo lo vigila.** Recorre el tutorial entero en escritorio y en móvil y comprueba que cada parada señala a algo que existe y se ve, porque este fallo no rompía nada: el globo se dibujaba, el texto se leía y solo estaba mirando al sitio equivocado.'
        ]
      },
      v1_17_2: {
        date: '16 de Agosto, 2026',
        badge: 'Los botones de rango que no hacían nada',
        changes: [
          '📉 **En «Evolución del Patrimonio» había botones de rango que no podían hacer nada, y no lo decían.** Si llevas poco tiempo, pedir «1A» o «YTD» enseña exactamente lo mismo que «Todo», porque no hay más historial que enseñar: pulsabas y el gráfico no se movía. Con tres meses de datos eran tres de los cinco botones. Ahora solo aparecen los rangos que de verdad cambian algo, y van saliendo solos según crece tu historial.',
          '🗓️ **Y cuando todavía no hay ningún rango que comparar, el selector no se enseña**, en vez de dejar una fila de botones muertos. En su lugar queda la frase que explica desde qué día se está dibujando.'
        ]
      },
      v1_17_1: {
        date: '16 de Agosto, 2026',
        badge: 'Lo que el modo claro se dejó detrás',
        changes: [
          '🙈 **En modo claro faltaban tres cifras.** Debajo del capital global, el desglose por bloque —lo que tienes en la cartera principal, en acciones y en la conservadora— estaba escrito en blanco sobre fondo blanco. No es que se leyera mal: no se veía en absoluto. Lo mismo le pasaba al símbolo del euro en las tarjetas de efectivo.',
          '📱 **Y en el móvil, en «Qué tienes de verdad», los botones de región y sector estaban demasiado estrechos**, así que «Por región» se partía en dos líneas y el botón crecía a lo alto; el enlace a la lección del panel, al lado, se salía por la derecha. Ahora los dos botones ocupan el ancho de la tarjeta en una sola línea y el enlace cabe.',
          '🧪 **Lo importante es por qué no saltó ninguna alarma.** Las comprobaciones de contraste que entraron en la versión anterior se saltaban, sin querer, todas las cifras de dinero de la aplicación, y además solo miraban las hojas de estilo y no los colores escritos directamente en la página. Con los dos huecos cerrados, el fallo que había que encontrar aparece — comprobado volviéndolo a poner a propósito.'
        ]
      },
      v1_17_0: {
        date: '15 de Agosto, 2026',
        badge: 'Modo claro, y el contraste que faltaba',
        changes: [
          '☀️ **Ya hay modo claro.** El botón está en la barra, junto al idioma. La aplicación sigue siendo oscura de salida —es como está pensada—, pero si prefieres el claro se queda elegido para siempre, también al volver otro día. El tema se decide antes de que la página se pinte, así que no hay ese destello blanco o negro del primer instante.',
          '🔍 **Y el motivo de fondo: el texto no tenía contraste suficiente.** Había 212 sitios por debajo del mínimo que recomienda la norma de accesibilidad, 105 de ellos muy por debajo. La escala de grises tenía dos peldaños y ningún intermedio, así que cada pantalla se inventaba el suyo hacia abajo. Ahora son cuatro, y hasta el más tenue supera el mínimo.',
          '🎨 **El logo se ha redibujado como vector.** El anterior era una imagen con un contorno oscuro y una sombra pegados a los píxeles: sobre fondo negro no se veían, sobre blanco eran un borrón. Ahora es nítido a cualquier tamaño, cambia de tono con el tema, y los iconos de la aplicación pesan un tercio.',
          '📱 **En el móvil había tres cosas rotas que en el ordenador no existen.** El botón de menú era blanco sobre un fondo blanco —y es la única forma de abrir la navegación en una pantalla pequeña—, la barra de pestañas del panel llevaba un fondo negro fijo, y dos tarjetas arrastraban una sombra que sobre fondo claro era una mancha.',
          '📚 **Las lecciones de los cursos también.** Los avisos y los resúmenes se veían como cajas en modo oscuro y desaparecían en claro, los deslizadores para cambiar valores se quedaban sin su carril, y las barras de los gráficos didácticos podían llegar a no distinguirse del fondo.',
          '🧪 **Y una red para que esto no se deshaga.** Dos comprobaciones nuevas revisan el contraste de toda la aplicación en los dos temas —una lee el código y otra abre un navegador de verdad y recorre las 103 páginas— y una tercera entra en la comprobación automática de cada cambio.'
        ]
      },
      v1_16_0: {
        date: '13 de Agosto, 2026',
        badge: 'Cada panel te dice dónde se explica',
        changes: [
          '📚 **Siete paneles del dashboard enlazan a la lección que los explica.** El coste del timing, la deriva, los dos mapas, el rebalanceo por aportación, el fiscal y el simulador de crisis. No es un menú de cursos: cada enlace lleva a la lección concreta de lo que estás mirando, con su título, y se abre en otra pestaña para no perder lo que tengas a medias. Hasta ahora el dashboard no tenía ni una salida al contenido del sitio, y la única ayuda eran los textos que aparecen al pasar el ratón —que en el móvil no aparecen nunca.',
          '🎯 **Diecinueve botones de las lecciones llevaban a la portada en vez de a la app.** Decían «Ver mi desviación actual», «Ver mi FIFO real», «Calcular mi traspaso»: prometen *tu* cartera, y tu cartera solo existe en la calculadora. Los dos que prometen la cartera de ejemplo se quedan en la portada, que es donde está ese botón.',
          '🧮 **Las dos calculadoras de fiscalidad ya están en el índice de herramientas.** Acumulación contra distribución, y cuándo puedes recomprar tras vender con pérdidas. Existían desde los cursos y no había forma de llegar a ellas si no era desde una lección.',
          '🖼️ **Compartir un curso o una lección ya enseña su propia tarjeta.** Antes salía el titular de la portada, así que las treinta y cuatro lecciones se compartían como si fueran la página de inicio.',
          '🩹 **Y dos arreglos que no se ven:** una dirección que no existe ya no se declara a sí misma como página buena de cara a los buscadores, y la versión inglesa del índice de herramientas anunciaba una dirección que no existía.'
        ]
      },
      v1_15_0: {
        date: '10 de Agosto, 2026',
        badge: 'Que se vea, y que funcione en el móvil',
        changes: [
          '📱 **El histórico ya cabe en la pantalla del móvil.** Los botones de rango se salían: la página entera se movía de lado y «Todo» —que es el rango por defecto— quedaba fuera, o sea que el único botón al que no llegabas era el del rango que estabas viendo. Y de paso son el doble de grandes para el dedo.',
          '🔎 **Y se puede leer.** Nueve sitios de la app escribían rótulos de nueve píxeles: el total dentro del donut, el ISIN y el TER de cada tarjeta, los pies de los ejes. En el móvil ahora tienen un tamaño mínimo.',
          '🏷️ **El mapa de desviación dice el nombre del fondo y no su ISIN.** `IE00B4L5Y983` no informa de nada. Y no es un simple cambio de texto: dos fondos de la misma gestora comparten los primeros dieciocho caracteres, así que el rótulo se acorta por donde no estorba hasta que quepa sin dejar de distinguirlos.',
          '📷 **El traspaso por QR entre dispositivos ya existe de verdad.** Escanear el código llevaba a una página que no estaba hecha, así que nunca importó nada; además el código intentaba llevarse el historial entero y no cabía, y sólo funcionaba si habías iniciado sesión. Ahora abre tu cartera en el otro dispositivo, sin cuenta y sin servidores, enseñando antes qué va a traer y pidiendo confirmación.',
          '🩹 **Y el modal del libro de operaciones ya no deja la página bloqueada al cerrarlo**, que era lo que hacía si lo abrías desde una tarjeta.'
        ]
      },
      v1_14_0: {
        date: '10 de Agosto, 2026',
        badge: 'Tu CSV trae más de lo que parecía',
        changes: [
          '📖 **Si tu CSV lleva fechas, tu cartera entra con su libro de operaciones.** Las fechas y el precio de cada compra estaban en el fichero y se tiraban al importar. Ahora se guardan, y con ellas se enciende el cálculo fiscal FIFO —que necesita operaciones para funcionar— y el histórico real de tu patrimonio. Si el fichero está incompleto (una venta sin sus compras detrás) se queda como estaba: mejor una foto correcta que un libro inventado.',
          '📈 **El histórico deja de ser siempre un mes.** La ventana ya no es una constante: llega hasta donde llegan tus operaciones, con el límite de lo que el propio activo tenga publicado. Los fondos indexados suelen tener cerca de un año de valor liquidativo diario.',
          '🟢 **La línea del patrimonio se pinta verde por encima de lo que aportaste y roja por debajo**, por tramos, así que se ve *cuándo* estuviste en pérdidas y no solo si lo estás hoy.',
          '🔢 **Un CSV hecho a mano ya no entra con coste cero.** El mapeo automático dejaba cinco campos sin asignar cuando el fichero traía columnas parecidas —precio de compra y valor de mercado, fecha de la operación y fecha del informe—, y sin coste el activo aparecía como si hubiera sido gratis, con un beneficio inventado del 100 %.',
          '🩹 **Y tres arreglos que no se ven pero se notan:** una venta podía sumar títulos en vez de restarlos según cómo se detectara el fichero; las dos cifras del panel de timing incluían días estimados; y restaurar un respaldo vacío borraba la cartera.'
        ]
      },
      v1_13_0: {
        date: '9 de Agosto, 2026',
        badge: 'Gráficos que contestan preguntas',
        changes: [
          '⏳ **Nuevo gráfico: cuánto tiempo llevas fuera de banda.** El mapa de desviación te dice dónde estás hoy; este te dice cómo llegaste, día a día, y si los rebalanceos que hiciste sirvieron de algo. Ninguna otra herramienta de cartera lo enseña, porque ninguna está pensada para rebalancear.',
          '📊 **Los dos donuts de activos son ahora barras, con la marca de tu objetivo.** Un anillo con seis porciones no lo lee nadie: se leía de la leyenda, y la leyenda truncaba dos fondos de la misma gestora al mismo texto. Las barras caben enteras, se ordenan por peso y enseñan lo que un donut no puede: a qué distancia estás de donde querías estar.',
          '🔮 **La proyección deja de prometer una cifra exacta.** Antes decía «dentro de 20 años tendrás 702.854,19 €», que significaba «si aciertas el 7 % los 240 meses seguidos». Ahora dibuja un abanico de escenarios, y la volatilidad es un control tuyo y no una constante escondida.',
          '💰 **El histórico sabe separar tu dinero del que puso el mercado.** Un modo nuevo apila lo aportado y lo ganado, que es la pregunta que ningún gráfico de patrimonio contesta: ¿esto sube, o es que he metido más?',
          '🎨 **Un solo sistema de color en todo el tablero, y un tablero más despejado.** Un tono por cosa —el verde ya no significa seis cosas a la vez—, tipografía y cifras unificadas en todos los lienzos, y la pestaña de gráficos con jerarquía: el histórico manda, tres paneles comparten fila y los dos mapas del detalle se abren cuando los pides.'
        ]
      },
      v1_12_1: {
        date: '6 de Agosto, 2026',
        badge: 'La app ya funciona sin conexión',
        changes: [
          '📴 **El dashboard arranca sin conexión.** Tus datos ya vivían en tu navegador, pero la app no sabía usarlos sin red: te enseñaba la página de «sin conexión» teniendo la cartera entera en tu propio dispositivo. Ahora entra igual, con la última cotización que tuviera guardada. Hace falta haberla abierto al menos una vez con conexión.',
          '📲 **Instalarla como aplicación vuelve a funcionar.** El service worker no llegaba a registrarse —ni instalación, ni modo sin conexión, ni actualizaciones— y llevaba así desde el principio sin dar un solo error. Y cuando ahora hay versión nueva te avisa y recargas tú: nunca en mitad de una importación de CSV.',
          '⚡ **La primera visita descarga 2,5 MB en vez de 15,7.** Se estaban precargando también las tarjetas de vista previa que solo miran Twitter y LinkedIn.',
          '🗺️ **El mapa de desviación se explica mejor cuando aún no has fijado objetivos:** ya no dice que el color sea «la distancia a tu objetivo» cuando no hay ninguno, y ningún activo aparece señalado como si le faltara algo que nadie esperaba de él.'
        ]
      },
      v1_12_0: {
        date: '3 de Agosto, 2026',
        badge: 'Rebalanceo sin pasar por Hacienda',
        changes: [
          '🧾 **Rebalanceo por traspaso, con coste fiscal cero:** entre fondos de inversión, mover dinero no tributa en España (diferimiento del art. 94 LIRPF). La app ya no te hace corregir una desviación a base de aportaciones durante meses cuando puedes corregirla hoy, exacta y sin pagar un euro. Empareja primero fondo con fondo para aprovechar todo el margen gratuito que tu cartera permita.',
          '💸 **Y cuando sí toca pagar, te dice cuánto:** para ETF y acciones, que están fuera del régimen de traspaso, calcula la plusvalía real por FIFO desde tu libro de transacciones y el impuesto por los tramos de la base del ahorro. Después compara las dos vías: lo que te cuesta arreglarlo hoy frente a los meses que tardarías aportando.',
          '⚠️ **Aviso de la regla antiaplicación:** si vendes en pérdidas y has comprado lo mismo dentro de la ventana (dos meses en ETF y acciones, un año en fondos), esa pérdida no compensa ganancias hasta que vendas definitivamente lo recomprado. No se pierde, se difiere, y la app te dice cuántos días faltan.',
          '🗺️ **Mapa de desviación:** tu cartera en rectángulos, el tamaño según lo que pesa de verdad y el color según lo lejos que está de su objetivo. Coloreado por desviación y no por el cambio del día, a propósito.',
          '🔍 **"Qué tienes de verdad":** la exposición que hay dentro de tus fondos, por región y por sector, y el aviso cuando dos posiciones apuntan a las mismas empresas —el clásico World más S&P 500—. Calculado a nivel de índice, con los pesos tomados de las fichas oficiales y avisando cuando alguno es una estimación.',
          '🏷️ **Cada activo tiene ahora tipo de instrumento y índice replicado.** La app los deduce y puedes corregirlos desde Gestionar Cartera; de ahí depende que el cálculo fiscal sea el correcto.'
        ]
      },
      v1_11_0: {
        date: '2 de Agosto, 2026',
        badge: 'Rentabilidad honesta y divisas corregidas',
        changes: [
          '📈 **El gráfico ahora responde tres preguntas distintas:** patrimonio (€), rentabilidad (%) y ganancia sobre lo aportado (€). Vender baja tu patrimonio, como debe ser, pero ya no toca la rentabilidad: antes una venta se pintaba como un desplome de la cartera.',
          '🏷️ **Cuando cambias las participaciones a mano, la app te pregunta qué ha pasado:** ¿vendiste, compraste, corregías el dato o fue un traspaso? Con esa respuesta el historial deja de reescribirse solo y cada movimiento de dinero queda separado de lo que realmente movió el mercado.',
          '📊 **Nueva tarjeta "el coste de tu timing":** compara lo que rindieron tus activos con lo que rindió tu dinero y te dice en una frase cuánto te ha costado (o cuánto has ganado) el momento en que hiciste las aportaciones.',
          '💱 **Corregido un error de conversión de divisa:** las posiciones en dólares aparecían un 7 % por debajo de su valor y las de libras un 17 % por encima, con el beneficio desviado hasta un 32 %. Los activos en euros nunca se vieron afectados. Esto también hace que el reparto de las aportaciones sea correcto en carteras multi-divisa.',
          '🔍 **Los tramos reconstruidos se marcan en discontinuo:** el gráfico distingue lo que la app ha medido de lo que ha estimado a partir del precio del activo, en lugar de presentarlo todo como si fuera lo mismo.'
        ]
      },
      v1_10_0: {
        date: '1 de Agosto, 2026',
        badge: 'Nuevas herramientas, comparativas y guías',
        changes: [
          '🧰 **Dos herramientas públicas nuevas:** el Simulador de Crisis (¿qué pasaría con tu cartera en un crash como 2000, 2008 o 2020 y cuánto tardarías en recuperarte?) y la Calculadora de Precio Medio de compra con ventas, dividendos y comisiones.',
          '⚖️ **Dos comparativas nuevas:** CoreBalance vs JustETF y CoreBalance vs Ghostfolio, con tablas honestas por dimensiones.',
          '📥 **Cuatro guías de importación CSV:** paso a paso para DEGIRO, MyInvestor, Trading 212 e Interactive Brokers, verificadas contra el importador real de la app.',
          '🧭 **Nuevo posicionamiento "Gestiona y rebalancea":** la landing ahora cuenta todo lo que hace la app — libro de transacciones con precio medio, cuentas remuneradas con interés diario y multi-divisa — con nuevas tarjetas, filas comparativas y preguntas frecuentes.',
          '🛠️ **Mejoras en las herramientas existentes:** la pregunta de tiempo del Checklist ahora cuenta en el veredicto (regla de calendario anual) y la Calculadora TER permite editar el TER del fondo activo y añade preguntas frecuentes.'
        ]
      },
      v1_9_0: {
        date: '18 de Junio, 2026',
        badge: 'SEO Técnico y Blog Completo',
        changes: [
          '✍️ **Paridad Blog ES/EN Completa:** Traducidos los 5 artículos que faltaban para lograr cobertura total de 19/19 posts en ambos idiomas (rebalanceo sin impuestos, traspasos fiscales, IWDA vs VWCE, MyInvestor y DEGIRO).',
          '🗺️ **Sitemap con Hreflang:** Sitemap refactorizado con etiquetas `hreflang` ES/EN/x-default por par de posts, `lastmod` real usando la fecha de actualización de cada artículo y `changefreq` corregidos (monthly para posts, weekly para listados).',
          '🔍 **Breadcrumb en Herramientas:** Navegación de migas (Inicio › Blog › Herramienta) con schema JSON-LD `BreadcrumbList` añadida en la Calculadora TER y el Checklist de Rebalanceo para enriquecer los resultados de búsqueda.',
          '📡 **SEO para IA (llms.txt y robots.txt):** Actualización completa de `llms.txt` con los 24 slugs de blog, herramientas y comparativas, y limpieza de `robots.txt` con referencia cruzada.'
        ]
      },
      v1_8_1: {
        date: '16 de Junio, 2026',
        badge: 'Blog y SEO dinámico',
        changes: [
          '✍️ **Blog de Inversión:** Acceso directo y elegante al blog desde la cabecera de la landing page con etiquetas SEO optimizadas.',
          '🌐 **i18n Dinámico:** Unificación de rutas del blog eliminando los prefijos `/en`. Ahora el contenido cambia instantáneamente según el idioma seleccionado sin recargar rutas duplicadas.',
          '🔄 **Estabilidad del Idioma:** Corregido el error de carga al cambiar de idioma dentro de un artículo, garantizando una transición fluida y persistente.',
          '🗺️ **Sitemap Dinámico:** Generación automática de `sitemap.xml` optimizada para motores de búsqueda con todas las rutas del blog bajo una estructura única.',
          '🛠️ **Build Optimizado:** Silenciados avisos de depreciación de Svelte 5 en el procesado de Markdown para un log de desarrollo más limpio.'
        ]
      },
      v1_8_0: {
        date: '11 de Junio, 2026',
        badge: 'Modo Ledger y Seguridad',
        changes: [
          '📜 **Libro de Transacciones (Ledger):** Nuevo componente `LedgerModal` para registrar compras, ventas, dividendos y traspasos por activo de forma detallada.',
          '🧠 **Motor de Rebalanceo:** Lógica mejorada de asignación de activos y tienda de estado reactivo para un cálculo de aportaciones preciso.',
          '⚙️ **Importación CSV Flexible:** Nuevas utilidades de análisis sintáctico para importar carteras de múltiples brókers y mapear columnas de forma personalizada.',
          '🔒 **Seguridad y Backend:** Integración de Firebase Storage, limitación de tasa con Upstash Redis para APIs críticas y envío de correos de soporte vía Resend.',
          '🎨 **Navegación e Interfaz:** Implementación de redirección de sesiones y diseño del dashboard integrado de forma limpia con la landing page.',
          '⚙️ **Ajustes PWA:** Configuración optimizada de Service Worker para solventar advertencias y mejorar el funcionamiento offline.'
        ]
      },
      v1_7_0: {
        date: '3 de Junio, 2026',
        badge: 'Internacionalización',
        changes: [
          '🌐 **Internacionalización (i18n):** Implementación de soporte multi-idioma nativo (Español/Inglés) en toda la plataforma utilizando `typesafe-i18n`.',
          '🌍 **Selector de Idioma:** Nuevo componente en la cabecera para alternar instantáneamente entre idiomas con persistencia de preferencia.',
          '📄 **Rutas Legales Traducidas:** Localización completa de los términos de servicio, política de privacidad y cookies.',
          '🏠 **Landing Page Global:** La página de bienvenida ahora detecta automáticamente el idioma del navegador y ofrece contenido traducido.',
          '🛠️ **Infraestructura Tipada:** Migración a un sistema de traducción con seguridad de tipos para evitar errores de claves inexistentes o parámetros faltantes.'
        ]
      },
      v1_6_1: {
        date: '2 de Junio, 2026',
        badge: 'Refinamiento y UX',
        changes: [
          '🏦 **Lógica de Cuentas Remuneradas:** Los activos con interés manual ahora integran sus ganancias diarias en el capital total y cambio global, eliminando distorsiones en el beneficio histórico.',
          '📅 **Nuevo Date Picker Personalizado:** Reemplazo del selector nativo por uno de tres niveles (Día/Mes/Año) optimizado para móviles y navegación persistente.',
          '✨ **Refinamiento de UI:** Mejorada la visibilidad del selector de moneda en modo oscuro y ocultación inteligente del TER en activos donde no aplica.',
          '🔒 **Privacidad Legal:** Actualización de las páginas de Términos y Privacidad para usar el canal oficial de soporte en lugar de emails en texto plano.',
          '🛠️ **Correcciones Técnicas:** Resuelto el warning de PWA en build, eliminados errores de TypeScript en el motor de rebalanceo y corregidos avisos de accesibilidad (A11y).'
        ]
      },
      v1_6_0: {
        date: '24 de Mayo, 2026',
        badge: 'Nueva Landing Page',
        changes: [
          '🌐 **Nueva Landing Page:** Presentación profesional de CoreBalance con secciones de características, funcionamiento y comparativa.',
          '📱 **Diseño Responsive Premium:** Experiencia optimizada para móviles con navegación fluida y efectos visuales de alta fidelidad.',
          '🎨 **Identidad Visual:** Implementación de un sistema de diseño coherente basado en azul corporativo y glassmorphism.',
          '🏠 **Puerta de Enlace (Gatekeeper):** Sistema inteligente que muestra la landing a nuevos usuarios y el dashboard a los recurrentes.',
          '📧 **Nuevos Canales:** Añadido enlace directo de contacto y reporte de errores vía email en el pie de página.',
          '📚 **Sección Educativa y FAQ:** Nueva sección sobre los fundamentos del rebalanceo con marcado Schema (JSON-LD) para mejorar el SEO y resolver dudas comunes.',
          '✨ **Modo Demo Interactivo:** Botón "Probar Demo" para explorar la potencia del dashboard con una cartera pre-configurada (80/10/10 + acciones) sin necesidad de registro.'
        ]
      },
      v1_5_0: {
        date: '22 de Mayo, 2026',
        badge: 'Cuentas Remuneradas y CSV',
        changes: [
          '🏦 **Cuentas Remuneradas:** Ahora puedes añadir activos "Cash" (efectivo) en la Cartera Conservadora con interés TIN configurable para simular cuentas de ahorro.',
          '📄 **Rediseño de Importación CSV:** Nuevo sistema de importación universal con mapeo manual obligatorio, eliminando la detección automática para garantizar fiabilidad total.',
          '🛠️ **Resolución Manual de Tickers:** En caso de que Yahoo Finance no encuentre un activo, puedes editar manualmente el ticker en la previsualización.',
          '⚡ **Resiliencia API:** Actualización de `yahoo-finance2` a v3.14.1 y supresión de logs de validación para evitar errores por cambios en el esquema de Yahoo.',
          '✍️ **Personalización de Activos:** Ahora es posible editar el nombre de cualquier activo para identificar mejor tus cuentas o brókers.',
          '📉 **Heurística de Decimales:** Mejora en el parseo de números del CSV detectando automáticamente separadores (punto vs coma) de forma inteligente.'
        ]
      },
      v1_4_0: {
        date: '21 de Mayo, 2026',
        badge: 'Interactividad y Análisis',
        changes: [
          '📜 **Sistema de Ledger (Libro de Operaciones):** Nuevo motor profesional para registrar compras, ventas, dividendos y traspasos con cálculo automático de precio medio y participaciones.',
          '🔢 **Precisión Decimal y Redondeo Robusto:** Soporte completo para pesos objetivos con decimales (ej. 7.5%) en sliders y entradas numéricas con compensación proporcional y redondeo robusto.',
          '📈 **Visualizador Comparativo de Pesos:** Nuevo panel "Convergencia de Pesos" con barras comparativas antes/después y desviaciones dinámicas en el módulo de rebalanceo.',
          '📊 **Proyecciones con Base Personalizada:** Selector dinámico de simulación con pildoras interactivas para alternar entre "Cartera Real" y "Capital Personalizado".',
          '📉 **Crisis Simulator Educativo e Histórico:** Reemplazo de presets genéricos por 3 grandes crisis históricas reales (DotCom, Lehman, COVID) con tarjetas educativas de impacto DCA.',
          '🔒 **Candados y Avisos de Bloqueo:** Corrección de warnings ante bloqueos absolutos de compensación utilizando toasts nativos de tipo error.',
          '🎓 **Tutorial Renovado y Persistente:** Mejoras en los pasos del tour de bienvenida y nuevo botón en el pie de página para repetirlo en cualquier momento.',
          '🚫 **Bloqueo de Scroll en Modales:** Implementado sistema de scroll-lock para que al abrir un modal el fondo de la web quede estático.',
          '📊 **Gráfica de Historia Simplificada:** Por defecto ahora solo se muestra la línea de "Total", manteniendo la personalización del usuario entre sesiones.',
          '🐛 **Corrección de Sliders Dinámicos y A11y:** Resuelto el bug del simulador de crisis donde el capital inicial aumentaba al infinito al deslizar, y eliminadas advertencias del compilador.'
        ]
      },
      v1_3_0: {
        date: '21 de Mayo, 2026',
        badge: 'Autonomía y Privacidad',
        changes: [
          '💾 **Exportación local segura en formato JSON:** Descarga de la configuración completa de tu cartera en un archivo `.json` de forma offline y sin necesidad de registrarse.',
          '🕶️ **Privacidad Visual Total (Modo Pantalla Segura):** Ocultación instantánea bajo asteriscos (`****`) de los ejes del gráfico histórico y valores detallados de tooltips.',
          '⚙️ **Configuración Unificada:** Reestructuración de ajustes de cartera y app con selector de divisa base (EUR/USD/GBP) en caliente y menú superior de alta fidelidad.'
        ]
      },
      v1_2_0: {
        date: '19 de Mayo, 2026',
        badge: 'Motor de Sliders',
        changes: [
          '🧠 **Sliders Autocompensados 100%:** Algoritmo dinámico que autoajusta el resto de pesos proporcionalmente en tiempo real para clavar el 100% de la cartera principal.',
          '🔒 **Candados de Peso Objetivo (`Lock`):** Posibilidad de fijar el peso objetivo de activos específicos para que se mantengan inalterados mientras reajustas libremente el resto de la cartera.',
          '♻️ **Compensación de Activos Trasladados/Borrados:** Al eliminar o mover un activo a otra cartera, el peso restante se auto-reparte inteligentemente entre los activos libres del Core.'
        ]
      },
      v1_1_0: {
        date: '14 de Mayo, 2026',
        badge: 'Estabilidad',
        changes: [
          '☁️ **Sincronización en la Nube:** Copias de seguridad automáticas y sincronización segura multi-dispositivo (silenciosa y ágil para nuevos usuarios).',
          '🔍 **Buscador de Activos con Yahoo Finance:** Resolución y búsqueda instantánea de ISINs, tickers y nombres de activos reales en caliente.',
          '📉 **Simulador de Crisis Históricos:** Integración visual interactiva para ver cómo afectaron drawdowns célebres (DotCom, 2008 Lehman, COVID) a tu cartera actual.',
          '🚀 **Onboarding Tour Guiado:** Tutorial interactivo paso a paso para guiar a los nuevos usuarios en la configuración inicial y rebalanceo.'
        ]
      },
      v1_0_0: {
        date: '12 de Mayo, 2026',
        badge: 'Lanzamiento Inicial',
        changes: [
          '📦 **Arquitectura Local-First:** Almacenamiento rápido en almacenamiento local (LocalDB) del navegador respetando al 100% la privacidad por defecto.',
          '⚖️ **Motor de Rebalanceo:** Cálculo exacto de aportaciones óptimas y compras necesarias para restaurar la cartera a tus pesos ideales.',
          '📊 **Gráficos en Tiempo Real:** Visualización interactiva mediante Chart.js de la evolución histórica y el reparto actual de activos.'
        ]
      }
    }
  },
  // Header dropdown & settings
  header: {
    title_config: 'Configuración de la App',
    user_settings: 'Configuración',
    base_currency: 'Moneda Base',
    language: 'Idioma',
    export_json: 'Exportar JSON (Offline)',
    logout: 'Cerrar sesión',
    delete_account: 'Eliminar mi cuenta',
    delete_account_confirm: '¿ESTÁS SEGURO? Esta acción es irreversible y borrará todos tus activos e historial definitivamente.',
    login_google: 'Iniciar sesión con Google',
    loading: 'Cargando...',
    default_user: 'Inversor',
    welcome: '¡Bienvenido de nuevo!',
    session_closed: 'Sesión cerrada correctamente',
    portfolio_config: 'Configuración de Cartera',
    sync_devices: 'Sincronizar Dispositivos',
    logout_unsynced_confirm: 'Tus últimos cambios no se han podido subir a la nube. Si cierras sesión ahora, se perderán. ¿Cerrar sesión de todos modos?',
    show_values: 'Mostrar valores',
    hide_values: 'Ocultar valores',
    theme_to_light: 'Cambiar a tema claro',
    theme_to_dark: 'Cambiar a tema oscuro',
  },
} satisfies BaseTranslation;

export default es;
