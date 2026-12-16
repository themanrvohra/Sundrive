# blender -b -t 6 -P tools/hangar.py -- 1 2560 /tmp/hangar
# Build a studio plate from the same UVs and mesh used by the flight renderer.
from pathlib import Path
import bpy,struct,math,json,sys,numpy as np
from mathutils import Vector
id,width,directory=sys.argv[sys.argv.index('--')+1:]
id=int(id);width=int(width)
out=Path(directory);out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=16 if width>1500 else 4
scene.cycles.use_denoising=False
scene.cycles.max_bounces=2;scene.cycles.sample_clamp_indirect=1.1;scene.cycles.blur_glossy=1.2
scene.cycles.glossy_bounces=2
scene.render.resolution_percentage=100
scene.render.resolution_x=width;scene.render.resolution_y=round(width*9/16)
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
world=scene.world=bpy.data.worlds.new('Blue hour')
world.use_nodes=True
world.node_tree.nodes.get('Background').inputs[0].default_value=(.235,.32,.46,1)
source=Path('dist/aircraft')/('flight-%s'%id)
if id==0:
 layer=b''.join((source.parent/f'flight-0-{i}.uv').read_bytes() for i in range(3))
else:
 layer=source.with_suffix('.uv').read_bytes()
q=struct.unpack_from('<I',layer)[0]+4
nv,nf,groups,media,info=json.loads(layer[4:q])
assert info['format']=='UV2' and info['id']==id
verts=np.frombuffer(layer,dtype=[('p','<3f4'),('uv','<2f4'),('n','3i1'),('role','u1')],count=nv,offset=q)
v=verts['p'].astype(float)
n=verts['n']/127.
uv=verts['uv'].copy();uv[:,1]=1-uv[:,1]
ptr=q+nv*24+((nv*2+3)//4)*4
order=np.frombuffer(layer,'<u4',nf*3,ptr).reshape(-1,3)
ptr+=nf*12
# Only the deployed gear and stationary fan variants appear in the still.
faces=[];batches=[];start=0
for count,slot,r,g,b,opacity,state in groups:
 if state in (0,1,3):
  faces.append(order[start:start+count//3])
  batches.append((count,slot,r,g,b,opacity))
 start+=count//3
faces=np.vstack(faces)
tex=[]
for j,size in enumerate(media):
 path=out/f'sheet{id}-{j}.img'
 path.write_bytes(layer[ptr:ptr+size]);ptr+=size
 tex.append(bpy.data.images.load(str(path)))
length=[8.28,27.166,26.33,19.43,31.44,66.8,72.72][id];span=np.ptp(v[:,0])
scale=10/max(span,length)
v=v[:,[0,2,1]]*[scale,-scale,scale]
n=n[:,[0,2,1]]*[1,-1,1]
def material(c,metal=.18,rough=.32,slot=-1):
 m=bpy.data.materials.new('Finish')
 m.use_nodes=True;t=m.node_tree
 s=t.nodes.get('Principled BSDF')
 s.inputs['Metallic'].default_value=metal;s.inputs['Roughness'].default_value=rough
 s.inputs['Base Color'].default_value=(*c,1)
 if slot>=0:
  p=t.nodes.new('ShaderNodeTexImage');p.image=tex[slot]
  t.links.new(p.outputs[0],s.inputs['Base Color'])
 return m
mesh=bpy.data.meshes.new('Hull')
mesh.from_pydata(v.tolist(),[],faces.tolist());mesh.update()
craft=bpy.data.objects.new('Aircraft',mesh);scene.collection.objects.link(craft)
idx=[]
for i,(count,slot,r,g,b,opacity) in enumerate(batches):
 m=material(tuple(np.array([r,g,b])**2.2),.11,.30,slot)
 if opacity<1:
  shader=m.node_tree.nodes.get('Principled BSDF')
  shader.inputs['Alpha'].default_value=opacity
  shader.inputs['Roughness'].default_value=.083
 mesh.materials.append(m)
 idx.extend([i]*(count//3))
mesh.polygons.foreach_set('material_index',np.array(idx,'i4'))
mesh.polygons.foreach_set('use_smooth',np.ones(len(idx),bool))
mesh.normals_split_custom_set_from_vertices(n.tolist())
mesh.uv_layers.new().data.foreach_set('uv',np.ascontiguousarray(uv[faces.ravel()],'f4').ravel())
# Extend the same wheel assemblies as in the runtime on gear-up exports.
def block(pos,dims,m):
 bpy.ops.mesh.primitive_cube_add(size=1,location=pos)
 b=bpy.context.object;b.dimensions=dims;b.data.materials.append(m);return b
if id in (2,4,6):
 tyre=material((.014,.017,.024),.05,.59);strut=material((.36,.38,.39),.6,.27)
 for side in ([0,-1,1,-.45,.45] if id==6 else [0,-1,1]):
  wr=min(.65,max(.28,length*(.011 if side else .008)))*scale
  x=side*(.115 if id==4 else .084)*span*scale
  y=(.077 if abs(side)<.6 else .043)*length*scale if side else -.349*length*scale
  block((x,y,.43),(.065,.065,.81),strut)
  nAxles=3 if id==6 and 0<abs(side)<.6 else 2 if id==6 and side else 1
  for j in range(nAxles):
   yy=y+(j-(nAxles-1)*.5)*wr*2.2
   block((x,(yy+y)*.5,wr),(.05,abs(y-yy)+.055,.064),strut)
   for s in [-1,1]:
    for r,h,M in [(1,.7,tyre),(.56,.72,strut)]:
     bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=wr*r,depth=wr*h,location=(x+s*wr*.54,yy,wr),rotation=(0,math.pi/2,0))
     bpy.context.object.data.materials.append(M)
# Swept cyclorama, satin floor and tall ribbed light wall.
camdir=Vector((.87,-.57,.196)).normalized()
right=Vector((-camdir.y,camdir.x,0)).normalized()
away=Vector((-right.y,right.x,0))
floor=material((.047,.062,.085),.19,.32)
block((0,0,-.08),(95,95,.158),floor)
wall=material((.036,.063,.09),.44,.39)
light=material((.52,.71,.95))
s=light.node_tree.nodes.get('Principled BSDF');s.inputs['Emission Color'].default_value=(.6,.77,1,1);s.inputs['Emission Strength'].default_value=3.6
def panel(d,r,h,x,y,z,m):
 b=block(away*d+right*r+Vector((0,0,h)),(x,y,z),m);b.rotation_euler.z=math.atan2(right.y,right.x)
panel(8,0,6,70,.4,12,wall)
for i in range(-32,33):
 panel(7.77,i*.648,5,.039,.07,10,wall)
 if i%5==1:panel(7.71,i*.648,4.6,.052,.04,6,light)
panel(7.7,0,.27,60,.048,.035,light)
def aim(obj,target):
 obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def lamp(pos,energy,c,size,y=0):
 bpy.ops.object.light_add(type='AREA',location=pos);ob=bpy.context.object;ob.data.energy=energy;ob.data.color=c
 ob.data.shape='RECTANGLE';ob.data.size=size;ob.data.size_y=y or size;aim(ob,(0,0,1))
lamp((1,-4,7),830,(1,.93,.84),8,3)
lamp((-4,2,5),1190,(.57,.73,1),11,2)
lamp((5,5,4),870,(1,.64,.34),8,1)
lamp((8,-6,2),337,(.76,.85,1),6,4)
bpy.ops.object.camera_add()
cam=scene.camera=bpy.context.object
cam.data.lens=57
mid=Vector((0,0,.44*v[:,2].max()));cam.location=mid+camdir*24
aim(cam,mid)
# Solve framing on the true silhouette.
from bpy_extras.object_utils import world_to_camera_view
for i in range(3):
 bpy.context.view_layer.update()
 pts=np.array([world_to_camera_view(scene,cam,Vector(p))[:2] for p in v[::max(1,len(v)//15000)]])
 lo,hi=pts.min(0),pts.max(0)
 cam.data.shift_x+=float((lo[0]+hi[0])/2-.658)
 cam.data.shift_y+=float((lo[1]+hi[1])/2-.562)*9/16
 if i==0:cam.data.lens*=min(.571/(hi[0]-lo[0]),.455/(hi[1]-lo[1]))
cam.data.dof.use_dof=True;cam.data.dof.focus_distance=24;cam.data.dof.aperture_fstop=2.7
scene.render.image_settings.file_format='PNG';scene.render.image_settings.quality=94
scene.render.filepath=str(out/f'fleet{id}.png')
bpy.ops.render.render(write_still=True)
