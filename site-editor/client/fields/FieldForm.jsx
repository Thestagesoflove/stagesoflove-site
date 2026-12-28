// Builds a settings form from a block's field declarations. This is why no
// section can be "left out": if a block declares a field, it has a control here.

import { useId, useState } from 'react';
import { getIn, blankValue } from '../store.js';
import { safeHref } from '../../shared/allowlist.js';
import { api, uploadToSignedUrl } from '../api.js';
import { youtubeId } from '../../static/lists.js';
import RichTextField from './RichTextField.jsx';
import { IconUp, IconDown, IconTrash, IconPlus, IconImage } from '../icons.jsx';

const humanize = (key) => {
  const spaced = key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

const PRIMITIVES = new Set(['text', 'richtext', 'link', 'choice', 'number', 'icon', 'image']);

// First readable text inside a value, used to title a collapsed list item.
function summarize(value) {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    for (const v of value) {
      const s = summarize(v);
      if (s) return s;
    }
    return '';
  }
  if (value && typeof value === 'object') {
    for (const v of Object.values(value)) {
      if (typeof v === 'string' && v && !v.startsWith('/') && !v.startsWith('http')) return v;
    }
    for (const v of Object.values(value)) {
      const s = summarize(v);
      if (s) return s;
    }
  }
  return '';
}

const plain = (html) => String(html).replace(/<[^>]*>/g, '').trim();

export default function FieldForm({ fields, data, onChange, ctx, basePath = '' }) {
  return (
    <div className="cwd-form">
      {Object.entries(fields).map(([key, field]) => {
        const path = basePath ? `${basePath}.${key}` : key;
        return (
          <Field key={path} field={field} label={field.label ?? humanize(key)} path={path} value={getIn(data, path)} onChange={onChange} ctx={ctx} />
        );
      })}
    </div>
  );
}

function Field(props) {
  switch (props.field.type) {
    case 'text':
      return <TextField {...props} />;
    case 'richtext':
      return <RichTextField field={props.field} label={props.label} value={props.value} onChange={(v) => props.onChange(props.path, v)} />;
    case 'image':
      return <ImageField {...props} />;
    case 'link':
      return <LinkField {...props} />;
    case 'choice':
      return <ChoiceField {...props} />;
    case 'number':
      return <NumberField {...props} />;
    case 'icon':
      return <IconField {...props} />;
    case 'youtube':
      return <VideoField {...props} />;
    case 'url':
      return <UrlField {...props} />;
    case 'list':
      return <ListField {...props} />;
    case 'group':
      return <GroupField {...props} />;
    default:
      return null;
  }
}

function TextField({ field, label, path, value, onChange }) {
  const id = useId();
  const text = value ?? '';
  const multi = field.multiline || (field.max ?? 0) > 90;
  const over = field.max && text.length > field.max;
  return (
    <div className="cwd-field-row">
      <label htmlFor={id}>{label}</label>
      {multi ? (
        <textarea
          id={id}
          className="cwd-input"
          rows={Math.min(7, Math.max(2, Math.ceil(text.length / 48)))}
          value={text}
          onChange={(e) => onChange(path, e.target.value)}
        />
      ) : (
        <input id={id} className="cwd-input" type="text" value={text} onChange={(e) => onChange(path, e.target.value)} />
      )}
      {field.max && (
        <span className={`cwd-count${over ? ' is-over' : ''}`}>
          {text.length} of {field.max}
        </span>
      )}
      {field.help && <p className="cwd-help">{field.help}</p>}
    </div>
  );
}

function ChoiceField({ field, label, path, value, onChange }) {
  const id = useId();
  return (
    <div className="cwd-field-row">
      <label htmlFor={id}>{label}</label>
      <select id={id} className="cwd-input" value={value ?? ''} onChange={(e) => onChange(path, e.target.value)}>
        {field.options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      {field.help && <p className="cwd-help">{field.help}</p>}
    </div>
  );
}

function NumberField({ field, label, path, value, onChange }) {
  const id = useId();
  return (
    <div className="cwd-field-row">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        className="cwd-input"
        type="number"
        inputMode="numeric"
        min={field.min}
        max={field.maxValue}
        value={value ?? 0}
        onChange={(e) => onChange(path, e.target.value === '' ? 0 : Number(e.target.value))}
      />
      {field.help && <p className="cwd-help">{field.help}</p>}
    </div>
  );
}

function IconField({ field, label, path, value, onChange, ctx }) {
  const icons = ctx.icons ?? {};
  return (
    <div className="cwd-field-row">
      <span className="cwd-label-text">{label}</span>
      <div className="cwd-icon-grid" role="radiogroup" aria-label={label}>
        {field.options.map((name) => (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={value === name}
            aria-label={name}
            title={name}
            className={value === name ? 'is-selected' : ''}
            onClick={() => onChange(path, name)}
          >
            {icons[name] ? <span className="cwd-icon-svg">{icons[name]}</span> : name}
          </button>
        ))}
      </div>
    </div>
  );
}

function ImageField({ label, path, value, onChange, ctx, field }) {
  const v = value ?? { src: '', alt: '' };
  return (
    <div className="cwd-field-row">
      <span className="cwd-label-text">{label}</span>
      <div className="cwd-image-field">
        <div className="cwd-thumb">{v.src ? <img src={v.src} alt="" /> : <IconImage />}</div>
        <div>
          <button type="button" className="cwd-btn" onClick={() => ctx.openImage({ path, value: v, decorative: field.decorative, onSave: (img) => onChange(path, img) })}>
            {v.src ? 'Change image' : 'Add image'}
          </button>
          <p className={`cwd-help${v.src && !v.alt ? ' is-warn' : ''}`}>
            {!v.src ? 'No picture yet.' : v.alt ? `Description: ${v.alt}` : field.decorative ? '' : 'Needs a short description.'}
          </p>
        </div>
      </div>
      {field.help && <p className="cwd-help">{field.help}</p>}
    </div>
  );
}

// Choose a PDF from the computer; its web address is filled in for you.
function PdfUpload({ onDone }) {
  const [state, setState] = useState({ busy: false, message: '' });
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type !== 'application/pdf') return setState({ busy: false, message: 'Please choose a PDF file.' });
    setState({ busy: true, message: 'Uploading...' });
    try {
      const res = await api.uploadUrl(file.type, file.size);
      if (!res.ok) throw new Error(res.json.error || 'The upload did not go through. Please try again.');
      await uploadToSignedUrl(res.json, file);
      onDone(res.json.publicUrl);
      setState({ busy: false, message: 'Uploaded ' + file.name });
    } catch (err) {
      setState({ busy: false, message: err.message });
    }
  };
  return (
    <div>
      <label className="cwd-btn cwd-upload">
        {state.busy ? 'Uploading...' : 'Upload a PDF'}
        <input type="file" accept="application/pdf" onChange={pick} disabled={state.busy} hidden />
      </label>
      {state.message && <p className="cwd-help">{state.message}</p>}
    </div>
  );
}

function UrlField({ field, label, path, value, onChange }) {
  const id = useId();
  const v = value ?? '';
  return (
    <div className="cwd-field-row">
      <label htmlFor={id}>{label}</label>
      <input id={id} className="cwd-input" type="text" value={v} placeholder="https://..." onChange={(e) => onChange(path, e.target.value)} />
      {v && !safeHref(v) && <p className="cwd-error-inline">Start with https://, or use a page like /books.</p>}
      <PdfUpload onDone={(href) => onChange(path, href)} />
    </div>
  );
}

function VideoField({ label, path, value, onChange }) {
  const id = useId();
  const v = value ?? '';
  return (
    <div className="cwd-field-row">
      <label htmlFor={id}>{label}</label>
      <input id={id} className="cwd-input" type="text" value={v} placeholder="Paste a YouTube link" onChange={(e) => onChange(path, e.target.value)} />
      {!youtubeId(v) && <p className={v ? 'cwd-error-inline' : 'cwd-help'}>{v ? 'That does not look like a YouTube link.' : 'The video appears once you paste its link.'}</p>}
    </div>
  );
}

function LinkField({ field, label, path, value, onChange }) {
  const v = value ?? { label: '', href: '' };
  const labelId = useId();
  const hrefId = useId();
  const bad = v.href && !safeHref(v.href);
  const over = field.labelMax && v.label.length > field.labelMax;
  return (
    <fieldset className="cwd-group">
      <legend>{label}</legend>
      <div className="cwd-field-row">
        <label htmlFor={labelId}>Button text</label>
        <input id={labelId} className="cwd-input" type="text" value={v.label} onChange={(e) => onChange(path, { ...v, label: e.target.value })} />
        {field.labelMax && (
          <span className={`cwd-count${over ? ' is-over' : ''}`}>
            {v.label.length} of {field.labelMax}
          </span>
        )}
      </div>
      <div className="cwd-field-row">
        <label htmlFor={hrefId}>Where it goes</label>
        <input
          id={hrefId}
          className="cwd-input"
          type="text"
          value={v.href}
          placeholder="https://... or /page"
          onChange={(e) => onChange(path, { ...v, href: e.target.value })}
        />
        {bad && <p className="cwd-error-inline">Start with https://, mailto:, or tel:, or use a page like /pricing.</p>}
        <PdfUpload onDone={(href) => onChange(path, { ...v, href })} />
      </div>
    </fieldset>
  );
}

function GroupField({ field, label, path, value, onChange, ctx }) {
  return (
    <fieldset className="cwd-group">
      <legend>{label}</legend>
      <FieldForm fields={field.fields} data={{ __: value }} basePath="__" onChange={(p, v) => onChange(p.replace(/^__\./, path + '.'), v)} ctx={ctx} />
    </fieldset>
  );
}

function ListField({ field, label, path, value, onChange, ctx }) {
  const list = Array.isArray(value) ? value : [];
  const [open, setOpen] = useState(() => new Set());
  const inline = PRIMITIVES.has(field.item.type);
  const canAdd = list.length < (field.max ?? 12);
  const canRemove = list.length > (field.min ?? 0);

  const set = (next) => onChange(path, next);
  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    set(next);
  };
  const add = () => {
    const starter = field.blank ? structuredClone(field.blank) : list.length ? structuredClone(list[list.length - 1]) : blankValue(field.item);
    set([...list, starter]);
    if (!inline) setOpen((o) => new Set(o).add(list.length));
  };
  const toggle = (i) =>
    setOpen((o) => {
      const n = new Set(o);
      n.has(i) ? n.delete(i) : n.add(i);
      return n;
    });

  return (
    <fieldset className="cwd-group cwd-list">
      <legend>
        {label}
        <span className="cwd-legend-count">
          {list.length}
          {field.max ? ` of ${field.max}` : ''}
        </span>
      </legend>

      {list.map((item, i) => {
        const itemPath = `${path}.${i}`;
        const title = plain(summarize(item)) || `Item ${i + 1}`;
        const expanded = inline || open.has(i);
        return (
          <div className="cwd-list-item" key={itemPath}>
            <div className="cwd-list-head">
              {inline ? (
                <span className="cwd-list-title">{i + 1}</span>
              ) : (
                <button type="button" className="cwd-list-toggle" aria-expanded={expanded} onClick={() => toggle(i)}>
                  <span className="cwd-chevron" aria-hidden="true">{expanded ? '▾' : '▸'}</span>
                  <span className="cwd-list-title">{title.length > 44 ? `${title.slice(0, 44)}...` : title}</span>
                </button>
              )}
              <span className="cwd-list-tools">
                <button type="button" aria-label={`Move item ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                  <IconUp />
                </button>
                <button type="button" aria-label={`Move item ${i + 1} down`} disabled={i === list.length - 1} onClick={() => move(i, 1)}>
                  <IconDown />
                </button>
                <button type="button" aria-label={`Remove item ${i + 1}`} disabled={!canRemove} onClick={() => set(list.filter((_, k) => k !== i))}>
                  <IconTrash />
                </button>
              </span>
            </div>
            {expanded && (
              <div className="cwd-list-body">
                {field.item.type === 'group' ? (
                  <FieldForm fields={field.item.fields} data={{ __: item }} basePath="__" onChange={(p, v) => onChange(p.replace(/^__/, itemPath), v)} ctx={ctx} />
                ) : (
                  <Field field={{ ...field.item, label: undefined }} label={`${label} ${i + 1}`} path={itemPath} value={item} onChange={onChange} ctx={ctx} />
                )}
              </div>
            )}
          </div>
        );
      })}

      <button type="button" className="cwd-btn cwd-add" disabled={!canAdd} onClick={add}>
        <IconPlus /> {canAdd ? `Add ${label.toLowerCase().replace(/\s*\(.*\)\s*$/, '')}`.replace(/s$/, '') : `Limit reached (${field.max})`}
      </button>
    </fieldset>
  );
}
