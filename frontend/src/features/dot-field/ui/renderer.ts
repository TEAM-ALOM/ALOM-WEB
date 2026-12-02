import { ATTRIBUTE_STRIDE } from '../lib/attributes';
import { FRAGMENT_SHADER, VERTEX_SHADER } from './shaders';

const FLOAT_BYTES = 4;
/** 셰이더의 u_sparkle 배열 길이와 같아야 한다. */
const SPARKLE_SLOTS = 3;

/** 한 프레임을 그리는 데 필요한 값. 위치 계산은 셰이더가 하므로 점마다 도는 JS 코드는 없다. */
export interface Frame {
  /** 출발 판 번호(도착은 +1) */
  from: number;
  t: number;
  scrollY: number;
  /** 초 */
  time: number;
  intro: number;
  amplitude: number;
  /** 흩어진 별이 떠도는 반지름(CSS px). 0이면 정지 */
  wander: number;
  /** 형상의 점 크기 배율 [출발 판, 도착 판]. 없으면 1 */
  dotScale?: readonly [number, number];
  /** 첫 판의 네 갈래 별 [x, y, 반지름](문서 좌표). 셋까지만 쓴다. 비우면 움직이지 않는다. */
  sparkles: readonly (readonly [number, number, number])[];
}

export interface Geometry {
  /** 판 순서대로 이어 붙인 점 좌표. 판 하나가 pointCount * 2개. */
  positions: Float32Array;
  /** 점마다 ATTRIBUTE_STRIDE칸 */
  attributes: Float32Array;
  pointCount: number;
  /** 이 번호부터는 배경의 흩어진 별이다. */
  fieldStart: number;
}

export interface DotRenderer {
  /** 캔버스 버퍼 크기와 화면 크기(CSS px)를 맞춘다. */
  resize: (cssWidth: number, cssHeight: number, dpr: number) => void;
  setGeometry: (geometry: Geometry) => void;
  draw: (frame: Frame) => void;
  dispose: () => void;
}

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error('셰이더를 만들지 못했다');
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) ?? '';
    gl.deleteShader(shader);
    throw new Error(`셰이더 컴파일 실패: ${log}`);
  }
  return shader;
}

function link(gl: WebGL2RenderingContext): WebGLProgram {
  const program = gl.createProgram();
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program) ?? '';
    gl.deleteProgram(program);
    throw new Error(`프로그램 연결 실패: ${log}`);
  }
  return program;
}

/** WebGL2가 없으면 null. 셰이더 오류처럼 있어서는 안 되는 실패는 던진다. */
export function createDotRenderer(canvas: HTMLCanvasElement): DotRenderer | null {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
  });
  if (!gl) {
    return null;
  }

  const program = link(gl);
  const loc = {
    from: gl.getAttribLocation(program, 'a_from'),
    to: gl.getAttribLocation(program, 'a_to'),
    misc: gl.getAttribLocation(program, 'a_misc'),
    speed: gl.getAttribLocation(program, 'a_speed'),
  };
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const u = {
    t: uniform('u_t'),
    scroll: uniform('u_scroll'),
    time: uniform('u_time'),
    intro: uniform('u_intro'),
    amp: uniform('u_amp'),
    fieldStart: uniform('u_fieldStart'),
    dotScale: uniform('u_dotScale'),
    wander: uniform('u_wander'),
    sparkle: uniform('u_sparkle'),
    viewport: uniform('u_viewport'),
    dpr: uniform('u_dpr'),
  };

  const vao = gl.createVertexArray();
  const positionBuffer = gl.createBuffer();
  const attributeBuffer = gl.createBuffer();
  let pointCount = 0;
  let fieldStart = 0;
  const sparkleValues = new Float32Array(SPARKLE_SLOTS * 3);
  let plateCount = 0;
  let boundFrom = -1;
  let cssWidth = 1;
  let cssHeight = 1;
  let dpr = 1;

  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  const bindPositions = (from: number) => {
    if (from === boundFrom) {
      return;
    }
    boundFrom = from;
    const stride = pointCount * 2 * FLOAT_BYTES;
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.vertexAttribPointer(loc.from, 2, gl.FLOAT, false, 0, from * stride);
    gl.vertexAttribPointer(loc.to, 2, gl.FLOAT, false, 0, (from + 1) * stride);
  };

  return {
    resize(width, height, ratio) {
      cssWidth = width;
      cssHeight = height;
      dpr = ratio;
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      gl.viewport(0, 0, canvas.width, canvas.height);
    },

    setGeometry({ positions, attributes, pointCount: count, fieldStart: start }) {
      pointCount = count;
      fieldStart = start;
      plateCount = positions.length / (count * 2);
      boundFrom = -1;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc.from);
      gl.enableVertexAttribArray(loc.to);

      const stride = ATTRIBUTE_STRIDE * FLOAT_BYTES;
      gl.bindBuffer(gl.ARRAY_BUFFER, attributeBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, attributes, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc.misc);
      gl.vertexAttribPointer(loc.misc, 4, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(loc.speed);
      gl.vertexAttribPointer(loc.speed, 1, gl.FLOAT, false, stride, 4 * FLOAT_BYTES);
    },

    draw(frame) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (pointCount === 0 || frame.from + 1 >= plateCount) {
        return;
      }
      gl.bindVertexArray(vao);
      bindPositions(frame.from);
      gl.uniform1f(u.t, frame.t);
      gl.uniform1f(u.scroll, frame.scrollY);
      gl.uniform1f(u.time, frame.time);
      gl.uniform1f(u.intro, frame.intro);
      gl.uniform1f(u.amp, frame.amplitude);
      gl.uniform1f(u.fieldStart, fieldStart);
      gl.uniform2f(u.dotScale, frame.dotScale?.[0] ?? 1, frame.dotScale?.[1] ?? 1);
      gl.uniform1f(u.wander, frame.wander);
      sparkleValues.fill(0);
      frame.sparkles.slice(0, SPARKLE_SLOTS).forEach((sparkle, index) => sparkleValues.set(sparkle, index * 3));
      gl.uniform3fv(u.sparkle, sparkleValues);
      gl.uniform2f(u.viewport, cssWidth, cssHeight);
      gl.uniform1f(u.dpr, dpr);
      gl.drawArrays(gl.POINTS, 0, pointCount);
    },

    dispose() {
      gl.deleteBuffer(positionBuffer);
      gl.deleteBuffer(attributeBuffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    },
  };
}
