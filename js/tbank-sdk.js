/**
 * Tbank Pay SDK
 *
 * Подключаемый скрипт для рендеринга кнопок "Оплатить через Tbank".
 *
 * Использование:
 *
 *   <script>
 *     var TbankPayConfig = {
 *       // Глобальные параметры (по умолчанию для всех кнопок)
 *       phone: '+79124554334',       // Номер телефона или карты получателя
 *       amount: 100,                 // Сумма перевода
 *       showAmountInput: false,      // Показывать поле ввода суммы
 *       bankMemberId: '10092',       // ID банка владельца счёта
 *       bankCode: 'tbank',           // Код банка
 *
 *       // Список кнопок (локальные параметры переопределяют глобальные)
 *       buttons: [
 *         { elementId: 'pay-btn-1' },
 *         { elementId: 'pay-btn-2', amount: 500, showAmountInput: true }
 *       ]
 *     };
 *   </script>
 *   <script src="js/tbank-sdk.js"></script>
 */
(function () {
    'use strict';

    // =========================================================================
    // Утилиты для формирования ссылок (из tbank.js)
    // =========================================================================

    function buildMobileLinks(phone, amount, bankMemberId, isInternational) {
        bankMemberId = bankMemberId || '10092';
        if (typeof isInternational === 'undefined') isInternational = true;

        var schemas = [
            'bank100000000004',
            'tinkoffbank',
            'tbank'
        ];

        if (isInternational) {
            schemas = schemas.filter(function (s) {
                return s !== 'tinkoffbank' && s !== 'bank100000000004';
            });
        }

        return schemas.map(function (s) {
            var prefix = s + '://Main/';
            if (phone.length < 16) {
                return prefix + 'PayByMobileNumber?numberPhone=%2B' + phone + '&amount=' + amount + '&bankMemberId=' + bankMemberId;
            } else {
                return prefix + 'Pay/C2C?amount=' + amount + '&targetCardNumber=' + phone + '&numberCard=' + phone;
            }
        });
    }

    function buildWebUrl(phone, amount, bankMemberId) {
        bankMemberId = bankMemberId || '10092';

        var predefinedData = {
            moneyAmount: amount,
            currency: 'RUB',
            phone: phone,
            dstCurrency: '643',
            bankMemberId: bankMemberId,
            workflowType: 'RTLNTransfer'
        };

        return 'https://www.tbank.ru/mybank/payments/persons/phone/?predefined=' + encodeURIComponent(JSON.stringify(predefinedData));
    }

    // =========================================================================
    // Определение устройства
    // =========================================================================

    function getDeviceInfo() {
        var ua = navigator.userAgent;
        var isIOS = /iPhone|iPad|iPod/i.test(ua);
        var isAndroid = /Android/i.test(ua);
        var isMobile = isIOS || isAndroid || /Mobile|Tablet/i.test(ua);

        return {
            isIOS: isIOS,
            isAndroid: isAndroid,
            isMobile: isMobile,
            platform: isIOS ? 'ios' : isAndroid ? 'android' : 'desktop'
        };
    }

    var device = getDeviceInfo();

    // =========================================================================
    // Встроенные стили
    // =========================================================================

    var CSS_ID = 'tbank-sdk-styles';

    function injectStyles() {
        if (document.getElementById(CSS_ID)) return;

        var style = document.createElement('style');
        style.id = CSS_ID;
        style.textContent = [
            '.tbank-pay-widget {',
            '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Open Sans", "Helvetica Neue", sans-serif;',
            '  display: inline-block;',
            '  width: 100%;',
            '  max-width: 380px;',
            '}',

            '.tbank-pay-widget .tbank-amount-row {',
            '  display: flex;',
            '  align-items: stretch;',
            '  gap: 0;',
            '  width: 100%;',
            '}',

            '.tbank-pay-widget .tbank-amount-input {',
            '  flex: 1;',
            '  min-width: 0;',
            '  padding: 12px 14px;',
            '  border: 2px solid #e0e0e0;',
            '  border-right: none;',
            '  border-radius: 12px 0 0 12px;',
            '  font-size: 15px;',
            '  outline: none;',
            '  transition: border-color 0.2s;',
            '  box-sizing: border-box;',
            '  color: #333;',
            '  background: #fff;',
            '}',

            '.tbank-pay-widget .tbank-amount-input:focus {',
            '  border-color: #FFDD2D;',
            '}',

            '.tbank-pay-widget .tbank-amount-input::placeholder {',
            '  color: #aaa;',
            '}',

            '.tbank-pay-widget .tbank-pay-btn {',
            '  display: inline-flex;',
            '  align-items: center;',
            '  justify-content: center;',
            '  gap: 10px;',
            '  padding: 14px 24px;',
            '  border: none;',
            '  border-radius: 12px;',
            '  background: linear-gradient(135deg, #FFDD2D 0%, #F4B731 100%);',
            '  color: #333;',
            '  font-size: 15px;',
            '  font-weight: 600;',
            '  cursor: pointer;',
            '  transition: transform 0.15s, box-shadow 0.15s;',
            '  box-shadow: 0 2px 8px rgba(244, 183, 49, 0.3);',
            '  white-space: nowrap;',
            '  width: 100%;',
            '  box-sizing: border-box;',
            '}',

            '.tbank-pay-widget .tbank-amount-row .tbank-pay-btn {',
            '  border-radius: 0 12px 12px 0;',
            '  width: auto;',
            '  flex-shrink: 0;',
            '}',

            '.tbank-pay-widget .tbank-pay-btn:hover {',
            '  transform: translateY(-1px);',
            '  box-shadow: 0 4px 14px rgba(244, 183, 49, 0.45);',
            '}',

            '.tbank-pay-widget .tbank-pay-btn:active {',
            '  transform: translateY(0);',
            '  box-shadow: 0 1px 4px rgba(244, 183, 49, 0.3);',
            '}',

            '.tbank-pay-widget .tbank-pay-btn img {',
            '  width: 28px;',
            '  height: 28px;',
            '  border-radius: 6px;',
            '  object-fit: contain;',
            '}',

            '.tbank-pay-widget .tbank-pay-btn .tbank-btn-text {',
            '  line-height: 1.2;',
            '}',

            '.tbank-pay-widget .tbank-error {',
            '  color: #e53935;',
            '  font-size: 13px;',
            '  margin-top: 6px;',
            '  min-height: 20px;',
            '}',

            /* Состояние загрузки кнопки */
            '.tbank-pay-widget .tbank-pay-btn.tbank-loading {',
            '  position: relative;',
            '  pointer-events: none;',
            '  cursor: default;',
            '}',

            '.tbank-pay-widget .tbank-pay-btn.tbank-loading > * {',
            '  filter: blur(2px);',
            '  opacity: 0.4;',
            '  transition: filter 0.2s, opacity 0.2s;',
            '}',

            '.tbank-pay-widget .tbank-pay-btn.tbank-loading .tbank-spinner-overlay {',
            '  filter: none;',
            '  opacity: 1;',
            '}',

            '.tbank-spinner-overlay {',
            '  position: absolute;',
            '  inset: 0;',
            '  display: flex;',
            '  align-items: center;',
            '  justify-content: center;',
            '}',

            '.tbank-spinner {',
            '  width: 24px;',
            '  height: 24px;',
            '  border: 3px solid rgba(51, 51, 51, 0.2);',
            '  border-top-color: #333;',
            '  border-radius: 50%;',
            '  animation: tbank-spin 0.7s linear infinite;',
            '}',

            '@keyframes tbank-spin {',
            '  to { transform: rotate(360deg); }',
            '}'
        ].join('\n');

        document.head.appendChild(style);
    }

    // =========================================================================
    // Состояние загрузки кнопки
    // =========================================================================

    function setButtonLoading(btn) {
        if (!btn || btn.classList.contains('tbank-loading')) return;
        btn.classList.add('tbank-loading');

        var overlay = document.createElement('span');
        overlay.className = 'tbank-spinner-overlay';
        var spinner = document.createElement('span');
        spinner.className = 'tbank-spinner';
        overlay.appendChild(spinner);
        btn.appendChild(overlay);
    }

    function clearButtonLoading(btn) {
        if (!btn) return;
        btn.classList.remove('tbank-loading');
        var overlay = btn.querySelector('.tbank-spinner-overlay');
        if (overlay) overlay.remove();
    }

    // =========================================================================
    // Логика открытия приложения / сайта (из index.html)
    // =========================================================================

    function attemptMobileLinks(links, onAllFailed, onDone) {
        var idx = 0;
        var isFinished = false;

        function cleanupAndFinish() {
            if (isFinished) return;
            isFinished = true;
            if (onDone) onDone();
        }

        function tryNext() {
            if (isFinished || idx >= links.length) {
                if (!isFinished && onAllFailed) {
                    onAllFailed();
                }
                cleanupAndFinish();
                return;
            }

            var url = links[idx++];
            var timeoutId;
            var appOpened = false;

            function onBlur() {
                if (!appOpened && !isFinished) {
                    appOpened = true;
                    clearTimeout(timeoutId);
                    window.removeEventListener('blur', onBlur);
                    window.removeEventListener('focus', onFocus);
                    cleanupAndFinish();
                }
            }

            function onFocus() {
                // пользователь вернулся
            }

            window.addEventListener('blur', onBlur);
            window.addEventListener('focus', onFocus);

            if (device.isIOS) {
                window.location.href = url;

                timeoutId = setTimeout(function () {
                    if (!isFinished && !appOpened) {
                        window.removeEventListener('blur', onBlur);
                        window.removeEventListener('focus', onFocus);
                        tryNext();
                    }
                }, 1500);
            } else {
                var iframe = document.createElement('iframe');
                iframe.style.display = 'none';
                iframe.src = url;
                document.body.appendChild(iframe);

                timeoutId = setTimeout(function () {
                    iframe.remove();
                    if (!isFinished && !appOpened) {
                        window.removeEventListener('blur', onBlur);
                        window.removeEventListener('focus', onFocus);
                        tryNext();
                    }
                }, 2000);
            }
        }

        tryNext();
    }

    function openPayment(phone, amount, bankMemberId, btn) {
        setButtonLoading(btn);

        if (device.isMobile) {
            var links = buildMobileLinks(phone, amount, bankMemberId, true);
            attemptMobileLinks(links, function () {
                // Fallback на веб-версию, если приложение не открылось
                window.location.href = buildWebUrl(phone, amount, bankMemberId);
            }, function () {
                // Разблокируем кнопку когда процесс завершён
                clearButtonLoading(btn);
            });
        } else {
            // На десктопе — редирект на веб-версию
            // Оставляем загрузку, т.к. страница уходит на другой URL
            window.location.href = buildWebUrl(phone, amount, bankMemberId);

            // Снимаем блокировку через 3 сек на случай если редирект не произошёл
            setTimeout(function () {
                clearButtonLoading(btn);
            }, 3000);
        }
    }

    // =========================================================================
    // Рендеринг виджета
    // =========================================================================

    var LOGO_URL = 'https://qr.nspk.ru/proxyapp/logo/bank100000000004.png';

    function renderWidget(container, localConfig, globalConfig) {
        // Мёрж параметров: локальные > глобальные > дефолты
        var phone = localConfig.phone || globalConfig.phone || '';
        var amount = localConfig.amount != null ? localConfig.amount : (globalConfig.amount != null ? globalConfig.amount : '');
        var showAmountInput = localConfig.showAmountInput != null ? localConfig.showAmountInput : (globalConfig.showAmountInput != null ? globalConfig.showAmountInput : false);
        var bankMemberId = localConfig.bankMemberId || globalConfig.bankMemberId || '10092';
        // bankCode хранится для будущего использования
        // var bankCode = localConfig.bankCode || globalConfig.bankCode || 'tbank';

        // Нормализация номера телефона: убираем + для URL-схем
        var phoneClean = phone.replace(/^\+/, '');

        var widget = document.createElement('div');
        widget.className = 'tbank-pay-widget';

        var errorEl = document.createElement('div');
        errorEl.className = 'tbank-error';

        function showError(msg) {
            errorEl.textContent = msg;
            setTimeout(function () {
                errorEl.textContent = '';
            }, 4000);
        }

        function handlePay(customAmount, btn) {
            var finalAmount = customAmount != null ? customAmount : amount;

            if (!phoneClean) {
                showError('Не указан номер телефона или карты');
                return;
            }
            if (!finalAmount || isNaN(Number(finalAmount)) || Number(finalAmount) <= 0) {
                showError('Укажите корректную сумму');
                return;
            }

            openPayment(phoneClean, Number(finalAmount), bankMemberId, btn);
        }

        if (showAmountInput) {
            // Режим с полем ввода суммы
            var row = document.createElement('div');
            row.className = 'tbank-amount-row';

            var input = document.createElement('input');
            input.type = 'number';
            input.className = 'tbank-amount-input';
            input.placeholder = 'Сумма, \u20BD';
            input.min = '1';
            input.step = 'any';
            if (amount) {
                input.value = amount;
            }

            var btn = createButton();

            btn.addEventListener('click', function () {
                if (btn.classList.contains('tbank-loading')) return;
                var val = input.value.trim();
                if (!val || isNaN(Number(val)) || Number(val) <= 0) {
                    showError('Укажите корректную сумму');
                    input.focus();
                    return;
                }
                handlePay(Number(val), btn);
            });

            input.addEventListener('keydown', function (e) {
                if (e.key === 'Enter') {
                    btn.click();
                }
            });

            row.appendChild(input);
            row.appendChild(btn);
            widget.appendChild(row);
        } else {
            // Режим без поля ввода — только кнопка
            var btn = createButton();
            btn.addEventListener('click', function () {
                if (btn.classList.contains('tbank-loading')) return;
                handlePay(null, btn);
            });
            widget.appendChild(btn);
        }

        widget.appendChild(errorEl);
        container.innerHTML = '';
        container.appendChild(widget);
    }

    function createButton() {
        var btn = document.createElement('button');
        btn.className = 'tbank-pay-btn';
        btn.type = 'button';

        var img = document.createElement('img');
        img.src = LOGO_URL;
        img.alt = 'Tbank';

        var span = document.createElement('span');
        span.className = 'tbank-btn-text';
        span.textContent = 'Оплатить через Tbank';

        btn.appendChild(img);
        btn.appendChild(span);
        return btn;
    }

    // =========================================================================
    // Инициализация
    // =========================================================================

    function init() {
        var config = window.TbankPayConfig;
        if (!config) {
            console.warn('[TbankPaySDK] Не найден объект TbankPayConfig. SDK не инициализирован.');
            return;
        }

        injectStyles();

        var buttons = config.buttons;
        if (!buttons || !buttons.length) {
            console.warn('[TbankPaySDK] TbankPayConfig.buttons не задан или пуст.');
            return;
        }

        for (var i = 0; i < buttons.length; i++) {
            var btnConfig = buttons[i];
            var elementId = btnConfig.elementId;

            if (!elementId) {
                console.warn('[TbankPaySDK] Пропущен элемент buttons[' + i + ']: не указан elementId.');
                continue;
            }

            var container = document.getElementById(elementId);
            if (!container) {
                console.warn('[TbankPaySDK] Элемент с id="' + elementId + '" не найден на странице.');
                continue;
            }

            renderWidget(container, btnConfig, config);
        }
    }

    // Запуск после полной загрузки DOM
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // Публичное API для программного вызова
    window.TbankPaySDK = {
        init: init,
        buildWebUrl: buildWebUrl,
        buildMobileLinks: buildMobileLinks,
        openPayment: openPayment
    };

})();
