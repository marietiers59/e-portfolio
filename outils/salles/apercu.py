import sys; from salles import *; import lib
qui = sys.argv[1].split(','); ppm = int(sys.argv[2]); ns = int(sys.argv[3]); os.makedirs(ICI + '/ap', exist_ok=True)
for n in qui:
    neuf(); g = SALLES[n](); la, ha = (g, 2.9) if n == 'grenier' else (W, H); eclairer(la, ha); pl = math.radians(10)
    lib._rendu(f'{ICI}/ap/{n}.png', camera((la / 2, -20 * math.cos(pl), ha / 2 - .12 + 20 * math.sin(pl)), (80, 0, 0), la), la * ppm, (ha + .25) * ppm, 1, ns, False)
