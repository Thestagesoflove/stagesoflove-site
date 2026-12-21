// Serves the editable pages (/, /couples, ...). See editor-content/page.js.
export default async function handler(req, res) {
  try {
    const { pageRoute } = await import('../editor-content/page.js');
    return await pageRoute(req, res);
  } catch (err) {
    console.error('page function failed:', err);
    res.statusCode = 500;
    res.end('Something went wrong. Please try again.');
  }
}
