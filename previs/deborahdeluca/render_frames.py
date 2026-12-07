# Render di singoli fotogrammi da vela_previs.blend: python render_frames.py <blend> <out_dir> <res%> f1 f2 ...
import bpy, sys, addon_utils
a = [x for x in sys.argv[1:] if not x.endswith('render_frames.py')]
addon_utils.enable('cycles')
bpy.ops.wm.open_mainfile(filepath=a[0])
s = bpy.context.scene
s.render.resolution_percentage = int(a[2])
for f in a[3:]:
    s.frame_set(int(f))
    s.render.filepath = f'{a[1]}/key_{int(f):04d}.png'
    bpy.ops.render.render(write_still=True)
