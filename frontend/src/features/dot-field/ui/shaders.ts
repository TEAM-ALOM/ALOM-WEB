/**
 * 점 하나의 위치 계산은 승인된 시안(poster-v4)의 draw()와 같다. 버텍스 셰이더가 맡는다.
 * 형상의 좌표는 문서 기준 CSS px이고 u_scroll을 빼서 화면 좌표로 바꾼다. 배경의 흩어진 별은 처음부터 화면 좌표다.
 */
export const VERTEX_SHADER = /* glsl */ `#version 300 es
precision highp float;

in vec2 a_from;     // 판 i의 점 (문서 좌표)
in vec2 a_to;       // 판 i+1의 점
in vec4 a_fromMotion; // 판 i에서 다 모인 뒤의 움직임: x 종류, yzw 값 (lib/motion.ts)
in vec4 a_toMotion;   // 판 i+1의 움직임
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
uniform float u_sky;        // 흩어진 별이 화면 한가운데를 축으로 도는 빠르기 (rad/s). 0이면 돌지 않음
uniform vec3 u_sparkle[3];  // 제자리에서 천천히 도는 네 갈래 별: 중심 xy(문서 좌표)와 반지름. 반지름 0은 없음
uniform float u_motion;     // 형상의 움직임 세기. 0이면 정지
uniform vec2 u_centerFrom;  // 판 i의 도는 틀: 가운데(문서 좌표)
uniform vec3 u_frameFrom;   //   x 눌린 비율, y 기울기(rad), z 가리는 반지름(px)
uniform vec2 u_centerTo;    // 판 i+1의 도는 틀
uniform vec3 u_frameTo;
uniform vec2 u_viewport;    // CSS px
uniform float u_dpr;
uniform vec4 u_inkFrom;     // 판 i의 별색: rgb, w 칠하는 방식(0 없음, 1 별색 하나, 2 다섯을 섞기). lib/inks.ts
uniform vec4 u_inkTo;       // 판 i+1의 별색
uniform vec4 u_clear[8];    // 점을 비울 글자 자리: 가운데 xy, 절반 크기 zw (화면 좌표). z가 0이면 없음
uniform vec3 u_palette[5];  // 섞을 때 쓰는 별색 다섯 (SPOT_INKS 순서)

out float v_half;           // 점 한 변의 절반 (장치 px)
out float v_extent;         // 점 스프라이트 한 변 (장치 px)
out float v_fade;           // 점의 밝기 0..1. 흘러가며 사라지는 점(불꽃, 불티)만 1보다 작다
out vec3 v_color;           // 점의 색 (0..1)

// 점 번호마다 정해진 0..1 값. lib/inks.ts의 inkRoll과 같은 계산이다.
float ink_roll(int index) {
  uint h = uint(index) * 2654435761u;
  h ^= h >> 15u;
  h *= 2246822519u;
  h ^= h >> 13u;
  return float(h & 65535u) / 65536.0;
}

// 이 점이 이 판에서 받는 색. 절반(roll < 0.5)만 별색이고 나머지는 흰색이다.
vec3 ink_color(vec4 ink, float roll) {
  if (ink.w < 0.5 || roll >= 0.5) {
    return vec3(1.0);
  }
  if (ink.w < 1.5) {
    return ink.rgb;
  }
  return u_palette[min(int(roll * 10.0), 4)];
}

float smoother(float t) {
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

// 다 모인 형상이 제자리에서 보이는 움직임. p를 옮긴 자리를 돌려주고, scale에 점 크기 배율을 적는다.
vec2 moved(vec2 p, vec4 m, vec2 center, vec3 frame, float phase, out float scale, out float fade) {
  scale = 1.0;
  fade = 1.0;
  if (m.x < 0.5) {
    return p;
  }
  if (m.x < 1.5) {
    // 돌기: 기울기를 풀고 눌린 것을 펴서 원반으로 만든 다음 돌리고, 다시 눌러 기울인다.
    float c = cos(frame.y);
    float s = sin(frame.y);
    vec2 r = p - center;
    // m.zw는 궤도 선에서 벗어난 거리다. 떼어 두었다가 돌린 뒤에 다시 붙인다.
    vec2 level = vec2(r.x * c + r.y * s, r.y * c - r.x * s) - m.zw;
    vec2 disc = vec2(level.x, level.y / frame.x);
    float a = m.y * u_time * u_motion;
    vec2 turned = vec2(disc.x * cos(a) - disc.y * sin(a), disc.x * sin(a) + disc.y * cos(a));
    vec2 placed = vec2(turned.x, turned.y * frame.x) + m.zw;
    vec2 back = vec2(placed.x * c - placed.y * s, placed.x * s + placed.y * c);
    // 몸을 두른 고리는 앞쪽 점이 크고 뒤쪽 점이 작다.
    float near = frame.z > 0.0 ? turned.y / max(length(turned), 1.0) : 0.0;
    // 원반의 뒤쪽 절반(위쪽)이 몸 뒤를 지날 때는 가린다.
    scale = (1.0 + 0.4 * near) * (1.0 - step(turned.y, 0.0) * step(length(back), frame.z));
    fade = 1.0 + 0.45 * min(near, 0.0);
    return center + back;
  }
  if (m.x < 2.5) {
    // 흐르기: 제자리에서 (y, z)만큼 흘러가며 옅어지고 처음으로 돌아온다.
    // 크기만 줄이면 1~2px 점은 거의 끝까지 밝게 보이다가 한 번에 꺼지고, 다시 나올 때도 튀어나온다.
    // 그래서 밝기(fade)로 천천히 사라지고 천천히 나타나게 하고, 크기는 꼬리처럼 조금만 줄인다.
    float f = fract(u_time * m.w + phase * 0.15915494);
    float glow = smoothstep(0.0, 0.25, f) * (1.0 - smoothstep(0.3, 0.95, f));
    fade = mix(1.0, glow * glow, u_motion);
    scale = mix(1.0, 1.0 - 0.45 * f, u_motion);
    return p + m.yz * f * u_motion;
  }
  if (m.x < 3.5) {
    // 오가기: 묶음이 함께 움직인다.
    return p + m.yz * sin(u_time * m.w) * u_motion;
  }
  if (m.x < 4.5) {
    // 깜박이기
    scale = 1.0 + m.y * sin(u_time * m.w + m.z) * u_motion;
    return p;
  }
  if (m.x > 5.5) {
    // 자전하는 공: 화면 자리와 깊이(m.z)에서 공 위의 자리를 되찾아 축 둘레로 돌리고, 다시 화면으로 눕힌다.
    float c = cos(frame.y);
    float s = sin(frame.y);
    float upright = sqrt(1.0 - frame.x * frame.x);
    vec2 r = p - center;
    vec2 level = vec2(r.x * c + r.y * s, r.y * c - r.x * s);
    float axis = m.z * frame.x - level.y * upright;
    float front = level.y * frame.x + m.z * upright;
    float a = m.y * u_time * u_motion;
    float side = level.x * cos(a) - front * sin(a);
    front = level.x * sin(a) + front * cos(a);
    vec2 placed = vec2(side, front * frame.x - axis * upright);
    float depth = axis * frame.x + front * upright;
    vec2 back = vec2(placed.x * c - placed.y * s, placed.x * s + placed.y * c);
    // 빛은 화면의 왼쪽 위 앞에서 온다. 밝은 쪽 점은 크고 진하고, 그늘 쪽은 작고 옅다.
    vec3 normal = vec3(back, depth) / max(frame.z, 1.0);
    float light = max(dot(normal, vec3(-0.58, -0.56, 0.59)), 0.0);
    // 뒷면으로 넘어가는 점은 가장자리에서 사라진다.
    float facing = smoothstep(0.0, 0.12, normal.z);
    scale = (0.75 + 1.05 * light) * step(0.001, facing);
    fade = (0.13 + 0.87 * light) * facing;
    return center + back;
  }
  // 좌우로 돌며 커졌다 작아지기: 묶음이 통째로 움직여 모양이 흐려지지 않는다.
  float turn = m.y * sin(u_time * m.w) * u_motion;
  float grow = 1.0 + m.z * sin(u_time * m.w * 1.6 + 1.3) * u_motion;
  vec2 q = p - center;
  return center + vec2(q.x * cos(turn) - q.y * sin(turn), q.x * sin(turn) + q.y * cos(turn)) * grow;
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

  float fromScale;
  float toScale;
  float fromFade;
  float toFade;
  from = moved(from, a_fromMotion, u_centerFrom, u_frameFrom, phase, fromScale, fromFade);
  vec2 to = moved(a_to, a_toMotion, u_centerTo, u_frameTo, phase, toScale, toFade);

  float e = smoother(clamp((u_t - delay * 0.3) / 0.7, 0.0, 1.0));
  vec2 d = to - from;
  // 배경의 별은 스크롤을 따라가지 않고 화면에 머문다. 판을 넘기면 다음 자리로 곧게 조금 옮겨 갈 뿐이다(휘어 돌지 않는다).
  float field = step(u_fieldStart, float(gl_VertexID));
  float bend = sin(3.14159265 * e) * curl * (1.0 - field);
  vec2 p = from + d * e + vec2(-d.y * bend * 0.35, d.x * bend);
  p.y -= u_scroll * (1.0 - field);

  // 판 사이를 흘러가는 동안 점마다 앞이나 뒤로 나갔다 돌아온다. 앞으로 나온 점은 커지며 화면 바깥쪽으로, 뒤로 간 점은 작아지며 가운데로 간다.
  // 움직임 줄이기에서는 u_motion이 0이라 평면 위에서만 옮겨 간다.
  float lift = (fract(phase * 5.17 + delay * 3.31) * 2.0 - 1.0) * sin(3.14159265 * e) * u_motion * (1.0 - field);
  float zoom = 1.0 / (1.0 - 0.55 * lift);
  p = u_viewport * 0.5 + (p - u_viewport * 0.5) * zoom;
  size *= zoom * zoom;
  size *= mix(mix(u_dotScale.x * fromScale, u_dotScale.y * toScale, e), 1.0, field);

  // 별색: 형상의 점 절반이 판의 별색으로 찍히고, 판 사이를 흘러가는 동안 다음 판의 색으로 바뀐다. 배경 별은 흰색이다.
  // 색 점은 검정 위에서 같은 크기의 흰 점보다 어둡게 읽혀서 조금 크게 찍는다.
  float roll = ink_roll(gl_VertexID);
  float inked = step(roll, 0.4999) * mix(step(0.5, u_inkFrom.w), step(0.5, u_inkTo.w), e) * (1.0 - field);
  v_color = mix(mix(ink_color(u_inkFrom, roll), ink_color(u_inkTo, roll), e), vec3(1.0), field);
  size *= 1.0 + 0.2 * inked;

  // 첫 등장: 점마다 제자리 둘레의 흩어진 자리에서 작은 먼지로 나타나, 살짝 돌면서 제자리로 모인다.
  // 한 점에서 퍼뜨리면 점들이 줄지어 달려 선으로 보이고, 화면 밖의 한 점이면 전부 그쪽에서 날아온다.
  float arrive = clamp((u_intro - delay * 0.45) / 0.55, 0.0, 1.0);
  float away = pow(1.0 - arrive, 3.0);
  float reach = min(u_viewport.x, u_viewport.y) * 0.2 * (0.25 + 0.75 * fract(phase * 7.31 + delay * 3.7));
  float heading = phase + away * 1.6;
  p += away * reach * mix(1.0, 0.12, field) * vec2(cos(heading), sin(heading));
  size *= smoothstep(0.0, 0.3, arrive);

  // 홈의 하늘: 흩어진 별이 모두 한 몸으로 아주 느리게 돈다(북쪽 하늘처럼 시계 반대 방향).
  if (field > 0.5 && u_sky > 0.0) {
    float turn = -u_sky * u_time;
    vec2 r = p - u_viewport * 0.5;
    p = u_viewport * 0.5 + vec2(r.x * cos(turn) - r.y * sin(turn), r.x * sin(turn) + r.y * cos(turn));
  }

  // 하늘이 돌지 않는 캔버스에서는 흩어진 별이 저마다 느린 원을 그리며 떠돌고(한 바퀴 16~23초) 밝기가 천천히 바뀐다. 형상의 점은 그대로다.
  float star = field * step(0.001, u_wander);
  float drift = u_time * (0.18 + a_speed * 0.25) + phase;
  p += star * u_wander * (1.0 - step(0.00001, u_sky)) * vec2(cos(drift), sin(drift * 0.83 + phase * 1.7));
  size *= mix(1.0, 0.75 + 0.45 * sin(u_time * (0.6 + a_speed * 0.8) + phase * 2.3), star);

  // 천처럼 느리게 일렁이는 물결 하나와 점마다 다른 작은 떨림. y의 물결은 이미 움직인 x를 쓴다.
  p.x += u_amp * (sin(u_time * 0.7 + p.y * 0.014) * 0.7 + sin(u_time * a_speed + phase) * 0.6);
  p.y += u_amp * (cos(u_time * 0.55 + p.x * 0.012) * 0.7 + cos(u_time * a_speed * 0.9 + phase * 1.7) * 0.6);

  // 글자 자리에서는 점을 비운다. 가장자리는 서서히 옅어진다.
  float open = 1.0;
  for (int i = 0; i < 8; i++) {
    vec4 box = u_clear[i];
    if (box.z > 0.0) {
      open *= smoothstep(0.0, 26.0, length(max(abs(p - box.xy) - box.zw, 0.0)));
    }
  }

  vec2 ndc = vec2(p.x / u_viewport.x * 2.0 - 1.0, 1.0 - p.y / u_viewport.y * 2.0);
  gl_Position = vec4(ndc, 0.0, 1.0);

  float device = size * u_dpr;
  v_half = device * 0.5;
  v_extent = device + 2.0;
  gl_PointSize = v_extent;
  v_fade = mix(mix(fromFade, toFade, e) * min(1.0, zoom), 1.0, field) * open;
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
in float v_fade;
in vec3 v_color;
out vec4 outColor;

void main() {
  vec2 offset = abs((gl_PointCoord - 0.5) * v_extent);
  vec2 cover = clamp(vec2(v_half + 0.5) - offset, 0.0, 1.0);
  float a = cover.x * cover.y * v_fade;
  outColor = vec4(v_color * a, a);
}
`;
