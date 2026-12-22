var ae=Object.defineProperty;var ne=(e,t,i)=>t in e?ae(e,t,{enumerable:!0,configurable:!0,writable:!0,value:i}):e[t]=i;var u=(e,t,i)=>(ne(e,typeof t!="symbol"?t+"":t,i),i);import{r as p,j as d}from"./vendor-react-c2f7c7d6.js";var se=`#version 300 es
precision mediump float;

layout(location = 0) in vec4 a_position;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform float u_imageAspectRatio;
uniform float u_originX;
uniform float u_originY;
uniform float u_worldWidth;
uniform float u_worldHeight;
uniform float u_fit;
uniform float u_scale;
uniform float u_rotation;
uniform float u_offsetX;
uniform float u_offsetY;

out vec2 v_objectUV;
out vec2 v_objectBoxSize;
out vec2 v_responsiveUV;
out vec2 v_responsiveBoxGivenSize;
out vec2 v_patternUV;
out vec2 v_patternBoxSize;
out vec2 v_imageUV;

vec3 getBoxSize(float boxRatio, vec2 givenBoxSize) {
  vec2 box = vec2(0.);
  // fit = none
  box.x = boxRatio * min(givenBoxSize.x / boxRatio, givenBoxSize.y);
  float noFitBoxWidth = box.x;
  if (u_fit == 1.) { // fit = contain
    box.x = boxRatio * min(u_resolution.x / boxRatio, u_resolution.y);
  } else if (u_fit == 2.) { // fit = cover
    box.x = boxRatio * max(u_resolution.x / boxRatio, u_resolution.y);
  }
  box.y = box.x / boxRatio;
  return vec3(box, noFitBoxWidth);
}

void main() {
  gl_Position = a_position;

  vec2 uv = gl_Position.xy * .5;
  vec2 boxOrigin = vec2(.5 - u_originX, u_originY - .5);
  vec2 givenBoxSize = vec2(u_worldWidth, u_worldHeight);
  givenBoxSize = max(givenBoxSize, vec2(1.)) * u_pixelRatio;
  float r = u_rotation * 3.14159265358979323846 / 180.;
  mat2 graphicRotation = mat2(cos(r), sin(r), -sin(r), cos(r));
  vec2 graphicOffset = vec2(-u_offsetX, u_offsetY);


  // ===================================================

  float fixedRatio = 1.;
  vec2 fixedRatioBoxGivenSize = vec2(
  (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
  (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );

  v_objectBoxSize = getBoxSize(fixedRatio, fixedRatioBoxGivenSize).xy;
  vec2 objectWorldScale = u_resolution.xy / v_objectBoxSize;

  v_objectUV = uv;
  v_objectUV *= objectWorldScale;
  v_objectUV += boxOrigin * (objectWorldScale - 1.);
  v_objectUV += graphicOffset;
  v_objectUV /= u_scale;
  v_objectUV = graphicRotation * v_objectUV;

  // ===================================================

  v_responsiveBoxGivenSize = vec2(
  (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
  (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );
  float responsiveRatio = v_responsiveBoxGivenSize.x / v_responsiveBoxGivenSize.y;
  vec2 responsiveBoxSize = getBoxSize(responsiveRatio, v_responsiveBoxGivenSize).xy;
  vec2 responsiveBoxScale = u_resolution.xy / responsiveBoxSize;

  #ifdef ADD_HELPERS
  v_responsiveHelperBox = uv;
  v_responsiveHelperBox *= responsiveBoxScale;
  v_responsiveHelperBox += boxOrigin * (responsiveBoxScale - 1.);
  #endif

  v_responsiveUV = uv;
  v_responsiveUV *= responsiveBoxScale;
  v_responsiveUV += boxOrigin * (responsiveBoxScale - 1.);
  v_responsiveUV += graphicOffset;
  v_responsiveUV /= u_scale;
  v_responsiveUV.x *= responsiveRatio;
  v_responsiveUV = graphicRotation * v_responsiveUV;
  v_responsiveUV.x /= responsiveRatio;

  // ===================================================

  float patternBoxRatio = givenBoxSize.x / givenBoxSize.y;
  vec2 patternBoxGivenSize = vec2(
  (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
  (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );
  patternBoxRatio = patternBoxGivenSize.x / patternBoxGivenSize.y;

  vec3 boxSizeData = getBoxSize(patternBoxRatio, patternBoxGivenSize);
  v_patternBoxSize = boxSizeData.xy;
  float patternBoxNoFitBoxWidth = boxSizeData.z;
  vec2 patternBoxScale = u_resolution.xy / v_patternBoxSize;

  v_patternUV = uv;
  v_patternUV += graphicOffset / patternBoxScale;
  v_patternUV += boxOrigin;
  v_patternUV -= boxOrigin / patternBoxScale;
  v_patternUV *= u_resolution.xy;
  v_patternUV /= u_pixelRatio;
  if (u_fit > 0.) {
    v_patternUV *= (patternBoxNoFitBoxWidth / v_patternBoxSize.x);
  }
  v_patternUV /= u_scale;
  v_patternUV = graphicRotation * v_patternUV;
  v_patternUV += boxOrigin / patternBoxScale;
  v_patternUV -= boxOrigin;
  // x100 is a default multiplier between vertex and fragmant shaders
  // we use it to avoid UV presision issues
  v_patternUV *= .01;

  // ===================================================

  vec2 imageBoxSize;
  if (u_fit == 1.) { // contain
    imageBoxSize.x = min(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else if (u_fit == 2.) { // cover
    imageBoxSize.x = max(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else {
    imageBoxSize.x = min(10.0, 10.0 / u_imageAspectRatio * u_imageAspectRatio);
  }
  imageBoxSize.y = imageBoxSize.x / u_imageAspectRatio;
  vec2 imageBoxScale = u_resolution.xy / imageBoxSize;

  v_imageUV = uv;
  v_imageUV *= imageBoxScale;
  v_imageUV += boxOrigin * (imageBoxScale - 1.);
  v_imageUV += graphicOffset;
  v_imageUV /= u_scale;
  v_imageUV.x *= u_imageAspectRatio;
  v_imageUV = graphicRotation * v_imageUV;
  v_imageUV.x /= u_imageAspectRatio;

  v_imageUV += .5;
  v_imageUV.y = 1. - v_imageUV.y;
}`,W=1920*1080*4,le=class{constructor(e,t,i,o,n=0,r=0,s=2,a=W,f=[]){u(this,"parentElement");u(this,"canvasElement");u(this,"gl");u(this,"program",null);u(this,"uniformLocations",{});u(this,"fragmentShader");u(this,"rafId",null);u(this,"lastRenderTime",0);u(this,"currentFrame",0);u(this,"speed",0);u(this,"currentSpeed",0);u(this,"providedUniforms");u(this,"mipmaps",[]);u(this,"hasBeenDisposed",!1);u(this,"resolutionChanged",!0);u(this,"textures",new Map);u(this,"minPixelRatio");u(this,"maxPixelCount");u(this,"isSafari",fe());u(this,"uniformCache",{});u(this,"textureUnitMap",new Map);u(this,"initProgram",()=>{const e=ce(this.gl,se,this.fragmentShader);e&&(this.program=e)});u(this,"setupPositionAttribute",()=>{const e=this.gl.getAttribLocation(this.program,"a_position"),t=this.gl.createBuffer();this.gl.bindBuffer(this.gl.ARRAY_BUFFER,t);const i=[-1,-1,1,-1,-1,1,-1,1,1,-1,1,1];this.gl.bufferData(this.gl.ARRAY_BUFFER,new Float32Array(i),this.gl.STATIC_DRAW),this.gl.enableVertexAttribArray(e),this.gl.vertexAttribPointer(e,2,this.gl.FLOAT,!1,0,0)});u(this,"setupUniforms",()=>{const e={u_time:this.gl.getUniformLocation(this.program,"u_time"),u_pixelRatio:this.gl.getUniformLocation(this.program,"u_pixelRatio"),u_resolution:this.gl.getUniformLocation(this.program,"u_resolution")};Object.entries(this.providedUniforms).forEach(([t,i])=>{if(e[t]=this.gl.getUniformLocation(this.program,t),i instanceof HTMLImageElement){const o=`${t}AspectRatio`;e[o]=this.gl.getUniformLocation(this.program,o)}}),this.uniformLocations=e});u(this,"renderScale",1);u(this,"parentWidth",0);u(this,"parentHeight",0);u(this,"parentDevicePixelWidth",0);u(this,"parentDevicePixelHeight",0);u(this,"devicePixelsSupported",!1);u(this,"resizeObserver",null);u(this,"setupResizeObserver",()=>{this.resizeObserver=new ResizeObserver(([e])=>{if(e?.borderBoxSize[0]){const t=e.devicePixelContentBoxSize?.[0];t!==void 0&&(this.devicePixelsSupported=!0,this.parentDevicePixelWidth=t.inlineSize,this.parentDevicePixelHeight=t.blockSize),this.parentWidth=e.borderBoxSize[0].inlineSize,this.parentHeight=e.borderBoxSize[0].blockSize}this.handleResize()}),this.resizeObserver.observe(this.parentElement)});u(this,"handleVisualViewportChange",()=>{this.resizeObserver?.disconnect(),this.setupResizeObserver()});u(this,"handleResize",()=>{let e=0,t=0;const i=Math.max(1,window.devicePixelRatio),o=visualViewport?.scale??1;if(this.devicePixelsSupported){const l=Math.max(1,this.minPixelRatio/i);e=this.parentDevicePixelWidth*l*o,t=this.parentDevicePixelHeight*l*o}else{let l=Math.max(i,this.minPixelRatio)*o;if(this.isSafari){const c=pe();l*=Math.max(1,c)}e=Math.round(this.parentWidth)*l,t=Math.round(this.parentHeight)*l}const n=Math.sqrt(this.maxPixelCount)/Math.sqrt(e*t),r=Math.min(1,n),s=Math.round(e*r),a=Math.round(t*r),f=s/Math.round(this.parentWidth);(this.canvasElement.width!==s||this.canvasElement.height!==a||this.renderScale!==f)&&(this.renderScale=f,this.canvasElement.width=s,this.canvasElement.height=a,this.resolutionChanged=!0,this.gl.viewport(0,0,this.gl.canvas.width,this.gl.canvas.height),this.render(performance.now()))});u(this,"render",e=>{if(this.hasBeenDisposed)return;if(this.program===null){console.warn("Tried to render before program or gl was initialized");return}const t=e-this.lastRenderTime;this.lastRenderTime=e,this.currentSpeed!==0&&(this.currentFrame+=t*this.currentSpeed),this.gl.clear(this.gl.COLOR_BUFFER_BIT),this.gl.useProgram(this.program),this.gl.uniform1f(this.uniformLocations.u_time,this.currentFrame*.001),this.resolutionChanged&&(this.gl.uniform2f(this.uniformLocations.u_resolution,this.gl.canvas.width,this.gl.canvas.height),this.gl.uniform1f(this.uniformLocations.u_pixelRatio,this.renderScale),this.resolutionChanged=!1),this.gl.drawArrays(this.gl.TRIANGLES,0,6),this.currentSpeed!==0?this.requestRender():this.rafId=null});u(this,"requestRender",()=>{this.rafId!==null&&cancelAnimationFrame(this.rafId),this.rafId=requestAnimationFrame(this.render)});u(this,"setTextureUniform",(e,t)=>{if(!t.complete||t.naturalWidth===0)throw new Error(`Paper Shaders: image for uniform ${e} must be fully loaded`);const i=this.textures.get(e);i&&this.gl.deleteTexture(i),this.textureUnitMap.has(e)||this.textureUnitMap.set(e,this.textureUnitMap.size);const o=this.textureUnitMap.get(e);this.gl.activeTexture(this.gl.TEXTURE0+o);const n=this.gl.createTexture();this.gl.bindTexture(this.gl.TEXTURE_2D,n),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_S,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_T,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MAG_FILTER,this.gl.LINEAR),this.gl.texImage2D(this.gl.TEXTURE_2D,0,this.gl.RGBA,this.gl.RGBA,this.gl.UNSIGNED_BYTE,t),this.mipmaps.includes(e)&&(this.gl.generateMipmap(this.gl.TEXTURE_2D),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR_MIPMAP_LINEAR));const r=this.gl.getError();if(r!==this.gl.NO_ERROR||n===null){console.error("Paper Shaders: WebGL error when uploading texture:",r);return}this.textures.set(e,n);const s=this.uniformLocations[e];if(s){this.gl.uniform1i(s,o);const a=`${e}AspectRatio`,f=this.uniformLocations[a];if(f){const l=t.naturalWidth/t.naturalHeight;this.gl.uniform1f(f,l)}}});u(this,"areUniformValuesEqual",(e,t)=>e===t?!0:Array.isArray(e)&&Array.isArray(t)&&e.length===t.length?e.every((i,o)=>this.areUniformValuesEqual(i,t[o])):!1);u(this,"setUniformValues",e=>{this.gl.useProgram(this.program),Object.entries(e).forEach(([t,i])=>{let o=i;if(i instanceof HTMLImageElement&&(o=`${i.src.slice(0,200)}|${i.naturalWidth}x${i.naturalHeight}`),this.areUniformValuesEqual(this.uniformCache[t],o))return;this.uniformCache[t]=o;const n=this.uniformLocations[t];if(!n){console.warn(`Uniform location for ${t} not found`);return}if(i instanceof HTMLImageElement)this.setTextureUniform(t,i);else if(Array.isArray(i)){let r=null,s=null;if(i[0]!==void 0&&Array.isArray(i[0])){const a=i[0].length;if(i.every(f=>f.length===a))r=i.flat(),s=a;else{console.warn(`All child arrays must be the same length for ${t}`);return}}else r=i,s=r.length;switch(s){case 2:this.gl.uniform2fv(n,r);break;case 3:this.gl.uniform3fv(n,r);break;case 4:this.gl.uniform4fv(n,r);break;case 9:this.gl.uniformMatrix3fv(n,!1,r);break;case 16:this.gl.uniformMatrix4fv(n,!1,r);break;default:console.warn(`Unsupported uniform array length: ${s}`)}}else typeof i=="number"?this.gl.uniform1f(n,i):typeof i=="boolean"?this.gl.uniform1i(n,i?1:0):console.warn(`Unsupported uniform type for ${t}: ${typeof i}`)})});u(this,"getCurrentFrame",()=>this.currentFrame);u(this,"setFrame",e=>{this.currentFrame=e,this.lastRenderTime=performance.now(),this.render(performance.now())});u(this,"setSpeed",(e=1)=>{this.speed=e,this.setCurrentSpeed(document.hidden?0:e)});u(this,"setCurrentSpeed",e=>{this.currentSpeed=e,this.rafId===null&&e!==0&&(this.lastRenderTime=performance.now(),this.rafId=requestAnimationFrame(this.render)),this.rafId!==null&&e===0&&(cancelAnimationFrame(this.rafId),this.rafId=null)});u(this,"setMaxPixelCount",(e=W)=>{this.maxPixelCount=e,this.handleResize()});u(this,"setMinPixelRatio",(e=2)=>{this.minPixelRatio=e,this.handleResize()});u(this,"setUniforms",e=>{this.setUniformValues(e),this.providedUniforms={...this.providedUniforms,...e},this.render(performance.now())});u(this,"handleDocumentVisibilityChange",()=>{this.setCurrentSpeed(document.hidden?0:this.speed)});u(this,"dispose",()=>{this.hasBeenDisposed=!0,this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null),this.gl&&this.program&&(this.textures.forEach(e=>{this.gl.deleteTexture(e)}),this.textures.clear(),this.gl.deleteProgram(this.program),this.program=null,this.gl.bindBuffer(this.gl.ARRAY_BUFFER,null),this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER,null),this.gl.bindRenderbuffer(this.gl.RENDERBUFFER,null),this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,null),this.gl.getError()),this.resizeObserver&&(this.resizeObserver.disconnect(),this.resizeObserver=null),visualViewport?.removeEventListener("resize",this.handleVisualViewportChange),document.removeEventListener("visibilitychange",this.handleDocumentVisibilityChange),this.uniformLocations={},this.canvasElement.remove(),delete this.parentElement.paperShaderMount});if(e instanceof HTMLElement)this.parentElement=e;else throw new Error("Paper Shaders: parent element must be an HTMLElement");if(!document.querySelector("style[data-paper-shader]")){const v=document.createElement("style");v.innerHTML=ue,v.setAttribute("data-paper-shader",""),document.head.prepend(v)}const l=document.createElement("canvas");this.canvasElement=l,this.parentElement.prepend(l),this.fragmentShader=t,this.providedUniforms=i,this.mipmaps=f,this.currentFrame=r,this.minPixelRatio=s,this.maxPixelCount=a;const c=l.getContext("webgl2",o);if(!c)throw new Error("Paper Shaders: WebGL is not supported in this browser");this.gl=c,this.initProgram(),this.setupPositionAttribute(),this.setupUniforms(),this.setUniformValues(this.providedUniforms),this.setupResizeObserver(),visualViewport?.addEventListener("resize",this.handleVisualViewportChange),this.setSpeed(n),this.parentElement.setAttribute("data-paper-shader",""),this.parentElement.paperShaderMount=this,document.addEventListener("visibilitychange",this.handleDocumentVisibilityChange)}};function H(e,t,i){const o=e.createShader(t);return o?(e.shaderSource(o,i),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS)?o:(console.error("An error occurred compiling the shaders: "+e.getShaderInfoLog(o)),e.deleteShader(o),null)):null}function ce(e,t,i){const o=e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT),n=o?o.precision:null;n&&n<23&&(t=t.replace(/precision\s+(lowp|mediump)\s+float;/g,"precision highp float;"),i=i.replace(/precision\s+(lowp|mediump)\s+float/g,"precision highp float").replace(/\b(uniform|varying|attribute)\s+(lowp|mediump)\s+(\w+)/g,"$1 highp $3"));const r=H(e,e.VERTEX_SHADER,t),s=H(e,e.FRAGMENT_SHADER,i);if(!r||!s)return null;const a=e.createProgram();return a?(e.attachShader(a,r),e.attachShader(a,s),e.linkProgram(a),e.getProgramParameter(a,e.LINK_STATUS)?(e.detachShader(a,r),e.detachShader(a,s),e.deleteShader(r),e.deleteShader(s),a):(console.error("Unable to initialize the shader program: "+e.getProgramInfoLog(a)),e.deleteProgram(a),e.deleteShader(r),e.deleteShader(s),null)):null}var ue=`@layer paper-shaders {
  :where([data-paper-shader]) {
    isolation: isolate;
    position: relative;

    & canvas {
      contain: strict;
      display: block;
      position: absolute;
      inset: 0;
      z-index: -1;
      width: 100%;
      height: 100%;
      border-radius: inherit;
      corner-shape: inherit;
    }
  }
}`;function fe(){const e=navigator.userAgent.toLowerCase();return e.includes("safari")&&!e.includes("chrome")&&!e.includes("android")}function pe(){const e=visualViewport?.scale??1,t=visualViewport?.width??window.innerWidth,i=window.innerWidth-document.documentElement.clientWidth,o=e*t+i,n=outerWidth/o,r=Math.round(100*n);return r%5===0?r/100:r===33?1/3:r===67?2/3:r===133?4/3:n}var he={fit:"contain",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},me={fit:"none",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0},G={none:0,contain:1,cover:2},K=`
#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846
`,ge=`
  float hash11(float p) {
    p = fract(p * 0.3183099) + 0.1;
    p *= p + 19.19;
    return fract(p * p);
  }
`,Q=`
  float hash21(vec2 p) {
    p = fract(p * vec2(0.3183099, 0.3678794)) + 0.1;
    p += dot(p, p + 19.19);
    return fract(p.x * p.y);
  }
`,de=`
vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
    -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1;
  i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0))
    + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy),
      dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
`,xe=`#version 300 es
precision mediump float;

uniform float u_time;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform float u_originX;
uniform float u_originY;
uniform float u_worldWidth;
uniform float u_worldHeight;
uniform float u_fit;
uniform float u_scale;
uniform float u_rotation;
uniform float u_offsetX;
uniform float u_offsetY;

uniform float u_pxSize;
uniform vec4 u_colorBack;
uniform vec4 u_colorFront;
uniform float u_shape;
uniform float u_type;

out vec4 fragColor;

${de}
${K}
${ge}
${Q}

float getSimplexNoise(vec2 uv, float t) {
  float noise = .5 * snoise(uv - vec2(0., .3 * t));
  noise += .5 * snoise(2. * uv + vec2(0., .32 * t));

  return noise;
}

const int bayer2x2[4] = int[4](0, 2, 3, 1);
const int bayer4x4[16] = int[16](
0, 8, 2, 10,
12, 4, 14, 6,
3, 11, 1, 9,
15, 7, 13, 5
);

const int bayer8x8[64] = int[64](
0, 32, 8, 40, 2, 34, 10, 42,
48, 16, 56, 24, 50, 18, 58, 26,
12, 44, 4, 36, 14, 46, 6, 38,
60, 28, 52, 20, 62, 30, 54, 22,
3, 35, 11, 43, 1, 33, 9, 41,
51, 19, 59, 27, 49, 17, 57, 25,
15, 47, 7, 39, 13, 45, 5, 37,
63, 31, 55, 23, 61, 29, 53, 21
);

float getBayerValue(vec2 uv, int size) {
  ivec2 pos = ivec2(fract(uv / float(size)) * float(size));
  int index = pos.y * size + pos.x;

  if (size == 2) {
    return float(bayer2x2[index]) / 4.0;
  } else if (size == 4) {
    return float(bayer4x4[index]) / 16.0;
  } else if (size == 8) {
    return float(bayer8x8[index]) / 64.0;
  }
  return 0.0;
}


void main() {
  float t = .5 * u_time;

  float pxSize = u_pxSize * u_pixelRatio;
  vec2 pxSizeUV = gl_FragCoord.xy - .5 * u_resolution;
  pxSizeUV /= pxSize;
  vec2 canvasPixelizedUV = (floor(pxSizeUV) + .5) * pxSize;
  vec2 normalizedUV = canvasPixelizedUV / u_resolution;

  vec2 ditheringNoiseUV = canvasPixelizedUV;
  vec2 shapeUV = normalizedUV;

  vec2 boxOrigin = vec2(.5 - u_originX, u_originY - .5);
  vec2 givenBoxSize = vec2(u_worldWidth, u_worldHeight);
  givenBoxSize = max(givenBoxSize, vec2(1.)) * u_pixelRatio;
  float r = u_rotation * PI / 180.;
  mat2 graphicRotation = mat2(cos(r), sin(r), -sin(r), cos(r));
  vec2 graphicOffset = vec2(-u_offsetX, u_offsetY);

  float patternBoxRatio = givenBoxSize.x / givenBoxSize.y;
  vec2 boxSize = vec2(
  (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
  (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );
  
  if (u_shape > 3.5) {
    vec2 objectBoxSize = vec2(0.);
    // fit = none
    objectBoxSize.x = min(boxSize.x, boxSize.y);
    if (u_fit == 1.) { // fit = contain
      objectBoxSize.x = min(u_resolution.x, u_resolution.y);
    } else if (u_fit == 2.) { // fit = cover
      objectBoxSize.x = max(u_resolution.x, u_resolution.y);
    }
    objectBoxSize.y = objectBoxSize.x;
    vec2 objectWorldScale = u_resolution.xy / objectBoxSize;

    shapeUV *= objectWorldScale;
    shapeUV += boxOrigin * (objectWorldScale - 1.);
    shapeUV += vec2(-u_offsetX, u_offsetY);
    shapeUV /= u_scale;
    shapeUV = graphicRotation * shapeUV;
  } else {
    vec2 patternBoxSize = vec2(0.);
    // fit = none
    patternBoxSize.x = patternBoxRatio * min(boxSize.x / patternBoxRatio, boxSize.y);
    float patternWorldNoFitBoxWidth = patternBoxSize.x;
    if (u_fit == 1.) { // fit = contain
      patternBoxSize.x = patternBoxRatio * min(u_resolution.x / patternBoxRatio, u_resolution.y);
    } else if (u_fit == 2.) { // fit = cover
      patternBoxSize.x = patternBoxRatio * max(u_resolution.x / patternBoxRatio, u_resolution.y);
    }
    patternBoxSize.y = patternBoxSize.x / patternBoxRatio;
    vec2 patternWorldScale = u_resolution.xy / patternBoxSize;

    shapeUV += vec2(-u_offsetX, u_offsetY) / patternWorldScale;
    shapeUV += boxOrigin;
    shapeUV -= boxOrigin / patternWorldScale;
    shapeUV *= u_resolution.xy;
    shapeUV /= u_pixelRatio;
    if (u_fit > 0.) {
      shapeUV *= (patternWorldNoFitBoxWidth / patternBoxSize.x);
    }
    shapeUV /= u_scale;
    shapeUV = graphicRotation * shapeUV;
    shapeUV += boxOrigin / patternWorldScale;
    shapeUV -= boxOrigin;
    shapeUV += .5;
  }

  float shape = 0.;
  if (u_shape < 1.5) {
    // Simplex noise
    shapeUV *= .001;

    shape = 0.5 + 0.5 * getSimplexNoise(shapeUV, t);
    shape = smoothstep(0.3, 0.9, shape);

  } else if (u_shape < 2.5) {
    // Warp
    shapeUV *= .003;

    for (float i = 1.0; i < 6.0; i++) {
      shapeUV.x += 0.6 / i * cos(i * 2.5 * shapeUV.y + t);
      shapeUV.y += 0.6 / i * cos(i * 1.5 * shapeUV.x + t);
    }

    shape = .15 / max(0.001, abs(sin(t - shapeUV.y - shapeUV.x)));
    shape = smoothstep(0.02, 1., shape);

  } else if (u_shape < 3.5) {
    // Dots
    shapeUV *= .05;

    float stripeIdx = floor(2. * shapeUV.x / TWO_PI);
    float rand = hash11(stripeIdx * 10.);
    rand = sign(rand - .5) * pow(.1 + abs(rand), .4);
    shape = sin(shapeUV.x) * cos(shapeUV.y - 5. * rand * t);
    shape = pow(abs(shape), 6.);

  } else if (u_shape < 4.5) {
    // Sine wave
    shapeUV *= 4.;

    float wave = cos(.5 * shapeUV.x - 2. * t) * sin(1.5 * shapeUV.x + t) * (.75 + .25 * cos(3. * t));
    shape = 1. - smoothstep(-1., 1., shapeUV.y + wave);

  } else if (u_shape < 5.5) {
    // Ripple

    float dist = length(shapeUV);
    float waves = sin(pow(dist, 1.7) * 7. - 3. * t) * .5 + .5;
    shape = waves;

  } else if (u_shape < 6.5) {
    // Swirl

    float l = length(shapeUV);
    float angle = 6. * atan(shapeUV.y, shapeUV.x) + 4. * t;
    float twist = 1.2;
    float offset = 1. / pow(max(l, 1e-6), twist) + angle / TWO_PI;
    float mid = smoothstep(0., 1., pow(l, twist));
    shape = mix(0., fract(offset), mid);

  } else {
    // Sphere
    shapeUV *= 2.;

    float d = 1. - pow(length(shapeUV), 2.);
    vec3 pos = vec3(shapeUV, sqrt(max(0., d)));
    vec3 lightPos = normalize(vec3(cos(1.5 * t), .8, sin(1.25 * t)));
    shape = .5 + .5 * dot(lightPos, pos);
    shape *= step(0., d);
  }


  int type = int(floor(u_type));
  float dithering = 0.0;

  switch (type) {
    case 1: {
      dithering = step(hash21(ditheringNoiseUV), shape);
    } break;
    case 2:
    dithering = getBayerValue(pxSizeUV, 2);
    break;
    case 3:
    dithering = getBayerValue(pxSizeUV, 4);
    break;
    default :
    dithering = getBayerValue(pxSizeUV, 8);
    break;
  }

  dithering -= .5;
  float res = step(.5, shape + dithering);

  vec3 fgColor = u_colorFront.rgb * u_colorFront.a;
  float fgOpacity = u_colorFront.a;
  vec3 bgColor = u_colorBack.rgb * u_colorBack.a;
  float bgOpacity = u_colorBack.a;

  vec3 color = fgColor * res;
  float opacity = fgOpacity * res;

  color += bgColor * (1. - opacity);
  opacity += bgOpacity * (1. - opacity);

  fragColor = vec4(color, opacity);
}
`,ve={simplex:1,warp:2,dots:3,wave:4,ripple:5,swirl:6,sphere:7},Z={random:1,"2x2":2,"4x4":3,"8x8":4},_e=`#version 300 es
precision mediump float;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform float u_originX;
uniform float u_originY;
uniform float u_worldWidth;
uniform float u_worldHeight;
uniform float u_fit;

uniform float u_scale;
uniform float u_rotation;
uniform float u_offsetX;
uniform float u_offsetY;

uniform vec4 u_colorFront;
uniform vec4 u_colorBack;
uniform vec4 u_colorHighlight;

uniform sampler2D u_image;
uniform float u_imageAspectRatio;

uniform float u_type;
uniform float u_pxSize;
uniform bool u_originalColors;
uniform bool u_inverted;
uniform float u_colorSteps;

out vec4 fragColor;


${Q}
${K}

float getUvFrame(vec2 uv, vec2 pad) {
  float aa = 0.0001;

  float left   = smoothstep(-pad.x, -pad.x + aa, uv.x);
  float right  = smoothstep(1.0 + pad.x, 1.0 + pad.x - aa, uv.x);
  float bottom = smoothstep(-pad.y, -pad.y + aa, uv.y);
  float top    = smoothstep(1.0 + pad.y, 1.0 + pad.y - aa, uv.y);

  return left * right * bottom * top;
}

vec2 getImageUV(vec2 uv) {
  vec2 boxOrigin = vec2(.5 - u_originX, u_originY - .5);
  float r = u_rotation * PI / 180.;
  mat2 graphicRotation = mat2(cos(r), sin(r), -sin(r), cos(r));
  vec2 graphicOffset = vec2(-u_offsetX, u_offsetY);

  vec2 imageBoxSize;
  if (u_fit == 1.) { // contain
    imageBoxSize.x = min(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else if (u_fit == 2.) { // cover
    imageBoxSize.x = max(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else {
    imageBoxSize.x = min(10.0, 10.0 / u_imageAspectRatio * u_imageAspectRatio);
  }
  imageBoxSize.y = imageBoxSize.x / u_imageAspectRatio;
  vec2 imageBoxScale = u_resolution.xy / imageBoxSize;

  vec2 imageUV = uv;
  imageUV *= imageBoxScale;
  imageUV += boxOrigin * (imageBoxScale - 1.);
  imageUV += graphicOffset;
  imageUV /= u_scale;
  imageUV.x *= u_imageAspectRatio;
  imageUV = graphicRotation * imageUV;
  imageUV.x /= u_imageAspectRatio;

  imageUV += .5;
  imageUV.y = 1. - imageUV.y;

  return imageUV;
}

const int bayer2x2[4] = int[4](0, 2, 3, 1);
const int bayer4x4[16] = int[16](
0, 8, 2, 10,
12, 4, 14, 6,
3, 11, 1, 9,
15, 7, 13, 5
);

const int bayer8x8[64] = int[64](
0, 32, 8, 40, 2, 34, 10, 42,
48, 16, 56, 24, 50, 18, 58, 26,
12, 44, 4, 36, 14, 46, 6, 38,
60, 28, 52, 20, 62, 30, 54, 22,
3, 35, 11, 43, 1, 33, 9, 41,
51, 19, 59, 27, 49, 17, 57, 25,
15, 47, 7, 39, 13, 45, 5, 37,
63, 31, 55, 23, 61, 29, 53, 21
);

float getBayerValue(vec2 uv, int size) {
  ivec2 pos = ivec2(fract(uv / float(size)) * float(size));
  int index = pos.y * size + pos.x;

  if (size == 2) {
    return float(bayer2x2[index]) / 4.0;
  } else if (size == 4) {
    return float(bayer4x4[index]) / 16.0;
  } else if (size == 8) {
    return float(bayer8x8[index]) / 64.0;
  }
  return 0.0;
}


void main() {

  float pxSize = u_pxSize * u_pixelRatio;
  vec2 pxSizeUV = gl_FragCoord.xy - .5 * u_resolution;
  pxSizeUV /= pxSize;
  vec2 canvasPixelizedUV = (floor(pxSizeUV) + .5) * pxSize;
  vec2 normalizedUV = canvasPixelizedUV / u_resolution;

  vec2 imageUV = getImageUV(normalizedUV);
  vec2 ditheringNoiseUV = canvasPixelizedUV;
  vec4 image = texture(u_image, imageUV);
  float frame = getUvFrame(imageUV, pxSize / u_resolution);

  int type = int(floor(u_type));
  float dithering = 0.0;

  float lum = dot(vec3(.2126, .7152, .0722), image.rgb);
  lum = u_inverted ? (1. - lum) : lum;

  switch (type) {
    case 1: {
      dithering = step(hash21(ditheringNoiseUV), lum);
    } break;
    case 2:
    dithering = getBayerValue(pxSizeUV, 2);
    break;
    case 3:
    dithering = getBayerValue(pxSizeUV, 4);
    break;
    default :
    dithering = getBayerValue(pxSizeUV, 8);
    break;
  }

  float colorSteps = max(floor(u_colorSteps), 1.);
  vec3 color = vec3(0.0);
  float opacity = 1.;

  dithering -= .5;
  float brightness = clamp(lum + dithering / colorSteps, 0.0, 1.0);
  brightness = mix(0.0, brightness, frame);
  brightness = mix(0.0, brightness, image.a);
  float quantLum = floor(brightness * colorSteps + 0.5) / colorSteps;
  quantLum = mix(0.0, quantLum, frame);

  if (u_originalColors == true) {
    vec3 normColor = image.rgb / max(lum, 0.001);
    color = normColor * quantLum;

    float quantAlpha = floor(image.a * colorSteps + 0.5) / colorSteps;
    opacity = mix(quantLum, 1., quantAlpha);
  } else {
    vec3 fgColor = u_colorFront.rgb * u_colorFront.a;
    float fgOpacity = u_colorFront.a;
    vec3 bgColor = u_colorBack.rgb * u_colorBack.a;
    float bgOpacity = u_colorBack.a;
    vec3 hlColor = u_colorHighlight.rgb * u_colorHighlight.a;
    float hlOpacity = u_colorHighlight.a;

    fgColor = mix(fgColor, hlColor, step(1.02 - .02 * u_colorSteps, brightness));
    fgOpacity = mix(fgOpacity, hlOpacity, step(1.02 - .02 * u_colorSteps, brightness));

    color = fgColor * quantLum;
    opacity = fgOpacity * quantLum;
    color += bgColor * (1.0 - opacity);
    opacity += bgOpacity * (1.0 - opacity);
  }

  fragColor = vec4(color, opacity);
}
`;function C(e){if(Array.isArray(e))return e.length===4?e:e.length===3?[...e,1]:I;if(typeof e!="string")return I;let t,i,o,n=1;if(e.startsWith("#"))[t,i,o,n]=Se(e);else if(e.startsWith("rgb"))[t,i,o,n]=be(e);else if(e.startsWith("hsl"))[t,i,o,n]=Ue(ye(e));else return console.error("Unsupported color format",e),I;return[P(t,0,1),P(i,0,1),P(o,0,1),P(n,0,1)]}function Se(e){e=e.replace(/^#/,""),e.length===3&&(e=e.split("").map(r=>r+r).join("")),e.length===6&&(e=e+"ff");const t=parseInt(e.slice(0,2),16)/255,i=parseInt(e.slice(2,4),16)/255,o=parseInt(e.slice(4,6),16)/255,n=parseInt(e.slice(6,8),16)/255;return[t,i,o,n]}function be(e){const t=e.match(/^rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([0-9.]+))?\s*\)$/i);return t?[parseInt(t[1]??"0")/255,parseInt(t[2]??"0")/255,parseInt(t[3]??"0")/255,t[4]===void 0?1:parseFloat(t[4])]:[0,0,0,1]}function ye(e){const t=e.match(/^hsla?\s*\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*(?:,\s*([0-9.]+))?\s*\)$/i);return t?[parseInt(t[1]??"0"),parseInt(t[2]??"0"),parseInt(t[3]??"0"),t[4]===void 0?1:parseFloat(t[4])]:[0,0,0,1]}function Ue(e){const[t,i,o,n]=e,r=t/360,s=i/100,a=o/100;let f,l,c;if(i===0)f=l=c=a;else{const v=(m,U,h)=>(h<0&&(h+=1),h>1&&(h-=1),h<.16666666666666666?m+(U-m)*6*h:h<.5?U:h<.6666666666666666?m+(U-m)*(.6666666666666666-h)*6:m),y=a<.5?a*(1+s):a+s-a*s,x=2*a-y;f=v(x,y,r+1/3),l=v(x,y,r),c=v(x,y,r-1/3)}return[f,l,c,n]}var P=(e,t,i)=>Math.min(Math.max(e,t),i),I=[0,0,0,1];function ze(){if(typeof window>"u"){console.warn("Paper Shaders: can’t create an image on the server");return}const e=new Image;return e.src=Re,e}var Re="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";function Be(e){const t=p.useRef(void 0),i=p.useCallback(o=>{const n=e.map(r=>{if(r!=null){if(typeof r=="function"){const s=r,a=s(o);return typeof a=="function"?a:()=>{s(null)}}return r.current=o,()=>{r.current=null}}});return()=>{n.forEach(r=>r?.())}},e);return p.useMemo(()=>e.every(o=>o==null)?null:o=>{t.current&&(t.current(),t.current=void 0),o!=null&&(t.current=i(o))},e)}function D(e){if(e.naturalWidth<1024&&e.naturalHeight<1024){if(e.naturalWidth<1||e.naturalHeight<1)return;const t=e.naturalWidth/e.naturalHeight;e.width=Math.round(t>1?1024*t:1024),e.height=Math.round(t>1?1024:1024/t)}}async function X(e){const t={},i=[],o=r=>{try{return r.startsWith("/")||new URL(r),!0}catch{return!1}},n=r=>{try{return r.startsWith("/")?!1:new URL(r,window.location.origin).origin!==window.location.origin}catch{return!1}};return Object.entries(e).forEach(([r,s])=>{if(typeof s=="string"){if(!s){t[r]=ze();return}if(!o(s)){console.warn(`Uniform "${r}" has invalid URL "${s}". Skipping image loading.`);return}const a=new Promise((f,l)=>{const c=new Image;n(s)&&(c.crossOrigin="anonymous"),c.onload=()=>{D(c),t[r]=c,f()},c.onerror=()=>{console.error(`Could not set uniforms. Failed to load image at ${s}`),l()},c.src=s});i.push(a)}else s instanceof HTMLImageElement&&D(s),t[r]=s}),await Promise.all(i),t}var O=p.forwardRef(function({fragmentShader:t,uniforms:i,webGlContextAttributes:o,speed:n=0,frame:r=0,width:s,height:a,minPixelRatio:f,maxPixelCount:l,mipmaps:c,style:v,fallbackBack:y,fallbackFront:x,...m},U){const[h,B]=p.useState(!1),[R,V]=p.useState(!1),E=p.useRef(null),z=p.useRef(null),M=p.useRef(o);p.useEffect(()=>{let A=!1;return(async()=>{try{const L=await X(i);if(A||!E.current||z.current)return;z.current=new le(E.current,t,L,M.current,n,r,f,l,c),B(!0)}catch{A||V(!0)}})(),()=>{A=!0,z.current?.dispose(),z.current=null}},[t]),p.useEffect(()=>{let A=!1;return(async()=>{const L=await X(i);A||z.current?.setUniforms(L)})(),()=>{A=!0}},[i,h]),p.useEffect(()=>{z.current?.setSpeed(n)},[n,h]),p.useEffect(()=>{z.current?.setMaxPixelCount(l)},[l,h]),p.useEffect(()=>{z.current?.setMinPixelRatio(f)},[f,h]),p.useEffect(()=>{z.current?.setFrame(r)},[r,h]);const F=Be([E,U]),k=s!==void 0||a!==void 0?{width:typeof s=="string"&&isNaN(+s)===!1?+s:s,height:typeof a=="string"&&isNaN(+a)===!1?+a:a,...v}:v,oe=R?{backgroundColor:y||"#1e3a8a",backgroundImage:`radial-gradient(circle at 28% 22%, ${x||"#93c5fd"}66 0%, transparent 56%), radial-gradient(circle at 78% 76%, ${x||"#93c5fd"}44 0%, transparent 58%), radial-gradient(${x||"#ffffff"}33 1px, transparent 1px)`,backgroundSize:"100% 100%, 100% 100%, 6px 6px",...k}:k;return d.jsx("div",{ref:F,"data-webgl-fallback":R?"true":void 0,style:oe,...m})});O.displayName="ShaderMount";function Ve(e,t){for(const i in e){if(i==="colors"){const o=Array.isArray(e.colors),n=Array.isArray(t.colors);if(!o||!n){if(Object.is(e.colors,t.colors)===!1)return!1;continue}if(e.colors?.length!==t.colors?.length||!e.colors?.every((r,s)=>r===t.colors?.[s]))return!1;continue}if(Object.is(e[i],t[i])===!1)return!1}return!0}var S={name:"Default",params:{...me,speed:1,frame:0,scale:.6,colorBack:"#000000",colorFront:"#00b2ff",shape:"sphere",type:"4x4",size:2}},Ee=p.memo(function({speed:t=S.params.speed,frame:i=S.params.frame,colorBack:o=S.params.colorBack,colorFront:n=S.params.colorFront,shape:r=S.params.shape,type:s=S.params.type,pxSize:a,size:f=a===void 0?S.params.size:a,fit:l=S.params.fit,scale:c=S.params.scale,rotation:v=S.params.rotation,originX:y=S.params.originX,originY:x=S.params.originY,offsetX:m=S.params.offsetX,offsetY:U=S.params.offsetY,worldWidth:h=S.params.worldWidth,worldHeight:B=S.params.worldHeight,...R}){const V={u_colorBack:C(o),u_colorFront:C(n),u_shape:ve[r],u_type:Z[s],u_pxSize:f,u_fit:G[l],u_scale:c,u_rotation:v,u_offsetX:m,u_offsetY:U,u_originX:y,u_originY:x,u_worldWidth:h,u_worldHeight:B};return d.jsx(O,{...R,speed:t,frame:i,fragmentShader:xe,uniforms:V,fallbackBack:o,fallbackFront:n})}),_={name:"Default",params:{...he,fit:"cover",speed:0,frame:0,colorFront:"#94ffaf",colorBack:"#000c38",colorHighlight:"#eaff94",type:"8x8",size:2,colorSteps:2,originalColors:!1,inverted:!1}},Ae=p.memo(function({speed:t=_.params.speed,frame:i=_.params.frame,colorFront:o=_.params.colorFront,colorBack:n=_.params.colorBack,colorHighlight:r=_.params.colorHighlight,image:s="",type:a=_.params.type,colorSteps:f=_.params.colorSteps,originalColors:l=_.params.originalColors,inverted:c=_.params.inverted,pxSize:v,size:y=v===void 0?_.params.size:v,fit:x=_.params.fit,scale:m=_.params.scale,rotation:U=_.params.rotation,originX:h=_.params.originX,originY:B=_.params.originY,offsetX:R=_.params.offsetX,offsetY:V=_.params.offsetY,worldWidth:E=_.params.worldWidth,worldHeight:z=_.params.worldHeight,...M}){const F={u_image:s,u_colorFront:C(o),u_colorBack:C(n),u_colorHighlight:C(r),u_type:Z[a],u_pxSize:y,u_colorSteps:f,u_originalColors:l,u_inverted:c,u_fit:G[x],u_rotation:U,u_scale:m,u_offsetX:R,u_offsetY:V,u_originX:h,u_originY:B,u_worldWidth:E,u_worldHeight:z};return d.jsx(O,{...M,speed:t,frame:i,fragmentShader:_e,uniforms:F})},Ve),b=741,$={aspect:741/425,cornerRadius:25/b,notchRadius:21/b,perforation:562/b},we={padding:57/b,labelTop:58/b,labelSize:19.72/b,labelLead:28/b,labelTracking:.016,nameTop:185/b,nameSize:64.79/b,nameLead:65/b,nameTracking:-.01,footerTop:348/b,footerSize:19.72/b,footerTracking:.016,stubSize:67.61/b,stubTracking:0,stubOpacity:.88,watermarkSize:144/b,watermarkOpacity:.6,watermarkColor:"#ffdcbe",inkColor:"#5a3520"},J={engine:"generative",colorBack:"#ef671c",colorFront:"#ffc691",colorHighlight:"#fe9046",shape:"warp",type:"random",size:.5,colorSteps:4,originalColors:!0,scale:1,rotation:0,offsetX:0,offsetY:0,speed:.4},ee={centreX:.62,centreY:.3,radius:.58,midStop:.45,colorLight:"#ffc691",colorMid:"#fe9046",colorDark:"#ef671c"},He={texture:J,gradient:ee},Te=["simplex","warp","dots","wave","ripple","swirl","sphere"],Me=["random","2x2","4x4","8x8"];function te(e,t,i=$){const o=i.cornerRadius*e,n=i.notchRadius*e,r=i.perforation*e;return[`M ${o} 0`,`L ${r-n} 0`,`A ${n} ${n} 0 0 0 ${r+n} 0`,`L ${e-o} 0`,`A ${o} ${o} 0 0 0 ${e} ${o}`,`L ${e} ${t-o}`,`A ${o} ${o} 0 0 0 ${e-o} ${t}`,`L ${r+n} ${t}`,`A ${n} ${n} 0 0 0 ${r-n} ${t}`,`L ${o} ${t}`,`A ${o} ${o} 0 0 0 0 ${t-o}`,`L 0 ${o}`,`A ${o} ${o} 0 0 0 ${o} 0`,"Z"].join(" ")}function Ce(e,t=3){const i=e.trim().replace(/\s+/g," ").toUpperCase();if(!i)return[];const o=[];for(const n of i.split(" "))o.length<t?o.push(n):o[o.length-1]=`${o[o.length-1]} ${n}`;return o}function Le(e,t){if(e.length===0)return 1;const{availableWidth:i,availableHeight:o,fontSize:n,lineHeight:r,tracking:s}=t;if(n<=0||i<=0)return 1;const a=Math.max(...e.map(c=>c.length)),f=(.6+s)*n,l=e.length*r;return Math.max(.05,Math.min(1,f>0?i/(a*f):1,l>0&&o>0?o/l:1))}var j="(prefers-reduced-motion: reduce)";function ie(){return p.useSyncExternalStore(e=>{const t=window.matchMedia(j);return t.addEventListener("change",e),()=>t.removeEventListener("change",e)},()=>window.matchMedia(j).matches,()=>!1)}function Pe(e){const[t,i]=p.useState({x:0,y:0}),o=ie(),n=e>0&&!o;return p.useEffect(()=>{if(!n)return;let r=0,s=0;const a=l=>{if(document.hidden){r=0;return}s||(s=l);const c=(l-s)/1e3*e;i({x:.06*Math.sin(.37*c),y:.045*Math.cos(.23*c)}),r=requestAnimationFrame(a)},f=()=>{document.hidden?r&&(cancelAnimationFrame(r),r=0):r||(r=requestAnimationFrame(a))};return document.addEventListener("visibilitychange",f),document.hidden||(r=requestAnimationFrame(a)),()=>{r&&cancelAnimationFrame(r),document.removeEventListener("visibilitychange",f)}},[n,e]),n?t:{x:0,y:0}}function Fe(e,t){if(typeof document>"u")return"";const i=512,o=Math.max(1,Math.round(i/t)),n=document.createElement("canvas");n.width=i,n.height=o;const r=n.getContext("2d");if(!r)return"";r.fillStyle=e.colorDark,r.fillRect(0,0,i,o);const s=r.createRadialGradient(i*e.centreX,o*e.centreY,0,i*e.centreX,o*e.centreY,Math.max(1,i*e.radius));return s.addColorStop(0,e.colorLight),s.addColorStop(Math.min(.99,Math.max(.01,e.midStop)),e.colorMid),s.addColorStop(1,e.colorDark),r.fillStyle=s,r.fillRect(0,0,i,o),n.toDataURL("image/png")}function Y({name:e,presenter:t,event:i,venue:o,dates:n,stubText:r,watermark:s,width:a=b,geometry:f=$,layout:l=we,texture:c=J,gradient:v=ee,className:y}){const x=a/f.aspect,m=f.perforation*a,U=ie(),h=Pe(c.engine==="image"?c.speed:0),B=Ce(e),R=Le(B,{availableWidth:m-l.padding*a-.03*a,availableHeight:l.footerTop*a-l.nameTop*a-.02*a,fontSize:l.nameSize*a,lineHeight:l.nameLead*a,tracking:l.nameTracking}),V=p.useMemo(()=>c.engine==="image"?Fe(v,f.aspect):"",[c.engine,v,f.aspect]),E={position:"absolute",inset:0,width:a,height:x};return d.jsxs("div",{className:`relative select-none ${y??""}`,style:{width:a,height:x,clipPath:`path('${te(a,x,f)}')`},children:[d.jsx("div",{className:"absolute inset-0",style:{background:c.colorBack}}),c.engine==="image"&&V?d.jsx(Ae,{image:V,colorBack:c.colorBack,colorFront:c.colorFront,colorHighlight:c.colorHighlight,type:c.type,size:c.size,colorSteps:c.colorSteps,originalColors:c.originalColors,scale:c.scale,rotation:c.rotation,offsetX:c.offsetX+h.x,offsetY:c.offsetY+h.y,fit:"cover",style:E}):d.jsx(Ee,{colorBack:c.colorBack,colorFront:c.colorFront,shape:c.shape,type:c.type,size:c.size,scale:c.scale,rotation:c.rotation,offsetX:c.offsetX,offsetY:c.offsetY,speed:U?0:c.speed,style:E}),d.jsx("div",{className:"absolute top-0 bottom-0",style:{left:m,width:Math.max(1,.0022*a),backgroundImage:`repeating-linear-gradient(to bottom, ${l.inkColor}55 0 ${.012*a}px, transparent ${.012*a}px ${.024*a}px)`}}),d.jsx("div",{className:"pointer-events-none absolute grid place-items-center font-bold tabular-nums",style:{left:m,top:0,width:a-m,height:x,color:l.watermarkColor,opacity:l.watermarkOpacity},children:d.jsx("span",{style:{writingMode:"vertical-rl",fontSize:l.watermarkSize*a,lineHeight:1,letterSpacing:"-0.04em"},children:s})}),d.jsxs("div",{className:"absolute inset-0",style:{color:l.inkColor},children:[d.jsxs("div",{className:"absolute whitespace-pre uppercase",style:{left:l.padding*a,top:l.labelTop*a,fontSize:l.labelSize*a,lineHeight:`${l.labelLead*a}px`,letterSpacing:`${l.labelTracking}em`},children:[t,`
`,i]}),d.jsx("div",{className:"absolute font-medium",style:{left:l.padding*a,top:l.nameTop*a,fontSize:l.nameSize*a*R,lineHeight:`${l.nameLead*a*R}px`,letterSpacing:`${l.nameTracking}em`},children:B.map((z,M)=>d.jsx("div",{children:z},M))}),d.jsxs("div",{className:"absolute whitespace-nowrap uppercase",style:{left:l.padding*a,top:l.footerTop*a,fontSize:l.footerSize*a,letterSpacing:`${l.footerTracking}em`},children:[o," · ",n]}),d.jsx("div",{className:"absolute grid place-items-center font-medium whitespace-nowrap uppercase",style:{left:m,top:0,width:a-m,height:x,fontSize:l.stubSize*a,letterSpacing:`${l.stubTracking}em`,opacity:l.stubOpacity},children:d.jsx("span",{style:{writingMode:"vertical-rl"},children:r})})]})]})}function Ie({children:e,clipPath:t,maxTilt:i=9,scale:o=1.02,glare:n=.16,className:r}){const s=p.useRef(null),a=p.useRef(null),[f,l]=p.useState(!1),c=p.useCallback(y=>{const x=s.current;if(!x)return;const m=x.getBoundingClientRect(),U=(y.clientX-m.left)/m.width-.5,h=(y.clientY-m.top)/m.height-.5;x.style.transform=`perspective(1200px) rotateX(${-(h*2)*i}deg) rotateY(${U*2*i}deg) scale(${o})`,a.current&&(a.current.style.background=`radial-gradient(38% 55% at ${(U+.5)*100}% ${(h+.5)*100}%, rgba(255,255,255,${n}) 0%, rgba(255,255,255,0) 70%)`)},[i,o,n]),v=p.useCallback(()=>{l(!1),s.current&&(s.current.style.transform="perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)"),a.current&&(a.current.style.background="transparent")},[]);return d.jsxs("div",{ref:s,onPointerEnter:()=>l(!0),onPointerMove:c,onPointerLeave:v,className:`relative w-fit will-change-transform ${r??""}`,style:{transition:f?"none":"transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",transform:"perspective(1200px) rotateX(0deg) rotateY(0deg) scale(1)",transformStyle:"preserve-3d"},children:[e,n>0&&d.jsx("div",{ref:a,"aria-hidden":!0,className:"pointer-events-none absolute inset-0",style:{clipPath:t,transition:f?"none":"background 420ms ease-out"}})]})}function De({tilt:e,...t}){const i=t.width??b,o=t.geometry??$;return e===!1?d.jsx(Y,{...t}):d.jsx(Ie,{clipPath:`path('${te(i,i/o.aspect,o)}')`,...e,children:d.jsx(Y,{...t})})}function T(e,t,i){const o=t/100,n=i/100,r=o*Math.min(n,1-n),s=a=>{const f=(a+e/30)%12,l=n-r*Math.max(-1,Math.min(f-3,9-f,1));return Math.round(255*Math.max(0,Math.min(1,l))).toString(16).padStart(2,"0")};return`#${s(0)}${s(8)}${s(4)}`}var N=(e,t)=>e[Math.floor(t()*e.length)%e.length],g=(e,t,i)=>e+i()*(t-e);function Oe(e,t=Math.random){const i=g(8,44,t),o=T(i,88,g(45,56,t)),n=T(i+g(-6,10,t),92,g(74,88,t)),r=t()<.5;return{...e,colorBack:r?n:o,colorFront:r?o:n,colorHighlight:T(i+g(-4,6,t),90,g(60,72,t)),shape:N(Te,t),type:N(Me,t),size:g(.4,3.2,t),colorSteps:Math.round(g(2,6,t)),rotation:g(0,360,t),scale:g(1.45,2.1,t),offsetX:g(-.3,.3,t),offsetY:g(-.3,.3,t),speed:g(.15,.7,t)}}function $e(e,t=Math.random){const i=g(8,44,t);return{...e,centreX:g(.25,.8,t),centreY:g(.15,.7,t),radius:g(.35,.85,t),midStop:g(.3,.6,t),colorLight:T(i+g(-4,8,t),95,g(78,90,t)),colorMid:T(i,96,g(58,68,t)),colorDark:T(i-g(0,6,t),92,g(44,54,t))}}function Xe(e){return{texture:Oe(e.texture),gradient:$e(e.gradient)}}var w=null;function q(e,t,i){const o=Math.ceil(.05*e.sampleRate),n=e.createBuffer(1,o,e.sampleRate),r=n.getChannelData(0);for(let l=0;l<o;l++)r[l]=Math.random()*2-1;const s=e.createBufferSource();s.buffer=n;const a=e.createBiquadFilter();a.type="bandpass",a.frequency.value=i.frequency,a.Q.value=i.q;const f=e.createGain();f.gain.setValueAtTime(1e-4,t),f.gain.exponentialRampToValueAtTime(i.gain,t+.001),f.gain.exponentialRampToValueAtTime(1e-4,t+i.decay),s.connect(a).connect(f).connect(e.destination),s.start(t),s.stop(t+i.decay+.02)}function je({volume:e=.35,gap:t=.045}={}){const i=typeof window<"u"?window.AudioContext??window.webkitAudioContext:void 0;if(!i)return;w??(w=new i),w.state==="suspended"&&w.resume();const o=w.currentTime;q(w,o,{gain:e,decay:.035,frequency:3200,q:1.1}),q(w,o+t,{gain:e*.75,decay:.055,frequency:1800,q:.9})}export{De as AdmitOneTicket,Ee as Dithering,Ae as ImageDithering,$ as TICKET_GEOMETRY,ee as TICKET_GRADIENT,we as TICKET_LAYOUT,He as TICKET_STYLE,J as TICKET_TEXTURE,Y as TicketCard,Ie as TiltCard,De as default,je as playShutterSound,$e as remixGradient,Oe as remixTexture,Xe as remixTicketStyle,te as ticketClipPath};
