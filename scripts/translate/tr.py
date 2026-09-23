import re
from fold import fold, CYR
PHRASES = [
 ("BordТип: Автомобильный держатель Тип крепления : Панель приборов", "Bord"),
 ("Динамик с акустической камерой HD", "Difuzor HD cu cameră acustică"), ("SIP-аккаунтов", "Conturi SIP"),
 ("Чувствительность", "Sensibilitate"), ("Настройка сигнализации", "Configurare semnalizare"),
 ("Поддержка USB-разъема", "Suport port USB"),
 ("Объектив с гибким открытием и закрытием", "Capac glisant pentru cameră"), ("Магнитная функция", "Funcție magnetică"),
 ("Защита от падения", "Protecție la cădere"),
 ("Поддержка нескольких экосистем", "Compatibil cu mai multe ecosisteme"),
 ("Работает как умный дверной звонок", "Poate funcționa ca sonerie inteligentă"),
 ("Работа в качестве аварийной кнопки", "Poate funcționa ca buton de urgență"),
 ("Управление умной техникой", "Controlul dispozitivelor inteligente"), ("Хаб управления Aqara", "Hub de control Aqara"),
 ("Центр управления с ZigBee", "Centru de control cu ZigBee"),
 ("Крепится непосредственно к стене над доской", "Se montează direct pe perete, deasupra tablei"),
 ("Предназначен для использования с досками с плоской рамкой", "Destinat tablelor cu ramă plată"),
 ("Емкость чашки", "Capacitate pahar"), ("Диаметр верха чашки", "Diametru superior pahar"), ("Высота чашки", "Înălțime pahar"),
 ("Емкость миски", "Capacitate bol"), ("Диаметр верха миски", "Diametru superior bol"), ("Высота миски", "Înălțime bol"),
 ("Кол-во клавиш быстрого доступа", "Număr de taste rapide"), ("Количество клавиш", "Număr de taste"),
 ("Комплект пластин: Гриль, Плоская, Для вафель", "Set de plăci: grill, plată, pentru vafe"),
 ("Лопатка-скребок", "Spatulă-racletă"), ("Мерный стакан-дозатор для вафель", "Pahar dozator pentru vafe"),
 ("m3/ ч", "m3/h"), ("м3/ ч", "m3/h"),
 ("Идеальный размер для детских игр - модель грузовика El Toro Loco имеет высоту более 11 cm, длину 18 cm и ширину 11 cm",
  "Dimensiune ideală pentru joacă: modelul camionului El Toro Loco are peste 11 cm înălțime, 18 cm lungime și 11 cm lățime"),
 ("Идеальный размер для детских игр - модель грузовика El Toro Loco имеет высоту более 11 см, длину 18 см и ширину 11 см",
  "Dimensiune ideală pentru joacă: modelul camionului El Toro Loco are peste 11 cm înălțime, 18 cm lungime și 11 cm lățime"),
 ("Кастрюля с крышкой", "Cratiță cu capac"), ("Ковш с крышкой", "Cratiță cu coadă și capac"),
 ("Сковорода с крышкой", "Tigaie cu capac"), ("Нож Santoku", "Cuțit Santoku"),
 ("Усиленные углы", "Colțuri întărite"), ("Антибактериальная технология", "Tehnologie antibacteriană"),
 ("Система рассеивания ударов", "Sistem de dispersare a șocurilor"), ("Приложение", "Aplicația"),
 ("Сертифицированный", "Certificat"), ("Цвета", "Culori"), ("холодный", "rece"), ("теплый", "cald"),
 ("Светодиодный индикатор", "Indicator LED"), ("Производительность", "Debit"),
 ("Поддерживаемые OC", "Sisteme de operare suportate"), ("Разъемы питания", "Conectori de alimentare"),
 ("контактный", "pini"), ("Mecanicб", "Mecanic/"), ("Пластик", "Plastic"), ("Металл", "Metal"),
 ("Адаптер", "Adaptor"), ("Размер", "Dimensiuni"), ("Вес", "Greutate"), ("шт", "buc"),
 ("Мбит/с", "Mbit/s"), ("дБА", "dBA"),
]
UNITS = {"м²": "m²", "м2": "m2", "м3": "m3", "мм": "mm", "см": "cm", "м": "m", "кг": "kg", "г": "g", "мл": "ml"}
def translate(text):
    t = fold(text)
    for ru, ro in PHRASES: t = t.replace(ru, ro)
    t = re.sub(r"(?<=\d)\s*х\s*(?=\d)", " x ", t)          # 20 х 20
    t = re.sub(r"(?<=\d) х\b", " x", t)                       # „52 х"
    t = re.sub(r"\bх(?=\s*\d)", "x", t)
    t = re.sub(r"(?<=[\d\s])(" + "|".join(sorted(UNITS, key=len, reverse=True)) + r")(?![\wЀ-ӿ])", lambda m: UNITS[m.group(1)], t)
    t = re.sub(r"(?<![\wЀ-ӿ])Да(?![\wЀ-ӿ])", "Da", t)
    t = re.sub(r"(?<![\wЀ-ӿ])и(?![\wЀ-ӿ])", "și", t)
    return t

NAME_PHRASES = [
 ("Гребной тренажёр", "Aparat de canotaj"), ("Беговая дорожка", "Bandă de alergat"),
 ("Эллиптический тренажер", "Bicicletă eliptică"), ("Велотренажер", "Bicicletă fitness"),
 ("Гладильная доска", "Masă de călcat"), ("Чехол для гл/доски", "Husă pentru masa de călcat"),
 ("Уценка", "Resigilat"), ("Серия", "Seria"), ("Дженга", "Jenga"),
 ("Ср-во д/удаления накипи универс", "Soluție universală anticalcar"),
 ("Toner/Тонер HP универсальный", "Toner HP universal"), ("флакон", "flacon"), ("Strateg Joc", "Joc de strategie Strateg"),
 ("Переключатель интерфейса HDMI Comutator", "Comutator HDMI"),
]
# coduri de model scrise in chirilica (Atlant, Eurolux): transliterare litera cu litera
CODE = dict(zip("АВЕКМНОРСТХУПДЛИЗабвгдеклмнопрстуфх", "ABEKMNOPCTXUPDLIZabvgdeklmnoprstufx"))
def translate_name(text):
    t = re.sub(r"\s*\|\s*[\u0400-\u04FF]+$", "", text).replace("Makeк", "Maker")
    for ru, ro in NAME_PHRASES: t = t.replace(ru, ro)
    t = translate(t)
    t = re.sub(r"\b[\w\u0400-\u04FF-]*\d[\w\u0400-\u04FF-]*|\b[А-ЯЁ]{2,}(?=[\s-])", lambda m: "".join(CODE.get(c, c) for c in m.group(0)), t)
    t = re.sub(r"\bNB\b", "Laptop", t) if "Resigilat" in t else t
    return re.sub(r"\s+g HG toner", " g, HG toner", t)
