import bpy as b,numpy as np,json,sys
from pathlib import Path
out=Path(sys.argv[-1]);groups={};anchors={};count=0
for o in b.context.scene.objects:
 if o.type=='EMPTY' and o.name.startswith(('SPAWN','USE_','RETURN_','PORTAL_','LIB_')):anchors[o.name]=[o.location.x,o.location.z,-o.location.y];continue
 if o.type!='MESH' or o.hide_render or o.name.startswith(('Spray','Cloud ocean','COL_')):continue
 if o.name.startswith('Wayfinder_') or o.name.endswith(('_Treads','_Rails_and_lights')):continue
 c=o.users_collection[0].name;g='tree'
 for k in ['library','lab','court','home','arena','garden']:
  if c.endswith(k):g=k
 if c.startswith('07'):g='library'
 if c.startswith('08'):g='road_'+g
 m=o.data;N=len(m.loop_triangles);count+=N
 if not N:continue
 v=np.empty(len(m.vertices)*3,'f');m.vertices.foreach_get('co',v);v=v.reshape(-1,3);mat=np.array(o.matrix_world);v=v@mat[:3,:3].T+mat[:3,3];v=v[:,[0,2,1]];v[:,2]*=-1
 t=np.empty(N*3,'i');m.loop_triangles.foreach_get('vertices',t);t=t.reshape(-1,3);idx=np.empty(N,'i');m.loop_triangles.foreach_get('material_index',idx)
 if o.name.startswith('Leaves'):
  v=v.reshape(-1,5,3)[::31];v=(v-v.mean(1,keepdims=True))*3.8+v.mean(1,keepdims=True);v=v.reshape(-1,3);t=np.arange(len(v)//5)[:,None]*5+np.array([[0,1,2,0,2,3]]);t=t.reshape(-1,3);idx=idx[::124].repeat(2);g='crown'
 # Isolate walking surfaces and connected props before simplification.
 if o.name.startswith('Hand cut paving'):g='paving'
 elif o.name.startswith('Rolling turf'):g='turf'
 elif o.name.startswith('Meadow'):
  g='meadow';keep=(np.arange(N)//7)%19==0;t=t[keep];idx=idx[keep]
 elif o.name.startswith('Asters'):
  g='flowers';keep=(np.arange(N)//16)%15==0;t=t[keep];idx=idx[keep]
 elif o.name.startswith(('Folded ground','Weathered')):continue
 elif c=='01 Heartwood' and o.name.startswith(('Block','Seat','Facet')):g='benches'
 elif c.startswith('03') and 'lanterns' in c:
  # Omit detached distant seed lights unless their curve supports are also exported.
  continue
 elif o.name.startswith('Aurea'):g='trunk'
 elif o.name.startswith('Path edge'):g='edging'
 if g=='garden':
  # Remove the two central spans of the 2m hoop across the open doorway.
  q=v[t].mean(1);keep=~((np.abs(q[:,0]*.5-q[:,2]*.8660254)<1.6)&(np.abs(-q[:,0]*.8660254-q[:,2]*.5-59.4)<.3)&(np.abs(q[:,1]-6)<.09));t=t[keep];idx=idx[keep]
 colors=[]
 for a in m.materials:
  rgb=list(a.diffuse_color[:3]);name=a.name
  if name.startswith('Autumn'):rgb=[[.55,.115,.009],[.97,.32,.013],[1,.59,.024],[1,.74,.11],[1,.88,.28]][int(name[-1])]
  if name=='umber':rgb=[.23,.088,.028]
  if name=='09 sea glass':rgb=[.23,.68,.7]
  colors.append(rgb)
 colors=np.array(colors or [[.6,.6,.6]])[idx];data=np.column_stack((v[t].reshape(-1,9),colors)).astype('f');groups.setdefault(g,[]).append(data)
for k,L in groups.items():np.concatenate(L).tofile(out/(k+'.raw'))
(out/'scene.json').write_text(json.dumps(dict(groups=list(groups),anchors=anchors,sourceTriangles=count)));print(count,len(anchors),list(groups))
