// The ordered list of a page's sections: drag to reorder (up/down buttons for
// keyboard and touch), eye to hide, menu to duplicate or remove.

import { useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { IconEye, IconEyeOff, IconUp, IconDown, IconCopy, IconTrash, IconPlus, IconGrip, IconMore } from './icons.jsx';

function Row({ block, def, index, count, selected, hovered, dispatch, onRemove, onHover }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });
  const [menu, setMenu] = useState(false);
  const required = Boolean(def.required);
  const copies = def.maxCopies ?? 12;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`cwd-row${block.hidden ? ' is-hidden' : ''}${isDragging ? ' is-dragging' : ''}${hovered ? ' is-hovered' : ''}`}
      onMouseEnter={() => onHover(block.id)}
      onMouseLeave={() => onHover(null)}
    >
      <button type="button" className="cwd-grip" aria-label={`Drag ${def.label} to reorder`} {...attributes} {...listeners}>
        <IconGrip />
      </button>

      <button type="button" className="cwd-row-main" aria-current={selected ? 'true' : undefined} onClick={() => dispatch({ type: 'select', id: block.id })}>
        <span className="cwd-row-title">{def.label}</span>
        {block.hidden && <span className="cwd-row-tag">Hidden</span>}
      </button>

      <span className="cwd-row-tools">
        <button type="button" aria-label={`Move ${def.label} up`} disabled={index === 0} onClick={() => dispatch({ type: 'moveBlock', id: block.id, dir: -1 })}>
          <IconUp />
        </button>
        <button type="button" aria-label={`Move ${def.label} down`} disabled={index === count - 1} onClick={() => dispatch({ type: 'moveBlock', id: block.id, dir: 1 })}>
          <IconDown />
        </button>
        {!required && (
          <button
            type="button"
            aria-label={block.hidden ? `Show ${def.label}` : `Hide ${def.label}`}
            aria-pressed={block.hidden}
            onClick={() => dispatch({ type: 'toggleHidden', id: block.id })}
          >
            {block.hidden ? <IconEyeOff /> : <IconEye />}
          </button>
        )}
        {!required && (
          <span className="cwd-menu-wrap">
            <button type="button" aria-label={`More options for ${def.label}`} aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
              <IconMore />
            </button>
            {menu && (
              <div className="cwd-menu" role="menu" onMouseLeave={() => setMenu(false)}>
                <button
                  type="button"
                  role="menuitem"
                  disabled={def.maxCopies != null && copies <= 1}
                  onClick={() => {
                    setMenu(false);
                    dispatch({ type: 'duplicateBlock', id: block.id });
                  }}
                >
                  <IconCopy /> Duplicate
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="is-danger"
                  onClick={() => {
                    setMenu(false);
                    onRemove(block);
                  }}
                >
                  <IconTrash /> Remove
                </button>
              </div>
            )}
          </span>
        )}
      </span>
    </li>
  );
}

export default function SectionList({ blocks, registry, selectedId, hoveredId, dispatch, onAdd, onRemove, onHover }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const visible = blocks.filter((b) => registry[b.type]);

  return (
    <div className="cwd-sections">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={({ active, over }) => over && active.id !== over.id && dispatch({ type: 'reorder', id: active.id, overId: over.id })}
      >
        <SortableContext items={visible.map((b) => b.id)} strategy={verticalListSortingStrategy}>
          <ol className="cwd-rows">
            {visible.map((b, i) => (
              <Row
                key={b.id}
                block={b}
                def={registry[b.type]}
                index={i}
                count={visible.length}
                selected={selectedId === b.id}
                hovered={hoveredId === b.id}
                dispatch={dispatch}
                onRemove={onRemove}
                onHover={onHover}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>

      <button type="button" className="cwd-btn cwd-add-section" onClick={onAdd}>
        <IconPlus /> Add section
      </button>
    </div>
  );
}
