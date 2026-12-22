import {
  Scene,
  OrthographicCamera,
  BufferGeometry,
  BufferAttribute,
  Mesh,
  DoubleSide,
  DynamicDrawUsage,
  ShaderMaterial,
  Vector2,
  TextureLoader,
  NearestFilter,
  WebGLRenderer,
} from 'three'

// 每个物件是四个顶点的纹理面片。所有面片按地面、矿石、人物、粒子顺序提交，
// 共用一个几何缓冲区和一张像素图集。片元着色器在矿灯周围衰减亮度。
const CAPACITY = 5600
const ATLAS = 2048
const vertexShader = `
attribute vec4 tint;
varying vec2 p;
varying vec2 tex;
varying vec4 shade;
void main(){
 p=position.xy;
 tex=uv;
 shade=tint;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`
const fragmentShader = `
uniform sampler2D sheet;
uniform vec2 lamp;
uniform float radius;
uniform float flash;
varying vec2 p;
varying vec2 tex;
varying vec4 shade;
void main(){
 vec4 sampleColor=texture2D(sheet,tex)*shade;
 if(sampleColor.a<0.004)discard;
 if(radius>0.0){
   vec2 delta=p-lamp;
   float fog=smoothstep(.20,1.0,length(delta)/radius);
   vec3 amber=vec3(.16,.075,.015)*(1.0-smoothstep(3.0,59.0,length(delta+vec2(0.0,6.0))));
   sampleColor.rgb=mix(sampleColor.rgb+amber,vec3(.035,.028,.085),fog);
   sampleColor.rgb=mix(sampleColor.rgb,vec3(1.0,.19,.14),flash);
 }
 gl_FragColor=sampleColor;
}`

export async function makeBatch(canvas, signal) {
  const texture = await new TextureLoader().loadAsync('/atlas.png')
  if (signal.aborted) {
    texture.dispose()
    return
  }
  texture.magFilter = texture.minFilter = NearestFilter
  texture.generateMipmaps = false
  texture.flipY = false
  const renderer = new WebGLRenderer({
    canvas,
    alpha: false,
    antialias: false,
    powerPreference: 'low-power',
  })
  renderer.setClearColor(0x090817)
  renderer.setPixelRatio(1)
  const world = new Scene()
  const camera = new OrthographicCamera(0, 480, 0, 264, 0.1, 20)
  camera.position.z = 5
  const meshData = new BufferGeometry()
  function buffer(name, n) {
    const field = new BufferAttribute(new Float32Array(CAPACITY * 4 * n), n)
    field.setUsage(DynamicDrawUsage)
    meshData.setAttribute(name, field)
    return field
  }
  const pos = buffer('position', 3),
    uv = buffer('uv', 2),
    tint = buffer('tint', 4)
  const indices = new Uint16Array(CAPACITY * 6)
  for (let i = 0; i < CAPACITY; i++) {
    const v = i * 4
    indices.set([v, v + 1, v + 2, v, v + 2, v + 3], i * 6)
  }
  meshData.setIndex(new BufferAttribute(indices, 1))
  const uniforms = {
    sheet: { value: texture },
    lamp: { value: new Vector2() },
    radius: { value: 0 },
    flash: { value: 0 },
  }
  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    side: DoubleSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
  material.forceSinglePass = true
  const mesh = new Mesh(meshData, material)
  mesh.frustumCulled = false
  world.add(mesh)
  let length = 0
  function part(sx, sy, sw, sh, x, y, w = sw, h = sh, color = 0xffffff, alpha = 1) {
    if (length === CAPACITY || x + w < 0 || y + h < 0 || x >= camera.right || y >= camera.bottom) return
    const a = Math.round(x),
      b = Math.round(y),
      c = a + Math.round(w),
      d = b + Math.round(h)
    const n = 4 * length++
    pos.setXYZ(n, a, b, 0)
    pos.setXYZ(n + 1, c, b, 0)
    pos.setXYZ(n + 2, c, d, 0)
    pos.setXYZ(n + 3, a, d, 0)
    const u = (sx + 0.015) / ATLAS,
      v = (sy + 0.015) / ATLAS,
      right = (sx + sw - 0.015) / ATLAS,
      bottom = (sy + sh - 0.015) / ATLAS
    uv.setXY(n, u, v)
    uv.setXY(n + 1, right, v)
    uv.setXY(n + 2, right, bottom)
    uv.setXY(n + 3, u, bottom)
    const r = ((color >> 16) & 255) / 255,
      g = ((color >> 8) & 255) / 255,
      l = (color & 255) / 255
    for (let j = n; j < n + 4; j++) tint.setXYZW(j, r, g, l, alpha)
  }
  const rect = (x, y, w, h, color, alpha = 1) => part(1025, 465, 1, 1, x, y, w, h, color, alpha)
  function icon(id, x, y, scale = 1, alpha = 1) {
    const side = 64 * scale
    part(
      (id % 32) * 64,
      336 + Math.floor(id / 32) * 64,
      64,
      64,
      x - side / 2,
      y - side / 2,
      side,
      side,
      0xffffff,
      alpha,
    )
  }
  function render(s) {
    for (const attr of [pos, uv, tint]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, length * 4 * attr.itemSize)
      attr.needsUpdate = true
    }
    meshData.setDrawRange(0, length * 6)
    uniforms.lamp.value.set(s.x || 0, s.y || 0)
    uniforms.radius.value = s.radius || 0
    uniforms.flash.value = s.flash || 0
    renderer.render(world, camera)
    length = 0
  }
  function resize(width, height) {
    camera.right = width
    camera.bottom = height
    camera.updateProjectionMatrix()
    renderer.setSize(width, height, false)
  }
  function release() {
    world.remove(mesh)
    meshData.dispose()
    material.dispose()
    texture.dispose()
    renderer.dispose()
  }
  return { part, rect, icon, render, resize, release }
}
