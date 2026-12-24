# tenda luminosa: due grandi pannelli laterali, tetto, fondo; strisce più forti per i filetti di luce; bandiere scure per il disegno
pannello('sx',(-6,-4,2.5),(0,0,.3),6,9,560,(1,.985,.965)); pannello('dx',(6.5,-1.5,2),(0,0,.3),2.2,9,430,(.95,.98,1)); pannello('top',(0,0,8),(0,0,0),7,5,520)
pannello('front',(2.2,-13,-1.5),(0,0,.3),4,6,330,(1,.98,.95)); pannello('ctr',(1,8,3),(0,0,.6),9,2.4,420,(1,.96,.9)); pannello('sotto',(0,-3,-6),(0,0,0),7,4,150,(1,.95,.88))
for x,y,z in ((-3,-8,7),(4,-7,8),(.8,-4,10),(-6,3,7),(2,-9,5)): pannello('p',(x,y,z),(0,0,1),.45,.45,120)
def bandiera(pos,lx,lz,rz=0):
    m,t,p=nodi('nero'); p.inputs['Base Color'].default_value=(.012,.02,.018,1); p.inputs['Roughness'].default_value=1; p.inputs['Specular IOR Level'].default_value=0
    o=mesh('band',[(-lx,0,-lz),(lx,0,-lz),(lx,0,lz),(-lx,0,lz)],[(0,1,2,3)],m,None,0); o.location=pos; o.rotation_euler=(0,0,R(rz)); o.visible_camera=False; o.visible_shadow=False; o.visible_diffuse=False; return o
bandiera((-1.7,-10,.6),.45,5,0); bandiera((4.6,-7,1),.6,5,30); bandiera((-7,1.5,1),.7,5,80)
# la "testa di chi guarda": zona scura sopra la camera, dà contrasto alle sfaccettature
o=bandiera((0,-9,6.2),1.15,1.15); o.rotation_euler=(R(-35),0,0)
bandiera((-3.4,3.5,7),1.0,1.0,0).rotation_euler=(R(60),R(20),0); bandiera((3.2,2.5,7.2),.8,1.4,0).rotation_euler=(R(70),R(-20),0)
