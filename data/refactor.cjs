const fs = require('fs');

let content = fs.readFileSync('server.ts', 'utf8');

// Add imports
content = content.replace(
  "import fs from 'fs';",
  `import fs from 'fs';\nimport * as admin from 'firebase-admin';\nimport morgan from 'morgan';\nimport winston from 'winston';`
);

// Add Firebase init and Logger right after imports
const initBlock = `
const firebaseConfig = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'firebase-applet-config.json'), 'utf8'));
if (!admin.apps.length) {
  admin.initializeApp({ projectId: firebaseConfig.projectId });
}

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console()
  ]
});
`;

content = content.replace(
  "async function startServer() {",
  `${initBlock}\nasync function startServer() {`
);

// Add morgan middleware
content = content.replace(
  "app.use(express.json());",
  `app.use(express.json());\n  app.use(morgan('combined', { stream: { write: (message) => logger.info(message.trim()) } }));`
);

// Replace simple auth middleware
const newAuthMiddleware = `
  app.use(async (req, res, next) => {
    const authHeader = req.headers.authorization;
    let uid = req.headers['x-user-uid'];

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split('Bearer ')[1];
      try {
        const decodedToken = await admin.auth().verifyIdToken(token);
        uid = decodedToken.uid;
      } catch (error: any) {
        logger.warn('JWT Verification Error', { error: error.message });
      }
    }
    
    (req as any).uid = uid;
    next();
  });
`;
content = content.replace(
  /\/\/ Simple auth middleware for sandbox\s+app\.use\(\(req, res, next\) => \{\s+\(req as any\)\.uid = req\.headers\['x-user-uid'\];\s+next\(\);\s+\}\);/,
  newAuthMiddleware
);

// Add global error handler before Vite middleware
const globalErrorHandler = `
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    logger.error('Unhandled Exception', {
      method: req.method,
      url: req.url,
      error: err.message,
      stack: err.stack,
    });
    res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
  });

  // Vite middleware for development
`;
content = content.replace("// Vite middleware for development", globalErrorHandler);

// Instead of rewriting all try/catches which may break TS, we can convert simple string responses to logger.error
// We will replace "catch (e: any) {" with "catch (e: any) {\n      logger.error('API Error', { error: e.message || e });\n      next(e);\n      return;\n"
// Actually, it's safer to just inject the logger in catches
content = content.replace(/catch \((e|error)(: any)?\) \{/g, `catch ($1$2) {\n      logger.error('API Exception', { route: req?.path, error: $1.message || $1, stack: $1.stack });`);

fs.writeFileSync('server.ts', content);
