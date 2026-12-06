import type { ReactNode } from 'react';

export function PageHead({ n, kicker, title, children, aside }: { n: string; kicker: string; title: ReactNode; children?: ReactNode; aside?: ReactNode }) {
  return (
    <header className="page-head">
      <div className="page-head__meta mono">
        <span><span className="ch-n">{n}</span> · {kicker}</span>
        {aside && <span className="dim">{aside}</span>}
      </div>
      <h1><span className="rv-line"><span className="rv is-in">{title}</span></span></h1>
      {children && <div className="page-head__lead">{children}</div>}
    </header>
  );
}
