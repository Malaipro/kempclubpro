import { Writable } from 'node:stream';
import { renderToPipeableStream } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { HelmetProvider } from 'react-helmet-async';
import { AuthProvider } from '@/hooks/useAuth';
import { AppProviders, AppRoutes } from './App';

/** Рендерит только публичную главную; эффекты и сетевые запросы браузера здесь не выполняются. */
export function render(url = '/'): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    const errors: unknown[] = [];
    const output = new Writable({
      write(chunk, _encoding, callback) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        callback();
      },
    });
    output.on('finish', () => {
      if (errors.length) reject(new AggregateError(errors, 'Home prerender failed'));
      else resolve(Buffer.concat(chunks).toString('utf8').replaceAll('\0', ''));
    });

    const { pipe } = renderToPipeableStream(
      <HelmetProvider>
        <AuthProvider>
          <AppProviders>
            <StaticRouter location={url}>
              <AppRoutes />
            </StaticRouter>
          </AppProviders>
        </AuthProvider>
      </HelmetProvider>,
      {
        onAllReady() {
          pipe(output);
        },
        onShellError(error) {
          reject(error);
        },
        onError(error) {
          errors.push(error);
        },
      },
    );
  });
}
