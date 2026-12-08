'use client';

import {useId, useState, type ReactNode} from 'react';

/** A single navigation tree for every screen size, including the sign-out form. */
export function WorkspaceMenu({children}: {children: ReactNode}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <div className="workspace-menu" data-open={open} onKeyDown={event => {
      if (event.key === 'Escape' && open) {
        setOpen(false);
        event.currentTarget.querySelector('button')?.focus();
      }
    }}>
      <button type="button" className="secondary menu-toggle" aria-controls={id}
        aria-expanded={open} onClick={() => setOpen(value => !value)}>
        <span aria-hidden="true">{open ? '×' : '☰'}</span> Menu
      </button>
      <nav id={id} aria-label="Workspace" className="workspace-links" onClick={event => {
        if (event.target instanceof Element && event.target.closest('a')) setOpen(false);
      }}>
        {children}
      </nav>
    </div>
  );
}
