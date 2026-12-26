# Blender 4.3: normalized garment sections, local Y is the joint axis at runtime.
import bpy as b,math as m,sys,json
from pathlib import Path
profiles={
'face':[(0,.2,.32,-.13),(.07,.56,.63,-.1),(.22,.88,.87,-.04),(.4,.98,.99,0),(.59,1,1,0),(.78,.92,.96,.01),(.93,.63,.72,.02),(1,.1,.15,.03)],
'hair':[(0,.49,.52,.13),(.14,.82,.75,.09),(.37,.98,.92,.04),(.64,1,1,0),(.84,.92,.98,-.03),(.97,.61,.72,-.05),(1,.25,.34,-.06)],
'hoodie':[(0,.85,.88),(.071,.86,.89),(.09,.94,1),(.13,.98,1.04),(.195,.9,.92),(.23,.95,.98),(.38,.89,.9),(.62,.98,1),(.82,1.03,.98),(.93,.9,.88),(1,.42,.61)],
'jacket':[(0,.97,.98),(.1,.98,1),(.34,.84,.87),(.56,.91,.95),(.76,1,1),(.9,1.08,.92),(.95,.98,.83),(1,.51,.65)],
'sleeve':[(0,.65,.68),(.09,.81,.86),(.18,.88,.9),(.24,.81,.8),(.32,.91,.93),(.57,.96,.96),(.76,1,1),(.91,.9,.9),(1,.34,.4)],
'cuff':[(0,.7,.73),(.1,.73,.78),(.17,.94,.91),(.23,.83,.84),(.33,.97,.95),(.6,1,1),(.84,.91,.93),(1,.84,.88)],
'pants':[(0,.64,.67),(.12,.79,.8),(.17,.85,.9),(.21,.78,.83),(.38,.86,.91),(.6,.97,.98),(.84,1,1),(1,.98,.98)],
'calf':[(0,.76,.82),(.13,.81,.81),(.18,.91,.91),(.24,.85,.85),(.47,.86,.92),(.68,1,1),(.85,.95,.9),(1,.89,.91)],
'shoe':[(0,.94,.98),(.24,1,1),(.53,.99,.96),(.64,.95,.87,.04),(.76,.87,.68,.115),(1,.78,.55,.18)],
'sole':[(0,.93,.97),(.3,1,1),(.88,1,1),(1,.94,.98)]}
result={}
for name,rings in profiles.items():
 verts=[];faces=[];N=24
 for j,(y,w,d,*center) in enumerate(rings):
  for i in range(N):
   t=m.tau*i/N; e=.69 if name in ('jacket','hoodie','shoe','sole') else .94
   f=lambda a:m.copysign(abs(a)**e,a)
   wrinkle=1+.022*m.sin(5*t+8*y) if name in ('hoodie','cuff','pants','calf') else 1
   verts.append((w*.5*f(m.cos(t))*wrinkle,y-.5,d*.5*f(m.sin(t))*wrinkle+(center or [0])[0]))
   if j:
    k=j*N+i;l=j*N+(i+1)%N;faces.append((k-N,k,l,l-N))
 faces.extend([tuple(range(N)),tuple(reversed(range(len(verts)-N,len(verts))))]);mesh=b.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();obj=b.data.objects.new(name,mesh);b.context.collection.objects.link(obj);obj.location.x=len(result)*1.4
 for p in mesh.polygons:p.use_smooth=True
 result[name]=[list(round(c,5) for v in mesh.vertices for c in v.co),[i for t in mesh.loop_triangles for i in t.vertices]]
out=Path(sys.argv[-1]);(out/'forms.json').write_text(json.dumps(result,separators=(',',':')));b.data.objects.remove(b.data.objects['Cube'],do_unlink=True);b.ops.wm.save_as_mainfile(filepath=str(out/'Tailor.blend'))
