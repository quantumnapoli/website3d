# campione di finitura: il nodo centrale con la maniglia, visto da vicino
def campione(n):
    stagione(1); taglio(1,99); apri(0); SOLE.rotation_euler=(-Vector((2.4,2.2,2.6))).to_track_quat('-Z','Y').to_euler(); sl.energy=2.2
    CO.location=(.46,-.86,MZ+.30); T=Vector((.055,Y0,MZ-.075)); CO.rotation_euler=(T-CO.location).to_track_quat('-Z','Y').to_euler(); cam.lens=46; cam.dof.focus_distance=(T-CO.location).length-.04; cam.dof.aperture_fstop=6; cam.shift_x=cam.shift_y=0
