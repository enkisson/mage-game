# The strip of materials: python tiles.py TEXDIR -> tiles.jpg here. TEXDIR holds the 1k color maps from Poly Haven (CC0) named NAME.jpg.
# Each tile is evened out and brought to the same brightness, so that the page can give it any color.
import sys, numpy as np, cv2, os
T = sys.argv[1]; NAMES = ['rock_face_03', 'sandstone_blocks_05', 'brown_planks_03', 'forrest_ground_01', 'clay_roof_tiles_02', 'sandstone_blocks_08', 'grass_path_2', 'stone_pathway', 'marble_cliff_01', 'marble_cliff_03']
CON = dict(sandstone_blocks_08=1.9, sandstone_blocks_05=.8, brown_planks_03=1.35, stone_pathway=1.1, grass_path_2=.85, rock_face_03=1.25, marble_cliff_01=1.15, marble_cliff_03=1.2); SAT = dict(clay_roof_tiles_02=.25, marble_cliff_01=.3, marble_cliff_03=.3); out = []
for n in NAMES:
    i = cv2.resize(cv2.imread(f'{T}/{n}.jpg'), (512, 512), interpolation=cv2.INTER_AREA).astype('f4'); g = i.mean(2, keepdims=True); i = g + (i - g) * SAT.get(n, .45); lo = cv2.GaussianBlur(np.pad(i, ((200, 200), (200, 200), (0, 0)), 'wrap'), (0, 0), 70)[200:-200, 200:-200]; i = i / np.maximum(lo, 8) * 120; out.append(np.clip(120 + (i - 120) * CON.get(n, 1.1), 0, 255))
cv2.imwrite(os.path.dirname(os.path.abspath(__file__)) + '/tiles.jpg', np.vstack(out).astype('u1'), [1, 84]); print(len(out), 'tiles')
