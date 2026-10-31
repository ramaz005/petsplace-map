"""Общие функции разбора тегов OpenStreetMap: часы работы, адрес, телефон, сайт."""

import re

DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
DAY_RX = r'(?:Mo|Tu|We|Th|Fr|Sa|Su)'
TIME_RX = r'\d{1,2}:\d{2}-\d{1,2}:\d{2}\+?'


def minutes(clock):
    h, m = clock.rstrip('+').split(':')
    return int(h) * 60 + int(m)


def parse_days(spec):
    days = set()
    for part in spec.split(','):
        if '-' in part:
            a, b = part.split('-')
            i, j = DAYS.index(a), DAYS.index(b)
            days.update(range(i, j + 1) if i <= j else list(range(i, 7)) + list(range(0, j + 1)))
        else:
            days.add(DAYS.index(part))
    return days


def parse_hours(raw):
    """
    Частые форматы opening_hours: «24/7», «Mo-Fr 09:00-20:00; Sa 10:00-18:00; Su off», «09:00-21:00».
    Правила для праздников (PH) пропускаем. Всё сложнее — «часы неизвестны», а не догадка.
    """
    if not raw:
        return {'kind': 'unknown'}
    text = raw.strip().replace('–', '-').replace('—', '-').replace(' - ', '-').replace('.', ':')
    text = re.sub(r'\b(mo|tu|we|th|fr|sa|su)\b', lambda m: m.group(1).capitalize(), text, flags=re.I)
    text = re.sub(r'\s*,\s*', ',', text)
    # Праздники в списке дней («Sa,Su,PH 10:00-20:00») считаем как обычные дни
    text = re.sub(r',PH\b|\bPH,', '', text)
    if text.lower() in ('24/7', '24/7;', 'mo-su 00:00-24:00', 'круглосуточно'):
        return {'kind': 'always'}
    week = [[] for _ in range(7)]
    for rule in [r.strip() for r in text.split(';') if r.strip()]:
        if rule.startswith('PH'):
            continue
        m = re.fullmatch(
            rf'(?:({DAY_RX}(?:-{DAY_RX})?(?:,{DAY_RX}(?:-{DAY_RX})?)*):?\s*)?({TIME_RX}(?:,{TIME_RX})*|off|closed|24/7)',
            rule,
        )
        if not m:
            return {'kind': 'unknown'}
        days = parse_days(m.group(1)) if m.group(1) else set(range(7))
        intervals = []
        if m.group(2) == '24/7':
            intervals = [[0, 1440]]
        elif m.group(2) not in ('off', 'closed'):
            for span in m.group(2).split(','):
                a, b = span.rstrip('+').split('-')
                close = minutes(b)
                intervals.append([minutes(a), 1440 if close == 0 else close])
        for d in days:
            week[d] = intervals
    if all(day == [[0, 1440]] for day in week):
        return {'kind': 'always'}
    if all(len(day) == 1 and day == week[0] for day in week):
        return {'kind': 'daily', 'open': week[0][0][0], 'close': week[0][0][1]}
    if not any(week):
        return {'kind': 'unknown'}
    return {'kind': 'weekly', 'days': week}


SHORT = [
    (r'^улица (.+)$', r'ул. \1'),
    (r'^(.+) улица$', r'\1 ул.'),
    (r'^проспект (.+)$', r'просп. \1'),
    (r'^(.+) проспект$', r'\1 просп.'),
    (r'^(.+) проезд$', r'\1 пр-д'),
    (r'^проезд (.+)$', r'пр-д \1'),
    (r'^(.+) переулок$', r'\1 пер.'),
    (r'^переулок (.+)$', r'пер. \1'),
    (r'^(.+) шоссе$', r'\1 ш.'),
    (r'^шоссе (.+)$', r'ш. \1'),
    (r'^набережная (.+)$', r'наб. \1'),
    (r'^(.+) набережная$', r'\1 наб.'),
    (r'^(.+) бульвар$', r'\1 б-р'),
    (r'^бульвар (.+)$', r'б-р \1'),
    (r'^площадь (.+)$', r'пл. \1'),
    (r'^(.+) площадь$', r'\1 пл.'),
]


def short_street(name):
    for rx, repl in SHORT:
        if re.match(rx, name):
            return re.sub(rx, repl, name)
    return name


def phone(tags):
    raw = tags.get('phone') or tags.get('contact:phone')
    if not raw:
        return None
    digits = re.sub(r'\D', '', raw.split(';')[0].split(',')[0])
    if len(digits) == 11 and digits[0] in '78':
        d = digits[1:]
        return f'+7 {d[0:3]} {d[3:6]}-{d[6:8]}-{d[8:10]}'
    if len(digits) == 10 and digits[0] in '49':
        return f'+7 {digits[0:3]} {digits[3:6]}-{digits[6:8]}-{digits[8:10]}'
    return None


def website(tags):
    url = tags.get('website') or tags.get('contact:website') or tags.get('url')
    if not url:
        return None
    url = url.split(';')[0].strip()
    if ' ' in url or '.' not in url:
        return None
    if not url.startswith('http'):
        url = 'https://' + url
    return url
