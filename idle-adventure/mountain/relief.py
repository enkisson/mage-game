"""Turns a picture into a scene with real depth.
python3 relief.py PICTURE MODEL.onnx OUTDIR NAME
Writes NAME.jpg (picture), NAME-back.jpg (what lies behind the front things) and NAME.bin (two maps of nearness, 16 bit).
The scale comes from the height of the people in the picture: nearness = height of a 1.8 m person in pixels at a picture width of 2000."""
import sys, numpy as np, cv2, onnxruntime as ort, scipy.ndimage as nd
pic, model, out, name = sys.argv[1:5]; img = cv2.imread(pic); H, W = img.shape[:2]
# people of the picture that the game brings itself are painted over: x0,y0,x1,y1 in points of a 2000 wide picture
for box in sys.argv[5:]:
    x0, y0, x1, y1 = [int(float(v) * W / 2000) for v in box.split(',')]; m = np.zeros((H, W), 'u1'); m[y0:y1, x0:x1] = 255; img = cv2.inpaint(img, m, 4, cv2.INPAINT_TELEA)
net = ort.InferenceSession(model, providers=['CPUExecutionProvider']); key = net.get_inputs()[0].name
def read(w, h):
    x = cv2.resize(img, (w, h), interpolation=cv2.INTER_AREA)[:, :, ::-1] / 255.; x = ((x - [.485, .456, .406]) / [.229, .224, .225]).transpose(2, 0, 1)[None].astype('f4'); return np.squeeze(net.run(None, {key: x})[0])
G = (770, 434) # size of the depth map
a, b = cv2.resize(read(924, 518), (1540, 868), interpolation=cv2.INTER_CUBIC), read(1540, 868); m = (a > 1) & (b > 1); k, c = np.polyfit(b[m], a[m], 1); low = lambda x: cv2.GaussianBlur(x, (0, 0), 28); d = np.maximum(b * k + c + low(a) - low(b * k + c), 0); d *= 96 / max(d.max(), 1)
d = cv2.resize(nd.median_filter(d, 5), G, interpolation=cv2.INTER_NEAREST)
near = lambda d: np.maximum((12 + .45 * d + .02 * np.maximum(d - 50, 0) ** 2) * np.clip(d / 14, 0, 1) ** .8, .9)
n = near(d)
# behind: everything that has something farther close to it is taken away, and the hole is filled from the far side only, by mirroring what is there
REACH = 13; e = nd.minimum_filter(n, REACH * 2 + 1); front = n > e * 1.12; front = nd.binary_dilation(front, iterations=2)
def spread(x, hole): # fills holes from their edges inward, soft where they are deep
    x = x.astype('f4'); k = (~hole).astype('f4'); v, done = np.zeros_like(x), np.zeros(hole.shape, 'f4')
    for sg in (2, 5, 12, 30, 80):
        w = cv2.GaussianBlur(k, (0, 0), sg); y = cv2.GaussianBlur(x * (k if x.ndim == 2 else k[..., None]), (0, 0), sg); a = np.clip(w * 6, 0, 1) * (1 - done); r = a / np.maximum(w, 1e-5); v += y * (r if x.ndim == 2 else r[..., None]); done += a
    return v / (np.maximum(done, 1e-5) if x.ndim == 2 else np.maximum(done, 1e-5)[..., None])
back = np.minimum(np.where(front, cv2.GaussianBlur(spread(n, front), (0, 0), 4), n), n) * .985
half = cv2.resize(img, (W // 2, H // 2), interpolation=cv2.INTER_AREA); hole = cv2.resize(front.astype('u1'), (W // 2, H // 2), interpolation=cv2.INTER_NEAREST) > 0
base = spread(half, hole)
px = lambda x0, y0, x1, y1: half[int(y0 * W / 4000):int(y1 * W / 4000), int(x0 * W / 4000):int(x1 * W / 4000)].astype('f4')
grain = lambda q: np.tile(np.block([[[q], [q[:, ::-1]]], [[q[::-1]], [q[::-1, ::-1]]]]), (30, 30, 1))[:H // 2, :W // 2]
def detail(q): q = q - cv2.GaussianBlur(q, (0, 0), 14); return grain(q.mean(-1, keepdims=True))
trees, rock = detail(px(860, 190, 1030, 275)), detail(px(1420, 560, 1560, 740)); sky = np.clip((base[..., 0] - 120) / 50, 0, 1)[..., None]; green = np.clip((base[..., 1] - base[..., 0]) / 14, 0, 1)[..., None]
fill = np.where(hole[..., None], base + (trees * green + rock * (1 - green)) * (1 - sky) * .9, half).clip(0, 255).astype('u1')
cv2.imwrite(f'{out}/{name}.jpg', img, [cv2.IMWRITE_JPEG_QUALITY, 86]); cv2.imwrite(f'{out}/{name}-back.jpg', fill, [cv2.IMWRITE_JPEG_QUALITY, 80])
np.concatenate([(x * 512).clip(0, 65535).astype('<u2').ravel() for x in (n, back)]).tofile(f'{out}/{name}.bin'); print(name, G, 'nearness', n.min().round(1), n.max().round(1), 'covered', front.mean().round(3))
