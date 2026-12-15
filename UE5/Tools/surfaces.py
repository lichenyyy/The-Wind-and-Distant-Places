"""UE 5.5 Editor only. Build editable surface graphs and instance assets."""
import unreal as u

ML=u.MaterialEditingLibrary
props=u.MaterialProperty
assets=u.EditorAssetLibrary
tools=u.AssetToolsHelpers.get_asset_tools()
folder='/Game/Blossoms/Surfaces'
plants=('Daisy','Grass','Fern')
stone=('Boulder','Moss')
wall=('Bark','Tile','Slate','Timber','Plaster','Stone')
def setp(obj,**settings):
    for k,v in settings.items():
        obj.set_editor_property(k,v)
    return obj

class Graph:
    def __init__(self,name,textures):
        self.mat=tools.create_asset('M_'+name,folder,u.Material,u.MaterialFactoryNew())
        if self.mat is None:
            raise RuntimeError('New surface required: '+name)
        self.tex=textures
        self.name=name
        self.row=0
    def node(self,kind,**values):
        self.row+=1
        expr=ML.create_material_expression(self.mat,getattr(u,'MaterialExpression'+kind),-1300,180*self.row)
        return setp(expr,**values)
    @staticmethod
    def socket(v):
        return v if isinstance(v,tuple) else (v,'')
    def link(self,v,node,pin):
        if not ML.connect_material_expressions(*self.socket(v),node,pin):
            raise RuntimeError(self.name+' cannot connect '+str(v)+' to '+pin)
    def out(self,key,v):
        if not ML.connect_material_property(*self.socket(v),getattr(props,'MP_'+key)):
            raise RuntimeError(self.name+' output '+key+' failed')
    def calc(self,code,n=3,**inputs):
        pins=[setp(u.CustomInput(),input_name=name) for name in inputs]
        x=self.node('Custom',description='Valley • '+self.name,code=code,inputs=pins,
                    output_type=getattr(u.CustomMaterialOutputType,'CMOT_FLOAT'+str(n)))
        for name,v in inputs.items():self.link(v,x,name)
        return x
    def scalar(self,name,value):
        return self.node('ScalarParameter',parameter_name=name,default_value=value)
    def sample(self,key,coords=None,suffix=''):
        sampler='NORMAL' if key.endswith('_N') else 'MASKS' if key.endswith('_R') or key in ['ValleyMask','CloudField'] else 'COLOR'
        t=self.node('TextureSampleParameter2D',texture=self.tex[key],parameter_name=key+suffix,
                    sampler_type=getattr(u.MaterialSamplerType,'SAMPLERTYPE_'+sampler))
        if self.name=='Ground' and key!='ValleyMask':
            setp(t,sampler_source=u.SamplerSourceMode.SSM_WRAP_WORLD_GROUP_SETTINGS)
        if coords is not None:self.link(coords,t,'UVs')
        return t
    def finish(self):
        ML.layout_material_expressions(self.mat)
        ML.recompile_material(self.mat)
        mi=tools.create_asset('MI_'+self.name,folder,u.MaterialInstanceConstant,u.MaterialInstanceConstantFactoryNew())
        ML.set_material_instance_parent(mi,self.mat)
        ML.update_material_instance(mi)
        for a in (self.mat,mi):
            if not assets.save_loaded_asset(a,False):raise RuntimeError('Surface save failed: '+self.name)
        return mi

def terrain(g):
    pos=g.node('WorldPosition')
    mask=g.sample('ValleyMask',g.calc('return P.xy/25200.+0.5;',2,P=pos))
    # One common mask controls three channels of height-independent texture.
    us={k:g.calc('return P.xy/'+str(scale)+'.0;',2,P=pos) for k,scale in
        dict(Meadow=286,Path=269,Paving=167,Shingle=183).items()}
    def tex(suffix):
        return {key:g.sample(key+'_'+suffix,uv) for key,uv in us.items()}
    g.out('BASE_COLOR',g.calc("""
float3 grass = Meadow * float3(1.09,1.36,.73) + float3(.046,.118,.022);
grass *= .96+.11*sin(P.x*.0025+cos(P.y*.005))+.07*cos(P.y*.004+P.x*.006);
float3 path = lerp(Path*1.55+float3(.144,.121,.065), Paving*.96+.073, Weights.g);
return lerp(lerp(grass,path,Weights.r),Shingle*1.15+.047,Weights.b);
""",P=pos,Weights=mask,**tex('D')))
    for key,suffix in [('NORMAL','N'),('ROUGHNESS','R')]:
        formula='lerp(lerp(Meadow,lerp(Path,Paving,Weights.g),Weights.r),Shingle,Weights.b)'
        code='return normalize('+formula+');' if key=='NORMAL' else 'return clamp(('+formula+').r,.48,.92);'
        g.out(key,g.calc(code,3 if key=='NORMAL' else 1,Weights=mask,**tex(suffix)))

def create(name,textures):
    g=Graph(name,textures)
    leaf=name in plants or name=='Flowers'
    translucent=name in ('Water','Fall','Spray','Clouds','Rain','Snow')
    masked=leaf or name in ('Signs','Window','Joinery','Petal')
    opt=dict(two_sided=True,used_with_instanced_static_meshes=(leaf or name in stone or name in ('Bark','Petal')))
    if name in (*stone,'Alpine','Tile','Plaster','Stone','Timber','Slate'):opt['used_with_nanite']=True
    if masked:opt.update(blend_mode=u.BlendMode.BLEND_MASKED,opacity_mask_clip_value=.42)
    if leaf:opt.update(shading_model=u.MaterialShadingModel.MSM_TWO_SIDED_FOLIAGE)
    if translucent:
        opt.update(blend_mode=u.BlendMode.BLEND_TRANSLUCENT)
        if name=='Clouds':opt.update(shading_model=u.MaterialShadingModel.MSM_UNLIT)
        else:opt.update(screen_space_reflections=True,translucency_lighting_mode=u.TranslucencyLightingMode.TLM_SURFACE_PER_PIXEL_LIGHTING)
    setp(g.mat,**opt)
    if name=='Ground':
        terrain(g)
        return g.finish()
    if name=='Clouds':
        time=g.node('Time')
        uv=g.calc("""
float3 d=normalize(P-C);
return float2(atan2(d.x,-d.y)/6.283185+.611+T*.00048,1.-asin(saturate(d.z))/1.32);
""",2,P=g.node('WorldPosition'),C=g.node('CameraPositionWS'),T=time)
        cloud=g.sample('CloudField',uv)
        g.out('EMISSIVE_COLOR',g.calc("""
float light=saturate((Cloud.g+.11*Cloud.b)/max(.03,Cloud.r));
float3 day=lerp(float3(.41,.58,.78),float3(1.64,1.55,1.4),light);
return day*lerp(1.,.068,saturate(Night));
""",Cloud=cloud,Night=g.scalar('Evening',0.)))
        g.out('OPACITY',g.calc("""
float up=normalize(P-C).z;
return saturate(Cloud.r*.94+Haze)*smoothstep(.04,.18,up)*(1.-smoothstep(.8,.97,up));
""",1,Cloud=cloud,Haze=g.scalar('Overcast',0.),P=g.node('WorldPosition'),C=g.node('CameraPositionWS')))
        return g.finish()
    tint=g.node('VertexColor')
    rough=.76
    if name in ('Petal','Rain','Snow'):
        # Per-particle phase is constant across the polygon. Wrap the vertical
        # travel exactly once and fade behind the camera near plane.
        uv=g.node('TextureCoordinate')
        t=g.node('Time')
        period={'Petal':.098,'Rain':.763,'Snow':.102}[name]
        height=636. if name=='Petal' else 1500.
        radius={'Petal':69.,'Rain':5.,'Snow':41.}[name]
        wpo=g.calc("""
float f=frac(1.-Phase.x+T*Rate*(.73+.46*Phase.y));
float swing=sin(T*1.38+Phase.y*54.);
return float3(Spread*(swing+.35*sin(f*6.28)),Spread*cos(T*.92+Phase.x*31.),RangeCM*(1.-f-Phase.x));
""",Phase=uv,T=t,Rate=g.scalar('Speed',period),RangeCM=g.scalar('FallHeight',height),Spread=g.scalar('Sway',radius))
        if not u.ValleyBuilder.connect_wind(wpo):raise RuntimeError('Particle WPO connection failed')
        base=tint
        if name=='Petal':
            g.out('OPACITY_MASK',g.calc('return smoothstep(45.,168.,length(P-C));',1,P=g.node('WorldPosition'),C=g.node('CameraPositionWS')))
        else:
            g.out('OPACITY',g.calc('return K*smoothstep(82.,196.,length(P-C));',1,P=g.node('WorldPosition'),C=g.node('CameraPositionWS'),K=g.scalar('Strength',.32 if name=='Rain' else .83)))
    elif leaf:
        cut=g.sample('Petals' if name=='Flowers' else name+'_D')
        if name=='Flowers':
            base=g.calc('return D*pow(max(V,.002),1.78)*1.18;',D=cut,V=tint)
        else:
            base=g.calc('return D*float3(1.05,1.2,.91)+float3(.034,.058,.012);',D=cut)
            g.out('NORMAL',g.sample(name+'_N'))
        g.out('OPACITY_MASK',(cut,'A'))
        g.out('SUBSURFACE_COLOR',g.calc('return Leaf*.48;',Leaf=base))
        wind=g.calc("""
float a=sin(P.x*.014+P.y*.006+T*1.57)+.36*sin(P.x*.018-T*2.3);
return float3(1.,.31,.071)*a*WindStrength;
""",P=g.node('WorldPosition'),T=g.node('Time'),WindStrength=g.scalar('WindStrength',2.31 if name=='Flowers' else .7))
        if not u.ValleyBuilder.connect_wind(wind):raise RuntimeError('Wind graph did not connect')
    elif name in stone:
        base=g.calc('return D*.84+float3(.072,.074,.057);',D=g.sample(name+'_D'))
        g.out('NORMAL',g.sample(name+'_N'))
    elif name in wall or name=='Alpine':
        k='Granite' if name=='Alpine' else name
        base=g.calc("""
float grain=dot(D,float3(.3,.59,.11));
return pow(max(V,.002),1.91)*clamp(.68+1.71*grain,.62,1.42);
""",D=g.sample(k+'_D'),V=tint)
        g.out('NORMAL',g.sample(k+'_N'))
        g.out('ROUGHNESS',(g.sample(k+'_R'),'R'))
        rough=None
    elif name in ('Window','Joinery','Signs'):
        layer=g.sample('Petals' if name=='Signs' else 'Joinery')
        g.out('OPACITY_MASK',(layer,'A'))
        base=g.calc('return D*pow(max(V,.001),1.8);',D=layer,V=tint)
        if name=='Window':
            g.out('EMISSIVE_COLOR',g.calc("""
float mask=smoothstep(.008,.055,D.b-D.r);
return float3(5.7,2.46,.56)*mask*Night*(.84+.13*sin(P.x*.009+P.y*.012));
""",D=layer,P=g.node('WorldPosition'),Night=g.scalar('Evening',0.)))
            rough=.26
    elif name in ('Water','Fall','Spray'):
        pos=g.node('WorldPosition')
        time=g.node('Time')
        ripple=g.calc("""
float2 xy=P.xy;
float u=sin(dot(xy,float2(.033,.059))+1.86*T)+.45*sin(dot(xy,float2(.143,-.061))+T*2.3);
float v=cos(dot(xy,float2(.008,.124))-1.43*T)+.41*sin(dot(xy,float2(.19,.23))-.96*T);
return normalize(float3(u*.059,v*.077,1.));
""",P=pos,T=time)
        g.out('NORMAL',ripple)
        rough=.139
        if name=='Water':
            base=g.calc("""
float2 d=(P.xy-float2(7568.,-1600.))*float2(1.,.77);
float radius=length(d)+5.5*sin(P.x*.28+T)*sin(P.y*.105);
float eddy=.5+.5*cos(radius*.253-T*4.73+2.*sin(P.y*.087));
float foam=(1.-smoothstep(55.,207.,radius))*(.22+.58*eddy);
float bank=saturate(V.g-.55)*smoothstep(.18,.83,eddy)*.37;
return lerp(pow(max(.001,V),1.82)*.76,float3(.63,.93,.98),saturate(foam+bank));
""",V=tint,P=pos,T=time)
            g.out('OPACITY',g.calc('return Fade*lerp(.48,.92,Facing);',1,
                 Fade=g.node('DepthFade',fade_distance_default=125.),Facing=g.node('Fresnel')))
            g.out('SPECULAR',g.scalar('SkyReflection',.82))
        elif name=='Fall':
            # The parabolic stream is denser at the core. Side ribbons and
            # impact arcs break into finer, faster-changing white streaks.
            flow=g.calc("""
float travel=sqrt(max(.001,(477.-P.z)*.002));
float a=42.*travel-29.*T+sin(P.y*.33+T);
float b=9.*travel-6.*T+cos(P.y*.098);
return saturate(.52+.24*sin(a)+.18*cos(2.76*a+P.y*.19)+.14*cos(b));
""",1,P=pos,T=time)
            base=g.calc('return lerp(V*float3(.37,.76,.91),float3(.91,.99,1.),F);',V=tint,F=flow)
            g.out('OPACITY',g.calc('return lerp(.25,.89,F)*(.62+.37*V.r);',1,F=flow,V=tint))
        else:
            base=g.calc('return float3(.32,.79,.87)*(.77+.19*sin(P.z*.254+T*16.));',P=pos,T=time)
            g.out('OPACITY',g.scalar('MistOpacity',.66))
    else:
        base=g.calc('return pow(max(V,.002),1.9);',V=tint)
        if name=='Lamp':
            g.out('EMISSIVE_COLOR',g.calc('return float3(1.,.56,.18)*(.58+Night*9.);',Night=g.scalar('Evening',0.)))
    g.out('BASE_COLOR',base)
    if rough is not None:g.out('ROUGHNESS',g.scalar('SurfaceRoughness',rough))
    return g.finish()
