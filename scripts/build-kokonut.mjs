import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs/promises';
import postcss from 'postcss';
await build({entryPoints:['src/kokonut/integration.tsx'],bundle:true,minify:true,format:'iife',target:['es2022'],outfile:'dist/kokonut-save-status.js',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},legalComments:'eof'});
const css=spawnSync(process.execPath,['node_modules/@tailwindcss/cli/dist/index.mjs','-i','src/kokonut/styles.css','-o','/tmp/timevision-kokonut-tailwind.css','--minify'],{stdio:'inherit'});
if(css.status)process.exit(css.status);
const ast=postcss.parse(await fs.readFile('/tmp/timevision-kokonut-tailwind.css','utf8'));
ast.walkAtRules('layer',rule=>{if(rule.params==='utilities'){const scope=postcss.atRule({name:'scope',params:'([data-kokonut-save-status])'});scope.append(rule.nodes.map(node=>node.clone()));rule.removeAll();rule.append(scope);}});
await fs.writeFile('dist/kokonut-save-status.css',ast.toString()+'\n'+await fs.readFile('src/kokonut/timevision.css','utf8'));

await fs.mkdir("dist/licenses",{recursive:true});
await fs.copyFile("src/kokonut/vendor/LICENSE","dist/licenses/KokonutUI-LICENSE.txt");
await fs.copyFile("src/kokonut/PROVENANCE.json","dist/licenses/KokonutUI-PROVENANCE.json");
