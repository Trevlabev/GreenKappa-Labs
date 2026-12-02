// Workspace routes form a single source of truth; panel IDs retain backward compatibility.
export const WORKSPACES=Object.freeze({
 library:{name:"Projects",panels:["project","shared"],initial:"project",description:"Create, recover and organize artwork.",tools:[]},
 studio:{name:"Illustration",panels:["layers","geometry","brush","linework","trace"],initial:"layers",description:"Draw, construct and refine editable artwork.",tools:["select-mode","draw-mode","brush-mode","erase-mode","raster-paint-mode","raster-erase-mode","sculpt-mode","move-mode","nodes-mode","pan-mode","add-shape"]},
 color:{name:"Color",panels:["color"],initial:"color",description:"Develop palettes and chromatic relationships.",tools:["select-mode","pan-mode"]},
 materials:{name:"Materials",panels:["styles","assets"],initial:"styles",description:"Explore surface treatments and reusable assets.",tools:["select-mode","pan-mode"]},
 ai:{name:"Director",panels:["ai"],initial:"ai",description:"Create, revise and review proposals.",tools:["select-mode","pan-mode"]},
 body:{name:"Body Studio",panels:["body3d","placement"],initial:"body3d",description:"Compose artwork on anatomy or a private photo.",tools:[]},
 production:{name:"Production",panels:["preflight","print","export"],initial:"preflight",description:"Inspect, size, print and export artwork.",tools:["select-mode","pan-mode"]}
});
export function routeFor(panel){return Object.keys(WORKSPACES).find(key=>WORKSPACES[key].panels.includes(panel))||null;}
export function stageFor(panel){return ["project","shared","assets","placement","body3d"].includes(panel)?panel:"artwork";}
export function initialTabs(){return Object.fromEntries(Object.entries(WORKSPACES).map(([key,w])=>[key,w.initial]));}
export function restoreTabs(saved){const result=initialTabs();for(const [key,w] of Object.entries(WORKSPACES)){if(w.panels.includes(saved?.[key]))result[key]=saved[key];}return result;}
