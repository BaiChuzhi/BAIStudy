# blender -b --factory-startup -P build-academy.py -- OUTPUT
import bpy as b, math, random, sys, json
from math import sin,cos,pi,tau
from mathutils import Vector
from pathlib import Path
assert b.app.background
out=Path(sys.argv[sys.argv.index('--')+1]);out.mkdir(exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.unit_settings.system='METRIC';random.seed(71);R=random.uniform
M={}
for key,h in dict(stone='efdaba',white='fff3d7',tile='c8b69c',dark='233c49',roof='28747a',glass='69b9bb',gold='d89843',wood='81462f',rock='625c61',cliff='847a74',grass='86a65e',leaf='2b7359',lime='a9c556',jade='599950',water='47b6bd',cloud='f4f7ff',red='bc5540',light='ffdb83').items():
 m=b.data.materials.new(key);m.use_nodes=True;col=[(int(h[i:i+2],16)/255)**2.2 for i in (0,2,4)]+[1];m.diffuse_color=col;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=col;p.inputs['Roughness'].default_value=.28 if key in ['glass','gold','water'] else .72
 if key=='gold':p.inputs['Metallic'].default_value=.65
 if key=='light':p.inputs['Emission Color'].default_value=col;p.inputs['Emission Strength'].default_value=2
 M[key]=m
O=Vector((0,0,0));A=0
collections={}
def group(n):
 global C
 if n not in collections:
  collections[n]=b.data.collections.new(n);s.collection.children.link(collections[n])
 C=collections[n]
def pos(x,y,z):return O+Vector((x*cos(A)-y*sin(A),x*sin(A)+y*cos(A),z))
def obj(o,k,name):
 o.name=name;o.rotation_euler.z=A
 if k:o.data.materials.append(M[k])
 for c in list(o.users_collection):c.objects.unlink(o)
 C.objects.link(o);return o
def box(x,y,z,w,d,h,k,name='Block'):
 b.ops.mesh.primitive_cube_add(size=1,location=pos(x,y,z));o=obj(b.context.object,k,name);o.scale=(w,d,h);return o
def cone(x,y,z,r,t,h,k,n=16):
 b.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=t,depth=h,location=pos(x,y,z));return obj(b.context.object,k,'Drum')
def ball(x,y,z,w,d,h,k,n=2):
 b.ops.mesh.primitive_ico_sphere_add(subdivisions=n,radius=1,location=pos(x,y,z));o=obj(b.context.object,k,'Crown');o.scale=(w,d,h);return o
def beam(p,q,r,k):
 v=Vector(q)-Vector(p);o=cone(*((Vector(p)+Vector(q))/2),r,r*.8,v.length,k,9);o.rotation_euler=(pos(*q)-pos(*p)).to_track_quat('Z','Y').to_euler();return o
def empty(name,x,y,z):
 o=b.data.objects.new(name,None);C.objects.link(o);o.location=pos(x,y,z);o.rotation_euler.z=A;o.empty_display_type='CIRCLE';o.empty_display_size=1.5;return o
def island(x,y,z,w,d,h):
 cone(x,y,z-1, w*.94,w,2,'grass',48).scale.y=d/w
 cone(x,y,z-2-h/2,w*.24,w*.95,h,'rock',32).scale.y=d/w
 for i in range(36):
  a=tau*i/36;f=R(.38,.98)*h;cone(x+w*.79*cos(a),y+d*.79*sin(a),z-1-f/2,w*.035,w*R(.15,.21),f,random.choice(['cliff','rock']),6)
def dome(x,y,z,r,k):
 for i in range(6):
  a=i*pi/12;t=a+pi/12;cone(x,y,z+r*(sin(a)+sin(t))/2,r*cos(a),r*cos(t),r*(sin(t)-sin(a)),k,24)
 cone(x,y,z+r+1,.48,0,2.5,'gold');ball(x,y,z+r+2.4,.34,.34,.34,'light')
def pine(x,y,z,h):
 cone(x,y,z+h*.3,.35,.2,h*.6,'wood',8)
 for i in range(3):cone(x,y,z+h*(.45+.18*i),h*(.25-.04*i),0,h*.55,'leaf' if i<2 else 'jade',8)
group('01_Terrain');island(0,0,0,90,80,32)
for i,(x,y,z,r) in enumerate([(-116,104,17,27),(20,165,28,32),(135,68,9,23)]):
 group('Horizon'+str(i));island(x,y,z,r,r*.84,35);cone(x,y,z+8,5,4,16,'stone');cone(x,y,z+23,6,0,14,'roof');
 for j in range(8):pine(x+R(-14,14),y+R(-9,9),z,R(6,12))
group('Clouds')
for i in range(110):
 a=R(0,tau);r=R(105,240);ball(r*cos(a),r*sin(a),R(-48,-29),R(22,52),R(19,44),R(8,22),'cloud')
group('02_Plaza')
for r,z,k in [(18,.04,'tile'),(16,.08,'white'),(15.5,.1,'stone'),(10,.13,'gold'),(9.7,.15,'tile'),(7,.45,'white'),(6.6,.52,'water'),(4,.72,'grass')]:cone(0,0,z-.12,r,r,.24,k,64)
for i in range(16):
 a=i*tau/16;cone(5.6*cos(a),5.6*sin(a),1,.12,.04,1,'water',8)
for j in range(5):beam((sin(j)*.6,cos(j)*.6,j*3.5),(sin(j+1)*.6,cos(j+1)*.6,(j+1)*3.5),2.5-j*.26,'wood')
for i in range(15):
 a=i*2.4;r=R(6,13);z=R(17,24);x=r*cos(a);y=r*sin(a);p=(.52*x,.52*y,z-6);beam((0,0,z-12),p,1.1,'wood');beam(p,(x,y,z),.72,'wood');beam((0,0,3),(3.8*cos(a),3.8*sin(a),.7),.64,'wood')
 for j in range(3):ball(x+R(-3,3),y+R(-3,3),z+j*1.8,5.3,5,4.1,['leaf','jade','lime'][j])
ball(0,0,26,9,9,7,'jade');ball(1,0,30,6,6,4,'lime')
for z,r in [(5,2.9),(6,2.8),(11,2.6)]:cone(0,0,z,r,r,.18,'gold',32)
info={}
def anchor(id,x,y,z,mods,source,art):
 o=empty('PORTAL_'+id,x,y,z);o['portalId']=id;info[id]=dict(node=o.name,xyz=list(o.location),routes=mods.split(),source=source,art=art)
anchor('tree',0,-8,.2,'home stats hub','Store.daily / streak','brand');empty('SPAWN',0,-30,.18)
box(0,-37,.02,8,44,.08,'tile')
for x in (-5,5):
 for y in (-52,-38,-25,-19):
  cone(x,y,2,.18,.12,4,'dark');cone(x,y,4.4,.48,.6,1,'light',6);cone(x,y,5.2,.75,0,.7,'gold',6)
for i in range(48):
 A=i*tau/48;box(0,32,.035,4.6,5,.08,'tile','Ring')
for id,deg,h,w,mods,source,art in [ ('library',0,9,38,'courses lesson import','CourseData / Curriculum','lessons'),('garden',60,1,28,'study micro dictation contrast media','Store.decks / SRS','micro dictation'),('court',125,2,23,'focus companion live scenario blended flipped','Store.daily / Programs','scenarios'),('home',155,1,17,'profile studio pet credential settings','Store.profile / Medals / pet','pet brand'),('arena',-125,3,30,'lobby play challenge bootcamp','games:catalog / Store.games.log','games lobby'),('lab',-57,5,28,'signal battle pbl competency','Store.signal / battle / Programs.projects','games/signal-maze games/code-clash')]:
 group(id);A=math.radians(deg);L=21;length=math.hypot(L,h);slope=math.atan2(h,L);box(0,25,.05,7,18,.1,'tile','Path');box(0,44.5,h/2,7,length,.34,'stone','Ramp').rotation_euler.x=slope
 for x in (-3.5,3.5):
  box(x,44.5,h/2+1,.22,length,.22,'gold').rotation_euler.x=slope
  for j in range(8):box(x,34+j*3,h*j/7+.55,.34,.34,1.2,'white')
 for x in (-10,10):
  for y in (24,40,48):pine(x,y,0,R(5,10))
 box(0,65,h/2,w+5,21,h,'cliff','Terrace');box(0,65,h,w+5,21,.32,'tile');anchor(id,0,56,h+.18,mods,source,art)
 H={'library':14,'garden':6,'arena':9,'lab':10,'court':5,'home':5}[id];k='glass' if id=='garden' else 'stone';roof='red' if id in ['arena','home'] else 'roof'
 if id!='court':box(0,66,h+H/2,w,14,H,k,'Hall')
 for side in (-1,1):
  for j in range(1,int(w/6)+1):
   x=side*(j-.45)*3
   if abs(x)<2.5:continue
   box(x,58.8,h+H*.52,1.6,.45,H*.57,'dark');box(x,58.53,h+H*.52,1.2,.12,H*.49,'glass');box(x,58.42,h+H*.52,.08,.12,H*.5,'gold')
  for y in (58,65,72):cone(side*(w/2-.5),y,h+H/2,.62,.5,H,'white')
  for x in (2.6,w*.32):
   cone(x*side,57.9,h+H/2,.56,.45,H,'white');box(x*side,57.9,h+.5,1.4,1.4,1,'stone');box(x*side,57.9,h+H-.45,1.4,1.4,.9,'gold')
 box(0,58.75,h+2.45,4,.65,4.9,'wood');box(0,58.33,h+2.4,.12,.15,4.8,'gold');box(0,65,h+H,w+2,17,.65,'white');box(0,65,h+H+.55,w+2.2,17.2,.45,'gold')
 for j in range(4):box(0,65,h+H+1+j*.83,w+2-j*2,17-j*3,.9,roof)
 if id in ['library','garden']:dome(0,65,h+H+4,8 if id=='library' else 6,'glass' if id=='garden' else 'roof')
 if id in ['library','arena','lab']:
  for side in (-1,1):
   x=side*(w/2-1);z=h+H+5;cone(x,67,(h+z)/2,3.6,3.6,z-h,'stone',12);cone(x,67,z,4,4,.7,'gold',12)
   if id=='lab':cone(x,67,z+3,2.3,2,6,'dark');cone(x,67,z+6,2.4,2.4,.7,'gold')
   else:cone(x,67,z+4,4.5,0,8,roof,12)
 if id=='lab':
  for r in (3,2):
   b.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=.24,major_segments=32,minor_segments=6,location=pos(0,57,h+8));o=obj(b.context.object,'gold','Coil');o.rotation_euler.x=pi/2
 for side in (-1,1):
  x=side*(w/2+1);box(x,56,h+3,.14,.14,6,'gold');box(x,56,h+4.5,1.7,.08,2.8,roof);ball(x,55.9,h+4.5,.45,.08,.45,'gold')
 empty('RETURN_'+id,0,55,h+.2)
A=0;group('Water');cone(-23,48,.15,9,9,.3,'water',40);box(-23,64,.15,5,32,.26,'water');box(-23,80,-19,5,.6,39,'water')
group('Reference');cone(0,-21,.76,.31,.22,1.4,'red');ball(0,-21,1.57,.22,.22,.23,'wood')
for i in range(85):
 a=R(0,tau);r=R(42,71);x=r*cos(a);y=r*sin(a)
 if abs(x)<9 or any(abs(x*cos(math.radians(d))+y*sin(math.radians(d)))<17 for d in [0,60,125,155,-125,-57]):continue
 pine(x,y,0,R(4,10))
(out/'portals.json').write_text(json.dumps(info,indent=2),encoding='utf8')
group('Sun');b.ops.object.light_add(type='SUN',location=(-40,40,65));sun=b.context.object;sun.data.energy=4;sun.data.color=(1,.83,.63);sun.data.angle=.075;sun.rotation_euler=Vector((1,-.65,-.76)).to_track_quat('-Z','Y').to_euler()
s.world=b.data.worlds.new('Sky');s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.48,.71,1,1);bg.inputs[1].default_value=.72
s.render.engine='CYCLES';s.cycles.samples=5;s.cycles.max_bounces=2;s.cycles.use_denoising=True;s.render.resolution_percentage=100;s.render.resolution_x=1280;s.render.resolution_y=720;s.render.image_settings.file_format='PNG';s.view_settings.view_transform='AgX'
group('Cameras');cams=[]
for name,eye,target,lens in [('Hero',(63,-194,104),(0,0,-1),40),('Overview',(0,-40,255),(0,0,0),27),('Arrival',(1,-32,2.4),(0,0,13),20),('Plaza',(-17,-15,4),(1,3,11),19),('Library',(2,34,3),(0,64,19),20),('Lab',(30,13,5),(55,35,13),23),('Edge',(-12,66,13),(-100,105,12),27),('Plan',(0,0,300),(0,0,0),0)]:
 b.ops.object.camera_add(location=eye);o=obj(b.context.object,None,name);o.rotation_euler=(Vector(target)-Vector(eye)).to_track_quat('-Z','Y').to_euler();o.data.clip_end=900
 if lens:o.data.lens=lens
 else:o.data.type='ORTHO';o.data.ortho_scale=205
 cams.append(o)
s.camera=cams[0];b.ops.wm.save_as_mainfile(filepath=str(out/'Academy.blend'));b.ops.export_scene.gltf(filepath=str(out/'Academy.glb'),export_format='GLB',export_extras=True,export_cameras=False,export_lights=False)
for o in cams:
 s.camera=o;s.render.resolution_x,s.render.resolution_y=(1280,1280) if o.name=='Plan' else ((1920,1080) if o.name=='Hero' else (1280,720));s.render.filepath=str(out/(o.name+'.png'));b.ops.render.render(write_still=True)
