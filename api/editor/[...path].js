// All editor API routes (login, session, draft, publish, versions, restore, upload-url).
export default async function handler(req, res) {
  try {
    const { editorRoute } = await import('../../editor-content/server.js');
    return await editorRoute(req, res);
  } catch (err) {
    console.error('editor failed to load:', err);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'The editor is not available right now.' }));
  }
}
