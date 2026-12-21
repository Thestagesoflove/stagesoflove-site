// Renders a page document as an ordered list of blocks.
// For visitors this adds no DOM of its own: each block renders exactly as the
// site always did. Only the editor's preview frame passes `wrap`, which adds an
// invisible wrapper (display: contents, so layout is unchanged) that lets a
// click or hover be traced back to its section.

export default function BlockRenderer({ page, components, registry, wrap = false }) {
  return page.blocks.map((block) => {
    const Component = components[block.type];
    if (!Component || !registry[block.type] || block.hidden) return null;

    return wrap ? (
      <div key={block.id} data-cwd-block={block.id} style={{ display: 'contents' }}>
        <Component data={block.data} />
      </div>
    ) : (
      <Component key={block.id} data={block.data} />
    );
  });
}
