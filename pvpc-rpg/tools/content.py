"""content.py — one day of PVPC prices (the project's CSV) → content.json for the film.
python tools/content.py data/pvpc_2026-11-11.csv content.json
Tiers follow the project's carousel: cheapest third / middle / most expensive third (floor(n/3) at the ends).
"""
import csv, json, sys, datetime

MESES_L = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE']
SEMANA = ['LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO', 'DOMINGO']
MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']

def contenido(src):
    rows = list(csv.DictReader(open(src, encoding='utf-8')))
    horas = [int(r['hora']) for r in rows]
    precios = [float(r['precio_eur_kwh']) for r in rows]
    n = len(precios)
    k = n // 3
    orden = sorted(range(n), key=lambda i: precios[i])
    tramo = ['medio'] * n
    for i in orden[:k]: tramo[i] = 'barato'
    for i in orden[n - k:]: tramo[i] = 'caro'
    def best(idx):
        i = min(idx, key=lambda i: precios[i]); return {'i': i, 'h': horas[i], 'p': precios[i]}
    todos = range(n)
    imin = best(todos)
    imax = max(todos, key=lambda i: precios[i])
    dia = best([i for i in todos if 8 <= horas[i] <= 20 and i != imin['i']] or [imin['i']])
    noche = best([i for i in todos if horas[i] >= 21 and i != imin['i']] or [imin['i']])
    y, m, d = rows[0]['hora_local'][:10].split('-')
    out = {
        'fecha': f'{y}-{m}-{d}', 'dia': f'{int(d)} {MESES[int(m) - 1]}', 'anio': y,
        'num': int(d), 'mes': MESES_L[int(m) - 1], 'semana': SEMANA[datetime.date(int(y), int(m), int(d)).weekday()],
        'horas': horas, 'precios': precios, 'tramo': tramo,
        'min': imin, 'max': {'i': imax, 'h': horas[imax], 'p': precios[imax]},
        'media': round(sum(precios) / n, 5),
        'plan': {'lavadora': imin, 'horno': dia, 'lavavajillas': noche},
    }
    return out

def main(src, dst):
    out = contenido(src)
    json.dump(out, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(dst, out['dia'], 'min', out['min'], 'max', out['max'])

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
