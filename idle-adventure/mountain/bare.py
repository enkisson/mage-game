# The picture without its buildings, for painting the ground: python bare.py DIR NAME LAMA.onnx MASK.png -> NAME-bare.jpg
import sys, numpy as np, cv2; D, NAME, MODEL, MASK = sys.argv[1:5]; sys.argv = [sys.argv[0], D, NAME, MODEL]
from trees import fill
img = cv2.imread(f'{D}/{NAME}-clean.jpg'); H, W = img.shape[:2]; m = cv2.dilate(cv2.resize(cv2.imread(MASK, 0), (W, H)), np.ones((21, 21), 'u1')); m = (m > 40).astype('u1') * 255; n, lab, st, _ = cv2.connectedComponentsWithStats(m); full = m.copy()
for i in sorted(range(1, n), key=lambda i: st[i, 4]): a = (lab == i).astype('u1') * 255; fill(img, a if st[i, 4] > 9e4 else full * 0 + a, .5)
cv2.imwrite(f'{D}/{NAME}-bare.jpg', img, [1, 86]); print(n - 1)
