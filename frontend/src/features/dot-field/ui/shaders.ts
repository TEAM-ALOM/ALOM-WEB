/**
 * 점 하나의 위치 계산은 승인된 시안(poster-v4)의 draw()와 같다. 버텍스 셰이더가 맡는다.
 * 형상의 좌표는 문서 기준 CSS px이고 u_scroll을 빼서 화면 좌표로 바꾼다. 배경의 흩어진 별은 처음부터 화면 좌표다.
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
uniform float u_amp;        // 잔잔한 움직임의 진폭 (CSS px). 0이면 정지
uniform float u_fieldStart; // 이 번호부터는 형상이 아니라 배경의 흩어진 별이다
uniform vec2 u_dotScale;    // 형상의 점 크기 배율: x 출발 판, y 도착 판
uniform float u_wander;     // 흩어진 별이 떠도는 반지름 (CSS px). 0이면 정지
uniform vec3 u_sparkle[3];  // 첫 판의 네 갈래 별: 중심 xy(문서 좌표)와 반지름. 반지름 0은 없음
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

  // 네 갈래 별은 통째로 천천히 돌며 커졌다 작아진다. 점마다 따로 움직이면 별 모양이 흐려진다.
  vec2 from = a_from;
  for (int i = 0; i < 3; i++) {
    vec3 s = u_sparkle[i];
    vec2 r = from - s.xy;
    float inside = step(length(r), s.z * 1.5) * step(0.001, s.z);
    float fi = float(i);
    float turn = 0.24 * sin(u_time * (0.45 + fi * 0.13) + fi * 2.1);
    float grow = 1.0 + 0.14 * sin(u_time * (0.7 + fi * 0.17) + fi * 1.3);
    vec2 turned = vec2(r.x * cos(turn) - r.y * sin(turn), r.x * sin(turn) + r.y * cos(turn)) * grow;
    from = mix(from, s.xy + turned, inside);
  }

  float e = smoother(clamp((u_t - delay * 0.3) / 0.7, 0.0, 1.0));
  vec2 d = a_to - from;
  // 배경의 별은 스크롤을 따라가지 않고 화면에 머문다. 판을 넘기면 다음 자리로 곧게 조금 옮겨 갈 뿐이다(휘어 돌지 않는다).
  float field = step(u_fieldStart, float(gl_VertexID));
  float bend = sin(3.14159265 * e) * curl * (1.0 - field);
  vec2 p = from + d * e + vec2(-d.y * bend * 0.35, d.x * bend);
  p.y -= u_scroll * (1.0 - field);
  size *= mix(mix(u_dotScale.x, u_dotScale.y, e), 1.0, field);

  // 첫 등장: 점마다 제자리 둘레의 흩어진 자리에서 작은 먼지로 나타나, 살짝 돌면서 제자리로 모인다.
  // 한 점에서 퍼뜨리면 점들이 줄지어 달려 선으로 보이고, 화면 밖의 한 점이면 전부 그쪽에서 날아온다.
  float arrive = clamp((u_intro - delay * 0.45) / 0.55, 0.0, 1.0);
  float away = pow(1.0 - arrive, 3.0);
  float reach = min(u_viewport.x, u_viewport.y) * 0.2 * (0.25 + 0.75 * fract(phase * 7.31 + delay * 3.7));
  float heading = phase + away * 1.6;
  p += away * reach * mix(1.0, 0.12, field) * vec2(cos(heading), sin(heading));
  size *= smoothstep(0.0, 0.3, arrive);

  // 흩어진 별은 저마다 느린 원을 그리며 떠돌고(한 바퀴 16~23초) 밝기가 천천히 바뀐다. 형상의 점은 그대로다.
  float star = field * step(0.001, u_wander);
  float drift = u_time * (0.18 + a_speed * 0.25) + phase;
  p += star * u_wander * vec2(cos(drift), sin(drift * 0.83 + phase * 1.7));
  size *= mix(1.0, 0.75 + 0.45 * sin(u_time * (0.6 + a_speed * 0.8) + phase * 2.3), star);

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
