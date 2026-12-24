import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
const path=(p)=>fileURLToPath(new URL(p,import.meta.url));
await build({entryPoints:[path('./show-runtime.mjs')],bundle:true,minify:true,format:'iife',legalComments:'inline',outfile:path('../shared-ui/chamber/show.js')});
