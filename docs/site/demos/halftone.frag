#version 300 es
precision highp float;

// A flowing field, printed as a 45° halftone screen. Ink on paper, one dot
// per cell, dot area following the field's darkness. The WGSL twin is
// halftone.wgsl — same math, line for line.

in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_resolution; // canvas pixels
uniform float u_time;      // seconds, already scaled by speed
uniform float u_cell;      // dot pitch, canvas pixels
uniform float u_flow;      // field scale — higher is busier
uniform float u_ink;       // > 1 lightens, < 1 darkens

float field(vec2 p, float t) {
  p *= u_flow;
  float a = sin(p.x * 1.3 + sin(p.y * 1.7 + t) * 1.5 + t * 0.6);
  float b = cos(p.y * 1.1 + sin(p.x * 0.9 - t * 0.8) * 1.2);
  return clamp(0.5 + 0.5 * a * b, 0.0, 1.0);
}

void main() {
  vec2 px = v_uv * u_resolution;
  float c = 0.70710678;
  mat2 r = mat2(c, -c, c, c);
  vec2 q = r * px;
  vec2 center = (floor(q / u_cell) + 0.5) * u_cell;
  vec2 p = (transpose(r) * center) / u_resolution.y * 4.0;
  float d = pow(field(p, u_time), u_ink);
  float radius = sqrt(d) * u_cell * 0.62;
  float dotMask = 1.0 - smoothstep(radius - 0.75, radius + 0.75, length(q - center));
  vec3 ink = vec3(0.137, 0.122, 0.125);
  fragColor = vec4(mix(vec3(1.0), ink, dotMask), 1.0);
}
