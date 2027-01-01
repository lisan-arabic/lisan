# i=int/enum, f=float, p=pointer(offset number | typed array | null), v=void/ret i
T="""ActiveTexture:i AttachShader:ii BindAttribLocation:iis BindBuffer:ii BindBufferBase:iii BindFramebuffer:ii BindRenderbuffer:ii BindTexture:ii BindVertexArray:i BlendColor:ffff BlendEquation:i BlendEquationSeparate:ii BlendFunc:ii BlendFuncSeparate:iiii BlitFramebuffer:iiiiiiiiii BufferData:iPpi BufferSubData:iPPp CheckFramebufferStatus:i=i Clear:i ClearBufferfv:iip ClearBufferiv:iip ClearBufferuiv:iip ClearColor:ffff ClearDepthf:f ClearStencil:i ColorMask:iiii CompileShader:i CopyTexSubImage2D:iiiiiiii CopyTexImage2D:iiiiiiii CreateProgram:=i CreateShader:i=i CullFace:i DeleteProgram:i DeleteShader:i DepthFunc:i DepthMask:i DepthRangef:ff DetachShader:ii Disable:i DisableVertexAttribArray:i DrawArrays:iii DrawArraysInstanced:iiii DrawBuffers:ip DrawElements:iiip DrawElementsInstanced:iiipi Enable:i EnableVertexAttribArray:i Finish: Flush: FramebufferRenderbuffer:iiii FramebufferTexture2D:iiiii FramebufferTextureLayer:iiiii FrontFace:i GenerateMipmap:i GetAttribLocation:is=i GetError:=i GetUniformLocation:is=i GetUniformBlockIndex:is=i InvalidateFramebuffer:iip LineWidth:f LinkProgram:i PixelStorei:ii PolygonOffset:ff ReadBuffer:i ReadPixels:iiiiiip RenderbufferStorage:iiii RenderbufferStorageMultisample:iiiii Scissor:iiii StencilFunc:iii StencilMask:i StencilOp:iii TexImage2D:iiiiiiiip TexImage3D:iiiiiiiiip TexParameterf:iif TexParameteri:iii TexStorage2D:iiiii TexStorage3D:iiiiii TexSubImage2D:iiiiiiiip TexSubImage3D:iiiiiiiiiip Uniform1f:if Uniform1fv:iip Uniform1i:ii Uniform1iv:iip Uniform1ui:ii Uniform1uiv:iip Uniform2f:iff Uniform2fv:iip Uniform2i:iii Uniform2iv:iip Uniform3f:ifff Uniform3fv:iip Uniform3i:iiii Uniform3iv:iip Uniform4f:iffff Uniform4fv:iip Uniform4i:iiiii Uniform4iv:iip Uniform2uiv:iip Uniform3uiv:iip Uniform4uiv:iip UniformBlockBinding:iii UniformMatrix2fv:iiip UniformMatrix3fv:iiip UniformMatrix4fv:iiip UseProgram:i VertexAttrib1fv:ip VertexAttrib2fv:ip VertexAttrib3fv:ip VertexAttrib4fv:ip VertexAttribDivisor:ii VertexAttribIPointer:iiiip VertexAttribPointer:iiiiip Viewport:iiii""".split()
out=['''#include <node_api.h>
#include <X11/Xlib.h>
#include <dlfcn.h>
#include <string.h>
#include <stdlib.h>
#include <stdio.h>
typedef void* (*GPA)(const unsigned char*);
static GPA gpa;
static void* ptr(napi_env e,napi_value v){napi_valuetype t;napi_typeof(e,v,&t);if(t==napi_number){int64_t x;napi_get_value_int64(e,v,&x);return (void*)(intptr_t)x;}
 if(t!=napi_object)return 0;bool b;napi_is_typedarray(e,v,&b);if(b){napi_typedarray_type ty;size_t l,o;void*d;napi_value ab;napi_get_typedarray_info(e,v,&ty,&l,&d,&ab,&o);return d;}
 napi_is_dataview(e,v,&b);if(b){size_t l,o;void*d;napi_value ab;napi_get_dataview_info(e,v,&l,&d,&ab,&o);return d;}
 napi_is_arraybuffer(e,v,&b);if(b){void*d;size_t l;napi_get_arraybuffer_info(e,v,&d,&l);return d;}return 0;}
static int I(napi_env e,napi_value v){napi_valuetype t;napi_typeof(e,v,&t);if(t==napi_boolean){bool b;napi_get_value_bool(e,v,&b);return b;}if(t!=napi_number)return 0;int64_t x;napi_get_value_int64(e,v,&x);return (int)x;}
static float Fl(napi_env e,napi_value v){double d=0;napi_get_value_double(e,v,&d);return (float)d;}
static char* S(napi_env e,napi_value v){size_t n;napi_get_value_string_utf8(e,v,0,0,&n);char*s=malloc(n+1);napi_get_value_string_utf8(e,v,s,n+1,&n);return s;}
static napi_value num(napi_env e,double d){napi_value r;napi_create_double(e,d,&r);return r;}
static napi_value str(napi_env e,const char*s){napi_value r;napi_create_string_utf8(e,s?s:"",NAPI_AUTO_LENGTH,&r);return r;}
#define ARGS(n) napi_value a[n+1];size_t c=n+1;napi_get_cb_info(e,i,&c,a,0,0);
''']
reg=[]
CT={'i':'int','f':'float','p':'const void*','s':'const char*','P':'long'}
for t in T:
    n,s=t.split(':'); ret='='in s; s=s.split('=')[0]
    sig=','.join(CT[c] for c in s) or 'void'
    args=[]; pre=post=''
    for k,c in enumerate(s):
        if c=='i':args.append(f'I(e,a[{k}])')
        elif c=='f':args.append(f'Fl(e,a[{k}])')
        elif c=='p':args.append(f'ptr(e,a[{k}])')
        elif c=='P':args.append(f'(long)ptr(e,a[{k}])')
        else: pre+=f'char*s{k}=S(e,a[{k}]);';post+=f'free(s{k});';args.append(f's{k}')
    out.append(f'static {"int" if ret else "void"}(*p{n})({sig});static napi_value f{n}(napi_env e,napi_callback_info i){{ARGS({len(s)}){pre}{"int r=" if ret else ""}p{n}({",".join(args)});{post}{"return num(e,r);" if ret else "return 0;"}}}')
    reg.append(f'p{n}=gpa((const unsigned char*)"gl{n}");if(!p{n})fprintf(stderr,"нет gl{n}\\n");R("{n}",f{n});')
# gen/delete
for n in 'Buffer Framebuffer Renderbuffer Texture VertexArray Query'.split():
    pl={'Query':'Queries'}.get(n,n+'s')
    out.append(f'static void(*pG{n})(int,unsigned*);static void(*pD{n})(int,unsigned*);static napi_value fG{n}(napi_env e,napi_callback_info i){{unsigned x;pG{n}(1,&x);return num(e,x);}}static napi_value fD{n}(napi_env e,napi_callback_info i){{ARGS(1)unsigned x=I(e,a[0]);pD{n}(1,&x);return 0;}}')
    reg.append(f'pG{n}=gpa((const unsigned char*)"glGen{pl}");pD{n}=gpa((const unsigned char*)"glDelete{pl}");R("Gen{n}",fG{n});R("Del{n}",fD{n});')
out.append('''
static void(*pSS)(unsigned,int,const char**,const int*);static void(*pGS)(unsigned,unsigned,int*);static void(*pGP)(unsigned,unsigned,int*);static void(*pSL)(unsigned,int,int*,char*);static void(*pPL)(unsigned,int,int*,char*);static void(*pGI)(unsigned,int*);static void(*pGF)(unsigned,float*);static const char*(*pStr)(unsigned);static void(*pAU)(unsigned,unsigned,int,int*,int*,unsigned*,char*);static void(*pAA)(unsigned,unsigned,int,int*,int*,unsigned*,char*);
static napi_value fSS(napi_env e,napi_callback_info i){ARGS(2)char*s=S(e,a[1]);const char*q=s;pSS(I(e,a[0]),1,&q,0);free(s);return 0;}
static napi_value fGS(napi_env e,napi_callback_info i){ARGS(2)int r=0;pGS(I(e,a[0]),I(e,a[1]),&r);return num(e,r);}
static napi_value fGP(napi_env e,napi_callback_info i){ARGS(2)int r=0;pGP(I(e,a[0]),I(e,a[1]),&r);return num(e,r);}
static char L[65536];
static napi_value fSL(napi_env e,napi_callback_info i){ARGS(1)int n;L[0]=0;pSL(I(e,a[0]),65535,&n,L);return str(e,L);}
static napi_value fPL(napi_env e,napi_callback_info i){ARGS(1)int n;L[0]=0;pPL(I(e,a[0]),65535,&n,L);return str(e,L);}
static napi_value fGI(napi_env e,napi_callback_info i){ARGS(1)int r[16]={0};pGI(I(e,a[0]),r);return num(e,r[0]);}
static napi_value fGF(napi_env e,napi_callback_info i){ARGS(1)float r[16]={0};pGF(I(e,a[0]),r);return num(e,r[0]);}
static napi_value fStr(napi_env e,napi_callback_info i){ARGS(1)return str(e,pStr(I(e,a[0])));}
static napi_value act(napi_env e,int z,unsigned t,char*n){napi_value o;napi_create_object(e,&o);napi_set_named_property(e,o,"size",num(e,z));napi_set_named_property(e,o,"type",num(e,t));napi_set_named_property(e,o,"name",str(e,n));return o;}
static napi_value fAU(napi_env e,napi_callback_info i){ARGS(2)int l,z;unsigned t;char n[512];pAU(I(e,a[0]),I(e,a[1]),512,&l,&z,&t,n);return act(e,z,t,n);}
static napi_value fAA(napi_env e,napi_callback_info i){ARGS(2)int l,z;unsigned t;char n[512];pAA(I(e,a[0]),I(e,a[1]),512,&l,&z,&t,n);return act(e,z,t,n);}
static napi_value init(napi_env e,napi_value x){
 Display*d=XOpenDisplay(0);if(!d){napi_throw_error(e,0,"no display");return x;}
 void*h=dlopen("libGL.so.1",RTLD_NOW|RTLD_GLOBAL);gpa=dlsym(h,"glXGetProcAddressARB");
 void**(*fb)(Display*,int,const int*,int*)=dlsym(h,"glXChooseFBConfig");int at[]={0x8010,4,0x8011,1,8,8,9,8,10,8,11,8,0},n;
 void**cf=fb(d,DefaultScreen(d),at,&n);if(!n){napi_throw_error(e,0,"no fbconfig");return x;}
 void*(*cc)(Display*,void*,void*,int,const int*)=(void*)gpa((const unsigned char*)"glXCreateContextAttribsARB");int ca[]={0x2091,3,0x2092,0,0x9126,4,0};
 void*ctx=cc(d,cf[0],0,1,ca);if(!ctx){napi_throw_error(e,0,"no ctx");return x;}
 unsigned long(*pb)(Display*,void*,const int*)=dlsym(h,"glXCreatePbuffer");int pa[]={0x8041,16,0x8040,16,0};unsigned long b=pb(d,cf[0],pa);
 int(*mc)(Display*,unsigned long,unsigned long,void*)=dlsym(h,"glXMakeContextCurrent");mc(d,b,b,ctx);
 napi_value f;
 #define R(n,q) napi_create_function(e,n,NAPI_AUTO_LENGTH,q,0,&f);napi_set_named_property(e,x,n,f);
 #define G(v,n) v=(void*)gpa((const unsigned char*)n);
 G(pSS,"glShaderSource")G(pGS,"glGetShaderiv")G(pGP,"glGetProgramiv")G(pSL,"glGetShaderInfoLog")G(pPL,"glGetProgramInfoLog")G(pGI,"glGetIntegerv")G(pGF,"glGetFloatv")G(pStr,"glGetString")G(pAU,"glGetActiveUniform")G(pAA,"glGetActiveAttrib")
 R("ShaderSource",fSS)R("GetShaderiv",fGS)R("GetProgramiv",fGP)R("ShaderLog",fSL)R("ProgramLog",fPL)R("GetInt",fGI)R("GetFloat",fGF)R("GetString",fStr)R("ActiveUniform",fAU)R("ActiveAttrib",fAA)
'''+'\n'.join(reg)+'\nreturn x;}\nNAPI_MODULE(gl,init)\n')
open('gl.c','w').write('\n'.join(out))
