/* Общий каталог демо-партнёров и офферов.
 * Подключается в браузере (window.smileCatalog) и в тестах (require).
 * Условия офферов задаются только здесь, в одном месте. */
(function (root) {
  'use strict';
  const partners = [
    // smile: true — терминал с оплатой улыбкой: кэшбэк выше на smileBonus процентных пунктов.
    { id: 'ykt-coffee-07', name: 'Кофейня на Ленина', category: 'coffee', lat: 62.0279, lon: 129.7316, smile: true },
    { id: 'ykt-coffee-12', name: 'Кофе у Драмтеатра', category: 'coffee', lat: 62.0301, lon: 129.7268 },
    { id: 'ykt-shop-03', name: 'Продукты «Северный»', category: 'groceries', lat: 62.0352, lon: 129.7344, smile: true },
    { id: 'ykt-shop-09', name: 'Супермаркет на Орджоникидзе', category: 'groceries', lat: 62.0267, lon: 129.7238 },
    { id: 'ykt-pharm-02', name: 'Аптека «Здоровье»', category: 'pharmacy', lat: 62.0318, lon: 129.7402, smile: true },
    { id: 'ykt-food-05', name: 'Столовая «Обед по пути»', category: 'food', lat: 62.0336, lon: 129.7291 },
    { id: 'ykt-metro-01', name: 'Автобус · терминал в салоне', category: 'transport', lat: 62.0292, lon: 129.7351, smile: true },
    { id: 'ykt-fuel-04', name: 'АЗС на Покровском тракте', category: 'fuel', lat: 62.0215, lon: 129.7189, smile: true },
    { id: 'ykt-coffee-21', name: 'Кофе на Кирова', category: 'coffee', lat: 62.0294, lon: 129.7255, smile: true },
    { id: 'ykt-shop-14', name: 'Продукты у СВФУ', category: 'groceries', lat: 62.0196, lon: 129.7085, smile: true },
    { id: 'ykt-pharm-08', name: 'Аптека на Орджоникидзе', category: 'pharmacy', lat: 62.0258, lon: 129.7212 },
    { id: 'ykt-food-11', name: 'Кафе «Северное»', category: 'food', lat: 62.0322, lon: 129.7385, smile: true },
    { id: 'ykt-books-01', name: 'Книжный на Ленина', category: 'education', lat: 62.0271, lon: 129.7352 },
    { id: 'msk-coffee-01', name: 'Кофейня в Москве', category: 'coffee', lat: 55.7558, lon: 37.6173 }
  ];

  const categories = {
    coffee: 'Кофейни',
    groceries: 'Продукты',
    pharmacy: 'Аптеки',
    food: 'Кафе и столовые',
    transport: 'Транспорт',
    fuel: 'АЗС',
    education: 'Книги и курсы',
    utilities: 'ЖКХ и налоги'
  };

  // Нематериальные и партнёрские офферы. Ни одного «кэшбэка без лимита»:
  // эксперты Сбера сказали, что бонусы дают только временный эффект.
  const offers = [
    { id: 'coffee_morning', category: 'coffee', title: 'Утренний кофе без очереди', terms: 'Партнёр готовит заказ заранее, если вы платите улыбкой до 10:00', kind: 'service' },
    { id: 'groceries_family', category: 'groceries', title: 'Семейная корзина', terms: 'Оплата улыбкой любого члена семьи продлевает общий стрик', kind: 'social' },
    { id: 'pharmacy_week', category: 'pharmacy', title: 'Аптека рядом с домом', terms: '−5% у партнёра на неделю при оплате улыбкой', kind: 'partner' },
    { id: 'food_lunch', category: 'food', title: 'Обед за минуту', terms: 'Оплата улыбкой в столовой без карты и телефона', kind: 'service' },
    { id: 'transport_hands_free', category: 'transport', title: 'Руки свободны', terms: 'В транспорте не нужно доставать телефон и карту', kind: 'service' },
    { id: 'utilities_confirm', category: 'utilities', title: 'ЖКХ одним взглядом', terms: 'Подтверждайте платежи ЖКХ и налогов улыбкой вместо СМС-кода', kind: 'service' },
    { id: 'charity_round', category: null, title: 'Улыбка помогает', terms: 'Игровые бонусы можно направить в благотворительный фонд', kind: 'social' }
  ];

  // Не точки оплаты, а места на карте: госуслуги и ЖКХ, офис Сбера, музеи (для «вы рядом»). Координаты — примерные.
  const places = [
    { id: 'gos-mfc', name: 'МФЦ «Мои документы»', kind: 'gos', lat: 62.0300, lon: 129.7310, note: 'Госпошлины, штрафы и налоги — подтверждение улыбкой' },
    { id: 'gos-energy', name: 'Оплата электроэнергии', kind: 'gos', lat: 62.0249, lon: 129.7298, note: 'Электроэнергия — подтверждение улыбкой вместо СМС' },
    { id: 'gos-zhkh', name: 'Расчётный центр ЖКХ', kind: 'gos', lat: 62.0335, lon: 129.7262, note: 'Вода, отопление, ЖКХ — подтверждение улыбкой' },
    { id: 'sber-office', name: 'Офис Сбера', kind: 'office', lat: 62.0282, lon: 129.7335, note: 'Быстрая поддержка и привилегии Сбер Улыбки' },
    { id: 'museum-mammoth', name: 'Музей мамонта', kind: 'museum', lat: 62.0185, lon: 129.7055, radius: 350 },
    { id: 'museum-art', name: 'Национальный художественный музей', kind: 'museum', lat: 62.0287, lon: 129.7298, radius: 250 },
    { id: 'museum-khomus', name: 'Музей хомуса народов мира', kind: 'museum', lat: 62.0284, lon: 129.7262, radius: 250 },
    { id: 'museum-history', name: 'Музей истории и культуры народов Севера', kind: 'museum', lat: 62.0233, lon: 129.7395, radius: 300 }
  ];

  const catalog = { partners, categories, offers, places, smileBonus: 2 };
  if (typeof module !== 'undefined' && module.exports) module.exports = catalog;
  else root.smileCatalog = catalog;
})(typeof self !== 'undefined' ? self : this);
