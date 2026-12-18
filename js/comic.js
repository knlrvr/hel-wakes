// The comic look. Two parts:
//  1. comic(shader): patches any MeshLambert shader so the sun lands in flat cel
//     tones, shade leans into one colour per zone, the turn of a form prints as a
//     halftone screen and cast shadows take hatching.
//  2. InkPass: a full-screen pass that inks the drawing from the depth buffer
//     (outlines on silhouettes, lighter lines on folds), knocks the colour plates
//     slightly out of register, lays paper grain over it and draws the action
//     marks: speed lines.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export const look = {
  shade: { value: new THREE.Color('#5a3a8c') }, // the colour shadows lean toward
  ink: { value: new THREE.Color('#150a1f') },
  dot: { value: 7 }, // halftone cell, in device pixels
  on: { value: 1 },
  // low mist lying on the ground; the world bakes where it is, how thick and what colour
  mistD: { value: 1 }, mistMap: { value: null }, mistCol: { value: null }, mistGrid: { value: new THREE.Vector4() }, mistSize: { value: new THREE.Vector2(1, 1) },
};

const head = `
uniform vec3 cShade, cInk; uniform float cDot, cOn;
float gShadow = 1.0, gLit = 1.0, gNL = 1.0, gSpec = 0.0, cShine = 0.0; bool gSun = false;`;

// Replaces three's Lambert direct term. The sun is split into a hard lit/unlit
// edge with one extra step in the light; lamps keep stepped pools.
const lambert = `
varying vec3 vViewPosition;
struct LambertMaterial { vec3 diffuseColor; float specularStrength; };
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
  float nl = dot( geometryNormal, directLight.direction );
  if ( gSun ) {
    gSun = false; gNL = nl; gSpec = dot( geometryNormal, normalize( directLight.direction + geometryViewDir ) );
    float lit = smoothstep( -.02, .04, nl ) * mix( smoothstep( .35, .6, gShadow ), smoothstep( .05, .95, gShadow ), cHatch );
    gLit = lit;
    float tone = lit * ( .72 + .28 * smoothstep( .4, .46, nl ) );
    reflectedLight.directDiffuse += directLight.color * tone * BRDF_Lambert( material.diffuseColor ) * 1.1;
    return;
  }
  vec3 c = directLight.color; float m = max( c.r, max( c.g, c.b ) );
  float pool = floor( m * 1.6 + .5 ) / 1.6;
  reflectedLight.directDiffuse += c / max( m, 1e-4 ) * pool * smoothstep( -.1, .15, nl ) * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
  reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct RE_Direct_Lambert
#define RE_IndirectDiffuse RE_IndirectDiffuse_Lambert`;

const begin = () => THREE.ShaderChunk.lights_fragment_begin
  .replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); gSun = true; gShadow = 1.0;')
  .replace('directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow(', 'gShadow = ( directLight.visible && receiveShadow ) ? getShadow(');

// Runs just before the colour is written.
const tail = `
{
  vec3 em = totalEmissiveRadiance; vec3 col = outgoingLight - em;
  float dist = length( vViewPosition );
  float near = 1. - smoothstep( 45., 95., dist );
  float shade = 1. - gLit;
  float L = dot( col, vec3( .3, .59, .11 ) );
  // shade leans to the zone's colour and is never grey
  col = mix( col, cShade * L * 1.7 + col * .28, .72 * shade * cOn );
  // the deepest shade closes up to solid ink
  col = mix( col, cInk, smoothstep( .07, .025, L ) * shade * near * cOn );
  vec2 fc = gl_FragCoord.xy; float aa = .7 / cDot;
  vec2 g = mat2( .7071, -.7071, .7071, .7071 ) * fc / cDot; float d = length( fract( g ) - .5 );
  // dots print where the light turns away from a form
  float turn = gLit * ( 1. - smoothstep( .05, .4, gNL ) );
  float r = .58 * sqrt( turn );
  float dots = ( 1. - smoothstep( r - aa, r + aa, d ) ) * step( .02, turn );
  col = mix( col, col * mix( vec3( .55 ), cShade * 1.4, .5 ), dots * near * cOn );
  // lines run across a cast shadow
  float thrown = smoothstep( .05, .25, gNL ) * ( 1. - gLit );
  float h = abs( fract( ( fc.x - fc.y ) / ( cDot * 1.3 ) ) - .5 );
  float line = 1. - smoothstep( .1 - aa, .1 + aa, h );
  col = mix( col, cInk, line * thrown * .3 * near * cOn * ( 1. - cHatch ) );
  // metal: a hard white highlight where the sun glances off, a darker band beside it, deeper shade
  if ( cShine > 0. ) {
    float hl = smoothstep( .86, .95, gSpec ) * gLit; col = mix( col, vec3( 1., .97, .9 ) * max( 1., L * 1.7 ), hl * .45 * cShine );
     col *= mix( 1., .8, shade * cShine );
  }
  // the turned-away side of a figure is hatched, crossed where it is darkest
  if ( cHatch > 0. ) {
    float form = 1. - smoothstep( -.55, .1, gNL );
    float h1 = abs( fract( ( fc.x * .5 + fc.y * .866 ) / ( cDot * .95 ) ) - .5 ), h2 = abs( fract( ( fc.x * .5 - fc.y * .866 ) / ( cDot * .95 ) ) - .5 );
    float w1 = .05 + .1 * form, l1 = 1. - smoothstep( w1 - aa, w1 + aa, h1 ), l2 = ( 1. - smoothstep( .06 - aa, .06 + aa, h2 ) ) * smoothstep( .16, .07, L );
    col = mix( col, cInk, max( l1 * form, l2 * form ) * .28 * near * cHatch * ( 1. - smoothstep( 8., 30., dist ) ) );
  }
  outgoingLight = col + em;
}
`;

// Patch a MeshLambert shader (call from onBeforeCompile).
export function comic(sh, hatch = 0) {
  sh.uniforms.cShade = look.shade; sh.uniforms.cInk = look.ink; sh.uniforms.cDot = look.dot; sh.uniforms.cOn = look.on;
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>' + head + `\nconst float cHatch = ${hatch.toFixed(1)};`)
    .replace('#include <lights_lambert_pars_fragment>', lambert)
    .replace('#include <lights_fragment_begin>', begin())
    .replace('#include <opaque_fragment>', tail + '#include <opaque_fragment>');
}

const inkFrag = `
uniform sampler2D tColor, tDepth; uniform vec2 px; uniform float near, far, time, wt, fogD, slip;
uniform vec3 inkC; uniform vec4 speed; uniform float aspect; uniform vec2 proj; uniform mat4 camWorld; uniform sampler2D mistMap, mistCol; uniform vec4 mistGrid; uniform vec2 mistSize; uniform float mistD, cDot;
varying vec2 vUv;
float hash( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * vec3( .1031, .103, .0973 ) ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float vn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( hash( i ), hash( i + vec2( 1, 0 ) ), f.x ), mix( hash( i + vec2( 0, 1 ) ), hash( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float lin( vec2 p ) { float d = texture2D( tDepth, p ).r; return near * far / ( far - d * ( far - near ) ); }
void main() {
  vec2 p = vUv;
  float z = lin( p );
  // colour plates slip out of register, more toward the edges of the page
  vec2 off = vec2( px.x, px.y * .3 ) * slip * ( .7 + 2.2 * dot( p - .5, p - .5 ) );
  vec3 c = texture2D( tColor, p ).rgb;
  vec3 col = vec3( texture2D( tColor, p + off ).r, c.g, texture2D( tColor, p - off ).b );
  col = mix( c, col, .8 );
  // speed lines are redrawn twelve times a second
  float beat = floor( time * 12. );
  vec2 o = px * wt;
  float zl = lin( p - vec2( o.x, 0. ) ), zr = lin( p + vec2( o.x, 0. ) ), zd = lin( p - vec2( 0., o.y ) ), zu = lin( p + vec2( 0., o.y ) );
  // view-space points, to tell a fold from a flat face
  vec2 t = proj;
  vec3 P0 = vec3( ( p * 2. - 1. ) * t * z, -z );
  vec3 Pl = vec3( ( ( p - vec2( o.x, 0. ) ) * 2. - 1. ) * t * zl, -zl ), Pr = vec3( ( ( p + vec2( o.x, 0. ) ) * 2. - 1. ) * t * zr, -zr );
  vec3 Pd = vec3( ( ( p - vec2( 0., o.y ) ) * 2. - 1. ) * t * zd, -zd ), Pu = vec3( ( ( p + vec2( 0., o.y ) ) * 2. - 1. ) * t * zu, -zu );
  // outline: flat faces are straight lines in 1/z; a pixel whose neighbours fall
  // well behind that line sits on the near edge of a silhouette
  float rz = 1. / z, lx = ( 1. / zl + 1. / zr - 2. * rz ) / rz, ly = ( 1. / zu + 1. / zd - 2. * rz ) / rz;
  float sil = smoothstep( .018, .05, -min( lx, ly ) );
  float cx = dot( normalize( Pr - P0 ), normalize( P0 - Pl ) ), cy = dot( normalize( Pu - P0 ), normalize( P0 - Pd ) );
  float fold = smoothstep( .9, .72, min( cx, cy ) ) * ( 1. - smoothstep( 16., 45., z ) ) * ( 1. - sil );
  float sky = step( far * .98, z );
  float fade = exp( -pow( fogD * z * .85, 2. ) ) * ( 1. - sky );
  float grain = hash( floor( gl_FragCoord.xy * .5 ) + beat * 0. );
  // lines thin out with distance so far grass and rock don't crawl as the camera moves
  float ink = clamp( sil * ( 1. - .7 * smoothstep( 22., 70., z ) ) + fold * .7, 0., 1. ) * fade;
  col = mix( col, inkC, ink );
  // mist lying low over the ground, drifting, printed in flat steps with a dot edge
  if ( mistD > 0. && sky < .5 ) {
    vec3 wp = ( camWorld * vec4( P0, 1. ) ).xyz;
    vec2 mu = ( vec2( ( wp.x - mistGrid.x ) / mistGrid.z, ( mistGrid.y - wp.z ) / mistGrid.z ) + .5 ) / mistSize;
    vec4 mm = texture2D( mistMap, mu ); vec3 mistC = texture2D( mistCol, mu ).rgb;
    float low = 1. - smoothstep( mm.x - .3, mm.x + mm.z, wp.y );
    float drift = vn( wp.xz * .05 + vec2( time * .03, time * .017 ) ) * .65 + vn( wp.xz * .16 - time * .05 ) * .35;
    float dens = ( 1. - exp( -z * mistD * mm.y * ( .25 + 1.3 * drift ) * low ) ) * smoothstep( 1.5, 7., z );
    float k = dens * 3., band = floor( k ), f = fract( k );
    vec2 g = mat2( .7071, -.7071, .7071, .7071 ) * gl_FragCoord.xy / cDot; float dd = length( fract( g ) - .5 ), aa = .7 / cDot;
    float scr = smoothstep( .35, .65, f );
    float m = min( 1., ( band + scr ) / 3. );
    col = mix( col, mistC, m * .6 );
  }
  // speed lines from the edges toward the point we rush at
  if ( speed.z > .001 ) {
    vec2 d = ( p - speed.xy ) * vec2( aspect, 1. ); float r = length( d ), a = atan( d.y, d.x ) / 6.2832 * 90.;
    float ray = floor( a ), across = abs( fract( a ) - .5 );
    float h = hash( vec2( ray, beat ) ), h2 = hash( vec2( ray + 7., beat ) );
    float from = .38 + .25 * h2;
    float body = smoothstep( from, from + .12, r );
    float w = ( .015 + .07 * h ) * body * min( 1., ( r - from ) * 4. );
    float line = step( .62, h ) * ( 1. - smoothstep( w, w + .05, across ) ) * body;
    col = mix( col, mix( inkC, vec3( 1. ), step( .85, h2 ) ), line * speed.z );
  }
  // paper
  col *= .965 + .05 * grain;
  vec2 v = p * ( 1. - p ) * 4.; col *= .82 + .18 * pow( v.x * v.y, .25 );
  gl_FragColor = vec4( col, 1. );
}`;

export class InkPass extends Pass {
  constructor(camera) {
    super(); this.camera = camera;
    this.u = { tColor: { value: null }, tDepth: { value: null }, px: { value: new THREE.Vector2() }, near: { value: .1 }, far: { value: 1000 }, time: { value: 0 }, wt: { value: 1.5 }, fogD: { value: 0 }, slip: { value: 1.4 }, inkC: look.ink, speed: { value: new THREE.Vector4() }, aspect: { value: 1 }, proj: { value: new THREE.Vector2(1, 1) }, camWorld: { value: new THREE.Matrix4() }, mistD: look.mistD, mistMap: look.mistMap, mistCol: look.mistCol, mistGrid: look.mistGrid, mistSize: look.mistSize, cDot: look.dot };
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: inkFrag, depthTest: false, depthWrite: false }));
    
  }
  setSize(w, h) { this.u.px.value.set(1 / w, 1 / h); this.u.aspect.value = w / h; this.u.wt.value = Math.max(1.5, h / 380); this.u.slip.value = Math.max(1, h / 700) * 1.3; look.dot.value = Math.max(4, Math.round(h / 125)); }
  rush(k, x = .5, y = .52) { const s = this.u.speed.value; s.x = x; s.y = y; s.z = Math.max(s.z, k); }
  tick(dt, time) { this.u.time.value = time; const s = this.u.speed.value; s.z = Math.max(0, s.z - dt * 3.2); }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.u; u.tColor.value = readBuffer.texture; u.tDepth.value = readBuffer.depthTexture; u.near.value = this.camera.near; u.far.value = this.camera.far; const e = this.camera.projectionMatrix.elements; u.proj.value.set(1 / e[0], 1 / e[5]); u.camWorld.value.copy(this.camera.matrixWorld);
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(renderer);
  }
}
