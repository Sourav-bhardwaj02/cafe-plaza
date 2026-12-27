// Vercel Serverless Function entrypoint for FOOD PLAZA Express API
let appPromise = null;

async function getApp() {
  if (!appPromise) {
    appPromise = import('../server/dist/index.js').then((mod) => mod.app);
  }
  return appPromise;
}

module.exports = async function handler(req, res) {
  try {
    const app = await getApp();
    return app(req, res);
  } catch (err) {
    console.error('[Vercel API Error]', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'API initialization failed' }));
  }
};
