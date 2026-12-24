import {readFileSync,copyFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const folder=fileURLToPath(new URL('../revision/',import.meta.url));
export function applyArt(root){
 const cards=Object.values(JSON.parse(readFileSync(join(root,'static/assets/deck_data.json')))).flat();
 if(cards.length!==66||new Set(cards.map(c=>c.id)).size!==66)throw Error('Revision requires the frozen 66 cards');
 for(const id of [...cards.map(c=>c.id),'Scenario','Interference','Fault']){
  const name=id+'.webp',file=join(folder,name);
  const target=join(root,'static/assets',id.startsWith('AF-')?'fronts/'+name:'backs/'+name.toLowerCase());
  if(!existsSync(target)||readFileSync(file).toString('ascii',8,12)!=='WEBP')throw Error('Missing revised card '+name);
  copyFileSync(file,target);
 }
}
