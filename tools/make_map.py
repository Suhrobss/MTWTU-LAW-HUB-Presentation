#!/usr/bin/env python3
"""Генерує src/js/mapdata.js — точки суходолу для слайда «З будь-якої точки світу».
Джерело: Natural Earth (naturalearth_lowres у geopandas 0.14). Запуск: python tools/make_map.py
Проєкція та межі мусять збігатися з MAP у src/js/slides.js."""
import json, pathlib, warnings
warnings.filterwarnings('ignore')
import geopandas as gpd
from shapely.geometry import Point
from shapely.prepared import prep
from shapely.ops import unary_union

MAP = dict(lon0=-128.0, lat1=65.5, kx=9.09, ky=12.86, x0=96, y0=250, x1=1824, y1=784)
STEP = 11
land = unary_union(gpd.read_file(gpd.datasets.get_path('naturalearth_lowres')).geometry)
pl = prep(land)
pts = []
y = MAP['y0']; row = 0
while y <= MAP['y1']:
    x = MAP['x0'] + (STEP / 2 if row % 2 else 0)
    while x <= MAP['x1']:
        lon = MAP['lon0'] + (x - MAP['x0']) / MAP['kx']
        lat = MAP['lat1'] - (y - MAP['y0']) / MAP['ky']
        if pl.contains(Point(lon, lat)):
            pts.append((int(round(x)), int(round(y))))
        x += STEP
    y += STEP; row += 1
enc = ''.join(f'{x:03x}{y:03x}' for x, y in pts)
out = pathlib.Path(__file__).resolve().parent.parent / 'src' / 'js' / 'mapdata.js'
out.write_text('/* згенеровано tools/make_map.py — точки суходолу (x,y по 3 hex-символи) */\n'
               f'const MAP_PTS = "{enc}";\n', encoding='utf-8')
print(len(pts), 'points ->', out)
