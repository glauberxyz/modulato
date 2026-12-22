// A flowing field, printed as a 45° halftone screen. The GLSL twin is
// halftone.frag — same math, line for line.

struct Uniforms {
  resolution: vec2f, // canvas pixels
  time: f32,         // seconds, already scaled by speed
  cell: f32,         // dot pitch, canvas pixels
  flow: f32,         // field scale — higher is busier
  ink: f32,          // > 1 lightens, < 1 darkens
}

@group(0) @binding(0) var<uniform> u: Uniforms;

fn field(p0: vec2f, t: f32) -> f32 {
  let p = p0 * u.flow;
  let a = sin(p.x * 1.3 + sin(p.y * 1.7 + t) * 1.5 + t * 0.6);
  let b = cos(p.y * 1.1 + sin(p.x * 0.9 - t * 0.8) * 1.2);
  return clamp(0.5 + 0.5 * a * b, 0.0, 1.0);
}

@fragment fn main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let px = uv * u.resolution;
  let c = 0.70710678;
  let r = mat2x2f(c, -c, c, c);
  let q = r * px;
  let center = (floor(q / u.cell) + 0.5) * u.cell;
  let p = (transpose(r) * center) / u.resolution.y * 4.0;
  let d = pow(field(p, u.time), u.ink);
  let radius = sqrt(d) * u.cell * 0.62;
  let dotMask = 1.0 - smoothstep(radius - 0.75, radius + 0.75, length(q - center));
  let ink = vec3f(0.137, 0.122, 0.125);
  return vec4f(mix(vec3f(1.0), ink, dotMask), 1.0);
}
