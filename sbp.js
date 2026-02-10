// =============================================================================
// СБП (Система быстрых платежей) — Виджет универсальной ссылки для оплаты
// Версия: 3.170.1-1
// =============================================================================

// =============================================================================
// 1. SENTRY — Инициализация мониторинга ошибок
// =============================================================================

var SENTRY_INTEGRATION_NAME = "WebWorker";

/**
 * Интеграция Sentry для Web Worker — перехватывает debugId сообщения из воркеров
 */
var webWorkerIntegration = ({ worker: workerOrWorkers }) => ({
  name: SENTRY_INTEGRATION_NAME,
  setupOnce: () => {
    var workers = Array.isArray(workerOrWorkers) ? workerOrWorkers : [workerOrWorkers];
    workers.forEach((w) => addWorkerMessageListener(w));
  },
  addWorker: (w) => addWorkerMessageListener(w),
});

/**
 * Подписывается на message-события воркера для получения Sentry debugId
 */
function addWorkerMessageListener(worker) {
  worker.addEventListener("message", (event) => {
    if (isSentryDebugMessage(event.data)) {
      event.stopImmediatePropagation();
      ie && I.log("Sentry debugId web worker message received", event.data);
      ue._sentryDebugIds = {
        ...event.data._sentryDebugIds,
        ...ue._sentryDebugIds,
      };
    }
  });
}

/**
 * Отправляет debugId из воркера через postMessage
 */
function postSentryDebugIds({ self: context }) {
  context.postMessage({
    _sentryMessage: true,
    _sentryDebugIds: context._sentryDebugIds ?? void 0,
  });
}

/**
 * Проверяет, является ли сообщение Sentry debug-сообщением
 */
function isSentryDebugMessage(data) {
  return (
    qt(data) &&
    data._sentryMessage === true &&
    "_sentryDebugIds" in data &&
    (qt(data._sentryDebugIds) || data._sentryDebugIds === void 0)
  );
}

// --- Конфигурация Sentry ---

var SBP_VERSION = "'sbp_3.170.1-1'";
var SENTRY_PROJECT_NAME = "qr";
var SENTRY_DSN_PROD = "https://87bda16ddbba452a836b3b11e2281c12@mon.nspk.ru/12";
var SENTRY_DSN_DEV = "https://d82d533317ad4b25aee2a04e7ea5d100@glitch-test.nspk.ru/1";

/** Проверка — запущено ли на localhost */
var isLocalhost = () => location.hostname === "localhost";

/** Проверка — запущено ли на тестовом виджете */
var isTestWidget = () => location.hostname === "testwidget.nspk.ru";

/** Получить имя окружения: dev / test / prod */
var getEnvironment = () => (isLocalhost() ? "dev" : isTestWidget() ? "test" : "prod");

/** Получить версию релиза для Sentry */
var getRelease = () => (isLocalhost() ? "dev" : isTestWidget() ? "test" : SBP_VERSION);

/** Массив для хранения событий Sentry (для отладки) */
window.sentryEvents = [];

/**
 * Инициализация Sentry — настройка DSN, окружения и трассировки
 */
function initSentry() {
  window.Sentry = A_;
  var dsn = isLocalhost() ? SENTRY_DSN_DEV : SENTRY_DSN_PROD;
  var environment = `${SENTRY_PROJECT_NAME} - ${getEnvironment()}`;
  var release = getRelease();

  Wf({
    dsn: dsn,
    release: release,
    environment: environment,
    tracesSampleRate: 1,
  });
}

/**
 * Отправить пользовательское событие в Sentry (уровень warning)
 * @param {string} eventName — имя события
 * @param {object} [eventData] — дополнительные данные
 */
function captureEvent(eventName, eventData) {
  window.sentryEvents?.push(eventName);
  Hr(eventName, {
    level: "warning",
    fingerprint: ["event", eventName],
    contexts: eventData ? { event_data: eventData } : void 0,
  });
}

/**
 * Отправить исключение в Sentry
 */
function captureException(error, extras) {
  Le(error, extras);
}

/** Обёртка для startSpan из Sentry SDK */
var startSpan = Xt;

// =============================================================================
// 2. ЯНДЕКС.МЕТРИКА — Аналитика
// =============================================================================

var yN = pe(me());
var _N = pe(LA());

var YANDEX_METRIKA_COUNTER_ID = "86422051";

/**
 * Отправить цель (reachGoal) в Яндекс.Метрику
 * @param {string} goalName — имя цели
 * @param {object} [params] — параметры цели
 */
var reachGoal = (goalName, params) => {
  typeof ym == "function" && ym(YANDEX_METRIKA_COUNTER_ID, "reachGoal", goalName, params);
};

/**
 * Отправить параметры визита в Яндекс.Метрику
 * @param {object} params — параметры
 */
var sendMetrikaParams = (params) => {
  typeof ym == "function" && ym(YANDEX_METRIKA_COUNTER_ID, "params", params);
};

// =============================================================================
// 3. УТИЛИТЫ
// =============================================================================

/**
 * Объединяет CSS-классы, отбрасывая falsy-значения
 * @param {...string} classNames — список классов
 * @returns {string|undefined}
 */
function joinClassNames(...classNames) {
  var filtered = classNames.filter((name) => name);
  return filtered.length === 0 ? void 0 : filtered.join(" ");
}

// =============================================================================
// 4. ОПРЕДЕЛЕНИЕ УСТРОЙСТВА И БРАУЗЕРА
// =============================================================================

var Pu = pe(me());

/**
 * Класс для определения типа устройства (мобильное, iOS, Android)
 */
var BrowserDetector = class {
  constructor(browser) {
    this.browser = browser;
  }

  /** Мобильное устройство (iOS или Android) */
  isMobile() {
    return this.isIOS() || this.isAndroid();
  }

  /** Android-устройство */
  isAndroid() {
    return /android/i.test(this.browser.userAgent);
  }

  /** iOS-устройство (iPhone, iPad, iPod или Mac с тачскрином) */
  isIOS() {
    return (
      /iPhone|iPad|iPod/i.test(this.browser.userAgent) ||
      (this.browser.userAgent.includes("Mac") && this.isTouchDevice())
    );
  }

  /** Устройство поддерживает тач-ввод */
  isTouchDevice() {
    return typeof window > "u"
      ? false
      : "ontouchstart" in window ||
          "ontouchend" in document ||
          navigator.maxTouchPoints > 0 ||
          navigator.maxTouchPoints > 0;
  }
};

// =============================================================================
// 5. УПРАВЛЕНИЕ ТЕМОЙ (светлая / тёмная)
// =============================================================================

/**
 * Установить значение meta-тега theme-color
 * @param {string} color — цвет
 */
var setThemeColor = (color) => {
  getThemeColorMeta()?.setAttribute("content", color);
};

/** Получить meta-тег theme-color */
function getThemeColorMeta() {
  return document.querySelector("meta[name=theme-color]");
}

/**
 * Класс для управления цветовой схемой (светлая/тёмная)
 * Автоматически реагирует на prefers-color-scheme
 */
var ColorScheme = class {
  constructor() {
    var paramScheme = this.getColorSchemeParam();
    if (paramScheme === "light") {
      this.dark = false;
    } else if (paramScheme === "dark") {
      this.dark = true;
    } else {
      this.dark = this.getPrefersDark();
      this.addPrefersListener();
    }
  }

  isDark() {
    return this.dark;
  }

  /** Установить callback на изменение темы */
  setChangeEffect(callback) {
    this.changeEffect = callback;
    callback(this.isDark());
  }

  /** Подписаться на изменение системной темы */
  addPrefersListener() {
    var mql = this.getPrefersDarkMql();
    if (!mql) return;

    var handler = () => {
      this.dark = this.getPrefersDark();
      this.changeEffect?.(this.dark);
    };

    try {
      mql.addEventListener("change", handler);
    } catch {
      mql.addListener(handler);
    }
  }

  /** Получить параметр color-scheme из URL */
  getColorSchemeParam() {
    return new URL(location.href).searchParams.get("color-scheme");
  }

  /** Предпочитает ли система тёмную тему */
  getPrefersDark() {
    return this.getPrefersDarkMql()?.matches ?? false;
  }

  /** MediaQueryList для prefers-color-scheme: dark */
  getPrefersDarkMql() {
    return window.matchMedia
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : void 0;
  }
};

/** Глобальный экземпляр ColorScheme */
var colorSchemeInstance = new ColorScheme();

// =============================================================================
// 6. FETCH С ТАЙМАУТОМ
// =============================================================================

/**
 * Выполняет fetch-запрос с опциональным таймаутом
 * @param {string} url — адрес запроса
 * @param {RequestInit} options — параметры fetch
 * @param {number} [timeoutMs] — таймаут в миллисекундах
 * @returns {Promise<Response>}
 */
var fetchWithTimeout = (url, options, timeoutMs) => {
  var timerId;
  if (timeoutMs) {
    var abortController = new AbortController();
    options.signal = abortController.signal;
    timerId = setTimeout(() => {
      abortController.abort(`Request time limit exceeded (${timeoutMs}ms)`);
    }, timeoutMs);
  }
  return fetch(url, options).finally(() => {
    clearTimeout(timerId);
  });
};

// =============================================================================
// 7. КОНТЕКСТ ОКРУЖЕНИЯ (мобильный / embedded / desktop)
// =============================================================================

var browserDetector = new BrowserDetector(navigator);

/** Проверка — находится ли виджет во фрейме */
var isInIframe = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return false;
  }
})();

/**
 * Определяет target для ссылки (для работы внутри iframe)
 * @param {string} url — URL ссылки
 * @returns {string|undefined} — "_top" или значение из wg_link_target
 */
var getLinkTarget = (url) => {
  if (!url || !isInIframe) return;
  var target = new URL(location.href).searchParams.get("wg_link_target");
  return target || "_top";
};

/** Мобильное ли устройство */
var isMobile = () => browserDetector.isMobile();

/** Флаг: режим localhost для разработки */
var IS_LOCALHOST_DEV = false;

/** React-контекст окружения */
var EnvContext = Pu.default.createContext({
  isDark: false,
  isMobile: false,
  isEmbedded: false,
  isDesktop: false,
});

/**
 * Провайдер контекста окружения
 * Определяет: мобильный/десктоп, embedded, тёмная тема
 */
var EnvProvider = ({ children, dark, embedded }) => {
  var mobile = isMobile();
  var isEmbedded = !!embedded;
  var isDark = !!dark;
  var isDesktop = !mobile && !isEmbedded;

  var value = Pu.default.useMemo(
    () => ({
      isDark: isDark,
      isMobile: mobile,
      isEmbedded: isEmbedded,
      isDesktop: isDesktop,
    }),
    [dark, mobile, isEmbedded, isDesktop]
  );

  return Pu.default.createElement(EnvContext.Provider, { value: value }, children);
};

/**
 * Хук: получить контекст окружения
 * @returns {{ isDark: boolean, isMobile: boolean, isEmbedded: boolean, isDesktop: boolean }}
 */
var useEnv = () => {
  var ctx = Pu.default.useContext(EnvContext);
  if (!ctx) throw "EnvContext must be provided";
  return ctx;
};

// =============================================================================
// 8. УСЛОВНЫЙ РЕНДЕР ПО ТИПУ УСТРОЙСТВА
// =============================================================================

var eS = pe(me());

/** Рендерит children только на десктопе (не мобильный, не embedded) */
var DesktopOnly = ({ children }) => {
  var { isMobile: mobile, isEmbedded: embedded } = useEnv();
  return mobile || embedded ? null : eS.default.createElement(eS.default.Fragment, null, children);
};

var tS = pe(me());

/** Рендерит children только на мобильном или в embedded-режиме */
var MobileOnly = ({ children }) => {
  var { isMobile: mobile, isEmbedded: embedded } = useEnv();
  return mobile || embedded
    ? tS.default.createElement(tS.default.Fragment, null, children)
    : null;
};

// =============================================================================
// 9. ПАРСИНГ УНИВЕРСАЛЬНОЙ ССЫЛКИ
// =============================================================================

/**
 * Разбирает универсальную ссылку оплаты в компоненты
 * @param {string} rawUrl — полный URL ссылки
 * @param {string} [originOverride] — переопределение origin
 * @returns {{ qrcId: string, href: string, host: string, search: string }}
 */
var parseUniversalLink = (rawUrl, originOverride) => {
  var parsedUrl = new URL(rawUrl);
  var qrcId = parsedUrl.pathname.split("/").pop() ?? "";
  var resultUrl = new URL(originOverride ?? parsedUrl.origin);

  resultUrl.pathname = qrcId;

  // Копируем все параметры кроме wg_* (виджетных)
  parsedUrl.searchParams.forEach((value, key) => {
    if (!key.startsWith("wg_")) {
      resultUrl.searchParams.set(key, value);
    }
  });

  resultUrl.hash = parsedUrl.hash;

  return {
    qrcId: qrcId,
    href: resultUrl.href,
    host: resultUrl.host,
    search: resultUrl.search,
  };
};

/**
 * Получить базовый URL текущей страницы (без файла и параметров)
 * @param {string} [url] — URL (по умолчанию document.URL)
 * @returns {string}
 */
var getPageBaseUrl = (url = document.URL) => {
  var parsed = new URL(url);
  var pathParts = parsed.pathname.split("/");
  pathParts.pop();
  parsed.pathname = [...pathParts].join("/");
  if (!parsed.pathname.endsWith("/")) {
    parsed.pathname = `${parsed.pathname}/`;
  }
  parsed.search = "";
  parsed.hash = "";
  return parsed.href;
};

// =============================================================================
// 10. КОНФИГУРАЦИЯ API URL
// =============================================================================

var iS = pe(me());
var rS = pe(me());

/**
 * Определяет базовый URL API для payment-link
 * В зависимости от окружения (localhost, test, prod)
 */
var getPaymentLinkApiUrl = () => {
  if (location.search.includes("new_base_url=1")) {
    return "https://upc.cbrpay.ru/v1/payment-link";
  }
  if (IS_LOCALHOST_DEV) {
    return "http://localhost:8081/api/v1/payment-link";
  }
  if (location.hostname.includes("192.168.")) {
    return `${location.protocol}//${location.hostname}:8081/api/v1/payment-link`;
  }
  if (
    location.hostname.includes("unix.nspk.ru") ||
    location.hostname.includes(".local") ||
    location.hostname.includes("testwidget.nspk.ru")
  ) {
    return `${location.protocol}//${location.host}/api/v1/payment-link`;
  }
  return "https://widget.cbrpay.ru/v1/payment-link";
};

/**
 * URL API для получения списка участников (банков)
 * @param {string} operationType — тип операции (SBP, DR)
 * @param {string} memberType — тип участника
 * @returns {string}
 */
var getMembersApiUrl = (operationType, memberType) => {
  var path = `${memberType.toLowerCase()}/members/${operationType}`;
  if (IS_LOCALHOST_DEV) {
    return `http://localhost:8081/api/v2/${path}`;
  }
  if (
    location.hostname.includes("unix.nspk.ru") ||
    location.hostname.includes("testwidget.nspk.ru")
  ) {
    return `${location.protocol}//${location.host}/api/v2/${path}`;
  }
  return `https://widget.cbrpay.ru/v2/${path}`;
};

/**
 * Базовый URL для QR-кодов
 * @param {boolean} [isEmbedded] — embedded-режим
 * @returns {string}
 */
var getQrBaseUrl = (isEmbedded) => {
  if (IS_LOCALHOST_DEV) return `${location.origin}/qr/`;
  if (isDevHost() && !isEmbedded) return `${location.origin}/qr/`;
  return "https://qr.nspk.ru/";
};

/**
 * Проверка — является ли хост dev-окружением
 */
var isDevHost = (hostname = location.hostname) =>
  hostname.includes("localhost") ||
  hostname.includes("192.168.") ||
  hostname.includes("unix.nspk.ru") ||
  hostname.includes(".local") ||
  hostname.includes("testwidget.nspk.ru");

// =============================================================================
// 11. КОНТЕКСТ УНИВЕРСАЛЬНОЙ ССЫЛКИ
// =============================================================================

/** React-контекст универсальной ссылки */
var UniversalLinkContext = rS.default.createContext({
  membersUrl: "",
  testMembersUrl: "",
  link: {},
  operationType: "",
  selectedApp: null,
  setSelectedApp: () => {},
});

var UniversalLinkProvider = UniversalLinkContext.Provider;

/** Хук: получить полный контекст универсальной ссылки */
var useUniversalLink = () => {
  var ctx = rS.default.useContext(UniversalLinkContext);
  if (!ctx) throw "UniversalLinkContext must be provided";
  return ctx;
};

/** Хук: получить данные ссылки (qrcId, href, host, search) */
var useLink = () => useUniversalLink().link;

/** Хук: получить тип операции (qr, c2g, b2b, c2c) */
var useOperationType = () => useUniversalLink().operationType;

/** Хук: выбранное приложение банка [state, setState] */
var useSelectedApp = () => {
  var ctx = useUniversalLink();
  return [ctx.selectedApp, ctx.setSelectedApp];
};

/** Хук: URL JSON-файла со списком банков-участников */
var useMembersUrl = () => useUniversalLink().membersUrl;

/** Хук: URL JSON-файла с тестовыми банками */
var useTestMembersUrl = () => useUniversalLink().testMembersUrl;

/**
 * Хук: URL API v2 для получения банков-участников
 * @param {string} memberType — "SBP" или "DR"
 */
var useMembersApiUrl = (memberType) => {
  var ctx = useUniversalLink();
  return getMembersApiUrl(ctx.operationType, memberType);
};

/**
 * Компонент-провайдер контекста универсальной ссылки
 */
var UniversalLinkProviderComponent = ({
  payloadOrigin,
  payload,
  children,
  sbpMembersURLPath,
  operationType,
  testMembersURLPath,
}) => {
  var [selectedApp, setSelectedApp] = iS.default.useState(null);
  var link = parseUniversalLink(payload, payloadOrigin);
  var membersUrl = new URL(sbpMembersURLPath, getPageBaseUrl()).href;
  var testMembersUrl = testMembersURLPath
    ? new URL(testMembersURLPath, getPageBaseUrl()).href
    : void 0;

  return iS.default.createElement(
    UniversalLinkProvider,
    {
      value: {
        operationType: operationType,
        link: link,
        membersUrl: membersUrl,
        selectedApp: selectedApp,
        setSelectedApp: setSelectedApp,
        testMembersUrl: testMembersUrl,
      },
    },
    children
  );
};

// =============================================================================
// 12. ЛОГОТИП СБП (SVG-компонент)
// =============================================================================

var n9 = pe(me());
var XF = pe(me());
var vt = pe(me());

/**
 * SVG-логотип Системы быстрых платежей (СБП)
 * @param {{ className?: string, fill?: string, logoOnly?: boolean }} props
 */
var SbpLogo = ({ className, fill, logoOnly }) =>
  logoOnly
    ? // --- Компактный логотип (только иконка) ---
      vt.default.createElement(
        "svg",
        {
          viewBox: "0 0 213 214",
          fill: "none",
          xmlns: "http://www.w3.org/2000/svg",
          className: className,
        },
        vt.default.createElement("path", {
          d: "M20 46.4132L45.9107 92.5705L45.912 120.713L20.0427 166.78L20 46.4132Z",
          fill: fill || "#5454AE",
        }),
        vt.default.createElement("path", {
          d: "M119.457 75.7725L143.726 60.9432L193.388 60.9059L119.457 106.061V75.7725Z",
          fill: fill || "#DD1059",
        }),
        vt.default.createElement("path", {
          d: "M119.323 46.1469L119.458 107.246L93.4949 91.3482V0.00024799L119.323 46.1469Z",
          fill: fill || "#F9AD1C",
        }),
        vt.default.createElement("path", {
          d: "M193.387 60.9053L143.726 60.9427L119.323 46.1467L93.4953 1.08933e-06L193.387 60.9053Z",
          fill: fill || "#F36228",
        }),
        vt.default.createElement("path", {
          d: "M119.457 167.039V137.39L93.4984 121.793L93.5024 213.221L119.457 167.039Z",
          fill: fill || "#58C034",
        }),
        vt.default.createElement("path", {
          d: "M143.665 152.345L45.9107 92.5708L20 46.4134L193.288 152.288L143.665 152.345Z",
          fill: fill || "#3E88D0",
        }),
        vt.default.createElement("path", {
          d: "M93.5018 213.22L119.456 167.039L143.666 152.346L193.288 152.288L93.5018 213.22Z",
          fill: fill || "#27843B",
        }),
        vt.default.createElement("path", {
          d: "M20.0429 166.78L93.7002 121.794L68.9309 106.647L45.9109 120.712L20.0429 166.78Z",
          fill: fill || "#8D3CA2",
        })
      )
    : // --- Полный логотип (иконка + текст "СБП") ---
      vt.default.createElement(
        "svg",
        {
          viewBox: "0 0 400 200",
          fill: "none",
          className: className,
        },
        vt.default.createElement("path", {
          fill: "#2A273F",
          fillRule: "evenodd",
          d: "M355.3 53.1v49.7h-17.5V68H321v34.8h-17.5V53.1h51.8ZM295 80.7c0 14.5-12 24-28.3 24-16.7 0-29-10-29-33 0-19.6 12.6-35.8 31.1-36 8.2 0 25.6-.5 25.6-.5l-7.8 14.5h-15.8c-8 0-15.3 6-16.3 14.3 4.3-4 10-6.3 16.8-6.3 14.8 0 23.7 9 23.7 23Zm-18 0c0-6.5-4.2-10.3-10.2-10.3-6.2 0-10.4 4-10.4 10.4 0 6.1 4.2 10.6 10.4 10.6 6.5 0 10.2-4.8 10.2-10.7ZM223.6 87.7s-4.2 2.4-10.5 2.9c-7.3.2-13.8-4.3-13.8-12.3 0-7.8 5.7-12.3 13.6-12.3 4.8 0 11.2 3.3 11.2 3.3l7-12.6c-4.4-3.3-10.3-5.1-17.1-5.1-17.3 0-30.7 11-30.7 26.6 0 15.7 12.6 26.5 30.7 26.2 5-.2 12-2 16.3-4.6l-6.7-12Z",
          clipRule: "evenodd",
        }),
        vt.default.createElement("path", {
          fill: "#605CA4",
          fillRule: "evenodd",
          d: "m0 43.4 24.2 43.2v26.3L0 155.9V43.5Z",
          clipRule: "evenodd",
        }),
        vt.default.createElement("path", {
          fill: "#DA2157",
          fillRule: "evenodd",
          d: "M93 70.8 115.9 57h46.5L93 99V70.9Z",
          clipRule: "evenodd",
        }),
        vt.default.createElement("path", {
          fill: "#FAB828",
          fillRule: "evenodd",
          d: "M93 43.2v57.1L69 85.4V0l24 43.2Z",
          clipRule: "evenodd",
        }),
        vt.default.createElement("path", {
          fill: "#EE7332",
          fillRule: "evenodd",
          d: "M162.3 56.9h-46.5L93 43.1 69 0l93.4 56.9Z",
          clipRule: "evenodd",
        }),
        vt.default.createElement("path", {
          fill: "#66B438",
          fillRule: "evenodd",
          d: "M93 156.2v-27.8L69 113.8v85.6L93 156.2Z",
          clipRule: "evenodd",
        }),
        vt.default.createElement("path", {
          fill: "#208ACA",
          fillRule: "evenodd",
          d: "m115.8 142.5-91.5-56L0 43.5l162.3 99h-46.5Z",
          clipRule: "evenodd",
        }),
        vt.default.createElement("path", {
          fill: "#1B823E",
          fillRule: "evenodd",
          d: "m68.9 199.4 24.3-43.2 22.6-13.7h46.5l-93.4 56.9Z",
          clipRule: "evenodd",
        }),
        vt.default.createElement("path", {
          fill: "#9A4F98",
          fillRule: "evenodd",
          d: "m0 156 69.2-42.1-23.3-14.2-21.6 13.2-24.3 43Z",
          clipRule: "evenodd",
        }),
        // Текст «Система быстрых платежей» внизу логотипа
        vt.default.createElement("path", {
          fill: "#2A273F",
          fillRule: "evenodd",
          d: "M200.6 136.6a5 5 0 0 1-2 1.5 7.8 7.8 0 0 1-5.5 0 6.1 6.1 0 0 1-3.6-3.3c-.3-.8-.5-1.7-.5-2.7 0-1 .2-1.8.5-2.6a6.3 6.3 0 0 1 5.9-4c1 0 2 .1 2.8.4a5 5 0 0 1 2.2 1.2l-1 1.8c-.6-.5-1.2-.8-1.8-1-.6-.2-1.2-.3-1.9-.3a4.3 4.3 0 0 0-3 1.2l-1 1.4c-.2.6-.3 1.2-.3 1.9s.1 1.3.3 1.8l1 1.5a5 5 0 0 0 6.8-.4l1.1 1.6ZM203.5 138.4v-12.6h2.2v9.4l7.2-9.4h2.2v12.6h-2.2V129l-7.2 9.4h-2.2ZM230.2 136.6a5 5 0 0 1-2.1 1.5 7.8 7.8 0 0 1-5.5 0 6.1 6.1 0 0 1-3.6-3.3 7.2 7.2 0 0 1 1.4-7.4 6.4 6.4 0 0 1 4.6-2c1 0 1.9.2 2.8.5a5 5 0 0 1 2.1 1.2l-1 1.8c-.5-.5-1.1-.8-1.7-1-.6-.2-1.3-.3-2-.3a4.3 4.3 0 0 0-3 1.2l-1 1.4c-.1.6-.3 1.2-.3 1.9s.2 1.3.4 1.8l1 1.5c.4.4.9.7 1.4.9a5 5 0 0 0 3.9-.2 5 5 0 0 0 1.5-1.2l1 1.7ZM231.1 125.8h11.7v2.2H238v10.4h-2.3V128h-4.7v-2.2ZM255.4 137a6 6 0 0 1-2.2 1.3 8.6 8.6 0 0 1-5.5 0 5.9 5.9 0 0 1-3.6-3.4c-.2-1-.4-1.8-.4-2.8 0-1 .2-1.8.5-2.6a6 6 0 0 1 3.3-3.5 7.2 7.2 0 0 1 5.2-.1 5.7 5.7 0 0 1 3.1 3c.3.7.5 1.5.5 2.4 0 .5 0 1-.2 1.5h-9.8c0 1.2.5 2.1 1.3 2.8.9.6 1.9 1 3.2 1 .8 0 1.6-.2 2.2-.4a5 5 0 0 0 1.7-1l.7 1.8Zm-5.2-9.4a4 4 0 0 0-2.8 1c-.7.6-1.1 1.4-1.3 2.4h7.8c0-1.1-.4-2-1-2.5-.7-.6-1.6-1-2.7-1ZM259.1 125.8h2l5 6.2 4.5-6.2h2v12.6h-2.2v-9.2L266 135l-4.6-5.8v9.2H259v-12.6ZM276.8 126.6a8.5 8.5 0 0 1 4.2-1.1c1.8 0 3 .4 3.8 1.3.7.9 1 2.1 1 3.8v7.6h-2v-1.6a5 5 0 0 1-1.6 1.2c-.6.4-1.5.6-2.5.6a4 4 0 0 1-2.8-1c-.8-.7-1.1-1.7-1.1-2.9 0-.6.1-1.2.4-1.7.2-.5.5-.9 1-1.2.4-.3.9-.6 1.5-.8l1.9-.2 1.6.1c.6.2 1.1.4 1.5.7v-1.6l-.5-1.3a2 2 0 0 0-.8-.8l-1.5-.2c-.8 0-1.5 0-2 .2l-1.5.7-.6-1.8Zm3.7 9.8c.8 0 1.5-.2 2-.5l1.2-1.1v-1.6a4.8 4.8 0 0 0-3.8-.7c-.3 0-.6.2-.9.4l-.6.6-.2 1c0 .5.2 1 .6 1.3.4.4 1 .6 1.7.6ZM306.9 120.3c-.4.5-.8.9-1.3 1l-1.5.6-1.7.3c-.6 0-1.3.3-2 .6a4 4 0 0 0-1.4 1 6 6 0 0 0-1 1.6l-.5 1.7-.3 1.8c.3-.5.6-.9 1-1.2a5.7 5.7 0 0 1 2.5-1.5c.5-.2 1-.2 1.6-.2.9 0 1.7.1 2.4.4a5.1 5.1 0 0 1 3 3.3 7.6 7.6 0 0 1 0 5 6.3 6.3 0 0 1-6 4c-1 0-2-.2-2.8-.6a6 6 0 0 1-2.1-1.5 7 7 0 0 1-1.4-2.5c-.3-1-.4-2-.4-3.2l.1-3c.1-1 .4-2 .7-2.9.4-1 .8-1.8 1.4-2.5.6-.8 1.5-1.4 2.5-1.8l2-.6a279.6 279.6 0 0 0 2.9-.7c.4-.1.8-.4 1-.8l1.3 1.7Zm-9.5 11c0 .8 0 1.5.3 2.2l.8 1.6a4 4 0 0 0 3.1 1.5 4.1 4.1 0 0 0 3-1.3c.4-.3.7-.8.9-1.3.2-.5.3-1 .3-1.7 0-1.2-.4-2.2-1-3-.8-.8-1.8-1.2-3-1.2a4.6 4.6 0 0 0-4 2l-.4 1.2ZM311.3 125.8h2.2v3.8h2.1c1 0 1.8 0 2.4.3a4 4 0 0 1 1.5 1c.4.4.7.8.8 1.4a5.6 5.6 0 0 1 0 3.2c-.2.6-.5 1-.9 1.5-.4.4-1 .7-1.6 1-.6.2-1.5.4-2.4.4h-4v-12.6Zm2.2 5.9v4.6h1.7c1 0 1.8-.2 2.3-.6.5-.4.7-1 .7-1.7 0-.8-.2-1.4-.7-1.8-.5-.3-1.2-.5-2.3-.5h-1.7Zm9.4-6h2.3v12.7h-2.3v-12.6ZM340 136.6a5 5 0 0 1-2.2 1.5c-.8.4-1.8.6-2.7.6-1 0-2-.2-2.8-.5a6 6 0 0 1-3.5-3.4c-.3-.8-.5-1.7-.5-2.7 0-1 .2-1.8.5-2.6a6.3 6.3 0 0 1 6-4c1 0 1.9.1 2.7.4a5 5 0 0 1 2.2 1.2l-1 1.8c-.6-.5-1.2-.8-1.8-1-.6-.2-1.2-.3-1.9-.3a4.3 4.3 0 0 0-3 1.2l-1 1.4c-.2.6-.3 1.2-.3 1.9s.1 1.3.4 1.8a4.2 4.2 0 0 0 2.4 2.3 5 5 0 0 0 5.4-1.3l1 1.7ZM341.2 125.8h11.3v2.2H348v10.4h-2.2V128h-4.6v-2.2ZM355 125.8h2.3v1.4c.4-.5 1-.9 1.7-1.2a6 6 0 0 1 2.5-.5c.9 0 1.7.1 2.4.5a5.3 5.3 0 0 1 3 3.3 8 8 0 0 1 0 5.3 6.3 6.3 0 0 1-3.4 3.6c-.8.3-1.7.5-2.7.5-.7 0-1.3 0-2-.2-.6-.2-1.1-.4-1.5-.7v6.2H355v-18.2Zm5.9 1.8c-.8 0-1.5.1-2.1.5-.6.3-1.2.7-1.5 1.2v6.3a5.4 5.4 0 0 0 3.3 1c.7 0 1.3-.1 1.8-.4a4 4 0 0 0 2.2-2.4 5.6 5.6 0 0 0 0-3.6c-.1-.5-.4-1-.7-1.4-.4-.4-.8-.7-1.3-.9-.5-.2-1-.3-1.7-.3ZM370.4 125.8h2.3v3.8h2.1c1 0 1.8 0 2.5.3.6.3 1.1.6 1.5 1 .4.4.7.8.8 1.4a5.5 5.5 0 0 1 0 3.2c-.2.6-.5 1-.9 1.5-.4.4-1 .7-1.6 1-.7.2-1.5.4-2.5.4h-4.2v-12.6Zm2.3 5.9v4.6h1.7c1.1 0 1.9-.2 2.4-.6.4-.4.7-1 .7-1.7 0-.8-.3-1.4-.8-1.8-.4-.3-1.2-.5-2.3-.5h-1.7Zm9.6-6h2.3v12.7h-2.3v-12.6ZM395.2 131.9l4.8 6.5h-2.8l-3.7-5.1-3.8 5h-2.6l4.8-6.3-4.5-6.2h2.8l3.4 4.7 3.5-4.7h2.6l-4.5 6ZM199 154h-6.8v10.5h-2.3v-12.6h11.4v12.6H199V154ZM213.8 154h-4.4l-.1 2.2c-.2 1.8-.4 3.2-.7 4.3a8 8 0 0 1-1 2.5c-.5.6-1 1-1.5 1.2l-1.8.3-.2-2.2c.2 0 .5 0 .8-.2.3-.1.6-.4 1-.9a16.8 16.8 0 0 0 1.3-5.5l.1-3.8h8.7v12.4h-2.2v-10.2ZM220.2 152.7a8.5 8.5 0 0 1 4.2-1.1c1.8 0 3 .4 3.8 1.3.7.9 1 2.1 1 3.8v7.6h-2v-1.6a5 5 0 0 1-1.6 1.2c-.6.4-1.5.6-2.5.6a4 4 0 0 1-2.8-1c-.8-.7-1.1-1.7-1.1-2.9 0-.6.1-1.2.3-1.7.3-.5.6-.9 1-1.2l1.6-.8 1.9-.2 1.6.1c.6.2 1.1.4 1.5.7v-1.6c-.1-.5-.3-1-.5-1.2a2 2 0 0 0-.8-.8c-.4-.2-1-.3-1.5-.3-.8 0-1.5 0-2 .2l-1.5.7-.6-1.8Zm3.7 9.8c.8 0 1.5-.2 2-.5l1.2-1.1v-1.6a4.8 4.8 0 0 0-3.8-.7c-.3 0-.6.2-.9.4l-.6.6-.2 1c0 .5.2 1 .6 1.3.4.4 1 .6 1.7.6ZM231.4 151.9h11.4v2.2h-4.6v10.4H236V154h-4.6V152ZM255.4 162.8c-.6.6-1.3 1-2.2 1.3a8.4 8.4 0 0 1-5.2 0c-.9-.4-1.6-.8-2.2-1.4-.5-.6-1-1.2-1.3-2a7.3 7.3 0 0 1 0-5.2 5.9 5.9 0 0 1 3.2-3.4 7 7 0 0 1 5-.1 5.5 5.5 0 0 1 3.1 3c.3.6.5 1.4.5 2.2 0 .6 0 1-.2 1.5h-9.6c.1 1.2.6 2 1.4 2.7.8.7 1.8 1 3 1 .8 0 1.5-.1 2.2-.4a5 5 0 0 0 1.6-.9l.7 1.7Zm-5-9.2a4 4 0 0 0-2.8 1c-.7.6-1 1.4-1.2 2.3h7.6c0-1-.4-1.8-1-2.4-.7-.6-1.5-.9-2.6-.9ZM257.5 151.9h2.8l4.3 6-4.6 6.6h-2.8l4.9-6.5-4.6-6.1Zm7.7 0h2.2v12.6h-2.2v-12.6Zm5.3 6 5 6.6h-2.8L268 158l4.4-6.1h2.7l-4.6 6ZM287.8 162.8c-.6.6-1.3 1-2.2 1.3a8.4 8.4 0 0 1-5.3 0c-.8-.4-1.5-.8-2-1.4-.6-.6-1.1-1.2-1.4-2a7.3 7.3 0 0 1 0-5.2 5.8 5.8 0 0 1 3.2-3.4 7 7 0 0 1 5-.1 5.5 5.5 0 0 1 3.1 3c.3.6.5 1.4.5 2.2 0 .6 0 1-.2 1.5H279c.1 1.2.6 2 1.4 2.7.7.7 1.8 1 3 1 .8 0 1.5-.1 2.2-.4a5 5 0 0 0 1.6-.9l.7 1.7Zm-5-9.2a4 4 0 0 0-2.8 1c-.7.6-1 1.4-1.2 2.3h7.6c0-1-.4-1.8-1-2.4-.7-.6-1.6-.9-2.6-.9ZM291.5 164.5v-12.7h2.3v9.4l7.4-9.4h2.3v12.7h-2.3V155l-7.4 9.5h-2.3Zm4-19.2c0 1.5.8 2.2 2.2 2.2 1.2 0 2-.7 2-2.2h2.2l-.3 1.5c-.2.5-.5 1-.9 1.3a4.2 4.2 0 0 1-3 1.1c-.7 0-1.4 0-2-.3a4 4 0 0 1-1.3-.8l-.8-1.3c-.2-.4-.3-1-.3-1.5h2.2Z",
          clipRule: "evenodd",
        })
      );

// =============================================================================
// 13. РАБОТА С LOCALSTORAGE
// =============================================================================

var JF = pe(me());
var t9 = pe(me());
var ZF = pe(me());
var e9 = pe(me());

/** Глобальная ссылка на localStorage */
var storageBackend;

var setStorageBackend = (backend) => {
  storageBackend = backend;
};

// Инициализация: используем window.localStorage
if (typeof window < "u") {
  setStorageBackend(window.localStorage);
}

/**
 * Обёртка над localStorage для типизированного хранения JSON-данных
 */
var Storage = class Storage {
  constructor(key, initialValue) {
    this.key = key;
    this.initialValue = initialValue;

    /** Получить значение из хранилища */
    this.get = () => {
      var raw = storageBackend?.getItem(this.key);
      if (typeof raw != "string") return this.initialValue;
      try {
        return JSON.parse(raw);
      } catch {
        return this.initialValue;
      }
    };

    /** Сохранить значение в хранилище */
    this.set = (value) => {
      storageBackend && storageBackend.setItem(this.key, JSON.stringify(value));
    };
  }

  static create(key, initialValue) {
    return new Storage(key, initialValue);
  }
};

// =============================================================================
// 14. УВЕДОМЛЕНИЕ О COOKIES
// =============================================================================

var Po = pe(me());

/** Флаг: пользователь уже принял cookies */
var cookieInfoStorage = Storage.create("cookieInfoReceived", false);

/**
 * Компонент: уведомление о cookies (снизу экрана)
 */
var CookieConsent = () => {
  var [isVisible, setVisible] = Po.default.useState(false);
  var [accepted, setAccepted] = Po.default.useState(cookieInfoStorage.get());

  Po.default.useEffect(() => {
    if (!accepted) {
      setTimeout(() => setVisible(true), 1000);
    }
  }, []);

  if (accepted) return null;

  return Po.default.createElement(
    "section",
    {
      className: `fixed inset-x-0 bottom-0 z-50 bg-sbp-blue transition-transform duration-1000 ${
        isVisible ? "translate-y-0" : "translate-y-full"
      }`,
    },
    Po.default.createElement(
      "div",
      { className: "w-content py-2 text-white" },
      Po.default.createElement(
        "div",
        { className: "flex items-center justify-between gap-5 lg:gap-60" },
        Po.default.createElement(
          "div",
          { className: "text-2xs font-light lg:text-xl lg:leading-tight" },
          "\u0414\u043B\u044F \u0443\u043B\u0443\u0447\u0448\u0435\u043D\u0438\u044F \u043A\u0430\u0447\u0435\u0441\u0442\u0432\u0430 \u043D\u0430\u0448\u0435\u0433\u043E \u0441\u0435\u0440\u0432\u0438\u0441\u0430 \u043C\u044B\u00A0\u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0435\u043C \u043D\u0430\u00A0\u0441\u0430\u0439\u0442\u0435 \u0442\u0435\u0445\u043D\u043E\u043B\u043E\u0433\u0438\u044E cookies."
        ),
        Po.default.createElement(
          "a",
          {
            href: "#",
            onClick: () => {
              cookieInfoStorage.set(true);
              setAccepted(true);
            },
            className: "py-1 text-xs font-semibold lg:text-xl",
          },
          "\u0421\u043E\u0433\u043B\u0430\u0441\u0435\u043D"
        )
      )
    )
  );
};

// =============================================================================
// 15. РАБОТА С URL БАНКОВ
// =============================================================================

/**
 * Подставляет qrcId и query string в шаблон URL банка
 * @param {object} link — { qrcId, search }
 * @param {string} urlTemplate — шаблон с плейсхолдерами {QRC_ID} и {QUERY_STRING}
 * @returns {string}
 */
var buildBankUrl = (link, urlTemplate) =>
  urlTemplate.replace("{QRC_ID}", link.qrcId).replace("{QUERY_STRING}", link.search);

/**
 * Формирует шаблон URL для банковского приложения
 * @param {object} bank — объект банка из API
 * @param {string} host — хост для deeplink
 * @returns {string} — шаблон URL
 */
var getBankUrlTemplate = (bank, host) => {
  if (isWebClient(bank) && bank.webClientUrl) {
    if (bank.webClientUrl.includes("{qrcId}")) {
      return bank.webClientUrl.replace("{qrcId}", "{QRC_ID}");
    }
    var hasTrailingSlash = bank.webClientUrl.endsWith("/");
    return `${bank.webClientUrl}${hasTrailingSlash ? "" : "/"}{QRC_ID}{QUERY_STRING}`;
  }
  return `${bank.schema}://${host}/{QRC_ID}{QUERY_STRING}`;
};

/**
 * Проверяет, является ли банк веб-клиентом (т.е. ссылка открывается в браузере)
 */
var isWebClient = (bank) =>
  "url" in bank
    ? bank.url.startsWith("https://")
    : !!bank.webClientUrl &&
      (bank.isWebClientActive === true || bank.isWebClientActive === "true");

/** Проверяет, поддерживает ли банк Цифровой рубль */
var isDrActive = (bank) => bank.isDrActive === true;

/**
 * Извлекает ID банка из URL логотипа
 * @param {object} bank — объект банка с полем logoURL
 * @returns {string} — 12-символьный ID банка
 */
var getBankId = (bank) => {
  var id = (bank.logoURL.split("/").pop()?.split(".").shift() ?? "").replace("bank", "");
  if (id.length !== 12) {
    throw new Error(`invalid bank id format in logo URL: ${bank.logoURL}`);
  }
  return id;
};

/**
 * Преобразует сырой объект банка из API в формат для UI
 * @param {string} host — хост для формирования URL
 * @returns {function} — функция-маппер
 */
var mapBankToApp = (host) => (rawBank) => ({
  id: getBankId(rawBank),
  name: rawBank.bankName,
  logo: rawBank.logoURL,
  url: getBankUrlTemplate(rawBank, host),
});

// =============================================================================
// 16. ЗАГРУЗКА И КОНТЕКСТ СПИСКА БАНКОВ
// =============================================================================

var o9 = pe(me());
var Mo = pe(me());

/**
 * Загрузить тестовые банки из JSON
 * @param {string} url — URL файла testMembers.json
 * @returns {Promise<{ testBanks: Array, pattern: string }>}
 */
var loadTestMembers = async (url) => {
  var response = await fetch(url);
  var data = await response.json();
  return {
    testBanks: data.dictionary,
    pattern: data.pattern,
  };
};

/**
 * Объединяет тестовые банки с основным списком
 */
var mergeTestBanks = (testBanks, mainBanks) => {
  var testBanksById = Object.fromEntries(testBanks.map((b) => [b.id, b]));
  var mainBankIds = new Set(mainBanks.map((b) => b.id));
  var newBanks = testBanks.filter((b) => !mainBankIds.has(b.id));
  return { testBanksById, newBanks };
};

/**
 * Применяет данные тестовых банков к основному списку
 */
var applyTestBanks = (mainBanks, testBanksById, newBanks) => {
  var updatedBanks = mainBanks.map((bank) => testBanksById[bank.id] || bank);
  return [...newBanks, ...updatedBanks];
};

/**
 * Проверяет qrcId на соответствие паттерну (с wildcard *)
 */
var matchesPattern = (qrcId, pattern) => {
  var lowerPattern = pattern.toLowerCase();
  return qrcId
    .toLowerCase()
    .split("")
    .every((char, index) => char === lowerPattern[index] || lowerPattern[index] === "*");
};

/** React-контекст для списка банков */
var BanksContext = Mo.default.createContext({
  banks: [],
  loading: false,
});

/** Таймаут для запроса банков через API v2 (мс) */
var BANKS_API_TIMEOUT = 2500;

/**
 * Провайдер контекста банков — загружает список банков-участников
 */
var BanksProvider = ({ children }) => {
  var operationType = useOperationType();
  var banksData = useBanksLoader(operationType);
  return Mo.default.createElement(BanksContext.Provider, { value: banksData }, children);
};

/**
 * Хук: получить контекст банков
 * @returns {{ banks: Array, loading: boolean, error?: string }}
 */
var useBanks = () => {
  var ctx = Mo.default.useContext(BanksContext);
  if (!ctx) throw "BanksContext must be provided";
  return ctx;
};

/**
 * Хук: загрузка списка банков
 * Пытается загрузить через API v2, при ошибке фоллбечит на JSON-файл
 */
var useBanksLoader = (operationType) => {
  var link = useLink();
  var membersUrl = useMembersUrl();
  var testMembersUrl = useTestMembersUrl();
  var sbpApiUrl = useMembersApiUrl("SBP");
  var drApiUrl = useMembersApiUrl("DR");

  var [isLoading, setLoading] = Mo.default.useState(true);
  var [error, setError] = Mo.default.useState("");
  var [banks, setBanks] = Mo.default.useState([]);

  /**
   * Дополняет список банков тестовыми (если qrcId соответствует паттерну)
   */
  var enrichWithTestBanks = Mo.default.useCallback(
    async (banksList) => {
      if (!testMembersUrl) return banksList;
      try {
        var { testBanks, pattern } = await loadTestMembers(testMembersUrl);
        if (!matchesPattern(link.qrcId, pattern)) return banksList;
        var { testBanksById, newBanks } = mergeTestBanks(testBanks, banksList);
        return applyTestBanks(banksList, testBanksById, newBanks);
      } catch (err) {
        console.warn("Failed to load test members", err);
        return banksList;
      }
    },
    [testMembersUrl, link.host, link.qrcId]
  );

  /**
   * Обновляет состояние банков, проставляя isDrActive
   */
  var updateBanks = async (banksList, drActiveIds) => {
    setBanks(
      await enrichWithTestBanks(
        banksList.map((bank) => ({
          ...bank,
          isDrActive: drActiveIds.some((drId) => bank.id === drId),
        }))
      )
    );
  };

  Mo.default.useEffect(() => {
    // Фоллбэк: загрузка банков из статического JSON-файла
    var loadFromJson = () =>
      fetch(membersUrl)
        .then((resp) => resp.json())
        .then(async (data) => {
          updateBanks(
            data.dictionary.map(mapBankToApp(link.host)),
            data.dictionary.filter((b) => b.isDrActive).map((b) => getBankId(b))
          );
        });

    // Основной запрос: загрузка банков через API v2
    var apiHeaders = () => ({
      headers: { "X-CLIENT-ID": "000000000000" },
    });

    var sbpRequest = fetchWithTimeout(sbpApiUrl, apiHeaders(), BANKS_API_TIMEOUT).then(
      (resp) => resp.json()
    );

    var drRequest =
      operationType === "qr"
        ? fetchWithTimeout(drApiUrl, apiHeaders(), BANKS_API_TIMEOUT).then(
            (resp) => resp.json()
          )
        : void 0;

    Promise.all([sbpRequest, drRequest])
      .then(async ([sbpData, drData]) => {
        await updateBanks(
          sbpData.members,
          drData?.members.map((m) => m.id) ?? []
        );
      })
      .catch((err) => {
        console.error("Banks API request error:", err);
        reachGoal("FALLBACK_TO_MEMBERS_JSON");
        captureEvent("UPC_FALLBACK_TO_C2B_MEMBERS", {
          error: err?.message || String(err),
          flowType: operationType,
        });
        return loadFromJson();
      })
      .catch((err) => {
        captureEvent("UPC_BANKS_LOAD_ERROR", {
          error: err?.message || String(err),
          flowType: operationType,
        });
        setError("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u0441\u043F\u0438\u0441\u043E\u043A \u0431\u0430\u043D\u043A\u043E\u0432");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [testMembersUrl]);

  return {
    banks: banks,
    loading: isLoading,
    error: error,
  };
};

// =============================================================================
// 17. ПОИСК И ФИЛЬТРАЦИЯ БАНКОВ
// =============================================================================

var i9 = pe(me());
var s9 = pe(me());
var u9 = pe(me());
var vr = pe(me());

/**
 * Нечёткое сравнение строк (без учёта регистра и разделителей)
 */
var normalizeSearchString = (str, separator) => str.toLowerCase().replace(separator, "");

var fuzzyContains = (haystack, needle, separator = /[\s-]+/g) =>
  normalizeSearchString(haystack, separator).includes(
    normalizeSearchString(needle, separator)
  );

/**
 * Класс для сортировки и фильтрации списка банков
 * Сначала показывает приоритетные банки (из priorityNames), затем остальные
 */
var BanksList = class BanksList {
  constructor(items) {
    this.items = items;
  }

  /**
   * Создаёт отсортированный список банков
   * @param {Array} banks — все банки
   * @param {string[]} [priorityNames] — имена банков, которые идут первыми
   */
  static create(banks, priorityNames = []) {
    var result = [];
    var addUnique = (bank) => {
      if (!bank || result.some((b) => b.id === bank.id)) return;
      result.push(bank);
    };

    // Сначала добавляем приоритетные банки (в заданном порядке)
    for (var name of priorityNames) {
      var found = banks.find((b) => b.name === name);
      if (found) addUnique(found);
    }

    // Затем все остальные
    banks.forEach(addUnique);
    return new BanksList(result);
  }

  /**
   * Фильтрует банки по поисковому запросу
   * @param {string} query — строка поиска
   * @returns {Array}
   */
  select(query = "") {
    return this.items.filter((bank) => fuzzyContains(bank.name, query));
  }
};

// =============================================================================
// 18. UI-КОМПОНЕНТЫ СПИСКА БАНКОВ
// =============================================================================

var Bu = pe(me());
var Ou = pe(me());

var sh = pe(me());

/** SVG-заглушка: иконка банка (пустышка при ошибке загрузки) */
var BankPlaceholderIcon = ({ className }) =>
  sh.default.createElement(
    "svg",
    { viewBox: "0 0 80 80", width: "80", height: "80", className: className },
    sh.default.createElement("rect", {
      width: "80",
      height: "80",
      fill: "#F4F3F6",
      rx: "18",
    }),
    sh.default.createElement("path", {
      fill: "#DFDDE5",
      d: "M19.252 58.8891h41.4948c.6953 0 1.2574.5564 1.2574 1.245v3.7352c0 .3437-.2804.6225-.6286.6225H18.6234c-.3471 0-.6288-.2788-.6288-.6225v-3.7352c0-.6886.5633-1.245 1.2575-1.245h-.0001Zm30.1781-23.0337h6.2871c.3482 0 .6288.2776.6288.6226v1.245c0 .3437-.2806.6225-.6288.6225v14.9408c.3482 0 .6288.2776.6288.6226v1.245c0 .3437-.2806.6225-.6288.6225h-6.2871c-.3471 0-.6286-.2788-.6286-.6225v-1.245c0-.2988.2162-.5354.4978-.5965V38.3183c-.2816-.0611-.4978-.2976-.4978-.5951v-1.2451c0-.345.2815-.6226.6286-.6226v-.0001Zm-12.5742 0h6.2871c.3483 0 .6287.2776.6287.6226v1.245c0 .3199-.2477.5752-.5622.6088v14.9669c.3145.0336.5622.2889.5622.6102v1.245c0 .3435-.2804.6225-.6287.6225h-6.2871c-.3471 0-.6288-.279-.6288-.6225v-1.245c0-.3213.249-.5766.5633-.6102V38.3318c-.3143-.0336-.5633-.2889-.5633-.6088v-1.245c0-.345.2817-.6226.6288-.6226Zm-12.5742 0h6.2871c.3483 0 .6288.2776.6288.6226v1.245c0 .3437-.2805.6225-.6288.6225v14.9408c.3483 0 .6288.2776.6288.6226v1.245c0 .3437-.2805.6225-.6288.6225h-6.2871c-.347 0-.6286-.2788-.6286-.6225v-1.245c0-.345.2816-.6226.6286-.6226V38.3455c-.347 0-.6286-.2788-.6286-.6225v-1.245c0-.345.2816-.6226.6286-.6226Zm15.0941-20.1912a1.268 1.268 0 0 1 1.2486 0L61.3718 27.404c.391.2215.6325.6337.6325 1.0806v3.6356c0 .3436-.2804.6226-.6287.6226H18.6234c-.347 0-.6288-.279-.6288-.6226v-3.6356c0-.4469.2427-.8591.6338-1.0806l20.7475-11.7398h-.0001Zm.0175 6.8908a.738.738 0 0 1 1.2124 0l3.1426 4.5261a.7382.7382 0 0 1-.6062 1.1589h-6.2852a.738.738 0 0 1-.6062-1.1589l3.1426-4.5261Z",
    })
  );

/**
 * Компонент: логотип банка (с фоллбэком на заглушку)
 */
var BankLogo = ({ className, imageClassName, isUniQR, isC2C, url }) => {
  var [hasError, setError] = Ou.default.useState(false);

  return Ou.default.createElement(
    "div",
    {
      className: joinClassNames(
        isUniQR ? "size-uniqr-menu-logo" : isC2C ? "size-11" : "size-8",
        "relative shrink-0 overflow-hidden rounded-[10px]",
        className
      ),
    },
    hasError
      ? Ou.default.createElement(BankPlaceholderIcon, {
          className: "absolute inset-0 h-full w-full",
        })
      : Ou.default.createElement("img", {
          src: url,
          onError: () => setError(true),
          className: joinClassNames("relative z-10", imageClassName),
          crossOrigin: "anonymous",
          loading: "lazy",
        })
  );
};

var Du = pe(me());

/** SVG-иконка стрелки вправо (шеврон) */
var ChevronRight = ({ className, opacity = 1, thin }) =>
  thin
    ? Du.default.createElement(
        "svg",
        { viewBox: "0 0 24 24", fill: "none", className: className },
        Du.default.createElement("path", {
          d: "M9 19L16 12L9 5",
          stroke: "currentColor",
          strokeWidth: "2",
          strokeLinecap: "round",
          strokeLinejoin: "round",
        })
      )
    : Du.default.createElement(
        "svg",
        { width: "15", height: "22", viewBox: "0 0 15 22", className: className },
        Du.default.createElement("path", {
          fill: "currentColor",
          fillOpacity: opacity,
          d: "m4.431 21.4057 9.896-8.745c.8973-.7929.8973-2.0786 0-2.8715L3.922.5943C3.0253-.198 1.5692-.198.6725.5943s-.8967 2.0791 0 2.8715L9.453 11.225l-8.2713 7.3093c-.8967.7924-.8967 2.0791 0 2.8715.8967.7924 2.3527.7924 3.2494 0Z",
        })
      );

// --- Хранилище последних использованных банков ---

var recentBanksStorage = Storage.create("sbpBankUsed", []);
var MAX_RECENT_BANKS = 3;

/** Утилита для работы с недавно использованными банками */
var recentBanksManager = {
  get: () => recentBanksStorage.get().slice(0, MAX_RECENT_BANKS),
  getLastUsed: () => recentBanksStorage.get()[0],
  add: (bankName) => {
    recentBanksStorage.set(
      [bankName, ...recentBanksStorage.get().filter((name) => name !== bankName)].slice(
        0,
        MAX_RECENT_BANKS
      )
    );
  },
  clear: () => recentBanksStorage.set([]),
};

/** Хук: получить менеджер недавних банков */
var useRecentBanks = () => recentBanksManager;

/**
 * Формирует CSS-класс для строки банка в зависимости от режима
 */
var getBankRowClassName = (isUniQR, isC2C) => {
  var base = "flex items-center px-3 md:basis-1/2 md:p-3 lg:p-4";
  if (isUniQR) return joinClassNames(base, "py-2");
  if (isC2C) return joinClassNames(base, "py-2 !px-4 my-2 bg-white rounded-xl shadow");
  return joinClassNames(base, "py-1.5");
};

/**
 * Компонент: строка банка в списке (ссылка на приложение/веб-клиент банка)
 */
var BankRow = ({ bank, isUniQR, isC2C, getBankUrl, onClick }) => {
  var [, setSelectedApp] = useSelectedApp();
  var recent = useRecentBanks();
  var bankUrl = getBankUrl(bank);

  var handleClick = () => {
    recent.add(bank.name);
    onClick?.(bank, bankUrl);
    setSelectedApp({
      name: bank.name,
      logoURL: bank.logo,
      url: bankUrl,
    });
  };

  return Bu.default.createElement(
    "a",
    {
      href: bankUrl,
      target: getLinkTarget(bankUrl),
      onClick: handleClick,
      className: getBankRowClassName(isUniQR, isC2C),
      "data-testid": isWebClient(bank) ? "web-link" : "app-link",
    },
    Bu.default.createElement(BankLogo, {
      url: bank.logo,
      isUniQR: isUniQR,
      isC2C: isC2C,
      className: "bg-white",
    }),
    Bu.default.createElement(
      "span",
      {
        className: joinClassNames(
          isUniQR || isC2C ? "text-lg compact:text-sm" : "text-xl font-bold",
          "grow px-3"
        ),
      },
      bank.name
    ),
    Bu.default.createElement(ChevronRight, { className: "w-2 shrink-0", opacity: 0.7 })
  );
};

var lh = pe(me());

/** Компонент: скелетон (заглушка при загрузке) для строки банка */
var BankRowSkeleton = ({ isUniQR, isC2C }) =>
  lh.default.createElement(
    "div",
    { className: `animate-pulse ${getBankRowClassName(isUniQR, isC2C)}` },
    lh.default.createElement(BankPlaceholderIcon, {
      className: isUniQR ? "h-12 w-12" : "h-8 w-8",
    }),
    lh.default.createElement("div", {
      className: "ml-3 h-4 grow rounded-md bg-gray-200",
    })
  );

/**
 * Компонент: список банков с фильтрацией и поиском
 */
var BankListView = ({
  filter,
  query,
  isUniQR,
  isC2C,
  getBankUrl = (link, bank) => buildBankUrl(link, bank.url),
  onBankClick,
  webClientsOnly,
}) => {
  var { banks, loading, error } = useBanks();
  var recent = useRecentBanks();
  var link = useLink();

  var makeBankUrl = vr.default.useCallback((bank) => getBankUrl(link, bank), [link]);

  var filteredBanks = vr.default.useMemo(() => {
    var list = BanksList.create(banks, recent.get()).select(query);
    if (filter) list = list.filter(filter);
    if (webClientsOnly) list = list.filter(isWebClient);
    return list;
  }, [banks, query, filter, webClientsOnly]);

  // Состояние загрузки
  if (loading) {
    return vr.default.createElement(
      vr.default.Fragment,
      null,
      [...Array(8).keys()].map((i) =>
        vr.default.createElement(BankRowSkeleton, { key: i, isUniQR: isUniQR })
      )
    );
  }

  // Ошибка загрузки
  if (error) {
    return vr.default.createElement("div", { className: "p-3" }, error);
  }

  // Пустой результат
  if (filteredBanks.length === 0) {
    return query
      ? vr.default.createElement(
          "div",
          { className: "p-3" },
          "\u041F\u043E \u0412\u0430\u0448\u0435\u043C\u0443 \u0437\u0430\u043F\u0440\u043E\u0441\u0443 \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u043E\u0432 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E"
        )
      : vr.default.createElement(
          "div",
          { className: "p-3" },
          "\u0421\u043F\u0438\u0441\u043E\u043A \u043F\u0443\u0441\u0442. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C \u043F\u043E\u0437\u0436\u0435."
        );
  }

  // Список банков
  return vr.default.createElement(
    vr.default.Fragment,
    null,
    filteredBanks.map((bank) =>
      vr.default.createElement(BankRow, {
        key: bank.id,
        bank: bank,
        isUniQR: isUniQR,
        isC2C: isC2C,
        getBankUrl: makeBankUrl,
        onClick: onBankClick,
      })
    )
  );
};

// =============================================================================
// 19. ГЕНЕРАЦИЯ QR-КОДА
// =============================================================================

var c9 = pe(me());
var l9 = pe(me());
var cS = pe(me());
var cR = pe(lR());

/**
 * Создаёт экземпляр QR-кода с настройками стиля СБП
 * @param {string} data — данные для кодирования
 * @param {number} [size=330] — размер QR-кода
 * @param {string} [image] — изображение в центре QR-кода
 * @returns {QRCodeStyling}
 */
function createQrCode(data, size = 330, image) {
  return new cR.default({
    width: size,
    height: size,
    data: data,
    margin: 10,
    qrOptions: {
      typeNumber: 0,
      mode: "Byte",
      errorCorrectionLevel: "Q",
    },
    imageOptions: {
      hideBackgroundDots: false,
      imageSize: 0.5,
      margin: 0,
    },
    dotsOptions: {
      type: "square",
      color: "#1d1346",
      gradient: void 0,
    },
    backgroundOptions: {
      color: "#ffffff",
    },
    image: image,
    cornersSquareOptions: {
      type: "square",
      color: "#1d1346",
      gradient: void 0,
    },
    cornersDotOptions: {
      type: "square",
      color: "#1d1346",
    },
  });
}

/** Base64-логотип СБП для центра QR-кода */
var SBP_QR_LOGO_BASE64 =
  "data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiIHN0YW5kYWxvbmU9Im5vIj8+PCFET0NUWVBFIHN2ZyBQVUJMSUMgIi0vL1czQy8vRFREIFNWRyAxLjEvL0VOIiAiaHR0cDovL3d3dy53My5vcmcvR3JhcGhpY3MvU1ZHLzEuMS9EVEQvc3ZnMTEuZHRkIj48c3ZnIHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIHZpZXdCb3g9IjAgMCA1MDAgNTAwIiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiIHhtbDpzcGFjZT0icHJlc2VydmUiIHhtbG5zOnNlcmlmPSJodHRwOi8vd3d3LnNlcmlmLmNvbS8iIHN0eWxlPSJmaWxsLXJ1bGU6ZXZlbm9kZDtjbGlwLXJ1bGU6ZXZlbm9kZDtzdHJva2UtbGluZWNhcDpyb3VuZDtzdHJva2UtbGluZWpvaW46cm91bmQ7c3Ryb2tlLW1pdGVybGltaXQ6MS41OyI+PHJlY3QgeD0iMCIgeT0iMCIgd2lkdGg9IjUwMCIgaGVpZ2h0PSI1MDAiIHN0eWxlPSJmaWxsOiNmZmY7c3Ryb2tlOiNmZmY7c3Ryb2tlLXdpZHRoOjFweDsiLz48Zz48cGF0aCBkPSJNODguNjU4LDEzNy43MDFsNDcuOTc3LDg1Ljk5MWwtMCw1Mi40MjhsLTQ3Ljg5OCw4NS44MjRsLTAuMDc5LC0yMjQuMjQzWiIgc3R5bGU9ImZpbGw6IzYwNWNhNDsiLz48cGF0aCBkPSJNMjczLjgxLDE5Mi40NDFsNDUuMTQ4LC0yNy42NjJsOTIuMzg0LC0wLjA3bC0xMzcuNTMyLDg0LjIyNWwwLC01Ni40OTNaIiBzdHlsZT0iZmlsbDojZGEyMTU3OyIvPjxwYXRoIGQ9Ik0yNzMuNTYsMTM3LjI4M2wwLjI1LDExMy43ODNsLTQ4LjMzMSwtMjkuNjA2bC0wLC0xNzAuMTE2bDQ4LjA4MSw4NS45MzlaIiBzdHlsZT0iZmlsbDojZmFiODI4OyIvPjxwYXRoIGQ9Ik00MTEuMzQxLDE2NC42MzlsLTkyLjQsMC4wN2wtNDUuNDA3LC0yNy41MjJsLTQ4LjA1NSwtODUuODQzbDE4NS44NjIsMTEzLjI5NVoiIHN0eWxlPSJmaWxsOiNlZTczMzI7Ii8+PHBhdGggZD0iTTI3My44MSwzNjIuNDk0bDAsLTU1LjMxOWwtNDguMzMxLC0yOS4xbDAuMDA4LDE3MC41ODFsNDguMzIzLC04Ni4xNjJaIiBzdHlsZT0iZmlsbDojNjZiNDM4OyIvPjxwYXRoIGQ9Ik0zMTguOTM5LDMzNC45MzVsLTE4Mi4wMzIsLTExMS4yOTRsLTQ4LjI0OSwtODUuOTRsMzIyLjY4MywxOTcuMTI2bC05Mi40MDIsMC4xMDhaIiBzdHlsZT0iZmlsbDojMjA4YWNhOyIvPjxwYXRoIGQ9Ik0yMjUuNDc5LDQ0OC42NTZsNDguMzQ0LC04Ni4xODlsNDUuMDkxLC0yNy40MjNsOTIuNDI3LC0wLjEwOWwtMTg1Ljg2MiwxMTMuNzIxWiIgc3R5bGU9ImZpbGw6IzFiODIzZTsiLz48cGF0aCBkPSJNODguNjU4LDM2MS45NDRsMTM3LjE3NywtODMuNzQ5bC00Ni4xMywtMjguMTk1bC00Mi44NywyNi4xODVsLTQ4LjE3Nyw4NS43NTlaIiBzdHlsZT0iZmlsbDojOWE0Zjk4OyIvPjwvZz48L3N2Zz4=";

/**
 * Компонент: QR-код с логотипом СБП
 */
var QrCodeView = ({ className, image = SBP_QR_LOGO_BASE64, sm }) => {
  var link = useLink();
  var isRendered = cS.default.useRef(false);

  return cS.default.createElement("div", {
    ref: (container) => {
      if (!container || isRendered.current) return;
      createQrCode(link.href, sm ? 200 : 330, image).append(container);
      isRendered.current = true;
    },
    className: joinClassNames(
      className,
      "flex justify-center",
      sm ? "h-[200px] min-w-[200px]" : "h-[330px] min-w-[330px]"
    ),
  });
};

// =============================================================================
// 20. API-КЛИЕНТ ДЛЯ УНИВЕРСАЛЬНОГО QR
// =============================================================================

var Me = pe(me());
var $u = pe(me());

/** Код успешного ответа API */
var API_SUCCESS_CODE = "RQ00000";

/** Данные по умолчанию (при недоступности API) */
var DEFAULT_PAYMENT_LINK_DATA = {
  code: API_SUCCESS_CODE,
  message: "",
  data: {
    amount: "",
    brandName: "",
    payServices: [],
    legalId: "L000001",
    merchantId: "M000001",
  },
};

// --- Конфигурация Proof-of-Work ---

var POW_PARAMS_VERSION = "test_bundle";
var POW_DEFAULT_DIFFICULTY = 0x8000000000000;
var POW_DEFAULT_TIMEOUT_MS = 500;
var POW_MAX_ITERATIONS = 5000;
var POW_HEADER_VERSION = "X-Token-Version";
var POW_HEADER_TIMESTAMP = "X-Token-Timestamp";
var POW_HEADER_POW = "X-Token-Pow";
var POW_HEADER_NONCE = "X-Token-Nonce";
var POW_HEADER_GUID = "X-Token-Guid";
var POW_DEFAULT_KEY = "00000000000000010000000000000001";
var POW_SEPARATOR = ";";
var POW_UNDEFINED_ERROR = "POW value is undefined";

/**
 * Класс таймера для ограничения времени вычисления PoW
 */
var PowTimer = class {
  constructor(maxTimeMs, startTime = Date.now()) {
    this.maxTimeThresholdMs = maxTimeMs;
    this.startTime = startTime;
  }

  isTimeOverrun(now = Date.now()) {
    return now - this.startTime > this.maxTimeThresholdMs;
  }
};

/**
 * Вычисляет Proof-of-Work и возвращает набор HTTP-заголовков
 * Используется для защиты API от ботов
 */
function computeProofOfWork({
  key = POW_DEFAULT_KEY,
  paramsVersion = POW_PARAMS_VERSION,
  difficulty = POW_DEFAULT_DIFFICULTY,
  maxTimeThresholdMs = POW_DEFAULT_TIMEOUT_MS,
  maxPowCount = POW_MAX_ITERATIONS,
  guid = window.crypto.randomUUID(),
}) {
  var timer = new PowTimer(maxTimeThresholdMs);
  var generator = powGenerator(key, difficulty, maxPowCount, timer, guid);

  var result = generator.next();
  while (!result.done) {
    result = generator.next();
  }

  if (!result.value) {
    throw new Error(POW_UNDEFINED_ERROR);
  }

  return buildPowHeaders(
    paramsVersion,
    joinPowValues(result.value.timestamps, Date.now()),
    result.value.hashes,
    result.value.nonces,
    guid
  );
}

/**
 * Генератор: последовательно вычисляет PoW-значения
 */
function* powGenerator(
  key = POW_DEFAULT_KEY,
  difficulty = POW_DEFAULT_DIFFICULTY,
  maxCount = POW_MAX_ITERATIONS,
  timer = new PowTimer(POW_DEFAULT_TIMEOUT_MS),
  guid = window.crypto.randomUUID()
) {
  var bigDifficulty = BigInt(difficulty);
  var prevHash = 0;
  var prevNonce = 0;
  var timestamps = "";
  var hashes = "";
  var nonces = "";

  for (var i = 0; i < maxCount; i++) {
    var now = Date.now();
    var powResult = computeSinglePow(now, prevHash, prevNonce, key, bigDifficulty, guid, i && timer);

    if (!powResult) {
      return { timestamps, hashes, nonces };
    }

    prevHash = powResult.hash;
    prevNonce = powResult.nonce;
    timestamps = joinPowValues(timestamps, now);
    hashes = joinPowValues(hashes, prevHash);
    nonces = joinPowValues(nonces, prevNonce);

    if (i + 1 == maxCount) {
      return { timestamps, hashes, nonces };
    }

    yield { timestamps, hashes, nonces };
  }
}

/** Формирует Map с PoW-заголовками для HTTP-запроса */
function buildPowHeaders(version, timestamps, hashes, nonces, guid) {
  var headers = new Map();
  headers.set(POW_HEADER_VERSION, version);
  headers.set(POW_HEADER_TIMESTAMP, timestamps);
  headers.set(POW_HEADER_POW, hashes);
  headers.set(POW_HEADER_NONCE, nonces);
  headers.set(POW_HEADER_GUID, guid);
  return headers;
}

/** Объединяет значения через разделитель ";" */
function joinPowValues(...values) {
  values = values.filter((v) => String(v).length > 0);
  return values.join(POW_SEPARATOR);
}

/** Вычисляет один раунд PoW */
function computeSinglePow(timestamp, prevHash, prevNonce, key, difficulty, guid, timer) {
  var nonce = prevNonce;
  var hash;
  var input;

  do {
    nonce++;
    input = joinPowValues(nonce, guid, timestamp, prevHash);
    hash = sipHash(input, key);
    if (timer && timer.isTimeOverrun()) return null;
  } while (hash >= difficulty);

  return { hash, nonce };
}

// --- SipHash: хэш-функция для PoW ---

function sipHash(input, key) {
  var result = new Uint8Array(8);
  sipHashCore(result, stringToBytes(input), hexToBytes(key));
  return bytesToBigInt(result);
}

function bytesToBigInt(bytes) {
  var value = 0n;
  bytes = bytes.reverse();
  for (var byte of bytes) {
    value = (value <<= 8n) | BigInt(byte);
  }
  return absInt64(value);
}

function absInt64(value) {
  if (value > 0x7fffffffffffffffn) value -= 0xffffffffffffffffn + 1n;
  return value < 0n ? -value : value;
}

function stringToBytes(str) {
  var bytes = [];
  for (var i = 0; i < str.length; i++) {
    bytes.push(str.charCodeAt(i));
  }
  return bytes;
}

function hexToBytes(hex) {
  if (hex.length % 2 !== 0) throw new Error("Invalid hex string");
  return new Uint8Array(hex.match(/.{1,2}/g).map((b) => parseInt(b, 16)));
}

// --- SipHash внутренние операции ---

function sipAdd(a, b) {
  var sum = a.l + b.l;
  var result = {
    h: (a.h + b.h + ((sum / 2) >>> 31)) >>> 0,
    l: sum >>> 0,
  };
  a.h = result.h;
  a.l = result.l;
}

function sipXor(a, b) {
  a.h ^= b.h;
  a.h >>>= 0;
  a.l ^= b.l;
  a.l >>>= 0;
}

function sipRotl(v, bits) {
  var rotated = {
    h: (v.h << bits) | (v.l >>> (32 - bits)),
    l: (v.l << bits) | (v.h >>> (32 - bits)),
  };
  v.h = rotated.h;
  v.l = rotated.l;
}

function sipSwap(v) {
  var tmp = v.l;
  v.l = v.h;
  v.h = tmp;
}

function sipRound(v0, v1, v2, v3) {
  sipAdd(v0, v1);
  sipAdd(v2, v3);
  sipRotl(v1, 13);
  sipRotl(v3, 16);
  sipXor(v1, v0);
  sipXor(v3, v2);
  sipSwap(v0);
  sipAdd(v2, v1);
  sipAdd(v0, v3);
  sipRotl(v1, 17);
  sipRotl(v3, 21);
  sipXor(v1, v2);
  sipXor(v3, v0);
  sipSwap(v2);
}

function readUint32LE(bytes, offset) {
  return (
    (bytes[offset + 3] << 24) |
    (bytes[offset + 2] << 16) |
    (bytes[offset + 1] << 8) |
    bytes[offset]
  );
}

/** Основная функция SipHash-2-4 */
function sipHashCore(output, message, key) {
  var k0 = { h: readUint32LE(key, 4), l: readUint32LE(key, 0) };
  var k1 = { h: readUint32LE(key, 12), l: readUint32LE(key, 8) };

  var v0 = { h: k0.h, l: k0.l };
  var v1 = k0;
  var v2 = { h: k1.h, l: k1.l };
  var v3 = k1;

  var m;
  var offset = 0;
  var msgLen = message.length;
  var blockEnd = msgLen - 7;
  var tail = new Uint8Array(new ArrayBuffer(8));

  sipXor(v0, { h: 1936682341, l: 1886610805 });
  sipXor(v2, { h: 1685025377, l: 1852075885 });
  sipXor(v1, { h: 1819895653, l: 1852142177 });
  sipXor(v3, { h: 1952801890, l: 2037671283 });

  // Обрабатываем полные 8-байтовые блоки
  while (offset < blockEnd) {
    m = { h: readUint32LE(message, offset + 4), l: readUint32LE(message, offset) };
    sipXor(v3, m);
    sipRound(v0, v1, v2, v3);
    sipRound(v0, v1, v2, v3);
    sipXor(v0, m);
    offset += 8;
  }

  // Обрабатываем хвост сообщения
  tail[7] = msgLen;
  var tailIdx = 0;
  while (offset < msgLen) tail[tailIdx++] = message[offset++];
  while (tailIdx < 7) tail[tailIdx++] = 0;

  m = {
    h: (tail[7] << 24) | (tail[6] << 16) | (tail[5] << 8) | tail[4],
    l: (tail[3] << 24) | (tail[2] << 16) | (tail[1] << 8) | tail[0],
  };

  sipXor(v3, m);
  sipRound(v0, v1, v2, v3);
  sipRound(v0, v1, v2, v3);
  sipXor(v0, m);

  // Финализация
  sipXor(v2, { h: 0, l: 255 });
  sipRound(v0, v1, v2, v3);
  sipRound(v0, v1, v2, v3);
  sipRound(v0, v1, v2, v3);
  sipRound(v0, v1, v2, v3);

  var result = v0;
  sipXor(result, v1);
  sipXor(result, v2);
  sipXor(result, v3);

  output[0] = result.l & 255;
  output[1] = (result.l >> 8) & 255;
  output[2] = (result.l >> 16) & 255;
  output[3] = (result.l >> 24) & 255;
  output[4] = result.h & 255;
  output[5] = (result.h >> 8) & 255;
  output[6] = (result.h >> 16) & 255;
  output[7] = (result.h >> 24) & 255;
}

// --- Кэширование PoW-заголовков ---

var powHeadersCache = [];
var powCacheTimestamp = 0;

/**
 * Получить PoW-заголовки (с кэшированием по TTL)
 * @param {object} params — параметры для вычисления PoW
 * @param {number} ttl — время жизни кэша в мс
 * @returns {Map<string, string>}
 */
var getCachedPowHeaders = (params, ttl) => {
  if (powCacheTimestamp + ttl <= Date.now()) {
    powHeadersCache.length = 0;
  }

  if (powHeadersCache.length > 0) {
    return powHeadersCache.pop();
  }

  var headers = computePowWithPerf(params);
  powHeadersCache.push(headers);
  powCacheTimestamp = Date.now();
  return headers;
};

/** Вычисляет PoW и добавляет метрики производительности */
function computePowWithPerf(params) {
  // Polyfill для crypto.randomUUID
  if (!("randomUUID" in window.crypto)) {
    window.crypto.randomUUID = () =>
      "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
        (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> +c / 4))).toString(16)
      );
  }

  var startTime = performance.now();
  var headers = computeProofOfWork(params);

  var powValue = headers.get("X-Token-Pow");
  if (powValue && typeof powValue == "string") {
    headers.set("X-Token-Perf-Count", String(powValue.split(";").length));
  }
  headers.set("X-Token-Perf-Time", String(performance.now() - startTime));

  return headers;
}

// --- Генерация уникальных идентификаторов (NanoID) ---

var getRandomBytes = (size) => crypto.getRandomValues(new Uint8Array(size));

var createNanoIdGenerator = (alphabet, defaultSize, randomFunc) => {
  var mask = (2 << Math.log2(alphabet.length - 1)) - 1;
  var step = -~((1.6 * mask * defaultSize) / alphabet.length);

  return (size = defaultSize) => {
    var id = "";
    for (;;) {
      var bytes = randomFunc(step);
      var j = step | 0;
      for (; j--; ) {
        id += alphabet[bytes[j] & mask] || "";
        if (id.length >= size) return id;
      }
    }
  };
};

var nanoid = (alphabet, size = 21) => createNanoIdGenerator(alphabet, size | 0, getRandomBytes);

/** Генератор 32-символьных requestId */
var generateRequestId = nanoid("1234567890ABCDEFGHIJKLMNOPQRSTUVWXYZ", 32);

// --- Класс API-клиента ---

var API_INFO_TIMEOUT = 2500;
var POW_DEFAULT_TTL = 120000; // 2 минуты
var powEnabledStorage = Storage.create("pow", false);

/**
 * API-клиент для работы с универсальными QR-ссылками
 * Выполняет запросы к бэкенду для получения информации о платеже и инициации оплаты
 */
var UniQrApiClient = class {
  constructor(isEmbedded) {
    this.isEmbedded = isEmbedded;
  }

  /**
   * Получить информацию о платежной ссылке
   * @param {string} qrcId — идентификатор QR-кода
   */
  async getPaymentLinkInfo(qrcId) {
    var doRequest = () =>
      this.uniQrApiRequest(`${this.getApiBaseUrl()}/${qrcId}`, {
        baseError:
          "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u0434\u0430\u043D\u043D\u044B\u0435 \u043F\u043E QR-\u043A\u043E\u0434\u0443.",
        timeout: this.getConfig().infoTimeout ?? API_INFO_TIMEOUT,
        defaultData: DEFAULT_PAYMENT_LINK_DATA,
        headers: this.getPowHeaders(),
      });

    return this.config?.disableLinkInfoMetrics
      ? doRequest()
      : startSpan(
          {
            name: "LOAD_LINK_INFO",
            attributes: { QrcId: qrcId },
          },
          doRequest
        );
  }

  /**
   * Инициировать переход в платёжное приложение
   * @param {string} qrcId — идентификатор QR-кода
   * @param {object} body — тело запроса (paymentProductId и т.д.)
   */
  async proceedToPayApp(qrcId, body) {
    return await this.uniQrApiRequest(`${this.getApiBaseUrl()}/${qrcId}/proceed`, {
      baseError:
        "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043D\u0430\u0447\u0430\u0442\u044C \u043E\u043F\u043B\u0430\u0442\u0443.",
      body: {
        ...body,
        requestId: generateRequestId(),
      },
      headers: this.getPowHeaders(),
    });
  }

  /** Загрузить конфигурацию из proxyapp/apiConfig.json */
  async loadConfig() {
    this.config = await this.request(
      new URL("proxyapp/apiConfig.json", this.getConfigBaseURL()).href
    );
  }

  /** Получить платёжные сервисы из proxyapp/paymentServices.json */
  async getPaymentServices() {
    return await this.request(
      new URL("proxyapp/paymentServices.json", this.getConfigBaseURL()).href,
      {
        baseError:
          "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u043F\u043B\u0430\u0442\u0435\u0436\u043D\u044B\u0435 \u0441\u0435\u0440\u0432\u0438\u0441\u044B.",
      }
    );
  }

  /** Получить базовый URL API */
  getApiBaseUrl() {
    var config = this.getConfig();
    return config.baseURL && config.baseURL !== "{BASE_URL}"
      ? config.baseURL
      : getPaymentLinkApiUrl();
  }

  /** Получить базовый URL для конфигурационных файлов */
  getConfigBaseURL() {
    return getQrBaseUrl(!!this.isEmbedded);
  }

  /** Получить PoW-заголовки (если включены) */
  getPowHeaders() {
    var config = this.getConfig();
    if (powEnabledStorage.get() || config.sendPow) {
      return getCachedPowHeaders(config.params, config.powTTL ?? POW_DEFAULT_TTL);
    }
  }

  /** Получить конфигурацию (бросает ошибку, если не загружена) */
  getConfig() {
    if (!this.config) {
      throw new Error(
        "\u041D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430 \u043A\u043E\u043D\u0444\u0438\u0433\u0443\u0440\u0430\u0446\u0438\u044F \u0434\u043B\u044F \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0438 \u0434\u0430\u043D\u043D\u044B\u0445. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u043E\u0442\u0441\u043A\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u0442\u044C QR\u2011\u043A\u043E\u0434 \u0435\u0449\u0451 \u0440\u0430\u0437 \u0438\u043B\u0438 \u0437\u0430\u043F\u0440\u043E\u0441\u0438\u0442\u0435 \u043D\u043E\u0432\u044B\u0439"
      );
    }
    return this.config;
  }

  /**
   * Выполнить API-запрос к UniQR и проверить код ответа
   */
  async uniQrApiRequest(url, options) {
    var config = this.getConfig();
    var response = await this.request(url, options);

    if (response.code !== API_SUCCESS_CODE) {
      var message = this.getErrorMessage(response.code) ?? config.defaultErrorMessage;
      var error = new Error(message);
      error.code = response.code;
      throw error;
    }

    if (!response.data) {
      throw new Error(config.defaultErrorMessage);
    }

    return response;
  }

  /** Получить текст ошибки по коду из конфигурации */
  getErrorMessage(code) {
    return this.getConfig().errorMessages.find(({ listOfCodes }) =>
      listOfCodes.includes(code ?? "")
    )?.message;
  }

  /**
   * Базовый HTTP-запрос с обработкой ошибок
   */
  async request(
    url,
    { baseError = "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0432\u044B\u043F\u043E\u043B\u043D\u0438\u0442\u044C \u0437\u0430\u043F\u0440\u043E\u0441.", body, timeout, defaultData, headers } = {}
  ) {
    var responseData;
    var httpStatus = -1;
    var fetchOptions = {};

    fetchOptions.headers = {};
    for (var [key, value] of headers?.entries() ?? []) {
      fetchOptions.headers[key] = value;
    }

    if (body) {
      fetchOptions.method = "POST";
      fetchOptions.body = JSON.stringify(body);
      fetchOptions.headers["Content-Type"] = "application/json";
    }

    try {
      var resp = await fetchWithTimeout(url, fetchOptions, timeout);
      httpStatus = resp.status;
      responseData = await resp.json();
    } catch (err) {
      var httpErrorMessage = this.getErrorMessage(`HTTP${httpStatus}`);
      if (httpErrorMessage) {
        throw new Error(httpErrorMessage);
      }
      if (defaultData) {
        responseData = defaultData;
        responseData.isDefaultResponse = true;
        console.error(err);
      } else {
        throw new Error(
          `${baseError} \u041F\u043E\u0436\u0430\u043B\u0443\u0439\u0441\u0442\u0430, \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435 \u043A \u0441\u0435\u0442\u0438.`
        );
      }
    }

    return responseData;
  }
};

// --- React-контекст API-клиента ---

var ApiClientContext = $u.default.createContext({
  client: new UniQrApiClient(),
});

/** Провайдер API-клиента */
var ApiClientProvider = ({ children }) => {
  var { isEmbedded } = useEnv();
  var value = $u.default.useMemo(() => ({ client: new UniQrApiClient(isEmbedded) }), [isEmbedded]);

  return $u.default.createElement(ApiClientContext.Provider, { value: value }, children);
};

/** Хук: получить экземпляр API-клиента */
var useApiClient = () => {
  var ctx = $u.default.useContext(ApiClientContext);
  if (!ctx) throw "UniQrApiClientContext must be provided";
  return ctx.client;
};

// =============================================================================
// 21. КОНТЕКСТ СПОСОБОВ ОПЛАТЫ (PaymentMethods)
// =============================================================================

var nr = pe(me());

/**
 * Формирует URL платёжной страницы с параметрами
 */
var buildPaymentPageUrl = (paymentData, link) => {
  try {
    var pageUrl = new URL(link.href);
    var resultUrl = new URL(paymentData.paymentPageUrl ?? "");
    resultUrl.searchParams.set("qrcId", link.qrcId);
    resultUrl.searchParams.set("amount", paymentData.amount);
    resultUrl.searchParams.set("brandName", paymentData.brandName);
    for (var [key, value] of pageUrl.searchParams.entries()) {
      resultUrl.searchParams.set(key, value);
    }
    return resultUrl;
  } catch {
    return null;
  }
};

/** Проверяет URL по wildcard-паттерну */
var matchesWildcard = (url, pattern) =>
  new RegExp(`^${pattern.replace(/[?.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`).test(url);

/** Проверяет, разрешён ли URL платёжной страницы */
var isPaymentPageUrlAllowed = (url, rules) => {
  try {
    new URL(url);
  } catch {
    return false;
  }
  return !(
    rules?.block.some((pattern) => matchesWildcard(url, pattern)) ||
    !rules?.allow.some((pattern) => matchesWildcard(url, pattern))
  );
};

// --- Константы платёжных сервисов ---

/** ID сервиса СБП */
var SBP_SERVICE_ID = "PS0000000001";

/** ID сервиса Цифрового рубля */
var DR_SERVICE_ID = "PS0000000002";

/** Цвет Цифрового рубля */
var DR_COLOR = "rgb(230 57 70)";

// --- Аналитика кликов по способу оплаты ---

var getAnalyticsMethodName = (method, psId) => {
  switch (method) {
    case "DR":
      return "DR";
    case "SBP":
      return "SBP";
    default:
      return "PAYMENT_PRODUCT";
  }
};

/** Отправить аналитику клика по способу оплаты */
var trackPaymentProductClick = (method, productData) => {
  productData.ppId = normalizeBankId(productData.psId, productData.ppId);
  reachGoal(`UNIQR_${method}_PAYMENT_PRODUCT_CLICK`, {
    selectedMethod: method,
    selectedPsId: productData.psId,
    selectedPpId: productData.ppId,
    selectedPpName: productData.ppName,
  });
  if (method !== "LAST_USED") {
    reachGoal(`UNIQR_${getAnalyticsMethodName(method, productData.psId)}_CLICK_${productData.ppId}`);
  }
};

/** Отправить аналитику редиректа в приложение */
var trackPaymentRedirect = (psId, ppId, appLink) => {
  reachGoal(`UNIQR_PAYMENT_PRODUCT_REDIRECT_${normalizeBankId(psId, ppId)}`, {
    appLink: appLink,
  });
};

/** Отправить аналитику редиректа на платёжную страницу */
var trackPaymentPageRedirect = (url) => {
  reachGoal("UNIQR_PAYMENT_PAGE_REDIRECT", { paymentPageUrl: url });
};

/** Отправить аналитику ошибки редиректа на платёжную страницу */
var trackPaymentPageRedirectError = (url, message) => {
  reachGoal("UNIQR_PAYMENT_PAGE_REDIRECT_ERROR", {
    paymentPageUrl: url,
    message: message,
  });
};

/**
 * Нормализует ID банка (добавляет префикс "bank" если нужно)
 */
function normalizeBankId(psId, ppId) {
  if (ppId.startsWith("bank")) return ppId;
  return SBP_SERVICE_ID === psId || DR_SERVICE_ID === psId ? `bank${ppId}` : ppId;
}

// --- Предустановленные элементы меню ---

/** Статические описания нативных платёжных сервисов */
var NATIVE_PAY_SERVICES = {
  SBP: {
    id: "SBP",
    name: "\u0421\u0438\u0441\u0442\u0435\u043C\u0430 \u0431\u044B\u0441\u0442\u0440\u044B\u0445 \u043F\u043B\u0430\u0442\u0435\u0436\u0435\u0439",
    modalBackgroundColor: "#FAF7F3",
    modalBackgroundColorDark: "#13192A",
    isNative: true,
  },
  DR: {
    id: "DR",
    name: "\u0426\u0438\u0444\u0440\u043E\u0432\u043E\u0439 \u0440\u0443\u0431\u043B\u044C",
    modalBackgroundColor: "#D9D9D9",
    modalBackgroundColorDark: DR_COLOR,
    isNative: true,
  },
};

/** Нативные типы сервисов (СБП и ЦР) */
var NATIVE_SERVICE_TYPES = ["SBP", "DR"];

/** Все допустимые типы сервисов */
var ALLOWED_SERVICE_TYPES = ["SBP", "DR", "REGULAR", "AUTONOMIC"];

// =============================================================================
// 22. МОДЕЛЬ МЕНЮ СПОСОБОВ ОПЛАТЫ
// =============================================================================

/**
 * Класс: меню способов оплаты
 * Управляет списком кнопок главного меню и платёжных продуктов
 */
var PaymentMenu = class PaymentMenu {
  constructor(paymentServices, menuButtons) {
    this.paymentServices = paymentServices;

    // Формируем список кнопок главного меню
    this.menu = paymentServices
      .filter((svc) => NATIVE_SERVICE_TYPES.includes(svc.serviceType))
      .map((svc) => {
        var menuItem = NATIVE_PAY_SERVICES[svc.serviceType];
        menuItem.labelSecondary = svc.labelSecondary;
        menuItem.labelRight = svc.labelRight;
        return menuItem;
      });

    // Перестраиваем в правильном порядке
    this.menu = NATIVE_SERVICE_TYPES.filter((type) =>
      paymentServices.some((svc) => svc.serviceType === type)
    ).map((type) => NATIVE_PAY_SERVICES[type]);

    // Добавляем кастомные кнопки меню (если есть платёжные продукты для них)
    menuButtons.forEach((btn) => {
      if (paymentServices.some((svc) => svc.paymentProducts.some((pp) => pp.menuItemId === btn.id))) {
        this.menu.push(btn);
      }
    });

    // Собираем все платёжные продукты
    this.paymentProducts = [];
    var uniqueNames = new Set();

    paymentServices.forEach((svc) => {
      svc.paymentProducts?.forEach((product) => {
        // Продукт в главном меню
        if (product.menuItemId === "main") {
          if (!product.backgroundColor) {
            throw new Error(
              `\u0414\u043B\u044F \u043F\u043B\u0430\u0442\u0435\u0436\u043D\u043E\u0433\u043E \u043F\u0440\u043E\u0434\u0443\u043A\u0442\u0430 "${product.name}" \u0432 \u0433\u043B\u0430\u0432\u043D\u043E\u043C \u043C\u0435\u043D\u044E \u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D \u0446\u0432\u0435\u0442`
            );
          }
          this.menu.push({ ...product, paymentProduct: product });
          return;
        }

        // Проверяем существование кнопки меню
        if (!menuButtons.find((btn) => btn.id === product.menuItemId)) {
          throw new Error(
            `\u041D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430 \u043A\u043D\u043E\u043F\u043A\u0430 \u043C\u0435\u043D\u044E ${product.menuItemId}`
          );
        }

        if (!uniqueNames.has(product.name)) {
          uniqueNames.add(product.name);
          this.paymentProducts.push(product);
        }
      });
    });
  }

  static create(services, menuButtons) {
    if (!services || services.length === 0) {
      throw new Error(
        "\u0414\u043B\u044F \u043F\u043B\u0430\u0442\u0435\u0436\u043D\u043E\u0439 \u0441\u0441\u044B\u043B\u043A\u0438 \u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D\u043E \u043D\u0438 \u043E\u0434\u043D\u043E\u0433\u043E \u0441\u043F\u043E\u0441\u043E\u0431\u0430 \u043E\u043F\u043B\u0430\u0442\u044B"
      );
    }
    for (var svc of services) {
      if (!ALLOWED_SERVICE_TYPES.includes(svc.serviceType)) {
        throw new Error(
          `\u0414\u043B\u044F \u043F\u043B\u0430\u0442\u0435\u0436\u043D\u043E\u0439 \u0441\u0441\u044B\u043B\u043A\u0438 \u0443\u043A\u0430\u0437\u0430\u043D \u043D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u044B\u0439 \u0441\u0435\u0440\u0432\u0438\u0441 \u043E\u043F\u043B\u0430\u0442\u044B: ${svc.serviceType}`
        );
      }
    }
    return new PaymentMenu(services, menuButtons);
  }

  /** Получить кнопки главного меню */
  getMenu() {
    return this.menu;
  }

  /** Найти платёжный продукт по ID */
  getPaymentProduct(productId) {
    return this.paymentProducts.find((pp) => pp.id === productId);
  }

  /** Получить платёжные продукты для конкретной кнопки меню */
  getPaymentProductsFor(menuItemId) {
    return this.paymentProducts.filter((pp) => pp.menuItemId === menuItemId);
  }

  /** Получить все платёжные сервисы */
  getServices() {
    return this.paymentServices;
  }

  /** Нужен ли поиск для данного раздела */
  isSearchNeeded(menuItemId) {
    return !!(
      NATIVE_SERVICE_TYPES.includes(menuItemId) ||
      this.getPaymentProductsFor(menuItemId).length >= 5
    );
  }

  /** Получить предвыбранный сервис (если он один) */
  getPreselected(salesMode, features) {
    if (features && !(this.paymentServices.length > 1 || salesMode !== "REMOTE")) {
      if (this.paymentServices[0].serviceType === "SBP") return NATIVE_PAY_SERVICES.SBP;
      if (this.paymentServices[0].serviceType === "DR") return NATIVE_PAY_SERVICES.DR;
    }
  }
};

// =============================================================================
// 23. МОДЕЛЬ ПЛАТЁЖНОГО СЕРВИСА
// =============================================================================

/**
 * Класс: платёжный сервис (СБП, ЦР, REGULAR и т.д.)
 */
var PaymentService = class PaymentService {
  constructor(serviceId, serviceType, paymentProducts, showByDefault, labelSecondary, labelRight, membersOptions) {
    this.serviceId = serviceId;
    this.serviceType = serviceType;
    this.paymentProducts = paymentProducts;
    this.showByDefault = showByDefault;
    this.labelSecondary = labelSecondary;
    this.labelRight = labelRight;
    this.membersOptions = membersOptions;
  }

  static create(id, config) {
    if (!config) {
      throw new Error(
        `\u041D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430 \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u044F \u0434\u043B\u044F \u0441\u0435\u0440\u0432\u0438\u0441\u0430 \u043E\u043F\u043B\u0430\u0442\u044B "${id}"`
      );
    }

    var { type, paymentProducts } = config;
    return new PaymentService(
      id,
      type,
      paymentProducts?.map((pp) => ({ ...pp, paymentServiceId: id })) ?? [],
      !!config.showByDefault,
      config.labelSecondary,
      config.labelRight,
      config.membersOptions
    );
  }

  get id() {
    return this.serviceId;
  }
};

/**
 * Сортирует сервисы: сначала те, что указаны в priorityIds, затем остальные
 */
var sortServicesByPriority = (services, priorityIds) => {
  if (!Array.isArray(priorityIds) || priorityIds.length === 0) return services;

  var prioritized = [];
  var remaining = [...services];

  for (var id of priorityIds) {
    var index = remaining.findIndex((svc) => svc.id === id);
    if (index < 0) continue;
    prioritized.push(remaining[index]);
    remaining.splice(index, 1);
  }

  return [...prioritized, ...remaining];
};

// =============================================================================
// 24. ЗАГРУЗЧИК ДАННЫХ О СПОСОБАХ ОПЛАТЫ
// =============================================================================

/**
 * Загружает информацию о платёжной ссылке и доступных способах оплаты
 */
var PaymentMethodsLoader = class {
  constructor(client, operationType) {
    this.client = client;
    this.operationType = operationType;
  }

  async getPaymentLinkInfo(qrcId) {
    var [servicesResponse] = await Promise.all([
      this.client.getPaymentServices(),
      this.client.loadConfig(),
    ]);

    // Для некоторых типов операций info-запрос отключается
    var skipC2g =
      this.operationType === "c2g" && !servicesResponse.data?.features?.c2gLinkInfo;
    var skipB2b =
      this.operationType === "b2b" && !servicesResponse.data?.features?.b2bLinkInfo;

    if (skipC2g || skipB2b) {
      return {
        amount: "",
        brandName: "",
        salesMode: "REMOTE",
        legalId: void 0,
        merchantId: void 0,
        linkPaymentServiceIds: [SBP_SERVICE_ID],
        menu: PaymentMenu.create(
          [PaymentService.create(SBP_SERVICE_ID, { type: "SBP" })],
          []
        ),
        features: { preselectRemote: true },
        paymentPageUrl: void 0,
      };
    }

    return this.client.getPaymentLinkInfo(qrcId).then((linkInfo) => {
      var { paymentServices, menu } = servicesResponse.data;
      var allServices = paymentServices.map((svc) => PaymentService.create(svc.id, svc));
      var linkedServiceIds = linkInfo.data.payServices?.map((svc) => svc.id) ?? [];

      if (linkInfo.isDefaultResponse) {
        captureEvent("UPC_FALLBACK_TO_DEFAULT_PAY_SERVICES", {
          operationType: this.operationType,
        });
      }

      return {
        amount: linkInfo.data.amount,
        brandName: linkInfo.data.brandName,
        salesMode: linkInfo.data.salesMode,
        legalId: linkInfo.data.legalId,
        merchantId: linkInfo.data.merchantId,
        linkPaymentServiceIds: linkedServiceIds,
        menu: buildPaymentMenu(allServices, linkedServiceIds, menu),
        features: servicesResponse.data.features,
        paymentPageUrl: linkInfo.data.paymentPageUrl,
      };
    });
  }
};

/** Строит меню оплаты из сервисов и конфигурации */
var buildPaymentMenu = (allServices, linkedServiceIds, menuConfig) =>
  PaymentMenu.create(
    sortServicesByPriority(
      allServices.filter((svc) =>
        linkedServiceIds.length === 0 ? svc.showByDefault : linkedServiceIds.includes(svc.id)
      ),
      linkedServiceIds
    ),
    menuConfig
  );

// --- React-контекст способов оплаты ---

var RETRY_DELAY_MS = 1000;

var PaymentMethodsContext = nr.default.createContext({
  loading: false,
  retry: () => {},
});

/** Провайдер контекста способов оплаты */
var PaymentMethodsProvider = ({ children }) => {
  var paymentData = usePaymentMethodsLoader();
  return nr.default.createElement(
    PaymentMethodsContext.Provider,
    { value: paymentData },
    children
  );
};

/**
 * Хук: получить данные о способах оплаты
 * @returns {{ data: object, loading: boolean, error: string, errorCode: string, retry: function }}
 */
var usePaymentMethods = () => {
  var ctx = nr.default.useContext(PaymentMethodsContext);
  if (!ctx) throw "PaymentMethodsContext must be provided";
  return ctx;
};

/**
 * Хук: загрузка данных о способах оплаты
 * Выполняет запрос при монтировании и при повторных попытках
 */
var usePaymentMethodsLoader = () => {
  var client = useApiClient();
  var link = useLink();
  var operationType = useOperationType();
  var loader = nr.default.useMemo(() => new PaymentMethodsLoader(client, operationType), [client]);
  var { isEmbedded, isDark } = useEnv();

  var [retryCount, setRetryCount] = nr.default.useState(0);
  var [isRetrying, setRetrying] = nr.default.useState(false);
  var [isLoading, setLoading] = nr.default.useState(true);
  var [error, setError] = nr.default.useState("");
  var [errorCode, setErrorCode] = nr.default.useState("");
  var [data, setData] = nr.default.useState();

  nr.default.useEffect(() => {
    setError("");
    setErrorCode("");
    setLoading(true);

    loader
      .getPaymentLinkInfo(link.qrcId)
      .then((paymentData) => {
        var finalize = () => {
          setLoading(false);
          setData(paymentData);
          if (!isEmbedded) setThemeColor(isDark ? "#1D1346" : "#4C63AD");
        };

        // Если есть платёжная страница — редиректим
        if (!isEmbedded && paymentData.paymentPageUrl) {
          var { paymentPageUrls } = client.getConfig();
          var { paymentPageUrl } = paymentData;

          if (!isPaymentPageUrlAllowed(paymentPageUrl, paymentPageUrls)) {
            trackPaymentPageRedirectError(paymentPageUrl, "not allowed URL");
            return finalize();
          }

          var redirectUrl = buildPaymentPageUrl(paymentData, link);
          if (!redirectUrl) {
            trackPaymentPageRedirectError(paymentPageUrl, "invalid URL");
            return finalize();
          }

          trackPaymentPageRedirect(redirectUrl.href);
          window.location = redirectUrl.href;
          return;
        }

        return finalize();
      })
      .catch((err) => {
        setLoading(false);
        var message = "message" in err ? err.message : String(err);
        setError(message);
        if ("code" in err) {
          setErrorCode(err.code);
          reachGoal(`UNIQR_LINK_INFO_BUSINESS_ERROR_${err.code}`);
        } else {
          captureException(new Error(message));
        }
      });
  }, [retryCount]);

  var retry = nr.default.useCallback(() => {
    setRetrying(true);
    setTimeout(() => {
      setRetrying(false);
      setRetryCount((count) => count + 1);
    }, RETRY_DELAY_MS);
  }, [setRetryCount]);

  return {
    data: data,
    loading: !!(isLoading || isRetrying),
    error: error,
    errorCode: errorCode,
    retry: retry,
  };
};

// =============================================================================
// 25. UI-КОМПОНЕНТЫ ВИДЖЕТА ОПЛАТЫ
// =============================================================================

var no = pe(me());

// --- Заголовок с суммой и названием ---

var dS = pe(me());

/** Компонент: заголовок «Выберите способ оплаты» */
var PaymentMethodsHeader = ({ paymentData, insteadOfPaymentInfo }) => {
  if (!paymentData) return null;
  var hasInfo = !!(paymentData.amount || paymentData.brandName);

  if ((insteadOfPaymentInfo && hasInfo) || (!insteadOfPaymentInfo && !hasInfo)) return null;

  return dS.default.createElement(
    "div",
    {
      className: joinClassNames(
        "font-semibold",
        insteadOfPaymentInfo ? "text-[24px] leading-[28px]" : "text-[20px] leading-[24px]"
      ),
      "data-testid": "uniqr-header",
    },
    "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 ",
    insteadOfPaymentInfo ? dS.default.createElement("br", { className: "md:hidden" }) : "",
    "\u0441\u043F\u043E\u0441\u043E\u0431 \u043E\u043F\u043B\u0430\u0442\u044B"
  );
};

// --- Символ рубля ---

var fS = pe(me());

var RubleSign = () =>
  fS.default.createElement(
    "svg",
    { width: "18", height: "23", viewBox: "0 0 18 23", fill: "none" },
    fS.default.createElement("path", {
      d: "M3.30743 23.0001V0.1521H9.32344C12.1181 0.1521 14.1874 0.717433 15.5314 1.8481C16.8968 2.97877 17.5794 4.62143 17.5794 6.7761C17.5794 8.22677 17.2488 9.47477 16.5874 10.5201C15.9261 11.5441 14.9448 12.3334 13.6434 12.8881C12.3634 13.4428 10.7741 13.7201 8.87544 13.7201H6.18744V23.0001H3.30743ZM0.523438 18.6481V16.5681H11.4674V18.6481H0.523438ZM0.523438 13.7201V11.2881H7.85144V13.7201H0.523438ZM8.45944 11.2881C9.76078 11.2881 10.8594 11.1494 11.7554 10.8721C12.6728 10.5948 13.3768 10.1361 13.8674 9.4961C14.3581 8.8561 14.6034 7.98143 14.6034 6.8721C14.6034 5.42143 14.1554 4.3441 13.2594 3.6401C12.3634 2.9361 10.9661 2.5841 9.06744 2.5841H6.18744V11.2881H8.45944Z",
      fill: "white",
    })
  );

// --- Информация о платеже (сумма + название) ---

var PaymentInfo = () => {
  var { data } = usePaymentMethods();

  return no.default.createElement(
    no.default.Fragment,
    null,
    no.default.createElement(PaymentMethodsHeader, {
      paymentData: data,
      insteadOfPaymentInfo: true,
    }),
    no.default.createElement(AmountDisplay, { value: data?.amount }),
    no.default.createElement(BrandNameDisplay, { value: data?.brandName })
  );
};

/** Отображение суммы платежа */
var AmountDisplay = ({ value }) =>
  value
    ? no.default.createElement(
        "div",
        { className: "flex items-center gap-1" },
        no.default.createElement(
          "span",
          { className: "text-[32px] leading-none" },
          value.slice(0, -2),
          ",",
          value.slice(-2)
        ),
        " ",
        no.default.createElement(RubleSign, null)
      )
    : null;

/** Отображение названия бренда */
var BrandNameDisplay = ({ value }) =>
  value
    ? no.default.createElement(
        "div",
        {
          className:
            "w-2/3 overflow-hidden text-ellipsis whitespace-nowrap text-sm md:w-full",
        },
        value.toUpperCase() ?? ""
      )
    : null;

// --- Общие UI-компоненты ---

var ot = pe(me());

var pS = pe(me());

/** Блок ошибки (красный) */
var ErrorBlock = ({ children }) =>
  pS.default.createElement(
    "div",
    { className: "rounded-xl bg-red-100 px-4 py-4 text-center dark:bg-red-900" },
    pS.default.createElement("p", null, children)
  );

var mS = pe(me());

/** Полноэкранный центрированный контейнер */
var FullscreenCenter = ({ children }) =>
  mS.default.createElement(
    "div",
    {
      className:
        "fixed inset-0 flex items-center justify-center bg-uniqr-menu text-on-uniqr-menu compact:absolute",
    },
    mS.default.createElement(
      "div",
      { className: "w-content-uniqr flex flex-col gap-6" },
      children
    )
  );

// --- Контекст выбора способа оплаты ---

var ml = pe(me());

var PaymentMethodSelectorContext = ml.default.createContext({
  selectedItem: null,
  setSelectedItem: () => {},
});

/** Провайдер контекста выбора способа оплаты */
var PaymentMethodSelector = ({ children }) => {
  var [selectedItem, setSelectedItem] = ml.default.useState(null);
  var value = ml.default.useMemo(
    () => ({ selectedItem, setSelectedItem }),
    [selectedItem]
  );
  return ml.default.createElement(
    PaymentMethodSelectorContext.Provider,
    { value: value },
    children
  );
};

/** Хук: получить контекст выбора */
var usePaymentMethodSelector = () => {
  var ctx = ml.default.useContext(PaymentMethodSelectorContext);
  if (!ctx) throw "PaymentMethodSelectorContext must be provided";
  return ctx;
};

// --- Sticky-обёртка ---

var ks = pe(me());

/** Компонент: sticky-контейнер с детектором «прилипания» */
var StickyWrapper = ({ children, className, disabled }) => {
  var id = ks.default.useId();
  var [isSticked, setSticked] = ks.default.useState(false);

  ks.default.useEffect(() => {
    var element = document.getElementById(id);
    if (!element) return;

    var observer = new IntersectionObserver(
      ([entry]) => {
        setSticked(entry.intersectionRatio < 1);
      },
      { threshold: [1] }
    );

    observer.observe(element);
    return () => observer.unobserve(element);
  }, []);

  if (disabled) return ks.default.createElement(ks.default.Fragment, null, children);

  return ks.default.createElement(
    "div",
    {
      id: id,
      className: joinClassNames(className, isSticked && "sticked", "sticky -top-[1px] z-20"),
    },
    children
  );
};

// --- Параметры виджета ---

var rt = pe(me());
var nt = pe(me());

/** Читает и валидирует параметры встроенного виджета */
var readWidgetParams = () => {
  var upc = window.upc;
  if (!upc) {
    return { errors: ["widget has not been initialized"], data: void 0 };
  }

  var params = upc.p;
  var validationErrors = validateParams(params, {
    elementId: params.mode === "data" ? "any" : "string",
    payload: "string",
    mode: "optionalString",
    style: "optionalObject",
    labels: "optionalObject",
    loaded: params.mode === "data" ? "function" : "any",
  });

  if (validationErrors.length > 0) {
    return { errors: validationErrors, data: void 0 };
  }

  return {
    errors: void 0,
    data: {
      elementId: params.elementId,
      payload: new URL(params.payload),
      theme: params.theme,
      mode: (params?.mode || "").toLowerCase(),
      style: params.style || {},
      labels: params.labels || {},
      loaded: params.loaded || (() => {}),
      wgUrl: params.wgUrl || "https://qr.nspk.ru",
    },
  };
};

/** Кэш параметров виджета */
var cachedWidgetParams;

var getWidgetParams = () => {
  if (cachedWidgetParams) return cachedWidgetParams;
  var result = readWidgetParams();
  if (!result.errors) {
    cachedWidgetParams = result.data;
    return cachedWidgetParams;
  }
};

/** Валидация параметров */
function validateParams(params, schema) {
  if (typeof params != "object") return ["invalid options object"];

  var errors = [];
  for (var key of Object.keys(schema)) {
    switch (schema[key]) {
      case "string":
        if (!isNonEmptyString(params[key])) errors.push(`${key} must be a string`);
        break;
      case "function":
        if (!isFunction(params[key])) errors.push(`${key} must be a function`);
        break;
      case "optionalString":
        if (!isOptionalString(params[key])) errors.push(`${key} must be a string`);
        break;
      case "optionalObject":
        if (!isOptionalObject(params[key])) errors.push(`${key} must be an object`);
        break;
      case "any":
        break;
    }
  }
  return errors;
}

function isNonEmptyString(val) {
  return !(!val || typeof val != "string");
}

function isFunction(val) {
  return !(!val || typeof val != "function");
}

function isOptionalString(val) {
  return !(val != null && typeof val != "string");
}

function isOptionalObject(val) {
  return !(val != null && typeof val != "object");
}

// --- CSS-переменные для кастомизации ---

var LIGHT_THEME_VARS = {};

var DARK_THEME_VARS = {
  "input-bg": "#CCCCCC15",
  "menu-bg": "#13192A",
  "menu-color": "#E6E6E6",
  "menuButton-bg": "#1D263F",
  "menuLogo-bg": "#ffffff",
  "subMenuList-bg": "#1D263F",
};

/**
 * Парсит CSS-переменные из URL-параметров вида wg_menu=bg:#333;color:#fff
 */
var parseStyleParams = (prefix, searchParams) => {
  var styles = {};
  searchParams
    .get(`wg_${prefix}`)
    ?.split(";")
    ?.forEach((pair) => {
      var [prop, val] = pair.split(":");
      styles[`${prefix}-${prop}`] = val;
    });
  return styles;
};

/** Собирает все CSS-переменные из URL-параметров */
var getUrlStyleOverrides = () => {
  var params = new URL(location.href).searchParams;
  return {
    ...parseStyleParams("menu", params),
    ...parseStyleParams("menuButton", params),
    ...parseStyleParams("menuLogo", params),
    ...parseStyleParams("menuHeader", params),
    ...parseStyleParams("menuArrow", params),
    ...parseStyleParams("menuLabelSecondary", params),
    ...parseStyleParams("menuLabelRight", params),
  };
};

/** Применяет CSS-переменные к document */
var applyThemeVariables = (vars) => {
  var merged = { ...vars, ...getUrlStyleOverrides() };
  Object.keys(merged).forEach((key) => {
    var cssVar = `--uniqr-${key}`;
    if (!document.documentElement.style.getPropertyValue(cssVar)) {
      document.documentElement.style.setProperty(cssVar, merged[key]);
    }
  });
};

/** Применяет тему (светлую или тёмную) */
var applyTheme = (isDark) => {
  applyThemeVariables(isDark ? DARK_THEME_VARS : LIGHT_THEME_VARS);
};

/**
 * Получить кастомный лейбл из параметров виджета или URL
 */
var getCustomLabel = (itemId, labelName) => {
  var widgetParams = getWidgetParams();
  if (widgetParams) {
    return widgetParams.labels[itemId]?.[labelName] ?? "";
  }
  return new URL(location.href).searchParams.get(`wg_${itemId}-${labelName}`) ?? "";
};

/** Получить вторичный лейбл для элемента меню */
var getMenuItemSecondaryLabel = (item) => getCustomLabel(item.id, "labelSecondary") || item.labelSecondary;

/** Получить правый лейбл для элемента меню */
var getMenuItemRightLabel = (item) => getCustomLabel(item.id, "labelRight") || item.labelRight;

// =============================================================================
// 26. КОМПОНЕНТЫ КНОПОК СПОСОБОВ ОПЛАТЫ
// =============================================================================

var VR = pe(me());
var qu = pe(me());

/**
 * Добавляет paymentServiceId к URL для сервисов, требующих это
 */
var addPaymentServiceIdToUrl = (url, serviceId) => {
  var parsed = new URL(url);
  parsed.searchParams.set("paymentServiceId", serviceId);
  return parsed.href;
};

/**
 * Создаёт функцию для формирования URL банковского приложения
 * с учётом типа платёжного сервиса
 */
var makeGetBankAppUrl = (paymentService) => {
  if (paymentService.serviceType === "REGULAR") {
    throw new Error(`makeGetDboUrl: unknown pay service: ${paymentService.id}`);
  }
  return (link, bank) => {
    var url = buildBankUrl(link, bank.url);
    return shouldAddServiceId(paymentService, bank)
      ? addPaymentServiceIdToUrl(url, paymentService.id)
      : url;
  };
};

var shouldAddServiceId = (service, bank) =>
  !!(
    service.serviceType === "DR" ||
    (service.serviceType === "SBP" &&
      service.membersOptions?.some(
        (opt) => opt.id === bank.id && opt.sendPaymentServiceId
      ))
  );

// --- Хранилище последних использованных способов оплаты ---

var MAX_RECENT_PAYMENT_METHODS = 30;

/**
 * Класс: менеджер недавних платёжных продуктов
 */
var RecentPaymentMethods = class {
  constructor(storage, universalLink) {
    this.storage = storage;
    this.universalLink = universalLink;
  }

  get() {
    return this.storage.get();
  }

  /**
   * Получить последние использованные платёжные продукты
   * @param {Array} services — доступные платёжные сервисы
   * @param {Array} banks — список банков
   * @returns {Array|undefined}
   */
  getLastUsed(services, banks) {
    var recentProducts = this.storage
      .get()
      .filter((item) => services.some((svc) => svc.id === item.payServiceId))
      .map((item) => {
        var service = services.find((svc) => svc.id === item.payServiceId);
        if (!service) return;

        // Ищем среди продуктов сервиса
        var product = service?.paymentProducts.find((pp) => pp.id === item.paymentProductId);
        if (product) return product;

        // Ищем среди банков
        var bank = banks.find(
          (b) => b.id === item.paymentProductId || `bank${b.id}` === item.paymentProductId
        );
        if (bank) {
          return {
            id: item.paymentProductId,
            name: bank.name,
            logoURL: bank.logo,
            menuItemId: "",
            paymentServiceId: item.payServiceId,
            appLinkTemplate: makeGetBankAppUrl(service)(this.universalLink, bank),
          };
        }
      })
      .filter(Boolean)
      .slice(0, 2);

    if (recentProducts.length !== 0) return recentProducts;
  }

  /** Добавить недавний платёжный продукт */
  add(payServiceId, paymentProductId) {
    this.storage.set(
      [
        { payServiceId, paymentProductId },
        ...this.storage
          .get()
          .filter(
            (item) =>
              item.payServiceId !== payServiceId || item.paymentProductId !== paymentProductId
          ),
      ].slice(0, MAX_RECENT_PAYMENT_METHODS)
    );
  }
};

var jR = pe(me());

var recentPaymentStorage = Storage.create("recentPS", []);

/** Хук: менеджер недавних платежей */
var useRecentPayments = () => {
  var link = useLink();
  return jR.default.useMemo(() => new RecentPaymentMethods(recentPaymentStorage, link), [link]);
};

// --- Переход в платёжное приложение ---

/**
 * Формирует URL для платёжного продукта
 */
function buildPaymentProductUrl(product, qrcId) {
  if (!product.appLinkTemplate) return;
  var url = product.appLinkTemplate.replace("{qrcId}", qrcId);
  return [SBP_SERVICE_ID, DR_SERVICE_ID].includes(product.paymentServiceId)
    ? url
    : addPaymentServiceIdToUrl(url, product.paymentServiceId);
}

/**
 * Хук: логика перехода в платёжное приложение
 * Формирует URL, отправляет аналитику, при необходимости запрашивает appLink через API
 */
var usePaymentProductRedirect = (paymentProduct) => {
  var client = useApiClient();
  var { qrcId } = useLink();
  var recent = useRecentPayments();
  var [, setSelectedApp] = useSelectedApp();

  var [isLoading, setLoading] = qu.default.useState(false);
  var [error, setError] = qu.default.useState("");

  qu.default.useEffect(() => {
    if (error) alert(error);
  }, [error]);

  var directUrl = buildPaymentProductUrl(paymentProduct, qrcId);

  var execute = qu.default.useCallback(() => {
    setError("");

    var { paymentServiceId, id } = paymentProduct;

    trackPaymentProductClick(getPaymentMethodType(paymentServiceId), {
      psId: paymentServiceId,
      ppId: id,
      ppName: paymentProduct.name,
    });

    recent.add(paymentServiceId, id);

    var onRedirect = (appLink) => {
      trackPaymentRedirect(paymentServiceId, id, appLink);
      setSelectedApp({
        name: paymentProduct.name,
        logoURL: paymentProduct.logoURL,
        url: appLink,
      });
    };

    // Если URL известен заранее — переходим сразу
    if (directUrl) {
      onRedirect(directUrl);
      return;
    }

    // Иначе запрашиваем у API
    setLoading(true);
    return client
      .proceedToPayApp(qrcId, { paymentProductId: id })
      .then((response) => {
        onRedirect(response.data.appLink);
        window.location = response.data.appLink;
      })
      .catch((err) => {
        if ("message" in err) setError(err.message);
        else setError("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u0441\u0441\u044B\u043B\u043A\u0443 \u0432 \u043F\u043B\u0430\u0442\u0435\u0436\u043D\u043E\u0435 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [qrcId, paymentProduct.id]);

  return {
    loading: isLoading,
    error: error,
    execute: execute,
    href: directUrl,
  };
};

/** Определяет тип метода оплаты для аналитики */
function getPaymentMethodType(payServiceId) {
  if (payServiceId === SBP_SERVICE_ID) return "SBP";
  if (payServiceId === DR_SERVICE_ID) return "DR";
  return "PAYMENT_SERVICE";
}

/**
 * Компонент-ссылка на платёжный продукт
 * Обрабатывает клик, показывает loading-анимацию
 */
var PaymentProductLink = ({ children, className, onClick, paymentProduct, ...rest }) => {
  var { loading, execute, href } = usePaymentProductRedirect(paymentProduct);

  return VR.default.createElement(
    "a",
    {
      onClick: (e) => {
        if (loading) return;
        onClick?.(e);
        execute();
      },
      href: href,
      target: getLinkTarget(href),
      className: joinClassNames(loading && "animate-pulse", className),
      ...rest,
    },
    children
  );
};

// =============================================================================
// 27. A/B ТЕСТИРОВАНИЕ
// =============================================================================

var ZR = pe(me());
var Ci = pe(me());

/** Контекст A/B теста */
var AbTestContext = Ci.default.createContext({
  variant: "A",
  config: null,
});

/** Провайдер A/B теста */
var AbTestProvider = ({ children }) => {
  var [variant, setVariant] = Ci.default.useState("A");
  var [config, setConfig] = Ci.default.useState(null);
  var link = useLink();
  var { isEmbedded } = useEnv();

  Ci.default.useEffect(() => {
    fetch(new URL("proxyapp/abConfig.json", getQrBaseUrl(isEmbedded)).href)
      .then((r) => r.json())
      .then((abConfig) => {
        setConfig(abConfig);
        var { variants, charNumber } = abConfig;
        var char = link.qrcId[charNumber - 1];

        for (var variantKey of Object.keys(variants)) {
          if (variants[variantKey]?.map(String).includes(char)) {
            setVariant(variantKey);
            sendMetrikaParams({ variant: variantKey });
            break;
          }
        }
      });
  }, []);

  return Ci.default.createElement(
    AbTestContext.Provider,
    { value: { variant, config } },
    children
  );
};

/** Хук: получить текущий вариант A/B теста */
var useAbVariant = () => {
  var ctx = Ci.default.useContext(AbTestContext);
  if (!ctx) throw "AbContext must be provided";
  return ctx.variant;
};

/** Хук: получить конфигурацию A/B теста */
var useAbConfig = () => {
  var ctx = Ci.default.useContext(AbTestContext);
  if (!ctx) throw "AbContext must be provided";
  return ctx.config;
};

// --- Получение контента по варианту A/B ---

var getVariantValue = (values, variant) => values[variant] || "";

var isAbTestApplicable = (config, merchantId, legalId) => {
  var filter = config?.filter;
  if (!filter?.enabled || (!filter.merchantIdList?.length && !filter.legalIdList?.length)) {
    return true;
  }
  var merchantMatch = merchantId && filter.merchantIdList?.includes(merchantId);
  var legalMatch = legalId && filter.legalIdList?.includes(legalId);
  return merchantMatch || legalMatch;
};

/**
 * Хук: получить значение контента для текущего варианта A/B теста
 */
function useAbContent(content) {
  var paymentData = usePaymentMethods();
  var variant = useAbVariant();
  var config = useAbConfig();
  var merchantId = paymentData.data?.merchantId;
  var legalId = paymentData.data?.legalId;

  if (!content) return "";
  if (typeof content == "string") return content;
  if (!config) return getVariantValue(content, "A");

  var isApplicable = isAbTestApplicable(config, merchantId, legalId);

  if (isApplicable && config.filter?.enabled) {
    reachGoal("UNIQR_AB_TEST_FOR_LEGAL_STARTED", { variant });
  }

  return getVariantValue(content, isApplicable ? variant : "A");
}

/** Компонент: рендерит HTML-контент из A/B конфигурации */
var AbContent = ({ value }) => {
  if (!value) return null;
  var html = useAbContent(value);
  return ZR.default.createElement("div", { dangerouslySetInnerHTML: { __html: html } });
};

// =============================================================================
// 28. ИКОНКИ ПЛАТЁЖНЫХ СЕРВИСОВ
// =============================================================================

var Yu = pe(me());
var yS = pe(me());

/** SVG-иконка Цифрового рубля */
var DigitalRubleIcon = ({ className, fill }) =>
  yS.default.createElement(
    "svg",
    { viewBox: "0 0 32 32", fill: "none", className: className },
    yS.default.createElement("path", {
      d: "M27.3169 4.68315C24.2966 1.66292 20.2787 0 16 0C11.7213 0 7.71236 1.66292 4.68315 4.68315C1.66292 7.70337 0 11.7213 0 16C0 20.2787 1.66292 24.2876 4.68315 27.3169C7.70337 30.3371 11.7213 32 16 32C20.2787 32 24.2876 30.3371 27.3169 27.3169C30.3371 24.2966 32 20.2787 32 16C32 11.7213 30.3371 7.70337 27.3169 4.68315ZM7.9191 4.3236V14.5438H1.87865C2.31011 10.3101 4.60225 6.62472 7.9191 4.3236ZM7.9191 20.3685H2.48989C2.18427 19.4337 1.97753 18.4629 1.87865 17.4562H7.9191V20.3685ZM3.81124 23.2899H7.9191V27.6764C6.25618 26.5258 4.85393 25.0247 3.81124 23.2899ZM16 30.1933C14.1753 30.1933 12.4315 29.8517 10.8315 29.2225V23.2809H17.4652V20.3685H10.8315V17.4562L14.7596 17.4652C21.2404 17.4652 24.009 14.1483 24.009 10.1213C24.009 6.09438 21.7438 2.84045 14.7596 2.84045L10.5708 2.8764C12.2427 2.18427 14.0764 1.80674 15.991 1.80674C23.8292 1.80674 30.1933 8.1618 30.1933 16.009C30.1933 23.8562 23.8472 30.1933 16 30.1933ZM10.8404 14.5438V5.79775L14.9483 5.77079C18.9483 5.77079 20.7101 7.41573 20.7101 10.2292C20.7101 13.0427 18.6966 14.5528 14.6966 14.5528L10.8404 14.5438Z",
      fill: fill || DR_COLOR,
    })
  );

var Ih = pe(me());

/** Компонент: изображение с фоллбэком */
var ImageWithFallback = ({ url }) => {
  var [hasError, setError] = Ih.default.useState(false);
  return hasError
    ? Ih.default.createElement(BankPlaceholderIcon, { className: "h-full w-full" })
    : Ih.default.createElement("img", {
        src: url,
        onError: () => setError(true),
        className: "h-full w-full",
      });
};

/** Компонент: иконка элемента меню (СБП / ЦР / кастомный лого) */
var MenuItemIcon = ({ menuItem, transparent }) => {
  var renderIcon = () => {
    if (menuItem.id === "SBP") {
      return Yu.default.createElement(SbpLogo, { logoOnly: true, className: "m-[3px]" });
    }
    if (menuItem.id === "DR") {
      return Yu.default.createElement(DigitalRubleIcon, { className: "m-[3px]" });
    }
    if (menuItem.logoURL) {
      return Yu.default.createElement(ImageWithFallback, { url: menuItem.logoURL });
    }
    throw new Error(
      `\u041D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D \u043B\u043E\u0433\u043E\u0442\u0438\u043F \u0434\u043B\u044F \u043A\u043D\u043E\u043F\u043A\u0438 \u043C\u0435\u043D\u044E ${menuItem.id}`
    );
  };

  return Yu.default.createElement(
    "div",
    {
      className: joinClassNames(
        "size-uniqr-menu-logo shrink-0 overflow-hidden rounded-[10px]",
        transparent ? "" : "bg-uniqr-menu-logo"
      ),
    },
    renderIcon()
  );
};

// =============================================================================
// 29. КНОПКИ ГЛАВНОГО МЕНЮ
// =============================================================================

/**
 * Компонент: кнопка способа оплаты в главном меню
 * Может быть навигационной (открывает подменю) или прямой (переходит к оплате)
 */
var MenuButton = ({ menuItem, largeFontSize = false }) =>
  menuItem.paymentProduct
    ? nt.default.createElement(DirectPaymentButton, { menuItem, largeFontSize })
    : nt.default.createElement(NavigationButton, { menuItem, largeFontSize });

/** Навигационная кнопка — открывает список банков */
var NavigationButton = ({ menuItem, largeFontSize }) => {
  var { setSelectedItem } = usePaymentMethodSelector();
  return nt.default.createElement(MenuButtonContent, {
    onClick: () => setSelectedItem(menuItem),
    menuItem: menuItem,
    largeFontSize: largeFontSize,
  });
};

/** Кнопка прямой оплаты — сразу переходит в приложение */
var DirectPaymentButton = ({ menuItem, largeFontSize }) => {
  if (!menuItem.paymentProduct) {
    throw new Error("PaymentProductButton: paymentProduct required in menuItem");
  }
  return nt.default.createElement(
    PaymentProductLink,
    { paymentProduct: menuItem.paymentProduct },
    nt.default.createElement(MenuButtonContent, { menuItem, largeFontSize })
  );
};

/** Внутренний контент кнопки меню */
var MenuButtonContent = ({ menuItem, onClick, largeFontSize }) =>
  nt.default.createElement(
    MenuButtonWrapper,
    {
      onClick: onClick,
      className: "bg-uniqr-menu-button text-on-uniqr-menu",
    },
    nt.default.createElement(
      "div",
      { className: "flex items-center gap-payment-button" },
      nt.default.createElement(MenuItemIcon, { menuItem: menuItem }),
      nt.default.createElement(
        "div",
        { className: "flex min-w-0 grow" },
        nt.default.createElement(
          "div",
          {
            className: joinClassNames(
              "grow overflow-hidden text-ellipsis whitespace-pre",
              largeFontSize ? "text-lg" : "text-uniqr-menu-label"
            ),
          },
          menuItem.name,
          nt.default.createElement(
            "div",
            { className: "text-xs text-uniqr-menu-label-secondary" },
            nt.default.createElement(AbContent, { value: getMenuItemSecondaryLabel(menuItem) })
          )
        ),
        nt.default.createElement(
          "div",
          { className: "flex items-center" },
          nt.default.createElement(
            "div",
            { className: "text-uniqr-menu-label-right" },
            nt.default.createElement(AbContent, { value: getMenuItemRightLabel(menuItem) })
          ),
          !menuItem.paymentProduct &&
            nt.default.createElement(ChevronRight, {
              className: "-mr-1 size-uniqr-menu-arrow shrink-0 text-uniqr-menu-arrow",
              thin: true,
            })
        )
      )
    )
  );

/** Скелетон кнопки меню (загрузка) */
var MenuButtonSkeleton = () =>
  nt.default.createElement(
    MenuButtonWrapper,
    { className: "bg-gray-100 dark:bg-gray-800" },
    nt.default.createElement(
      "div",
      { className: "flex items-center gap-4" },
      nt.default.createElement("div", {
        className: "h-10 w-10 animate-pulse rounded-full bg-gray-300 dark:bg-gray-600",
      }),
      nt.default.createElement(
        "div",
        { className: "flex flex-col gap-2" },
        nt.default.createElement("div", {
          className: "h-4 w-20 animate-pulse rounded-xl bg-gray-300 dark:bg-gray-600",
        }),
        nt.default.createElement("div", {
          className: "h-4 w-14 animate-pulse rounded-xl bg-gray-300 dark:bg-gray-600",
        })
      )
    )
  );

/** Обёртка кнопки (card с тенью и скруглением) */
var MenuButtonWrapper = ({ children, className, ...rest }) =>
  nt.default.createElement(
    "div",
    {
      className: joinClassNames(
        className,
        "rounded-payment-button p-payment-button",
        "overflow-hidden shadow-menu-button"
      ),
      ...rest,
    },
    children
  );

// --- Заголовок секции ---

var tN = pe(me());

/** Компонент: заголовок секции (маленький серый текст) */
var SectionLabel = ({ children, className, style }) =>
  tN.default.createElement(
    "div",
    { style: style, className: joinClassNames("text-xs tracking-wider", className) },
    children
  );

// =============================================================================
// 30. ГЛАВНОЕ МЕНЮ СПОСОБОВ ОПЛАТЫ
// =============================================================================

/** Компонент: полный список кнопок меню */
var MainMenu = () => {
  var { loading, error, retry, data } = usePaymentMethods();

  // Ошибка
  if (error) {
    return rt.default.createElement(
      rt.default.Fragment,
      null,
      rt.default.createElement(
        "div",
        { className: "flex flex-col items-center gap-6 rounded-lg bg-red-100 px-4 py-4" },
        rt.default.createElement("p", null, error)
      ),
      rt.default.createElement(
        "div",
        null,
        rt.default.createElement(
          "button",
          {
            className:
              "w-full rounded border px-4 py-2 disabled:animate-pulse disabled:bg-gray-100",
            disabled: loading,
            onClick: retry,
          },
          "\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C"
        )
      )
    );
  }

  // Загрузка
  if (!data || loading) {
    return rt.default.createElement(
      "div",
      { className: "flex flex-col gap-3" },
      rt.default.createElement(MenuButtonSkeleton, null),
      rt.default.createElement(MenuButtonSkeleton, null)
    );
  }

  // Список кнопок
  return rt.default.createElement(
    rt.default.Fragment,
    null,
    data.menu.getMenu().map((item, index) =>
      rt.default.createElement(MenuItemRenderer, {
        key: item.id,
        menu: data.menu,
        item: item,
        index: index,
      })
    )
  );
};

/** Рендерит один элемент меню (кнопку или инлайн-список) */
var MenuItemRenderer = ({ index, item, menu }) => {
  // Инлайн-режим: список продуктов прямо в главном меню
  if (item.mode === "inline") {
    return rt.default.createElement(
      rt.default.Fragment,
      null,
      rt.default.createElement(
        SectionLabel,
        {
          className: "mt-6",
          style: { display: "var(--uniqr-menuHeader-display, block)" },
        },
        item.name.toUpperCase()
      ),
      rt.default.createElement(
        "div",
        null,
        menu.getPaymentProductsFor(item.id).map((product) =>
          rt.default.createElement(
            "div",
            { className: "mt-2", key: product.id },
            rt.default.createElement(MenuButton, {
              menuItem: { ...product, paymentProduct: product },
            })
          )
        )
      )
    );
  }

  // Обычная кнопка
  var isNative = [NATIVE_PAY_SERVICES.SBP.id, NATIVE_PAY_SERVICES.DR.id].includes(item.id);

  return rt.default.createElement(
    rt.default.Fragment,
    null,
    !isNative && rt.default.createElement(SectionLabel, { className: "mt-6" }),
    rt.default.createElement(
      "div",
      { className: joinClassNames(index > 0 && "mt-2") },
      rt.default.createElement(MenuButton, { key: item.id, menuItem: item })
    )
  );
};

// =============================================================================
// 31. ПОДМЕНЮ (СПИСОК БАНКОВ ДЛЯ ВЫБРАННОГО СЕРВИСА)
// =============================================================================

var Sr = pe(me());

var vS = pe(me());

/** SVG-иконка «Назад» (стрелка влево) */
var BackArrowIcon = ({ onClick }) =>
  vS.default.createElement(
    "svg",
    {
      className: "h-5 w-5 stroke-on-uniqr-menu dark:stroke-white",
      viewBox: "0 0 20 20",
      fill: "none",
    },
    vS.default.createElement("path", {
      d: "M8.64368 16L2 9.5M2 9.5L8.64368 3M2 9.5L19 9.5",
    })
  );

// --- Анимация раскрытия подменю ---

var rr = pe(me());

/** Компонент: анимированная панель подменю (с circular reveal) */
var AnimatedPanel = ({ children, color, disableAnimation = false, open }) => {
  var [animationDone, setAnimationDone] = rr.default.useState(disableAnimation);
  var [clickPoint, setClickPoint] = rr.default.useState({ x: 0, y: 0 });

  rr.default.useEffect(() => {
    var trackClick = (e) => {
      setClickPoint({ x: e.clientX, y: e.clientY });
    };
    document.addEventListener("click", trackClick);
    return () => document.removeEventListener("click", trackClick);
  }, []);

  var onAnimEnd = rr.default.useCallback(() => {
    setAnimationDone(true);
  }, []);

  if (!open) return null;

  return rr.default.createElement(
    rr.default.Fragment,
    null,
    rr.default.createElement(CircularReveal, {
      color: color,
      point: clickPoint,
      onAnimationEnd: onAnimEnd,
      disableAnimation: disableAnimation,
    }),
    rr.default.createElement(
      "div",
      {
        className: "fixed inset-0 z-50 flex flex-col compact:absolute",
        id: "selected-service",
        style: { backgroundColor: animationDone ? color : void 0 },
      },
      children
    )
  );
};

var REVEAL_SIZE = 96;

/** Анимация circular reveal от точки клика */
var CircularReveal = ({ color, disableAnimation, point, onAnimationEnd }) => {
  var [isFinished, setFinished] = rr.default.useState(disableAnimation);

  var handleEnd = rr.default.useCallback(() => {
    onAnimationEnd();
    setFinished(true);
  }, []);

  var { x, y } = point;

  var style = rr.default.useMemo(
    () => ({
      backgroundColor: color,
      width: REVEAL_SIZE,
      height: REVEAL_SIZE,
      left: x - REVEAL_SIZE / 2,
      top: y - REVEAL_SIZE / 2,
    }),
    [color, x, y]
  );

  if (isFinished) return null;

  return rr.default.createElement("div", {
    className: joinClassNames("fixed z-30 h-24 w-24 animate-grow rounded-full compact:absolute"),
    onAnimationEnd: handleEnd,
    style: style,
  });
};

// --- Поле поиска ---

var Lo = pe(me());
var SS = pe(me());

/** Компонент: поле поиска (input) */
var SearchInput = ({ value, onChange }) =>
  SS.default.createElement(
    "div",
    { className: "relative" },
    SS.default.createElement("input", {
      type: "text",
      value: value,
      onChange: onChange,
      placeholder: "\u041F\u043E\u0438\u0441\u043A",
      className:
        "h-12 w-full rounded-full bg-uniqr-input px-6 text-lg font-thin text-on-uniqr-menu outline-none placeholder:text-on-uniqr-menu compact:h-8 compact:text-base",
    })
  );

/** Компонент: заголовок подменю (иконка + название + поиск) */
var SubMenuHeader = ({ item, query, setQuery }) => {
  var { isEmbedded, isDark } = useEnv();
  var { data } = usePaymentMethods();

  if (!data) return null;

  var showSearch = data.menu.isSearchNeeded(item.id);

  var searchField = Lo.default.createElement(SearchInput, {
    value: query,
    onChange: (e) => setQuery(e.target.value),
  });

  return Lo.default.createElement(
    Lo.default.Fragment,
    null,
    Lo.default.createElement(
      "div",
      { className: "flex items-center gap-3" },
      Lo.default.createElement(MenuItemIcon, { transparent: !isDark, menuItem: item }),
      isEmbedded && showSearch
        ? Lo.default.createElement("div", { className: "grow" }, searchField)
        : Lo.default.createElement(
            "div",
            {
              "data-testid": "menu-modal-header",
              className: "whitespace-pre-wrap text-lg compact:text-base dark:text-white",
            },
            item.name
          )
    ),
    !!(!isEmbedded && showSearch) &&
      Lo.default.createElement("div", { className: "mt-4" }, searchField)
  );
};

// --- Списки банков по типу сервиса ---

var Xu = pe(me());
var Ph = pe(me());

/** Список банков для Цифрового рубля */
var DrBanksList = ({ query, paymentService }) => {
  var recent = useRecentPayments();
  var { isDesktop } = useEnv();

  var getBankUrl = Ph.default.useCallback(makeGetBankAppUrl(paymentService), [paymentService]);

  var handleBankClick = Ph.default.useCallback(
    (bank, url) => {
      recent.add(DR_SERVICE_ID, bank.id);
      trackPaymentProductClick("DR", {
        psId: DR_SERVICE_ID,
        ppId: bank.id,
        ppName: bank.name,
      });
      trackPaymentRedirect(DR_SERVICE_ID, bank.id, url);
    },
    [recent]
  );

  return Ph.default.createElement(BankListView, {
    query: query,
    isUniQR: true,
    getBankUrl: getBankUrl,
    filter: isDrActive,
    onBankClick: handleBankClick,
    webClientsOnly: isDesktop,
  });
};

var yl = pe(me());

/** Список банков для СБП */
var SbpBanksList = ({ query, paymentService }) => {
  var recent = useRecentPayments();
  var { isDesktop } = useEnv();

  var getBankUrl = yl.default.useCallback(makeGetBankAppUrl(paymentService), [paymentService]);

  // Фильтр: исключаем банки, которые представлены как отдельные платёжные продукты
  var excludedBankIds = yl.default.useMemo(
    () =>
      paymentService?.paymentProducts
        ?.filter((pp) => pp.memberId)
        .map((pp) => `bank${pp.memberId}`) ?? [],
    [paymentService]
  );

  var bankFilter = yl.default.useCallback(
    (bank) => !excludedBankIds.includes(bank.id),
    [excludedBankIds]
  );

  var handleBankClick = yl.default.useCallback(
    (bank, url) => {
      recent.add(SBP_SERVICE_ID, bank.id);
      trackPaymentProductClick("SBP", {
        psId: SBP_SERVICE_ID,
        ppId: bank.id,
        ppName: bank.name,
      });
      trackPaymentRedirect(SBP_SERVICE_ID, bank.id, url);
    },
    [recent]
  );

  return yl.default.createElement(BankListView, {
    query: query,
    isUniQR: true,
    getBankUrl: getBankUrl,
    filter: bankFilter,
    onBankClick: handleBankClick,
    webClientsOnly: isDesktop,
  });
};

// --- Список платёжных продуктов (не банки) ---

var Mh = pe(me());
var Oo = pe(me());

/** Строка платёжного продукта */
var PaymentProductRow = ({ paymentProduct }) =>
  Oo.default.createElement(
    PaymentProductLink,
    {
      className: "flex items-center gap-3 overflow-hidden rounded-xl border-none px-3 py-4",
      paymentProduct: paymentProduct,
    },
    Oo.default.createElement(
      "div",
      { className: "size-uniqr-menu-logo shrink-0 overflow-hidden rounded-[10px]" },
      Oo.default.createElement(ImageWithFallback, { url: paymentProduct.logoURL })
    ),
    Oo.default.createElement(
      "div",
      { className: "grow overflow-hidden text-ellipsis whitespace-nowrap text-left" },
      Oo.default.createElement("span", { className: "text-lg" }, paymentProduct.name),
      Oo.default.createElement(
        "div",
        { className: "text-xs text-uniqr-menu-label-secondary" },
        Oo.default.createElement(AbContent, { value: getMenuItemSecondaryLabel(paymentProduct) })
      )
    ),
    Oo.default.createElement(ChevronRight, { className: "w-2 shrink-0" })
  );

/** Список платёжных продуктов для кастомного раздела меню */
var PaymentProductsList = ({ query = "", menuItemId }) => {
  var { data } = usePaymentMethods();
  if (!data) return null;

  return Mh.default.createElement(
    "div",
    { className: "overflow-auto" },
    Mh.default.createElement(
      "div",
      { className: "flex flex-col gap-1" },
      data.menu
        .getPaymentProductsFor(menuItemId)
        .filter((pp) => fuzzyContains(pp.name, query))
        .map((pp) =>
          Mh.default.createElement(PaymentProductRow, { key: pp.id, paymentProduct: pp })
        )
    )
  );
};

// --- Объединённый список для подменю ---

/** Компонент: содержимое подменю (банки или продукты в зависимости от типа) */
var SubMenuContent = ({ className, query, item }) => {
  var services = usePaymentMethods().data?.menu?.getServices() ?? [];

  return Xu.default.createElement(
    "div",
    { className: className, "data-testid": "banks-list" },
    (() => {
      if (item.id === "SBP") {
        var sbpService = services.find((svc) => svc.serviceType === "SBP");
        return sbpService
          ? Xu.default.createElement(SbpBanksList, { query, paymentService: sbpService })
          : null;
      }

      if (item.id === "DR") {
        var drService = services.find((svc) => svc.serviceType === "DR");
        return drService
          ? Xu.default.createElement(DrBanksList, { query, paymentService: drService })
          : null;
      }

      return Xu.default.createElement(PaymentProductsList, {
        menuItemId: item.id,
        query: query,
      });
    })()
  );
};

// =============================================================================
// 32. МОДАЛЬНОЕ ПОДМЕНЮ (список банков для выбранного сервиса)
// =============================================================================

/** Компонент: модальное окно подменю */
var SubMenuModal = () => {
  var { isDark } = useEnv();
  var { selectedItem, setSelectedItem } = usePaymentMethodSelector();
  var { data } = usePaymentMethods();
  var [query, setQuery] = Sr.default.useState("");

  Sr.default.useEffect(() => {
    setQuery("");
    if (selectedItem) {
      reachGoal(`UNIQR_${selectedItem.id.toUpperCase()}_MENU_OPENED`);
    }
  }, [selectedItem]);

  if (!data || !selectedItem) return null;

  var handleBack = () => {
    setSelectedItem(null);
    reachGoal(`UNIQR_${selectedItem.id.toUpperCase()}_MENU_CLOSED`);
  };

  var backgroundColor = getSubMenuBackgroundColor(selectedItem, isDark);

  return Sr.default.createElement(
    AnimatedPanel,
    {
      open: selectedItem !== null,
      color: backgroundColor || (isDark ? "#525252" : "#F8F8F8"),
    },
    Sr.default.createElement(
      "div",
      { className: "flex animate-fade-in flex-col gap-4 px-4 py-5" },
      // Кнопка «Вернуться»
      Sr.default.createElement(
        "div",
        {
          className: "flex items-center gap-5 px-1 dark:text-white",
          onClick: handleBack,
        },
        Sr.default.createElement(BackArrowIcon, null),
        Sr.default.createElement(
          "div",
          { className: "text-lg font-thin compact:text-base" },
          "\u0412\u0435\u0440\u043D\u0443\u0442\u044C\u0441\u044F"
        )
      ),
      // Заголовок + поиск
      Sr.default.createElement("div", null, Sr.default.createElement(SubMenuHeader, {
        item: selectedItem,
        query: query,
        setQuery: setQuery,
      }))
    ),
    // Список банков/продуктов
    Sr.default.createElement(
      "div",
      {
        className:
          "flex grow animate-slide-up-fast flex-col gap-2 overflow-hidden rounded-t-3xl bg-uniqr-subMenu-list py-3 compact:py-1",
      },
      Sr.default.createElement(SubMenuContent, {
        className: "overflow-auto overscroll-contain px-2 py-2",
        query: query,
        item: selectedItem,
      })
    )
  );
};

/** Получить цвет фона подменю для элемента */
function getSubMenuBackgroundColor(item, isDark) {
  return isDark ? item.modalBackgroundColorDark : item.modalBackgroundColor;
}

// =============================================================================
// 33. СЕКЦИЯ «РАНЕЕ ИСПОЛЬЗОВАЛИ» (Last Used)
// =============================================================================

var _l = pe(me());
var ln = pe(me());

/** Карточка недавно использованного платёжного продукта */
var LastUsedCard = ({ paymentProduct, twoColumns }) =>
  ln.default.createElement(
    PaymentProductLink,
    {
      onClick: () => {
        trackPaymentProductClick("LAST_USED", {
          psId: paymentProduct.paymentServiceId,
          ppId: paymentProduct.id,
          ppName: paymentProduct.name,
        });
      },
      "data-testid": "last-used-ps",
      className: joinClassNames("grow", twoColumns && "min-w-0 basis-1/2"),
      paymentProduct: paymentProduct,
    },
    ln.default.createElement(
      MenuButtonWrapper,
      { className: "h-full bg-uniqr-menu-button text-on-uniqr-menu" },
      ln.default.createElement(
        "div",
        {
          className: joinClassNames(
            "relative flex gap-payment-button",
            twoColumns ? "flex-col" : "items-center"
          ),
        },
        ln.default.createElement(BankLogo, {
          url: paymentProduct.logoURL,
          className: "bg-white",
          isUniQR: true,
        }),
        ln.default.createElement(
          "div",
          { className: "flex flex-col justify-center" },
          ln.default.createElement(
            "div",
            { className: "overflow-hidden text-ellipsis text-sm leading-[18px]" },
            paymentProduct.name
          ),
          ln.default.createElement(LastUsedServiceBadge, {
            payServiceId: paymentProduct.paymentServiceId,
            twoColumns: twoColumns,
          })
        )
      )
    )
  );

/** Бейдж типа сервиса (СБП / ЦР) на карточке Last Used */
var LastUsedServiceBadge = ({ payServiceId, twoColumns }) => {
  var { isDark } = useEnv();
  var badgeColor = isDark ? "#A59FBC" : "#7E7D7B";

  var renderIcon = () => {
    if (payServiceId === SBP_SERVICE_ID) {
      return ln.default.createElement(SbpLogo, { logoOnly: true, fill: badgeColor });
    }
    if (payServiceId === DR_SERVICE_ID) {
      return ln.default.createElement(DigitalRubleIcon, { fill: badgeColor });
    }
  };

  var renderText = () => {
    if (twoColumns) return "";
    if (payServiceId === SBP_SERVICE_ID) return "\u0421\u0411\u041F";
    if (payServiceId === DR_SERVICE_ID) {
      return ln.default.createElement(
        ln.default.Fragment,
        null,
        "\u0426\u0438\u0444\u0440\u043E\u0432\u043E\u0439 \u0440\u0443\u0431\u043B\u044C \u0411\u0430\u043D\u043A\u0430\u00A0\u0420\u043E\u0441\u0441\u0438\u0438"
      );
    }
  };

  var icon = renderIcon();
  var text = renderText();

  if (!icon && !text) return null;

  return ln.default.createElement(
    "div",
    { className: joinClassNames(twoColumns ? "absolute right-0 top-0" : "mt-1") },
    ln.default.createElement(
      "div",
      { className: "text-gray flex gap-1 overflow-hidden text-xs" },
      ln.default.createElement(
        "div",
        { className: joinClassNames(twoColumns ? "w-4" : "h-4 w-3", "shrink-0 py-0.5") },
        icon
      ),
      ln.default.createElement("span", { style: { color: badgeColor } }, text)
    )
  );
};

// --- Хук: получить недавние платёжные продукты ---

var useLastUsedProducts = () => {
  var { data } = usePaymentMethods();
  var { banks } = useBanks();
  var recent = useRecentPayments();

  if (data) {
    return recent.getLastUsed(data.menu.getServices(), banks);
  }
};

// --- Секция «Ранее использовали» ---

/** Компонент: блок «Вы ранее использовали» */
var LastUsedSection = () => {
  var { isEmbedded } = useEnv();
  var lastUsed = useLastUsedProducts();

  if (!lastUsed) return null;

  var showTwoColumns = lastUsed.length > 1;

  return _l.default.createElement(
    "div",
    {
      className: joinClassNames(
        "-mx-3 mb-4 flex flex-col gap-2 px-3 pb-2 transition-all duration-500 sticked:pb-3 sticked:pt-5",
        "bg-uniqr-menu",
        !isEmbedded && "shadow-uniqr-bg dark:shadow-uniqr-bg-dark"
      ),
      "data-testid": "last-used",
    },
    _l.default.createElement(
      SectionLabel,
      null,
      _l.default.createElement(
        "span",
        null,
        "\u0412\u044B \u0440\u0430\u043D\u0435\u0435 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u043B\u0438".toUpperCase()
      )
    ),
    _l.default.createElement(
      "div",
      { className: "flex items-stretch gap-4" },
      lastUsed.map((product) =>
        _l.default.createElement(LastUsedCard, {
          key: `${product.paymentServiceId}-${product.id}`,
          paymentProduct: product,
          twoColumns: showTwoColumns,
        })
      )
    )
  );
};

// =============================================================================
// 34. ОСНОВНОЙ ЭКРАН ВИДЖЕТА
// =============================================================================

/** Компонент: основной экран выбора способа оплаты */
var PaymentMethodsScreen = () => {
  var { loading, error, data } = usePaymentMethods();
  var { isEmbedded } = useEnv();

  // Ошибка
  if (error) {
    return ot.default.createElement(
      FullscreenCenter,
      null,
      ot.default.createElement(ErrorBlock, null, error),
      ot.default.createElement(
        "div",
        null,
        ot.default.createElement(
          "button",
          {
            className:
              "w-full rounded border px-4 py-2 disabled:animate-pulse disabled:bg-gray-100",
            disabled: loading,
            onClick: () => location.reload(),
            "data-testid": "reload-button",
          },
          "\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443"
        )
      )
    );
  }

  var salesMode = data?.salesMode;
  var preselectedItem = data?.menu.getPreselected(salesMode, data.features?.preselectRemote);

  // Предвыбранный сервис (один способ оплаты — сразу показываем банки)
  if (preselectedItem) {
    var isSbp = preselectedItem.id === NATIVE_PAY_SERVICES.SBP.id;
    var bnplMenuItem = data?.menu.getMenu().find((item) => item.id === "bnpl");

    return ot.default.createElement(
      PaymentMethodSelector,
      null,
      ot.default.createElement(PreselectedServiceView, { item: preselectedItem }),
      // Кнопка BNPL (рассрочка) если есть
      isSbp &&
        bnplMenuItem &&
        ot.default.createElement(
          "div",
          {
            "data-testid": "bnpl-sticky-button",
            className: "fixed inset-x-0 bottom-0 z-40 rounded-t-lg bg-uniqr-menu p-3 ",
          },
          ot.default.createElement(MenuButton, { largeFontSize: true, menuItem: bnplMenuItem })
        ),
      ot.default.createElement(SubMenuModal, null)
    );
  }

  // Полное меню выбора
  return ot.default.createElement(
    PaymentMethodSelector,
    null,
    !isEmbedded &&
      ot.default.createElement(
        "div",
        { className: "mb-2" },
        ot.default.createElement(PaymentMethodsHeader, { paymentData: data })
      ),
    ot.default.createElement(
      StickyWrapper,
      { disabled: isEmbedded },
      ot.default.createElement(LastUsedSection, null)
    ),
    ot.default.createElement(MainMenu, null),
    ot.default.createElement(SubMenuModal, null)
  );
};

/** Вид: предвыбранный сервис (один способ оплаты) */
var PreselectedServiceView = ({ item }) => {
  var [query, setQuery] = ot.default.useState("");

  return ot.default.createElement(
    "div",
    null,
    // Прозрачный sticky-разделитель
    ot.default.createElement("div", {
      className: "sticky top-0 z-20 -mt-3 bg-uniqr-menu pb-3",
    }),
    // Заголовок с поиском
    ot.default.createElement(
      "div",
      { className: "sticky top-3 z-20 bg-uniqr-menu pb-3 text-on-uniqr-menu" },
      ot.default.createElement(SubMenuHeader, {
        item: item,
        query: query,
        setQuery: setQuery,
      })
    ),
    // Список банков
    ot.default.createElement(
      "div",
      { className: "-mx-3" },
      ot.default.createElement(SubMenuContent, { item: item, query: query })
    )
  );
};

// =============================================================================
// 35. ОБРАБОТКА ОШИБОК (Error Boundary)
// =============================================================================

var ro = pe(me());
var pN = pe(me());

/**
 * React Error Boundary — перехватывает ошибки рендеринга
 */
var ErrorBoundary = class extends pN.default.Component {
  constructor(props) {
    super(props);
    this.state = { error: "" };
  }

  static getDerivedStateFromError(error) {
    return { error: String(error) };
  }

  componentDidCatch(error, errorInfo) {
    captureException(error, errorInfo);
  }

  render() {
    return this.state.error
      ? this.props.fallback(this.state.error)
      : this.props.children;
  }
};

// =============================================================================
// 36. ОБЁРТКА С ТЕМОЙ И ОКРУЖЕНИЕМ
// =============================================================================

/** Вычисляет: использовать ли тёмную тему */
var resolveIsDark = (themeSetting, systemIsDark) =>
  themeSetting === "auto" ? systemIsDark : themeSetting === "dark";

/**
 * Компонент: корневая обёртка виджета
 * Обеспечивает тему, окружение, A/B тест, Error Boundary
 */
var AppShell = ({ embedded, children, theme = "auto" }) => {
  var [isDark, setDark] = ro.default.useState(colorSchemeInstance.isDark());

  ro.default.useEffect(() => {
    colorSchemeInstance.setChangeEffect((systemDark) => {
      var dark = resolveIsDark(theme, systemDark);
      setDark(dark);
      applyTheme(dark);
      if (!embedded && dark) setThemeColor("#282828");
    });
  }, []);

  return ro.default.createElement(
    EnvProvider,
    { embedded: embedded, dark: isDark },
    ro.default.createElement(
      AbTestProvider,
      null,
      ro.default.createElement(
        ErrorBoundary,
        {
          fallback: (err) =>
            ro.default.createElement(FullscreenCenter, null, ro.default.createElement(ErrorBlock, null, err)),
        },
        ro.default.createElement(
          "div",
          {
            className: joinClassNames(
              "relative font-uniqr",
              isDark && "dark",
              embedded && "compact flex h-full flex-col"
            ),
            id: "uniqr-widget-ui",
          },
          children,
          !embedded && ro.default.createElement(CookieConsent, null)
        )
      )
    )
  );
};

// =============================================================================
// 37. ДИАЛОГ ПЕРЕХОДА В ПРИЛОЖЕНИЕ БАНКА
// =============================================================================

var Ai = pe(me());

/**
 * Компонент: полноэкранный диалог «Открываем приложение банка»
 * Показывается при нативном deeplink-переходе
 */
var OpenBankAppDialog = () => {
  var [selectedApp, setSelectedApp] = useSelectedApp();

  // Показываем только для нативных ссылок (не http)
  if (!selectedApp || !selectedApp.url || selectedApp.url.startsWith("http")) {
    return null;
  }

  var handleCancel = () => {
    reachGoal("UNIQR_OPEN_BANK_APP_CANCEL_CLICK");
    setSelectedApp(null);
  };

  return Ai.default.createElement(
    "div",
    {
      className:
        "fixed inset-0 z-50 flex flex-col justify-between bg-uniqr-menu px-3 py-5 text-on-uniqr-menu",
    },
    Ai.default.createElement("div", null),
    Ai.default.createElement(
      "div",
      { className: "flex flex-col items-center gap-3" },
      Ai.default.createElement(BankLogo, { url: selectedApp.logoURL, isUniQR: true }),
      Ai.default.createElement(
        "div",
        {
          className: "text-center text-lg",
          "data-testid": "redirect-dialog-header",
        },
        "\u041E\u0442\u043A\u0440\u044B\u0432\u0430\u0435\u043C \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u0431\u0430\u043D\u043A\u0430"
      ),
      Ai.default.createElement(
        "div",
        { className: "text-center text-sm opacity-60" },
        "\u0415\u0441\u043B\u0438 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u043D\u0435 \u0437\u0430\u043F\u0443\u0441\u043A\u0430\u0435\u0442\u0441\u044F, \u0443\u0431\u0435\u0434\u0438\u0442\u0435\u0441\u044C, \u0447\u0442\u043E \u043E\u043D\u043E \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u043E \u043D\u0430 \u0432\u0430\u0448\u0435\u043C \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435."
      )
    ),
    Ai.default.createElement(
      "div",
      {
        className:
          "cursor-pointer rounded-payment-button bg-uniqr-menu-button p-payment-button text-center shadow-menu-button",
        onClick: handleCancel,
      },
      "\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C"
    )
  );
};

// =============================================================================
// 38. ГЛАВНЫЙ КОМПОНЕНТ ПРИЛОЖЕНИЯ
// =============================================================================

var QR_BASE_URL = "https://qr.nspk.ru";
var OPERATION_TYPE = "qr";
var MEMBERS_JSON_PATH = "proxyapp/c2bmembers.json";
var TEST_MEMBERS_JSON_PATH = "proxyapp/testMembers.json";

/**
 * Компонент: корневой компонент виджета оплаты
 * @param {{ embedded?: boolean, payload?: string, theme?: string }} props
 */
var App = ({ embedded, payload, theme }) => {
  Me.default.useEffect(() => {
    sendMetrikaParams({ widget: "uniqr" });
  }, []);

  var isGovOrB2b = OPERATION_TYPE === "c2g" || OPERATION_TYPE === "b2b";

  var mainContent = Me.default.createElement(
    ApiClientProvider,
    null,
    Me.default.createElement(PaymentMethodsProvider, null, Me.default.createElement(MainView, null), Me.default.createElement(OpenBankAppDialog, null))
  );

  return Me.default.createElement(
    UniversalLinkProviderComponent,
    {
      operationType: OPERATION_TYPE,
      payloadOrigin: QR_BASE_URL,
      payload: payload ?? document.URL,
      sbpMembersURLPath: MEMBERS_JSON_PATH,
      testMembersURLPath: TEST_MEMBERS_JSON_PATH,
    },
    Me.default.createElement(
      AppShell,
      { theme: theme, embedded: embedded },
      // Мобильная версия
      Me.default.createElement(MobileOnly, null, mainContent),
      // Десктопная версия
      Me.default.createElement(
        DesktopOnly,
        null,
        isGovOrB2b
          ? mainContent
          : Me.default.createElement(
              Me.default.Fragment,
              null,
              // Фоновое изображение
              Me.default.createElement("div", {
                className: "fixed inset-0 -z-10 animate-fade-in bg-cover",
                style: { backgroundImage: 'url("static/bg-desktop.jpg")' },
              }),
              // Десктопная версия с QR-кодом
              Me.default.createElement(
                "div",
                {
                  className:
                    "w-content py-8 lg:flex lg:h-screen lg:flex-col lg:justify-center",
                },
                Me.default.createElement(
                  "div",
                  {
                    className:
                      "flex flex-col items-center gap-6 font-bold leading-[1.2] lg:flex-row lg:gap-16",
                  },
                  Me.default.createElement(
                    "div",
                    { className: "rounded-[100px] bg-white p-8" },
                    Me.default.createElement(QrCodeView, { image: "" })
                  ),
                  Me.default.createElement(
                    "div",
                    { className: "text-center lg:text-left xl:w-[500px]" },
                    Me.default.createElement(
                      "div",
                      { className: "text-[64px]" },
                      "\u0414\u043B\u044F \u043E\u043F\u043B\u0430\u0442\u044B"
                    ),
                    Me.default.createElement(
                      "div",
                      { className: "text-[28px]" },
                      "\u043E\u0442\u0441\u043A\u0430\u043D\u0438\u0440\u0443\u0439\u0442\u0435 QR-\u043A\u043E\u0434 \u0432\u00A0\u043C\u043E\u0431\u0438\u043B\u044C\u043D\u043E\u043C \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0438 \u0431\u0430\u043D\u043A\u0430 \u0438\u043B\u0438 \u0448\u0442\u0430\u0442\u043D\u043E\u0439 \u043A\u0430\u043C\u0435\u0440\u043E\u0439 \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u0430"
                    )
                  )
                )
              )
            )
      )
    )
  );
};

/**
 * Компонент: основной вид (мобильный и embedded)
 * Разделяет мобильный и десктопный рендеринг
 */
var MainView = () => {
  var { isEmbedded } = useEnv();
  var { loading } = usePaymentMethods();

  if (loading) return null;

  // Embedded-режим: компактный вид
  if (isEmbedded) {
    return Me.default.createElement(
      "div",
      { className: "grow overflow-auto bg-uniqr-menu px-4 py-4 text-on-uniqr-menu" },
      Me.default.createElement(
        BanksProvider,
        null,
        Me.default.createElement(PaymentMethodsScreen, null)
      )
    );
  }

  // Мобильный полноэкранный вид
  return Me.default.createElement(
    Me.default.Fragment,
    null,
    // Шапка с суммой и названием
    Me.default.createElement(
      "div",
      {
        className: joinClassNames(
          "w-content-uniqr h-uniqr-header py-3 text-white",
          "flex flex-col justify-center gap-1",
          "md:flex-row md:items-center md:gap-5"
        ),
      },
      Me.default.createElement(PaymentInfo, null)
    ),
    // Фоновый градиент
    Me.default.createElement("div", {
      className: "uniqr-image-bg fixed inset-0 -z-10",
    }),
    // Основная панель с меню
    Me.default.createElement(
      "div",
      {
        className: joinClassNames(
          "bg-uniqr-menu text-on-uniqr-menu",
          "w-content-uniqr min-h-uniqr-body rounded-t-3xl pb-8 pt-5 md:flex"
        ),
      },
      // QR-код (виден на md+)
      Me.default.createElement(
        "div",
        { className: "hidden md:block" },
        Me.default.createElement(QrCodeView, {
          sm: true,
          className: "overflow-hidden rounded-xl",
        })
      ),
      // Список способов оплаты
      Me.default.createElement(
        "div",
        { className: "md:grow md:pl-6 lg:pl-12 lg:pr-6" },
        Me.default.createElement(
          BanksProvider,
          null,
          Me.default.createElement(PaymentMethodsScreen, null)
        )
      )
    )
  );
};

// =============================================================================
// 39. ИНИЦИАЛИЗАЦИЯ ПРИЛОЖЕНИЯ
// =============================================================================

/**
 * Точка входа: инициализирует и рендерит виджет оплаты
 */
function initApp() {
  showPageBody();
  removePreloader();

  var searchParams = new URL(location.href).searchParams;
  var isEmbedded = !!searchParams.get("wg_embedded");
  var theme = searchParams.get("wg_theme") || void 0;

  handlePowParam(searchParams);

  var appElement = document.getElementById("app");
  if (!appElement) {
    throw new Error("#app element required for render but it does not exist");
  }

  if (isEmbedded) {
    appElement.style.height = "100vh";
  }

  (0, _N.createRoot)(appElement).render(
    yN.default.createElement(App, { embedded: isEmbedded, theme: theme })
  );
}

/** Обрабатывает URL-параметр ?pow=1|0 */
function handlePowParam(searchParams) {
  var powParam = searchParams.get("pow");
  var storage = Storage.create("pow", false);
  if (powParam === "1") storage.set(true);
  if (powParam === "0") storage.set(false);
}

/** Показывает body (убирает класс загрузки) */
function showPageBody() {
  document.body.className = "loaded";
}

/** Удаляет прелоадер */
function removePreloader() {
  document.getElementById("preloader")?.remove();
}

// --- Запуск ---

initSentry();
initApp();
xS();
