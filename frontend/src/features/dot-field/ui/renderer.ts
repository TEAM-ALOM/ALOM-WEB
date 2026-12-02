import { ATTRIBUTE_STRIDE } from '../lib/attributes';
import { FRAGMENT_SHADER, VERTEX_SHADER } from './shaders';

const FLOAT_BYTES = 4;

/** 한 프레임을 그리는 데 필요한 값. 위치 계산은 셰이더가 하므로 점마다 도는 JS 코드는 없다. */
export interface Frame {
  /** 출발 판 번호(도착은 +1) */
  from: number;
  t: number;
  scrollY: number;
  /** 초 */
  time: number;
  intro: number;
  /** 첫 등장이 시작되는 점(문서 좌표) */
  origin: readonly [number, number];
  amplitude: number;
}

export interface Geometry {
  /** 판 순서대로 이어 붙인 점 좌표. 판 하나가 pointCount * 2개. */
  positions: Float32Array;
  /** 점마다 ATTRIBUTE_STRIDE칸 */
  attributes: Float32Array;
  pointCount: number;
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
    origin: uniform('u_origin'),
    amp: uniform('u_amp'),
    viewport: uniform('u_viewport'),
    dpr: uniform('u_dpr'),
  };

  const vao = gl.createVertexArray();
  const positionBuffer = gl.createBuffer();
  const attributeBuffer = gl.createBuffer();
  let pointCount = 0;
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

    setGeometry({ positions, attributes, pointCount: count }) {
      pointCount = count;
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
      gl.uniform2f(u.origin, frame.origin[0], frame.origin[1]);
      gl.uniform1f(u.amp, frame.amplitude);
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
