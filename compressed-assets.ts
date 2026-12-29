import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';
import type { Plugin } from 'vite';

const brotli = promisify(brotliCompress);
const encodeGzip = promisify(gzip);

export function compressedAssets(): Plugin {
  return {
    name: 'earth-compressed-assets',
    apply: 'build',
    enforce: 'post',
    async generateBundle(_, bundle) {
      for (const [name, file] of Object.entries(bundle)) {
        if (!/\.(?:js|css)$/.test(name)) continue;
        const source = Buffer.from(
          file.type === 'chunk' ? file.code : file.source,
        );
        if (source.length < 1024) continue;
        const [br, gz] = await Promise.all([
          brotli(source, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } }),
          encodeGzip(source, { level: 6 }),
        ]);
        for (const [extension, data] of [
          ['br', br],
          ['gz', gz],
        ] as const) {
          if (data.length < source.length) {
            this.emitFile({
              type: 'asset',
              fileName: `${name}.${extension}`,
              source: data,
            });
          }
        }
      }
    },
  };
}
