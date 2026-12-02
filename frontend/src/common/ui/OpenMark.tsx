/** 줄 끝의 화살표. 눌러서 여는 줄임을 알린다. 부모에 `group`이 있어야 가리킬 때 조금 나아간다. */
export function OpenMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 wide:size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
    >
      <path d="M4 12 12 4M5.5 4H12v6.5" />
    </svg>
  );
}
