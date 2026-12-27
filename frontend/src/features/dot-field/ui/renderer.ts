import { ATTRIBUTE_STRIDE } from '../lib/attributes';
import type { DotInk } from '../lib/inks';
import { NO_INK } from '../lib/inks';
import { MOTION_STRIDE } from '../lib/motion';
import type { PlateMotionFrame } from '../lib/placement';
import { readPalette } from './readInk';
import { FRAGMENT_SHADER, VERTEX_SHADER } from './shaders';

const FLOAT_BYTES = 4;
/** 셰이더의 u_sparkle 배열 길이와 같아야 한다. */
const SPARKLE_SLOTS = 3;
/** 셰이더의 u_clear 배열 길이와 같아야 한다. */
const CLEAR_SLOTS = 8;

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
  /** 흩어진 별이 하늘처럼 통째로 도는 빠르기(rad/s). 있으면 별마다 떠돌지 않는다. 없으면 돌지 않는다. */
  sky?: number;
  /** 형상의 점 크기 배율 [출발 판, 도착 판]. 없으면 1 */
  dotScale?: readonly [number, number];
  /** 형상이 제자리에서 보이는 움직임의 세기. 0이나 없으면 정지 */
  motion?: number;
  /** 도는 움직임의 틀 [출발 판, 도착 판]. 없으면 돌지 않는다. */
  motionFrames?: readonly [PlateMotionFrame | undefined, PlateMotionFrame | undefined];
  /** 제자리에서 천천히 도는 네 갈래 별 [x, y, 반지름](문서 좌표). 셋까지만 쓴다. 비우면 움직이지 않는다. */
  sparkles: readonly (readonly [number, number, number])[];
  /** 점을 비울 글자 자리 [가운데 x, 가운데 y, 절반 폭, 절반 높이](화면 좌표). 여덟까지만 쓴다. */
  clears?: readonly (readonly [number, number, number, number])[];
  /** 별색 [출발 판, 도착 판]. 없으면 모두 흰색이다. */
  inks?: readonly [DotInk | undefined, DotInk | undefined];
}

export interface Geometry {
  /** 판 순서대로 이어 붙인 점 좌표. 판 하나가 pointCount * 2개. */
  positions: Float32Array;
  /** 점마다 ATTRIBUTE_STRIDE칸 */
  attributes: Float32Array;
  /** 판 순서대로 이어 붙인 움직임. 판 하나가 pointCount * MOTION_STRIDE개. 없으면 어느 형상도 움직이지 않는다. */
  motions?: Float32Array;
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
    fromMotion: gl.getAttribLocation(program, 'a_fromMotion'),
    toMotion: gl.getAttribLocation(program, 'a_toMotion'),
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
    sky: uniform('u_sky'),
    sparkle: uniform('u_sparkle'),
    clear: uniform('u_clear'),
    motion: uniform('u_motion'),
    centerFrom: uniform('u_centerFrom'),
    frameFrom: uniform('u_frameFrom'),
    centerTo: uniform('u_centerTo'),
    frameTo: uniform('u_frameTo'),
    viewport: uniform('u_viewport'),
    dpr: uniform('u_dpr'),
    inkFrom: uniform('u_inkFrom'),
    inkTo: uniform('u_inkTo'),
    palette: uniform('u_palette'),
  };

  const vao = gl.createVertexArray();
  const positionBuffer = gl.createBuffer();
  const attributeBuffer = gl.createBuffer();
  const motionBuffer = gl.createBuffer();
  let hasMotion = false;
  let pointCount = 0;
  let fieldStart = 0;
  const sparkleValues = new Float32Array(SPARKLE_SLOTS * 3);
  const clearValues = new Float32Array(CLEAR_SLOTS * 4);
  let plateCount = 0;
  let boundFrom = -1;
  let cssWidth = 1;
  let cssHeight = 1;
  let dpr = 1;

  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  // 다섯을 섞는 별색(첫 화면)에 쓸 색들. 페이지가 열려 있는 동안 바뀌지 않으므로 한 번만 올린다.
  gl.uniform3fv(u.palette, new Float32Array(readPalette().flat()));
  const setInk = (location: WebGLUniformLocation | null, ink: DotInk) =>
    gl.uniform4f(location, ink.rgb[0], ink.rgb[1], ink.rgb[2], ink.mode);

  const bindPositions = (from: number) => {
    if (from === boundFrom) {
      return;
    }
    boundFrom = from;
    const stride = pointCount * 2 * FLOAT_BYTES;
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.vertexAttribPointer(loc.from, 2, gl.FLOAT, false, 0, from * stride);
    gl.vertexAttribPointer(loc.to, 2, gl.FLOAT, false, 0, (from + 1) * stride);
    if (hasMotion) {
      const motionStride = pointCount * MOTION_STRIDE * FLOAT_BYTES;
      gl.bindBuffer(gl.ARRAY_BUFFER, motionBuffer);
      gl.vertexAttribPointer(loc.fromMotion, MOTION_STRIDE, gl.FLOAT, false, 0, from * motionStride);
      gl.vertexAttribPointer(loc.toMotion, MOTION_STRIDE, gl.FLOAT, false, 0, (from + 1) * motionStride);
    }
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

    setGeometry({ positions, attributes, motions, pointCount: count, fieldStart: start }) {
      pointCount = count;
      fieldStart = start;
      plateCount = positions.length / (count * 2);
      boundFrom = -1;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc.from);
      gl.enableVertexAttribArray(loc.to);

      // 움직임이 없는 쓰임(반 엠블럼)에서는 모든 점에 0(움직이지 않음)을 넘긴다.
      hasMotion = motions !== undefined;
      [loc.fromMotion, loc.toMotion].forEach((location) => {
        if (hasMotion) {
          gl.enableVertexAttribArray(location);
        } else {
          gl.disableVertexAttribArray(location);
          gl.vertexAttrib4f(location, 0, 0, 0, 0);
        }
      });
      if (motions) {
        gl.bindBuffer(gl.ARRAY_BUFFER, motionBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, motions, gl.STATIC_DRAW);
      }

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
      gl.uniform1f(u.sky, frame.sky ?? 0);
      sparkleValues.fill(0);
      frame.sparkles.slice(0, SPARKLE_SLOTS).forEach((sparkle, index) => sparkleValues.set(sparkle, index * 3));
      gl.uniform3fv(u.sparkle, sparkleValues);
      clearValues.fill(0);
      frame.clears?.slice(0, CLEAR_SLOTS).forEach((box, index) => clearValues.set(box, index * 4));
      gl.uniform4fv(u.clear, clearValues);
      gl.uniform1f(u.motion, frame.motion ?? 0);
      const [fromFrame, toFrame] = frame.motionFrames ?? [];
      gl.uniform2f(u.centerFrom, fromFrame?.[0] ?? 0, fromFrame?.[1] ?? 0);
      gl.uniform3f(u.frameFrom, fromFrame?.[2] ?? 1, fromFrame?.[3] ?? 0, fromFrame?.[4] ?? 0);
      gl.uniform2f(u.centerTo, toFrame?.[0] ?? 0, toFrame?.[1] ?? 0);
      gl.uniform3f(u.frameTo, toFrame?.[2] ?? 1, toFrame?.[3] ?? 0, toFrame?.[4] ?? 0);
      gl.uniform2f(u.viewport, cssWidth, cssHeight);
      gl.uniform1f(u.dpr, dpr);
      setInk(u.inkFrom, frame.inks?.[0] ?? NO_INK);
      setInk(u.inkTo, frame.inks?.[1] ?? NO_INK);
      gl.drawArrays(gl.POINTS, 0, pointCount);
    },

    dispose() {
      gl.deleteBuffer(positionBuffer);
      gl.deleteBuffer(attributeBuffer);
      gl.deleteBuffer(motionBuffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    },
  };
}
