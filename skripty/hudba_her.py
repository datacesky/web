#!/usr/bin/env python3
"""Hudba do her: složí pět krátkých smyček, zahraje je skutečnými nástroji a uloží do public/hry/hudba/{id}.mp3.

Skladby jsou naše vlastní (noty jsou tady), nástroje jsou ze zvukové banky FluidR3 GM (licence MIT).
Smyčka navazuje bez mezery: skladba se zahraje dvakrát za sebou, vezme se druhé kolo i s dozvukem prvního a na obou
koncích se nechá přesah. Délku smyčky (vteřiny) čte přehrávač v src/lib/zvuky.ts z tabulky HUDBA, skript ji vypíše.

Potřebuje: apt install fluidsynth fluid-soundfont-gm ffmpeg, pip install mido numpy scipy soundfile pyloudnorm
Spuštění:  python3 skripty/hudba_her.py            (všechny), nebo python3 skripty/hudba_her.py spojky kdeakdy
"""
import random, subprocess, sys, tempfile
from pathlib import Path
import mido, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt

KOREN = Path(__file__).resolve().parent.parent
CIL = KOREN / 'public/hry/hudba'
BANKA = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
HZ, TPQ, PRESAH = 44100, 480, 0.25
BICI = 9


class Skladba:
    """Noty v dobách. swing = o kolik doby se opozdí každá druhá osmina."""
    def __init__(self, bpm, dob, swing=0.0, seminko=1):
        self.bpm, self.dob, self.swing, self.r = bpm, dob, swing, random.Random(seminko)
        self.noty, self.nastroje = [], {}

    def nastroj(self, kanal, program, hlas=90, pan=64, dozvuk=50, banka=0):
        self.nastroje[kanal] = (program, hlas, pan, dozvuk, banka)

    def nota(self, kanal, t, d, vyska, sila=70, lidsky=1.0):
        if self.swing and abs((t * 2) % 2 - 1) < 0.01:
            t += self.swing
        t += self.r.gauss(0, 0.012) * lidsky
        self.noty.append((kanal, max(0, t), d * 0.96, vyska, max(8, min(120, int(sila + self.r.gauss(0, 4) * lidsky)))))

    def melodie(self, kanal, takt, dob_taktu, noty, sila=70, posun=0):
        for (t, v, d) in noty:
            self.nota(kanal, takt * dob_taktu + t, d, v + posun, sila + (4 if t == 0 else 0))

    def akord(self, kanal, t, d, vysky, sila=55, rozklad=0.02):
        for i, v in enumerate(vysky):
            self.nota(kanal, t + i * rozklad, d - i * rozklad, v, sila - i, 0.6)

    @property
    def delka(self):
        return self.dob * 60 / self.bpm

    def midi(self, cesta):
        m = mido.MidiFile(ticks_per_beat=TPQ); tr = mido.MidiTrack(); m.tracks.append(tr)
        tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(self.bpm), time=0))
        ud = []
        for k, (p, h, pan, dz, b) in self.nastroje.items():
            ud += [(0, 0, mido.Message('control_change', channel=k, control=0, value=b))] if b else []
            ud += [(0, 1, mido.Message('program_change', channel=k, program=p)), (0, 1, mido.Message('control_change', channel=k, control=7, value=h)),
                   (0, 1, mido.Message('control_change', channel=k, control=10, value=pan)), (0, 1, mido.Message('control_change', channel=k, control=91, value=dz))]
        for kolo in range(3):  # třetí kolo je jen přesah za koncem druhého
            for k, t, d, v, s in self.noty:
                if kolo == 2 and t > 4:
                    continue
                a = int((t + kolo * self.dob) * TPQ)
                ud += [(a, 3, mido.Message('note_on', channel=k, note=v, velocity=s)), (a + max(20, int(d * TPQ)), 2, mido.Message('note_off', channel=k, note=v, velocity=0))]
        ud.sort(key=lambda x: (x[0], x[1])); ted = 0
        for a, _, z in ud:
            z.time = a - ted; ted = a; tr.append(z)
        m.save(cesta)


# ---------- skladby ----------
def spojky():
    """Klidná na přemýšlení: elektrické piano, kontrabas, vibrafon, metličky. F dur, 74 úderů za minutu."""
    s = Skladba(74, 64, swing=0.1, seminko=4)
    s.nastroj(0, 4, 88, 58, 60); s.nastroj(1, 32, 92, 64, 20); s.nastroj(2, 11, 76, 78, 80); s.nastroj(BICI, 40, 70, 64, 35)
    A = {'F9': (41, [57, 60, 64, 67]), 'Eo': (40, [55, 58, 62, 64]), 'A7': (45, [55, 58, 61, 64]), 'D9': (38, [53, 57, 60, 64]), 'C-': (36, [51, 55, 58, 62]),
         'F13': (41, [51, 57, 62]), 'B9': (46, [57, 60, 62, 65]), 'A-': (45, [55, 60, 64]), 'G-': (43, [53, 57, 58, 62]), 'Cs': (36, [53, 58, 62, 67]),
         'C7': (36, [52, 58, 62]), 'G13': (43, [53, 57, 59, 64]), 'D7': (38, [54, 60, 63])}
    takty = ['F9', 'Eo A7', 'D9', 'C- F13', 'B9', 'A-', 'G-', 'Cs C7', 'B9', 'A-', 'D9', 'G13', 'B9', 'A- D7', 'G-', 'Cs C7']
    for i, takt in enumerate(takty):
        ak = takt.split(); t = i * 4
        for j, a in enumerate(ak):
            bas, hl = A[a]; o = t + j * 2; d = 4 / len(ak)
            s.akord(0, o, d * 0.9, hl, 50)
            if len(ak) == 1:
                s.akord(0, o + 2.5, 1.2, hl[1:], 38)
            s.nota(1, o, 1.4 if len(ak) == 2 else 1.8, bas, 66)
            if len(ak) == 1:
                s.nota(1, o + 2.5, 0.5, bas + 7 if bas < 44 else bas - 5, 50); s.nota(1, o + 3, 0.9, bas, 54)
        s.nota(BICI, t, .2, 36, 48); s.nota(BICI, t + 2.5, .2, 36, 34)
        for k in (1, 3): s.nota(BICI, t + k, .2, 38, 40)
        for k in range(8): s.nota(BICI, t + k / 2, .1, 42, 30 if k % 2 == 0 else 22)
    M = [[(.5, 72, .5), (1, 76, 1.2), (2.5, 74, .5), (3, 72, 1)], [(0, 70, 1.5), (2, 73, .5), (2.5, 76, 1.2)], [(0, 74, 1.2), (1.5, 76, .5), (2, 72, 2)],
         [(.5, 72, .5), (1, 74, 1.2), (2.5, 75, .5), (3, 74, 1)], [(0, 74, 1.5), (2, 77, 1), (3, 81, 1)], [(0, 79, 1.2), (1.5, 76, .5), (2, 72, 2)],
         [(.5, 70, .5), (1, 74, 1.2), (2.5, 72, .5), (3, 69, 1)], [(0, 72, 3)], [(0, 69, 1), (1, 72, 1), (2, 77, 2)], [(.5, 76, .5), (1, 72, 1), (2, 69, 2)],
         [(0, 69, .5), (.5, 72, .5), (1, 76, 1.2), (2.5, 77, .5), (3, 76, 1)], [(0, 74, 2), (2.5, 71, .5), (3, 69, 1)], [(0, 74, 1.2), (1.5, 77, .5), (2, 81, 2)],
         [(0, 79, 1), (1, 76, 1), (2, 74, 1), (3, 72, 1)], [(0, 69, 1.5), (2, 74, 1), (3, 77, 1)], [(0, 74, 1), (1, 72, 2.5)]]
    for i, n in enumerate(M): s.melodie(2, i, 4, n, 52)
    return s


def top5():
    """Hravá kvízová: marimba, pizzicato, celesta, klarinet. C dur, 108."""
    s = Skladba(108, 96, seminko=7)
    s.nastroj(0, 12, 82, 48, 45); s.nastroj(1, 32, 88, 64, 20); s.nastroj(2, 8, 84, 80, 70); s.nastroj(3, 45, 78, 70, 50); s.nastroj(4, 71, 62, 56, 70); s.nastroj(BICI, 0, 58, 64, 35)
    A = {'C': (36, [52, 55, 60, 64]), 'Am': (45, [52, 57, 60, 64]), 'F': (41, [53, 57, 60, 65]), 'G': (43, [50, 55, 59, 62]), 'Gs': (43, [50, 55, 60, 65]),
         'Dm': (38, [53, 57, 62, 65]), 'Em': (40, [52, 55, 59, 64])}
    P = [0, 2, 3, 2, 1, 2, 3, 1]
    t1 = ['C', 'C', 'Am', 'Am', 'F', 'F', 'G', 'Gs']; t2 = ['Dm', 'G', 'Em', 'Am', 'Dm', 'G', 'C', 'G']
    for i, a in enumerate(t1 + t2 + t1):
        bas, hl = A[a]; t = i * 4
        for k, p in enumerate(P): s.nota(0, t + k / 2, .45, hl[p], 52 if k in (0, 3, 6) else 40)
        s.nota(1, t, .8, bas, 64); s.nota(1, t + 1.5, .4, bas + 12 if bas < 40 else bas, 46); s.nota(1, t + 2, .8, bas + 7 if bas < 43 else bas - 5, 56); s.nota(1, t + 3.5, .4, bas, 44)
        for k in (1, 3): s.akord(3, t + k, .3, hl[1:], 44, 0)
        for k in range(8): s.nota(BICI, t + k / 2, .1, 82, 26 if k % 2 == 0 else 38)
        for k in (1, 3): s.nota(BICI, t + k, .1, 37, 30)
        if i % 4 == 3: s.nota(BICI, t + 3.5, .1, 76, 34)
    m = [[(0, 79, .5), (.5, 76, .5), (1, 72, .5), (2, 74, .5), (2.5, 76, .5), (3, 79, .5)], [(0, 81, .5), (1, 79, 1)], [(0, 76, .5), (.5, 72, .5), (1, 69, .5), (2, 71, .5), (2.5, 72, .5), (3, 76, .5)],
         [(0, 79, .5), (1, 76, 1)], [(0, 77, .5), (.5, 76, .5), (1, 74, .5), (2, 72, .5), (2.5, 74, .5), (3, 77, .5)], [(0, 81, .5), (1, 77, 1)],
         [(0, 79, .5), (.5, 77, .5), (1, 76, .5), (2, 74, .5), (2.5, 71, .5), (3, 74, .5)], [(0, 74, 1), (2, 79, .5), (3, 71, .5)]]
    for i, n in enumerate(m): s.melodie(2, i, 4, n, 56)
    for i, n in enumerate(m): s.melodie(3 if i < 4 else 2, 16 + i, 4, n, 58)
    k = [[(0, 77, 1.5), (2, 76, .5), (2.5, 74, 1.3)], [(0, 71, 1), (1.5, 74, .5), (2, 79, 1.8)], [(0, 76, 1.5), (2, 74, .5), (2.5, 71, 1.3)], [(0, 72, 3)],
         [(0, 77, 1), (1, 79, 1), (2, 81, 1.8)], [(0, 79, 1), (1, 77, 1), (2, 74, 1.8)], [(0, 76, 1.5), (2, 72, .5), (2.5, 76, 1.3)], [(0, 79, 2.5)]]
    for i, n in enumerate(k): s.melodie(4, 8 + i, 4, n, 58, -12)
    return s


def kdeakdy():
    """Valčík ze starého alba: klavír, hrací skříňka, tichá harmonika. A moll, 96."""
    s = Skladba(96, 96, seminko=11)
    s.nastroj(0, 0, 80, 60, 70); s.nastroj(1, 0, 84, 70, 75); s.nastroj(2, 10, 84, 78, 90); s.nastroj(3, 21, 40, 46, 80); s.nastroj(4, 32, 66, 64, 25)
    A = {'Am': (45, [57, 60, 64]), 'Am/G': (43, [57, 60, 64]), 'F': (41, [57, 60, 65]), 'C': (48, [55, 60, 64]), 'Dm': (38, [57, 62, 65]), 'E7': (40, [56, 59, 62]),
         'G/B': (47, [55, 59, 62]), 'Em': (40, [55, 59, 64])}
    takty = 'Am Am/G F C Dm Am E7 E7 Am Am/G F C Dm E7 Am Am C G/B Am Em F C Dm E7 C G/B Am Em F E7 Am E7'.split()
    for i, a in enumerate(takty):
        bas, hl = A[a]; t = i * 3
        s.nota(0, t, 1, bas, 50); s.nota(4, t, 1.6, bas - 12 if bas > 43 else bas, 48)
        for k in (1, 2): s.akord(0, t + k, .7, hl, 34, .01)
        s.akord(3, t, 2.95, hl, 36, 0)
    M = [[(0, 76, 2), (2, 77, 1)], [(0, 76, 1), (1, 74, 1), (2, 72, 1)], [(0, 69, 2), (2, 72, 1)], [(0, 76, 3)], [(0, 74, 2), (2, 76, 1)], [(0, 72, 1), (1, 71, 1), (2, 69, 1)],
         [(0, 68, 2), (2, 71, 1)], [(0, 76, 3)], [(0, 76, 2), (2, 77, 1)], [(0, 76, 1), (1, 79, 1), (2, 76, 1)], [(0, 81, 2), (2, 79, 1)], [(0, 76, 3)],
         [(0, 77, 1), (1, 76, 1), (2, 74, 1)], [(0, 71, 2), (2, 68, 1)], [(0, 69, 3)], [(1, 72, 1), (2, 74, 1)]]
    B = [[(0, 79, 2), (2, 76, 1)], [(0, 74, 2), (2, 79, 1)], [(0, 81, 2), (2, 76, 1)], [(0, 79, 3)], [(0, 77, 1), (1, 76, 1), (2, 72, 1)], [(0, 76, 2), (2, 72, 1)],
         [(0, 74, 1), (1, 72, 1), (2, 69, 1)], [(0, 71, 3)], [(0, 79, 2), (2, 76, 1)], [(0, 74, 2), (2, 79, 1)], [(0, 84, 2), (2, 83, 1)], [(0, 79, 3)],
         [(0, 81, 1), (1, 79, 1), (2, 77, 1)], [(0, 76, 2), (2, 80, 1)], [(0, 81, 3)], [(1, 71, 1), (2, 74, 1)]]
    for i, n in enumerate(M): s.melodie(1, i, 3, n, 56)
    for i, n in enumerate(B): s.melodie(2, 16 + i, 3, n, 50); s.melodie(1, 16 + i, 3, n[:1], 34, -12)
    return s


def letenky():
    """Vzdušná na cesty: kytara, flétna, teplá plocha, zvonkohra, lehká bossa. D dur, 92."""
    s = Skladba(92, 96, seminko=15)
    s.nastroj(0, 24, 92, 54, 55); s.nastroj(1, 32, 84, 64, 20); s.nastroj(2, 73, 64, 74, 85); s.nastroj(3, 89, 44, 64, 90); s.nastroj(4, 9, 58, 84, 90); s.nastroj(BICI, 0, 48, 60, 40)
    A = {'D': (38, [54, 57, 59, 64]), 'Bm': (47, [54, 57, 62, 66]), 'G': (43, [54, 59, 62, 66]), 'As': (45, [52, 57, 62, 66]), 'Em': (40, [55, 59, 62, 64]),
         'A13': (45, [55, 59, 61, 66]), 'F#m': (42, [52, 57, 61, 64]), 'D6': (38, [54, 57, 59, 66])}
    a1 = ['D', 'Bm', 'G', 'As'] * 2; b1 = ['Em', 'A13', 'F#m', 'Bm', 'Em', 'A13', 'D', 'D6']
    P = [(0, 0), (.5, 2), (1, 1), (1.5, 3), (2, 2), (2.5, 1), (3, 3), (3.5, 2)]
    for i, a in enumerate(a1 + b1 + a1):
        bas, hl = A[a]; t = i * 4
        for k, p in P: s.nota(0, t + k, .9, hl[p], 58 if k in (0, 1.5, 3) else 44)
        s.nota(1, t, 1.4, bas, 60); s.nota(1, t + 1.5, .5, bas, 42); s.nota(1, t + 2, 1.4, bas + 7 if bas < 44 else bas - 5, 52); s.nota(1, t + 3.5, .5, bas, 42)
        s.akord(3, t, 3.95, hl, 46, 0)
        for k in range(8): s.nota(BICI, t + k / 2, .1, 70, 30 if k % 2 else 20)
        for k in ((0, 1.5, 3) if i % 2 == 0 else (1, 2.5)): s.nota(BICI, t + k, .1, 37, 28)
    M = [[(0, 78, 1.5), (1.5, 76, .5), (2, 74, 1.9)], [(0, 74, .5), (.5, 78, .5), (1, 81, 2.4)], [(0, 83, 1.5), (1.5, 81, .5), (2, 78, 1.9)], [(0, 76, 1), (1, 78, .5), (1.5, 76, .5), (2, 74, 1.5)],
         [(0, 78, 1.5), (1.5, 81, .5), (2, 86, 1.9)], [(0, 85, 1), (1, 83, 1), (2, 81, 1.9)], [(0, 83, 1), (1, 81, .5), (1.5, 78, .5), (2, 74, 1.9)], [(0, 76, 3)],
         [(0, 79, 1), (1, 78, 1), (2, 76, 1.9)], [(0, 78, 1.5), (1.5, 76, .5), (2, 73, 1.9)], [(0, 76, 1), (1, 78, 1), (2, 81, 1.9)], [(0, 78, 3)],
         [(0, 79, 1), (1, 81, 1), (2, 83, 1.9)], [(0, 85, 1.5), (1.5, 83, .5), (2, 81, 1.9)], [(0, 81, 1), (1, 78, 1), (2, 76, 1), (3, 74, 1)], [(0, 74, 3)]]
    for i, n in enumerate(M): s.melodie(2, i, 4, n, 54)
    Z = [[(0, 78, 1), (2, 81, 1)], [(1, 86, 1)], [(0, 83, 1), (2, 78, 1)], [(1, 81, 1)], [(0, 78, 1), (2, 86, 1)], [(1, 85, 1), (3, 81, 1)], [(0, 83, 1), (2, 74, 1)], [(0, 76, 1), (2, 81, 1)]]
    for i, n in enumerate(Z): s.melodie(4, 16 + i, 4, n, 46)
    return s


def vlajky():
    """Kolem světa: kalimba, marimba, panova flétna, konga, šejkr. G dur, 102."""
    s = Skladba(102, 96, seminko=21)
    s.nastroj(0, 108, 96, 50, 55); s.nastroj(1, 32, 88, 64, 20); s.nastroj(2, 75, 66, 76, 80); s.nastroj(3, 12, 72, 80, 50); s.nastroj(BICI, 0, 62, 60, 35)
    A = {'G': (43, [67, 71, 74, 79]), 'C': (36, [64, 67, 72, 76]), 'Em': (40, [67, 71, 76, 79]), 'D': (38, [66, 69, 74, 78]), 'Am': (45, [64, 69, 72, 76]), 'D/F#': (42, [66, 69, 74, 78])}
    a1 = ['G', 'G', 'C', 'C', 'Em', 'D', 'C', 'D']; b1 = ['Am', 'C', 'G', 'D/F#', 'Am', 'C', 'D', 'D']
    P = [(0, 0), (.5, 2), (1, 1), (1.5, 3), (2, 2), (3, 1), (3.5, 2)]
    for i, a in enumerate(a1 + b1 + a1):
        bas, hl = A[a]; t = i * 4
        for k, p in P: s.nota(0, t + k, .5, hl[p], 62 if k in (0, 1.5, 3) else 46)
        s.nota(1, t, 1.2, bas, 64); s.nota(1, t + 1.5, 1.2, bas, 50); s.nota(1, t + 3, .8, bas + 7 if bas < 43 else bas - 5, 54)
        for k, v, h in ((0, 64, 44), (1, 62, 30), (1.5, 63, 40), (2.5, 62, 30), (3, 64, 40), (3.5, 63, 36)): s.nota(BICI, t + k, .1, v, h)
        for k in range(8): s.nota(BICI, t + k / 2, .1, 82, 34 if k % 2 else 22)
        if 8 <= i < 16:
            for k in (.5, 1.5, 2.5, 3.5): s.akord(3, t + k, .35, [x - 12 for x in hl[1:]], 44, 0)
    M = [[(0, 71, .5), (.5, 74, .5), (1, 79, 1.3), (2.5, 76, .5), (3, 74, 1)], [(0, 71, 1.2), (1.5, 69, .5), (2, 67, 1.8)], [(0, 72, .5), (.5, 76, .5), (1, 79, 1.3), (2.5, 81, .5), (3, 79, 1)], [(0, 76, 2.8)],
         [(0, 71, .5), (.5, 76, .5), (1, 79, 1.3), (2.5, 78, .5), (3, 76, 1)], [(0, 74, 1.2), (1.5, 78, .5), (2, 81, 1.8)], [(0, 79, 1), (1, 76, 1), (2, 72, 1), (3, 76, 1)], [(0, 74, 2.8)]]
    for i, n in enumerate(M): s.melodie(2, i, 4, n, 56)
    for i, n in enumerate(M): s.melodie(3, 16 + i, 4, n, 56)
    B = [[(0, 72, 1.5), (2, 76, 1.5)], [(0, 79, 2.5)], [(0, 78, .5), (.5, 79, 1), (2, 74, 1.5)], [(0, 74, 2.5)], [(0, 72, 1.5), (2, 76, 1.5)], [(0, 79, 1.5), (2, 81, 1.5)], [(0, 81, 3)], [(1, 78, 1), (2, 76, 1), (3, 74, 1)]]
    for i, n in enumerate(B): s.melodie(2, 8 + i, 4, n, 50)
    return s


SKLADBY = dict(spojky=spojky, top5=top5, kdeakdy=kdeakdy, letenky=letenky, vlajky=vlajky)


def vyrob(jmeno):
    s = SKLADBY[jmeno]()
    with tempfile.TemporaryDirectory() as tmp:
        mid, wav, ven = f'{tmp}/a.mid', f'{tmp}/a.wav', f'{tmp}/b.wav'
        s.midi(mid)
        subprocess.run(['fluidsynth', '-ni', '-g', '0.6', '-r', str(HZ), '-R', '1', '-C', '0', '-o', 'synth.reverb.room-size=0.55', '-o', 'synth.reverb.damp=0.35',
                        '-o', 'synth.reverb.level=0.7', '-o', 'synth.reverb.width=0.8', '-F', wav, BANKA, mid], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        x, hz = sf.read(wav)
        x = sosfilt(butter(2, 55, 'highpass', fs=hz, output='sos'), x, axis=0)
        x = 0.35 * x + 0.65 * sosfilt(butter(1, 5200, 'lowpass', fs=hz, output='sos'), x, axis=0)  # měkčí výšky, ať hudba neruší
        # Přesná smyčka: vezme se druhé kolo a jeho konec se prolne do zvuku, který byl těsně před jeho začátkem
        L, p, prolnuti = int(round(s.delka * hz)), int(PRESAH * hz), int(0.12 * hz)
        z = x[L:2 * L].copy(); v = np.linspace(0, 1, prolnuti)[:, None]
        z[-prolnuti:] = z[-prolnuti:] * np.cos(v * np.pi / 2) ** 2 + x[L - prolnuti:L] * np.sin(v * np.pi / 2) ** 2
        x = np.concatenate([z[-p:], z, z[:p]])
        x *= 10 ** ((-20 - pyln.Meter(hz).integrated_loudness(x)) / 20)
        vrch = np.abs(x).max()
        if vrch > 0.7: x = np.tanh(x / 0.7 * 1.0) * 0.7 / np.tanh(1.0) if vrch > 1 else x
        sf.write(ven, x, hz)
        CIL.mkdir(parents=True, exist_ok=True); cil = CIL / f'{jmeno}.mp3'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', ven, '-c:a', 'libmp3lame', '-b:a', '80k', '-joint_stereo', '1', '-map_metadata', '-1', str(cil)], check=True)
        print(f'{jmeno}: smyčka {L / hz:.5f} s, {cil.stat().st_size // 1024} kB, špička {np.abs(x).max():.2f}')


if __name__ == '__main__':
    for j in sys.argv[1:] or SKLADBY:
        vyrob(j)
