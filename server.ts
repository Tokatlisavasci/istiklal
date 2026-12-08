import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  const app = express();
  app.use(express.json());

  app.post('/api/genie/session', async (_req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(403).json({
        error:
          'Genie 4 Canlı Dünya keşfi için ücretli bir Gemini API anahtarı (GEMINI_API_KEY) gereklidir.',
        code: 'API_KEY_MISSING',
      });
      return;
    }

    try {
      const serverAi = new GoogleGenAI({
        apiKey,
        apiVersion: 'v1beta',
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
        },
      });

      const interaction = await serverAi.interactions.create({
        model: 'models/genie-4',
        api_version: 'v1beta',
      });

      const tokenResp = await serverAi.interactions.authTokens.create(
        interaction.id,
        { api_version: 'v1beta' },
      );

      res.json({
        interactionId: interaction.id,
        authToken: tokenResp.auth_token,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      const isAuthOrQuota =
        /PERMISSION_DENIED|API_KEY_INVALID|RESOURCE_EXHAUSTED|403|400|429/i.test(
          message,
        );
      res.status(isAuthOrQuota ? 403 : 500).json({
        error: isAuthOrQuota
          ? 'Genie 4 oturumu başlatılamadı: Ücretli bir Gemini API anahtarı ve etkin kota gereklidir.'
          : `Genie 4 oturum hatası: ${message}`,
        code: isAuthOrQuota ? 'PAID_KEY_REQUIRED' : 'GENIE_SESSION_ERROR',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Istiklal 3D server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
