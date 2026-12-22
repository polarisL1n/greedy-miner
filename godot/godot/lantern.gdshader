shader_type canvas_item;
render_mode unshaded;

uniform vec2 extent;
uniform vec2 center;
uniform float radius;
uniform float wound;

void fragment() {
  vec2 delta = UV * extent - center;
  float t = length(delta) / radius;
  float alpha = mix(0.0, 0.97, smoothstep(0.2, 1.0, t));
  vec3 shade = vec3(0.035, 0.028, 0.085);
  float local = (1.0 - smoothstep(0.0, 59.0, length(delta + vec2(0.0,6.0))))*0.16;
  float amount = max(local,wound);
  vec3 warm = mix(vec3(1.0,0.61,0.14),vec3(1.0,0.15,0.1),step(0.01,wound));
  COLOR = vec4(mix(shade, warm, amount / max(0.001, alpha+amount)), min(1.0, alpha+amount));
}
