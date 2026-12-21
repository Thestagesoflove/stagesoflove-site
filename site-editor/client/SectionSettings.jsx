// One section's settings: only that section's fields, with a way back to the list.

import FieldForm from './fields/FieldForm.jsx';
import { IconBack } from './icons.jsx';

export default function SectionSettings({ block, def, dispatch, ctx }) {
  const fields = def.fields ?? {};
  const hasFields = Object.keys(fields).length > 0;

  return (
    <div className="cwd-settings">
      <div className="cwd-settings-head">
        <button type="button" className="cwd-icon-btn" aria-label="Back to all sections" onClick={() => dispatch({ type: 'select', id: null })}>
          <IconBack />
        </button>
        <h2>{def.label}</h2>
      </div>
      {def.description && <p className="cwd-help cwd-settings-desc">{def.description}</p>}
      {block.hidden && <p className="cwd-note">This section is hidden, so visitors do not see it.</p>}

      {hasFields ? (
        <FieldForm
          fields={fields}
          data={block.data}
          ctx={ctx}
          onChange={(path, value) => dispatch({ type: 'setValue', blockId: block.id, path, value })}
        />
      ) : (
        <p className="cwd-note">Nothing to edit in this section.</p>
      )}
    </div>
  );
}
