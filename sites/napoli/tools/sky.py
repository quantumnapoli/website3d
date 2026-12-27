# Cielo HDR (equirettangolare, senza disco solare): atmosfera fisica di Cycles + due strati di nubi illuminate dal sole.
import sys, os, numpy as np; sys.path.insert(0, os.path.dirname(__file__))
from comune import *
out = sys.argv[-1]; W, H = 2048, 1024
if not os.path.exists(out + '/clear.npy'):
    import bpy, math
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree
    s = nt.nodes.new('ShaderNodeTexSky'); print([e.identifier for e in s.bl_rna.properties['sky_type'].enum_items])
    s.sky_type = 'MULTIPLE_SCATTERING' if 'MULTIPLE_SCATTERING' in [e.identifier for e in s.bl_rna.properties['sky_type'].enum_items] else 'NISHITA'
    s.sun_disc = False; s.sun_elevation = math.radians(SUN_EL); s.sun_rotation = math.radians(SUN_AZ); s.altitude = 60
    for k, v in (('air_density', 1.0), ('dust_density', 1.6), ('aerosol_density', 1.6), ('ozone_density', 1.4)):
        if hasattr(s, k): setattr(s, k, v)
    nt.links.new(s.outputs[0], nt.nodes['Background'].inputs[0]); cam = bpy.data.cameras.new('c'); cam.type = 'PANO'
    try: cam.panorama_type = 'EQUIRECTANGULAR'
    except Exception: cam.cycles.panorama_type = 'EQUIRECTANGULAR'
    o = bpy.data.objects.new('c', cam); o.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(o); sc.camera = o   # centro = +Y
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 4; sc.cycles.use_denoising = False; sc.render.resolution_x, sc.render.resolution_y = 1024, 512; sc.view_settings.view_transform = 'Raw'
    sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.filepath = out + '/clear.exr'; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(out + '/clear.exr'); a = np.array(im.pixels[:], np.float32).reshape(512, 1024, 4)[::-1, :, :3]; np.save(out + '/clear.npy', a)
C = np.load(out + '/clear.npy').astype(np.float64); import cv2; C = cv2.resize(C, (W, H), interpolation=cv2.INTER_CUBIC)
az = ((np.arange(W) + .5) / W - .5) * 2 * np.pi; el = (.5 - (np.arange(H) + .5) / H) * np.pi; A, EL = np.meshgrid(az, el)
d = np.stack([np.sin(A) * np.cos(EL), np.cos(A) * np.cos(EL), np.sin(EL)], -1); mu = d @ SUN
print('cielo: zenit', C[8, 0], 'orizz. sole', C[H // 2 - 8, int(W * (.5 + SUN_AZ / 360))], 'opposto', C[H // 2 - 8, 0])
k = .42 / np.average(C[:H // 2].mean(-1), weights=np.cos(EL[:H // 2])); C *= k            # esposizione di riferimento: media del cielo
up = np.maximum(d[..., 2], 0); mask = d[..., 2] > .004; R = 6371.; 
def layer(h, scale, seed, cov, soft, stretch, warp, opac, tau):
    s = np.where(mask, -R * up + np.sqrt((R * up) ** 2 + 2 * R * h + h * h), 0)[..., None] * d[..., :2]; X, Y = s[..., 0] / scale, s[..., 1] / scale
    a = .55; X, Y = X * np.cos(a) - Y * np.sin(a), (X * np.sin(a) + Y * np.cos(a)) * stretch
    X, Y = X[mask], Y[mask]
    def dens(x, y):
        wx = fbm(x * .7, y * .7, 3, seed + 90) * warp; n = fbm(x + wx, y + wx * .6, 7, seed, .54); big = fbm(x * .16 + 4, y * .16, 3, seed + 40)
        return smooth(cov, cov + soft, n + big * .55)
    D = dens(X, Y); sd = SUN[:2] / np.linalg.norm(SUN[:2]); sx, sy = sd[0] * np.cos(a) - sd[1] * np.sin(a), (sd[0] * np.sin(a) + sd[1] * np.cos(a)) * stretch
    L = sum(dens(X + sx * t, Y + sy * t) for t in (.05, .12, .24)) / 3
    o = np.zeros((H, W)); l = o.copy(); o[mask] = D; l[mask] = np.exp(-L * tau); return o * opac, l
def hg(m, g): return (1 - g * g) / (1 + g * g - 2 * g * m) ** 1.5 / 4
sunc = np.array([1.0, .72, .47]); amb = np.array([.50, .56, .68]) * .55
for (h, sc_, seed, cov, soft, st, wp, op, tau) in ((8.5, 9.0, 5, .10, .75, 2.6, 1.5, .55, .7), (2.6, 2.3, 21, .17, .34, 1.35, .9, .93, 2.6)):
    D, L = layer(h, sc_, seed, cov, soft, st, wp, op, tau); fade = smooth(.01, .10, up); air = np.exp(-.07 / np.maximum(up, .012) * (1 if h > 5 else .8)); D = D * fade
    ph = hg(mu, .72) * .55 + hg(mu, .2) * .7; col = (sunc * (ph * L)[..., None] * 1.75 + amb * (.55 + .45 * L[..., None])); col = col * air[..., None] + C * (1 - air[..., None]); C = C * (1 - D[..., None]) + col * D[..., None]
# foschia calda verso il sole, vicino all'orizzonte; sotto l'orizzonte: terra scura
hz = np.exp(-np.maximum(d[..., 2], 0) / .055)[..., None]; C = C * (1 - .55 * hz) + hz * .55 * (np.array([.62, .60, .60]) * .85 + sunc * (hg(mu, .6) * .5)[..., None]); low = smooth(0, -.03, d[..., 2])[..., None]; C = C * (1 - low) + low * np.array([.10, .10, .105])
np.save(out + '/sky.npy', C.astype(np.float32)); e = rgbe(C); open(out + '/sky.rgbe', 'wb').write(e.tobytes()); import zlib; print('rgbe gz MB', len(zlib.compress(e.tobytes(), 6)) / 1e6)
cv2.imwrite(out + '/sky.png', (to_srgb(1 - np.exp(-C * 1.4)) * 255).astype(np.uint8)[..., ::-1]); print('media cielo', C[:H // 2].mean((0, 1)), 'max', C.max())
