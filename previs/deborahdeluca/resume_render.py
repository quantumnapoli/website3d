# Riprende un render d'animazione interrotto dal fotogramma indicato.
# Uso: python resume_render.py <blend> <primo_fotogramma>
import bpy, sys, addon_utils
a = [x for x in sys.argv[1:] if not x.endswith('resume_render.py')]
addon_utils.enable('cycles')
bpy.ops.wm.open_mainfile(filepath=a[0])
s = bpy.context.scene
s.frame_start = int(a[1])
bpy.ops.render.render(animation=True)
