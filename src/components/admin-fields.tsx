'use client';
import { useState, useEffect, useId, useRef, useTransition, type FormEvent, type ReactNode } from 'react';
import { options, adminAction } from '@/app/admin/actions';
import { pageSize, roleNames, type PickKind, type SelectOption, type AdminState } from '@/lib/admin/types';

export function AdminForm({
  membership,
  operation,
  children,
  label,
  confirmation,
  hint,
  onResult,
  secondary = false,
}: {
  membership: string;
  operation: string;
  children: ReactNode;
  label: string;
  confirmation?: string;
  hint?: string;
  onResult?: (s: AdminState) => void;
  secondary?: boolean;
}) {
  const [error, setError] = useState('');
  const [pending, start] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const heading = useId();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (confirmation && !dialog.current?.open) {
      dialog.current?.showModal();
      return;
    }
    const input = new FormData(event.currentTarget);
    if (confirmation && input.get('confirmed') !== 'on') return;
    dialog.current?.close();
    setError('');
    start(async () => {
      const state = await adminAction(input);
      if (state.error) setError(state.error);
      else onResult?.(state);
    });
  }
  return (
    <form method="post" className="admin-form" onSubmit={submit}>
      <input type="hidden" name="membership" value={membership} />
      <input type="hidden" name="operation" value={operation} />
      <fieldset disabled={pending}>
        {children}
        {confirmation && (
          <label className="check">
            <input type="checkbox" name="confirmed" required />
            {confirmation}
          </label>
        )}
        <button type="submit" ref={button} className={secondary ? 'secondary' : undefined}>
          {pending ? 'Working…' : label}
        </button>
        {confirmation && (
          <dialog ref={dialog} aria-labelledby={heading} onClose={() => button.current?.focus()}>
            <h2 id={heading}>{label}?</h2>
            <p>{hint ?? confirmation}</p>
            <div className="actions">
              <button type="button" className="secondary" autoFocus onClick={() => dialog.current?.close()}>
                Cancel
              </button>
              <button type="submit">{label}</button>
            </div>
          </dialog>
        )}
      </fieldset>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

export function Picker({
  membership,
  type,
  label,
  name,
  school,
  onChange,
  optional = false,
  omit,
  local,
}: {
  membership: string;
  type: PickKind;
  label: string;
  name: string;
  school?: string;
  onChange?: (id: string) => void;
  optional?: boolean;
  omit?: string;
  local?: SelectOption[];
}) {
  const [term, setTerm] = useState('');
  const [offset, setOffset] = useState(0);
  const [value, setValue] = useState('');
  const [loaded, setLoaded] = useState<{ request: string; list: SelectOption[]; failed?: boolean }>();
  const request = JSON.stringify([membership, type, school, term, offset]);
  const loading = !local && loaded?.request !== request;
  useEffect(() => {
    if (local) return;
    let enabled = true;
    const timer = setTimeout(
      () => {
        options(membership, { type, q: term, school, offset })
          .then((list) => {
            if (enabled) setLoaded({ request, list });
          })
          .catch(() => {
            if (enabled) setLoaded({ request, list: [], failed: true });
          });
      },
      term ? 280 : 0,
    );
    return () => {
      enabled = false;
      clearTimeout(timer);
    };
  }, [membership, type, term, school, offset, request, local]);
  const items = local
    ? local.filter((o) => o.label.toLowerCase().includes(term.toLowerCase()))
    : loading
      ? []
      : (loaded?.list ?? []);
  const visible = items.slice(0, pageSize).filter((o) => o.id !== omit);
  function choose(id: string) {
    setValue(id);
    onChange?.(id);
  }
  function page(n: number) {
    setOffset(n);
    choose('');
  }
  const selected = visible.find((o) => o.id === value);
  return (
    <div className="picker">
      <label>
        {label}
        <select name={name} required={!optional} value={value} onChange={(e) => choose(e.target.value)}>
          <option value="">
            {loading
              ? 'Loading…'
              : optional
                ? name === 'guardian'
                  ? 'No guardian selected'
                  : 'All'
                : 'Choose ' + label.toLowerCase()}
          </option>
          {visible.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      {selected && selected.label.length > 32 && <small>{selected.label}</small>}
      <details open={term.length > 0 || offset > 0 || undefined}>
        <summary>Find {label.toLowerCase()}</summary>
        <input
          type="search"
          aria-label={'Search ' + label.toLowerCase()}
          maxLength={150}
          placeholder="Type to filter"
          value={term}
          onChange={(e) => {
            setTerm(e.target.value);
            page(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.preventDefault();
          }}
        />
      </details>
      {!local && !loading && loaded?.failed ? (
        <small role="alert">Could not load options. Refresh your workspace.</small>
      ) : (
        !loading && !visible.length && <small role="status">No matching options.</small>
      )}
      {(offset > 0 || items.length > pageSize) && (
        <div className="actions">
          {offset > 0 && (
            <button type="button" className="secondary" onClick={() => page(offset - pageSize)}>
              Previous options
            </button>
          )}
          {items.length > pageSize && (
            <button type="button" className="secondary" onClick={() => page(offset + pageSize)}>
              More options
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function Grade({ value, optional = false }: { value?: number | null; optional?: boolean }) {
  return (
    <label>
      Grade
      <select name="grade" required={!optional} defaultValue={value ?? ''}>
        <option value="">{optional ? 'All grades' : 'Choose grade'}</option>
        {[1, 2, 3, 4, 5].map((n) => (
          <option key={n} value={n}>
            Grade {n}
          </option>
        ))}
      </select>
    </label>
  );
}

export function AssignmentFields({
  membership,
  district,
  allowStudent = false,
  adding = false,
}: {
  membership: string;
  district: boolean;
  allowStudent?: boolean;
  adding?: boolean;
}) {
  const [role, setRole] = useState('');
  const [school, setSchool] = useState('');
  const permitted = [
    'teacher',
    'parent',
    ...(allowStudent ? ['student'] : []),
    ...(district ? ['school_admin'] : []),
  ];
  return (
    <>
      <Picker
        type="member"
        label="Role"
        name="role"
        membership={membership}
        onChange={setRole}
        local={permitted.map((id) => ({ id, label: roleNames[id] }))}
      />
      <Picker type="school" label="School" name="school" membership={membership} onChange={setSchool} />
      {school && (role === 'teacher' || role === 'student') && (
        <Picker
          key={school + role}
          type="class"
          label="Classroom"
          name="organization"
          membership={membership}
          school={school}
        />
      )}
      {!adding &&
        (role === 'student' ? (
          <>
            <label>
              Student username
              <input
                name="email"
                autoCapitalize="none"
                required
                pattern="[a-z0-9][a-z0-9_\-]{2,39}"
                maxLength={40}
              />
              <small>
                Use a test alias starting with a letter or digit. The code goes to your staging mailbox.
              </small>
            </label>
            <Grade />
            <label>
              Academic term
              <input name="term" required maxLength={80} placeholder="2026–2027" />
            </label>
            {school && (
              <Picker
                key={'guardian' + school}
                type="parent"
                label="Verified guardian (optional)"
                name="guardian"
                membership={membership}
                school={school}
                optional
              />
            )}
            <p className="fine">
              Only Grade 1 has activities. Select a guardian only after independent school verification.
            </p>
          </>
        ) : (
          <Email />
        ))}
    </>
  );
}
export function Email() {
  return (
    <label>
      Login email
      <input type="email" name="email" autoComplete="off" required maxLength={254} />
    </label>
  );
}
export function GuardianFields({ membership }: { membership: string }) {
  const [school, setSchool] = useState('');
  return (
    <div className="field-grid">
      <Picker type="school" label="School" name="school" membership={membership} onChange={setSchool} />
      {school && (
        <>
          <Picker
            key={'parent' + school}
            type="parent"
            label="Guardian"
            name="guardian"
            membership={membership}
            school={school}
          />
          <Picker
            key={'student' + school}
            type="student"
            label="Student"
            name="student"
            membership={membership}
            school={school}
          />
        </>
      )}
    </div>
  );
}
