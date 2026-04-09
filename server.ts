import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // Proxy endpoint to handle the webhook request server-side (bypasses CORS)
  app.post("/api/analyze-resume", async (req, res) => {
    try {
      const { resumeText } = req.body;
      
      const response = await fetch('https://n8n-supabase-758450820659.asia-south1.run.app/webhook/4114fd96-e290-4c10-8834-dc4c0571da54', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ resumeText }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        return res.status(response.status).json({ error: errorText || 'Webhook error' });
      }

      const data = await response.json();
      res.json(data);
    } catch (error: any) {
      console.error('Proxy error:', error);
      res.status(500).json({ error: error.message || 'Internal server error' });
    }
  });

  // Proxy endpoint for interview webhook
  app.post("/api/start-interview", async (req, res) => {
    try {
      const { title, description } = req.body;
      
      const response = await fetch('https://n8n-supabase-758450820659.asia-south1.run.app/webhook/341a445f-6dd1-44c6-af2b-dbd921698d74', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title, description }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        return res.status(response.status).json({ error: errorText || 'Webhook error' });
      }

      const data = await response.json();
      res.json(data);
    } catch (error: any) {
      console.error('Interview Proxy error:', error);
      res.status(500).json({ error: error.message || 'Internal server error' });
    }
  });

  // Proxy endpoint for interview evaluation webhook
  app.post("/api/evaluate-interview", async (req, res) => {
    try {
      const { answers } = req.body;
      
      const response = await fetch('https://n8n-supabase-758450820659.asia-south1.run.app/webhook/759895f1-04af-4fd6-a30a-aca7cce5b6ab', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ answers }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        return res.status(response.status).json({ error: errorText || 'Webhook error' });
      }

      const data = await response.json();
      res.json(data);
    } catch (error: any) {
      console.error('Evaluation Proxy error:', error);
      res.status(500).json({ error: error.message || 'Internal server error' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
