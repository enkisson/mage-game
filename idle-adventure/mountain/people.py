# Paints out what the game brings itself (soldiers, flags, the old plank): python people.py DIR NAME LAMA.onnx   changes NAME-clean.jpg, adds to NAME-treemask.png. Runs once, after trees.py
import sys, numpy as np, cv2
from trees import fill
D, NAME = sys.argv[1:3]; img = cv2.imread(f'{D}/{NAME}-clean.jpg'); K = img.shape[1] / 2000; gone = cv2.imread(f'{D}/{NAME}-treemask.png', 0)
# one line = one group filled together: x0, y0, x1, y1 in picture points
GROUPS = {'p8': [
    [(364, 1056, 390, 1102), (382, 1032, 402, 1076), (406, 1020, 438, 1060), (472, 1026, 490, 1076), (530, 1028, 552, 1070)], [(750, 902, 772, 944), (830, 874, 854, 904)], [(530, 688, 566, 724), (638, 748, 652, 792), (680, 594, 694, 618)], [(1094, 722, 1114, 758)],
    [(660, 428, 696, 462), (762, 488, 800, 520)], [(956, 650, 996, 684)], [(1082, 544, 1100, 568), (1108, 564, 1148, 604)], [(1058, 453, 1078, 488), (1020, 390, 1050, 430), (1102, 426, 1142, 460)], [(1220, 368, 1264, 398)],
    [(1498, 282, 1552, 314), (1478, 306, 1558, 350), (1558, 288, 1578, 334)], [(1438, 308, 1454, 348), (1424, 342, 1454, 398)], [(1606, 350, 1628, 394)], [(604, 832, 622, 872), (636, 838, 660, 876), (704, 864, 734, 902), (752, 846, 770, 880), (752, 872, 794, 926)], [(774, 832, 806, 872), (798, 822, 814, 850), (842, 794, 870, 840), (822, 818, 846, 838)], [(724, 808, 740, 838), (878, 822, 912, 862)], [(362, 936, 454, 1006)], [(666, 994, 784, 1074)], [(1346, 236, 1376, 318), (1828, 210, 1864, 302)], [(1648, 708, 1830, 862)]]}[NAME]
for g in GROUPS:
    m = np.zeros(img.shape[:2], 'u1')
    for x0, y0, x1, y1 in g: m[int(y0 * K):int(y1 * K), int(x0 * K):int(x1 * K)] = 255
    fill(img, m, .6); gone |= m
cv2.imwrite(f'{D}/{NAME}-clean.jpg', img, [1, 93]); cv2.imwrite(f'{D}/{NAME}-treemask.png', gone)
