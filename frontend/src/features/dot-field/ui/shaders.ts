/**
 * 점 하나의 위치 계산은 승인된 시안(poster-v4)의 draw()와 같다. 버텍스 셰이더가 맡는다.
 * 좌표는 문서 기준 CSS px이고 u_scroll을 빼서 화면 좌표로 바꾼다.
 */
export const VERTEX_SHADER = /* glsl */ `#version 300 es
precision highp float;

in vec2 a_from;     // 판 i의 점 (문서 좌표)
in vec2 a_to;       // 판 i+1의 점
in vec4 a_misc;     // x 지연, y curl, z 크기(CSS px), w 위상
in float a_speed;

uniform float u_t;          // 흐름 진행 0..1
uniform float u_scroll;     // scrollY (CSS px)
uniform float u_time;       // 초
uniform float u_intro;      // 첫 등장 진행 0..1
uniform vec2 u_origin;      // 첫 등장이 시작되는 점 (문서 좌표)
uniform float u_amp;        // 잔잔한 움직임의 진폭 (CSS px). 0이면 정지
uniform vec2 u_viewport;    // CSS px
uniform float u_dpr;

out float v_half;           // 점 한 변의 절반 (장치 px)
out float v_extent;         // 점 스프라이트 한 변 (장치 px)

float smoother(float t) {
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

void main() {
  float delay = a_misc.x;
  float curl = a_misc.y;
  float size = a_misc.z;
  float phase = a_misc.w;

  float e = smoother(clamp((u_t - delay * 0.3) / 0.7, 0.0, 1.0));
  vec2 d = a_to - a_from;
  float bend = sin(3.14159265 * e) * curl;
  vec2 p = a_from + d * e + vec2(-d.y * bend * 0.35, d.x * bend);
  p.y -= u_scroll;

  vec2 origin = vec2(u_origin.x, u_origin.y - u_scroll);
  float g = 1.0 - pow(1.0 - clamp((u_intro - delay * 0.45) / 0.55, 0.0, 1.0), 3.0);
  p = origin + (p - origin) * g;

  // 천처럼 느리게 일렁이는 물결 하나와 점마다 다른 작은 떨림. y의 물결은 이미 움직인 x를 쓴다.
  p.x += u_amp * (sin(u_time * 0.7 + p.y * 0.014) * 0.7 + sin(u_time * a_speed + phase) * 0.6);
  p.y += u_amp * (cos(u_time * 0.55 + p.x * 0.012) * 0.7 + cos(u_time * a_speed * 0.9 + phase * 1.7) * 0.6);

  vec2 ndc = vec2(p.x / u_viewport.x * 2.0 - 1.0, 1.0 - p.y / u_viewport.y * 2.0);
  gl_Position = vec4(ndc, 0.0, 1.0);

  float device = size * u_dpr;
  v_half = device * 0.5;
  v_extent = device + 2.0;
  gl_PointSize = v_extent;
}
`;

/**
 * 한 변이 크기인 정사각형을 점 스프라이트 안에 그리고, 가장자리 픽셀은 덮인 넓이만큼 옅게 한다.
 * 시안의 fillRect(소수 크기, 안티앨리어싱)와 같은 모습이고, 점이 서브픽셀로 움직여도 깜박이지 않는다.
 */
export const FRAGMENT_SHADER = /* glsl */ `#version 300 es
precision mediump float;

in float v_half;
in float v_extent;
out vec4 outColor;

void main() {
  vec2 offset = abs((gl_PointCoord - 0.5) * v_extent);
  vec2 cover = clamp(vec2(v_half + 0.5) - offset, 0.0, 1.0);
  float a = cover.x * cover.y;
  outColor = vec4(a, a, a, a);
}
`;
