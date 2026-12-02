import { FOOTER, FOOTER_LINKS } from '../lib/content';

const LINK = 'underline decoration-dim underline-offset-4';

/** 마지막 판. 바닥에 화면 폭 OMEGA, 그 위에 슬로건과 연락처. */
export function SiteFooter() {
  return (
    <section data-plate="end" className="relative min-h-svh snap-start overflow-hidden">
      <footer className="print-fade absolute bottom-[calc(var(--text-omega)_*_0.8_+_4svh)] left-[5cqw] [--print-from:0.5] [--print-to:0.72] wide:bottom-[calc(var(--text-omega)_*_0.8_+_5svh)] wide:left-[2.5cqw]">
        <p className="text-[19px] font-semibold wide:text-2xl">{FOOTER.slogan}</p>
        <address className="mt-1.5 text-sm text-dim not-italic wide:text-base">
          <p>
            {FOOTER.contactLabel} :{' '}
            <a href={`mailto:${FOOTER.email}`} className={LINK}>
              {FOOTER.email}
            </a>
          </p>
          <p>
            {FOOTER.roomLabel} : {FOOTER.room}
          </p>
        </address>
        <ul className="mt-3 flex gap-4 text-sm wide:text-base">
          {FOOTER_LINKS.map((link) => (
            <li key={link.label}>
              <a href={link.href} className={LINK}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-dim">{FOOTER.copyright}</p>
      </footer>
      <p className="print-wipe absolute inset-x-0 bottom-[1svh] text-center font-latin text-omega leading-display font-extrabold tracking-omega text-ink [--print-from:0.58] [--print-to:0.8]">
        OMEGA
      </p>
    </section>
  );
}
