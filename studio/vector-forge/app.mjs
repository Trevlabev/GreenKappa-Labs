import {installReferenceDesk} from "./reference-desk.mjs";
import {localReimaginationPlan,validateReimaginationScene,localReimaginationMaterial,localContourCandidates,localNamedContourCount} from "./semantic-reimagination.mjs";
import {brushTipMask,privateBrushAsset,readPrivateTipPack,makePrivateTipPack,PRIVATE_TIP_LIMIT} from "./brush-tip-author.mjs";
import {splitRasterSelectionPixels} from "./raster-paint.mjs";
import {captureEditingHistory,restoreEditingHistory,rememberSelection,recoverSelection} from "./editing-history.mjs";
import {composeFlash} from "./creative-composer.mjs";
import {authoredStructuralBranches} from "./procedural-assembly.mjs";
import {localGeometryProductionPlan,validateGeometryProductionPlan,GEOMETRY_PLAN_LIMITS} from "./geometry-production-plan.mjs";
import {ornamentDesign} from "./ornament-design.mjs";
import {createProjectArchive,readProjectArchive,PROJECT_ARCHIVE_LIMIT} from "./project-archive.mjs";
import {importProjectAttachments} from "./motion-project-store.mjs";
import {motionProjectIdentity,readProjectMotion} from "./motion-project-store.mjs";
import {installSkinReference} from "./skin-reference-ui.mjs";
import {installPigmentInventory} from "./pigment-ui.mjs";
import {artworkInkRegionMap,inkMapPalette,artworkPigmentCoverage,recolorTattooReferencePixels,artworkInkPlan} from "./pigment-inventory.mjs";
import {planSemanticColor,applySemanticColorPlan,planSemanticMove,applySemanticMovePlan,readSemanticGradient,planSemanticTransform,applySemanticTransformPlan} from "./semantic-edit.mjs";
import {installProceduralGeometry} from "./procedural-geometry-ui.mjs";
import {createDiagnosticCore} from "./diagnostic-core.mjs";
import {prepareReview as prepareContextReview} from "./semantic-context-review.mjs";
import {beginMotionHandoff} from "./motion-handoff.mjs";
import {FORM_DETAILS,planContourEngraving} from "./contour-material.mjs";
import {createSurfaceRenderer,CONTOUR_LIMIT} from "./surface-render.mjs";
import {generateProceduralSurface,PROCEDURAL_SURFACES} from "./procedural-surface.mjs";
import {RASTER_EDGE,MAX_RASTER_LAYERS,HYBRID_SOURCE_LIMIT,localSourceWithinBudget,pngDimensions,rasterSize,printRasterSize,checkRasterCapacity,DOCUMENT_RASTER_PIXELS,createRasterStrokePlanner,rasterStampMask,drawRasterStamp,createSparseRasterStroke,fillRasterPixels,mirroredRasterDabs,buildRasterSelection,selectMatchingRasterColor,rasterTileGrid,rasterTileRegistration,RASTER_TILE_EDGE,hasEmbeddedRaster,centerlineFrame,SELECTION_REFINE_MAX_RADIUS,adjustRasterTone,toneCurveTable,filterRasterPigment,blendRasterAdjustment,combineLayerAlpha,nativeAlphaBounds,registeredAlphaBounds} from "./raster-paint.mjs";
import {ASSET_FIELDS,BRUSH_SETTING_KEYS,DEFAULT_SETTINGS,MAX_DOCUMENT_BYTES,makeDocument,readDocument,normalizeSettings,normalizeEditingLocks,readLocalDocument,readLocalEditing,writeLocalDocument,mergeSettingChanges} from "./document-model.mjs";
import {identityWarp,WARP_EDGES,moveWarpPoint,relaxWarp,reorderTattoo} from "./surface-warp.mjs";
import {WORKSPACES,routeFor,stageFor,initialTabs,restoreTabs} from "./workspace-routes.mjs";
import {orderedLayerHits,reconcileSecondaryLayers,localReference,planLayerCopy,remapLocalReference,externalLayerReferences,isDrawingLayerId,layerRowGesture,wholeLayerMoveIndex,layerEditingMode,IDENTITY,multiply,inverse,apply,bounds,corners,transformInParent,gestureMatrix,transformFeedback,transformHandleRadius,svgMatrix,intersects,objectAreaContains,combineObjectSelection,toolbarTransformMatrix,precisionTransformMatrix,normalizeViewAngle,viewPair,rotatedViewBounds,fitViewportSize,viewGesture,flipMatrix,TOUCH_TAP_TRAVEL,TOUCH_HOLD_MS,TOUCH_REPEAT_MS,touchHistoryHoldAction,touchGestureAction,transformedBounds,preflightCreativeTargets,measureSemanticSources,analyzeSemanticNeighborhood,analyzeSemanticCandidate,measureSemanticFillEvidence,proposeSemanticGroups} from "./transform-tools.mjs";
import {createCompositionHistory,createCompositionStore,toMillimeters,fromMillimeters} from "./composition-state.mjs";
import {sculptSpec,sculptOutline,readSculpt,familyLink,familyColors,COLOR_ROLES} from "./sculpt.mjs";
import {previewHeadTurn,previewElbow,previewKnee,parseAnatomyUV,uvDecal,drawUVGuide,REGION_NAMES,anatomyLandmarks,anatomyRegions,regionMesh,uvContains,regionAnchor,pickAnatomyUV,drawNativeDecals,validateNativeLayout,drawSurfaceDecals,validateSurfaceLayout,rebindSurfaceArtworkSources,surfaceTopology,surfaceAnchor,INCH_CM,inchesToModel,modelToInches,decalDimensions,resizeSurfaceDecal,surfaceDecalAt,surfaceScreenPoint,anatomicalFocus,focusCameraAnchor,normalizeTattooRotation,rotationFromDrag,tattooChart,chartToSurface,surfaceToChart,diagnoseWrap,extendedTattooChart} from "./anatomy-uv.mjs";
import {PACKS,validateCorePack,adaptCoreSample,parseBodyOBJ,decodeMap,downsample64} from "./asset-core-runtime.mjs";
import {LIMITS,documentBudget,budgetMessage,composeBrief,planGraphicCard,planCardWording,CARD_WORDING_SLOTS,readStructuredLayout,printResolution,darkThickness} from "./quality.mjs";
import {chromaCurve,harmony,extractPalette,paletteMap,paletteText} from "./color-lab.mjs";
import {BODY_PARTS,createBodyViewer,drawPlacementAtlas,placementBounds,validateLayout,bodyAppearanceProfile,bodyAppearanceOptions} from "./body-studio.mjs";
import {combineMasks,offsetMask,maskRGBA,taperedContour} from "./geometry-study.mjs";
import {precisionOperand,precisionGeometry,shapePath} from "./precision-geometry.mjs";
import {readPlanarGuides,planarArtboardPath,ellipticalArtboardPath,completionPixelDelta} from "./planar-completion.mjs";
import {revisionRect,compositeRevision,verifyProtectedPixels} from "./image-revision-region.mjs";
import {OBJECT_KINDS,ART_ROLES,validateComponentScope,assertComponentOperations,LOGICAL_GROUP_ATTR,decodeLogicalGroups,encodeLogicalGroups,reconcileLogicalGroups,changeLogicalGroup,reparentLogicalGroup,wrapLogicalGroup,logicalGroupRows,logicalDescendantMembers,logicalReferenceIndex,applyReviewedLogicalGroups,reviseCardMembership} from "./artistic-scene.mjs";
import {planSceneMaterial} from "./scene-material.mjs";
import {physicalSize,printTiles,pixelMetrics,referencePixels,darkStencilPixels,losslessStencilPage,makePrintPDF,gapMetrics,colorMask,pngWithPhysicalResolution} from "./production.mjs";
import {createBrushSession,createSmoothInkSession,smoothInkCompatible,smoothInkPath,recognizeHeldInkShape,brushSettings,brushPreset,TATTOO_BRUSH_PRESETS,normalizePersonalBrushes,mergePersonalBrushLibrary} from "./brush.mjs";
import {ASSET_LIMIT,validateAssetPack,surfaceRelief,surfaceLighting} from "./asset-core.mjs";
import {FINISH_PRESETS,finishPreset,validateFinish,creativeDirection,materialGeometry,materialRegion,materialBevel,vinylCorner,isOptical,opticalProfile,approvedPlanPrompt,compositionAlternatives,CONSTRUCTION_STAGES,constructionProgress} from "./finish-presets.mjs";
import {deformSegments,flowStitches,textileField,edgeStitches,colorRamp,roundPolygon,pixelStudy,alphaStudy,conceptualPixelStudy} from "./advanced.mjs";
import {traceRaster} from "./trace-core.mjs";
import {refineNativeTrace,measureTrace} from "./hybrid-trace.mjs";
import {normalizeSemanticRegions,partitionSemanticRegions,groupSemanticTrace,polygonMask,connectedSelection,discoverConnectedRegions,paintMask,offsetBinaryMask,decodeMaskPixels,maskPNGDimensions,normalizeComponentProfile} from "./semantic-trace.mjs";
import {extractionSize,extractComponentRGBA,componentFrame,serializeSegmentationPlan,parseSegmentationPlan} from "./component-reconstruction.mjs";
import {compositeGeometryKey,effectiveProfiles,canRebuildSelected,tracePathRecords,referenceGroups,boundaryBand,compareSeam,nearestSharedPaint,validateCompositeBudget} from "./composite-reconstruction.mjs";
import {applyCompositeFinish,replaceRegisteredGroup,assertReplaceableGroup} from "./reconstruction-finish.mjs";
import {extractLinework,lineWeightProfile,variableOutline} from "./linework.mjs";
import {createMotionZip,motionRange,motionLayerPath} from "./motion-export.mjs";
import {psdExportSize,PSD_MAX_LAYERS,comparePSDComposite} from "./psd.mjs";
import {LAYER_FOLDERS_ATTR,decodeLayerFolders,readLayerFolders,writeLayerFolders,validateLayerFolders,remapLayerFolders,removeFolderMember,insertFolderSibling,folderForLayer,folderPathForLayer,createLayerFolder,dissolveLayerFolder,FOLDER_DISPLAY_ATTR,validFolderDisplay,layerOwnHidden,setFolderHidden,setLayerOwnVisibility} from "./layer-folders.mjs";
import {CLIP_BASE,eligibleClipBase,validateLayerClips,normalizeRenderedClips,renderLayerClips,refreshRenderedClips,originalLayerMask} from "./layer-clip.mjs";
import {createSparseSmudgeStroke,createSparseCloneStroke,SMUDGE_MAX_RADIUS} from "./raster-smudge.mjs";
import {LAYER_BLEND_MODES,readLayerBlendStyle,writeLayerBlend,canvasBlend} from "./layer-blend.mjs";
import {renderTiledPaintSeams,normalizeTiledPaintSeams,renderedRasterMaskContent} from "./tiled-presentation.mjs";
import {layerAtoms,isolatePSDLayer,isolateArtworkAtoms,cropPSDLayer,componentRange,componentExportSize,repeatedCompositeCount,writeVerifiedPSD,PSD_COMPONENT_LIMIT,PSD_STACK_PIXEL_BUDGET,PSD_PRINT_STACK_PIXEL_BUDGET,nativePSDSize,inspectPSDHeader,planPSDImport,loadPSDLibrary,PSD_IMPORT_MAX_BYTES} from "./psd-export.mjs";
import {strokeOutline,parseViewBox,exportSize,validPaint,validPaintOrder,materialSettings,moveTransform,editablePath,formatEditablePath,SURFACE_RECIPES,surfaceSettings,surfacePaint,relightSurfaceEffects,surfaceRig,snapshotSurfaceMaps,COMPONENT_OPTICS,FABRICATION_FAMILIES,fabricationSettings,fabricationGeometry,componentTextileSettings,materialRecipe,parseMaterialRecipe,materialRecipeLibrary,upsertMaterialRecipe,builtinMaterialRecipes,MATERIAL_RECIPE_BYTES} from "./core.mjs";
import {normalizePathData,isValidPathData} from "./svg-path.mjs";
let phoneShellReady=false,componentMapSnapshot=null,pixelProtectionProject=null,pixelProtectedIds=new Set();
let activeCoreSurface=null,coreRuntimeAssets=[],coreContour=null,corePressure=null,coreItems=[],coreKey="",coreBusy=false,referenceMesh=null,referenceViewer=null;
(function studio(){
 const $=id=>document.getElementById(id), NS="http://www.w3.org/2000/svg", XMLNS="http://www.w3.org/2000/xmlns/", MAX=3000000;
 const tags=new Set("svg g defs title desc path rect circle ellipse line polyline polygon linearGradient radialGradient stop clipPath mask pattern image".split(" "));
 const shapes="path,rect,circle,ellipse,line,polyline,polygon";
 const attrs=new Set("id version viewBox width height x y x1 x2 y1 y2 cx cy r rx ry fx fy fr d points transform fill fill-opacity fill-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset stroke-opacity paint-order opacity display visibility clip-path clip-rule clipPathUnits mask maskUnits maskContentUnits gradientUnits gradientTransform spreadMethod offset stop-color stop-opacity patternUnits patternContentUnits patternTransform preserveAspectRatio vector-effect shape-rendering color href style data-vf-label data-vf-owner data-vf-sculpt data-vf-family data-vf-role data-vf-raster data-vf-raster-quality data-vf-raster-grid data-vf-tile data-vf-alpha-lock data-vf-clip-base data-vf-object-kind data-vf-art-role data-vf-logical-groups data-vf-layer-folders data-vf-folder-display data-vf-brush".split(" "));
 // Non-rendering metadata from SVG authoring tools and model proposals is safe to discard.
 // Match only unnamespaced, explicitly listed attributes; never relax the rendering allowlist.
 const discardMetadata=new Set(["role","aria-label","aria-labelledby","aria-describedby","aria-hidden","aria-description","aria-roledescription","aria-details","aria-live","aria-atomic","aria-busy"]);
 const paintAttrs=new Set(["fill","stroke","color","stop-color"]);
 const serializer=new XMLSerializer();
 const blank='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 540"><title>Inklith study</title></svg>';
 const sample=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 540"><title>Three-signal geometry study</title><defs><linearGradient id="vf-body-ramp" x1="0%" y1="0%" x2="90%" y2="100%"><stop stop-color="#80e8de"/><stop offset=".35" stop-color="#14afbf"/><stop offset="1" stop-color="#26254f"/></linearGradient><radialGradient id="vf-red-ramp" cx="35%" cy="70%" r="90%"><stop stop-color="#ffb64e"/><stop offset=".45" stop-color="#f63934"/><stop offset="1" stop-color="#7e1644"/></radialGradient></defs><g transform="rotate(-10 200 270)"><path id="vf-body" data-vf-label="Housing silhouette" d="M110 61 Q190 30 276 82 L319 145 L302 223 L327 304 L292 387 Q310 462 212 508 L102 471 Q54 430 73 351 L53 282 L80 217 Q46 133 110 61Z" fill="url(#vf-body-ramp)" stroke="#12131b" stroke-width="13" stroke-linejoin="round"/><path id="vf-side" data-vf-label="Indigo side plane" d="M276 82 L319 145 L302 223 L327 304 L292 387 Q310 462 212 508 L215 462 Q270 415 247 370 L284 304 L254 220 L278 145Z" fill="#292454" stroke="#12131b" stroke-width="5"/><path id="vf-red-socket" data-vf-label="Red socket" d="M84 154 Q81 79 191 87 Q285 93 282 161 Q275 234 181 229 Q86 221 84 154Z" fill="#15131b"/><path id="vf-red-eye" data-vf-label="Red eye white" d="M99 150 Q159 178 267 132 Q278 203 196 216 Q111 219 99 150Z" fill="#f3d6b2" stroke="#14131a" stroke-width="6"/><ellipse id="vf-red-iris" data-vf-label="Red iris" cx="204" cy="172" rx="44" ry="37" fill="url(#vf-red-ramp)" stroke="#14131a" stroke-width="5"/><ellipse id="vf-red-pupil" cx="213" cy="167" rx="21" ry="27" fill="#14131a"/><ellipse id="vf-red-glint" cx="201" cy="153" rx="8" ry="11" fill="#fff2d0"/><path id="vf-red-lid" data-vf-label="Angry eyelid" d="M92 147 Q113 99 156 133 Q188 156 270 121 Q248 158 197 173 Q146 190 92 147Z" fill="#e63237" stroke="#14131a" stroke-width="6"/><path id="vf-red-visor" data-vf-label="Red visor" d="M76 142 Q67 69 176 69 Q259 59 290 126 Q208 90 149 111 Q105 117 76 142Z" fill="url(#vf-body-ramp)" stroke="#14131a" stroke-width="8"/><path id="vf-yellow-socket" d="M96 271 Q92 211 189 209 Q284 213 286 279 Q286 346 182 347 Q92 344 96 271Z" fill="#14131a"/><path id="vf-yellow-eye" data-vf-label="Yellow eye white" d="M111 266 Q165 253 273 253 Q287 330 189 333 Q117 329 111 266Z" fill="#f8dda7" stroke="#14131a" stroke-width="6"/><ellipse id="vf-yellow-iris" data-vf-label="Yellow iris" cx="207" cy="292" rx="42" ry="37" fill="#ffbf1d" stroke="#14131a" stroke-width="5"/><ellipse id="vf-yellow-pupil" cx="218" cy="285" rx="20" ry="27" fill="#14131a"/><ellipse id="vf-yellow-glint" cx="207" cy="269" rx="7" ry="10" fill="#fff3cc"/><path id="vf-yellow-lid" data-vf-label="Skeptical eyelid" d="M105 261 Q148 224 187 247 Q217 253 273 237 L274 261 Q200 278 105 261Z" fill="#e4a41b" stroke="#14131a" stroke-width="6"/><path id="vf-yellow-visor" data-vf-label="Yellow visor" d="M87 255 Q75 199 166 192 Q246 187 291 241 Q228 218 185 221 Q126 225 87 255Z" fill="url(#vf-body-ramp)" stroke="#14131a" stroke-width="8"/><path id="vf-green-socket" d="M92 385 Q91 329 184 326 Q278 323 289 390 Q289 473 189 475 Q93 470 92 385Z" fill="#14131a"/><path id="vf-green-eye" data-vf-label="Green eye white" d="M108 376 Q141 343 199 350 Q248 348 272 370 Q290 457 191 459 Q111 456 108 376Z" fill="#f3e0bb" stroke="#14131a" stroke-width="6"/><ellipse id="vf-green-iris" data-vf-label="Green iris" cx="208" cy="403" rx="46" ry="47" fill="#8cce23" stroke="#14131a" stroke-width="6"/><ellipse id="vf-green-pupil" cx="216" cy="395" rx="23" ry="29" fill="#14131a"/><ellipse id="vf-green-glint" cx="202" cy="379" rx="9" ry="13" fill="#fff3cb"/><path id="vf-green-lid" data-vf-label="Green lower lid" d="M111 422 Q178 472 270 415 Q246 468 190 469 Q136 468 111 422Z" fill="#63a520" stroke="#14131a" stroke-width="6"/><path id="vf-green-visor" data-vf-label="Green visor" d="M80 375 Q71 316 172 310 Q256 300 300 364 Q229 335 177 339 Q124 341 80 375Z" fill="url(#vf-body-ramp)" stroke="#14131a" stroke-width="8"/></g></svg>`;
 let invalidateArtwork3D=null,artwork3DSource=null;
 let referenceDesk=null;
 let count=0,mode="select",selected=null,history=[],future=[],state,refURL=null,keptReference=null,referenceLabel="Reference",draw=null,dbPromise=null,lastExport=null,drag=null,brushActive=null,brushFrame=0,brushSampleGeneration=0;
 const uid=()=>`vf-${Date.now().toString(36)}-${(++count).toString(36)}-${Math.random().toString(36).slice(2,7)}`;
 const drawingLayerId=()=>uid().replace(/^vf-/,"vf-drawing-layer-");
 const isDrawingLayer=(el,svg)=>!!el&&el.localName==="g"&&el.parentElement===svg&&!el.hasAttribute("data-vf-raster")&&isDrawingLayerId(el.id);
 const drawingLayers=svg=>[...svg.children].filter(el=>isDrawingLayer(el,svg));
 const status=(s)=>{$("status").textContent=s;};
 const node=(tag,a={})=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(a))el.setAttribute(k,String(v));return el;};
 const serial=svg=>serializer.serializeToString(svg);
 const regions=svg=>Array.from(svg.querySelectorAll(shapes)).filter(el=>!el.closest("defs,clipPath,mask,pattern"));
 const lookup=(svg,id)=>id?Array.from(svg.querySelectorAll("[id]")).find(el=>el.id===id):null;
 const label=el=>{const authored=el.getAttribute("data-vf-label");if(authored)return authored;const id=el.id||"";if(/^[A-Za-z][A-Za-z0-9 _-]{2,65}$/.test(id)&&!/^vf-|^i[0-9]+[-_]|^soi-|^path[0-9]+$|^rect[0-9]+$/i.test(id)&&/[a-zA-Z]{3}/.test(id))return id.replace(/[-_]+/g," ").replace(/^./,c=>c.toUpperCase());const type=({path:"Stroke",rect:"Rectangle",circle:"Circle",ellipse:"Ellipse",polygon:"Shape",polyline:"Line",line:"Line",g:"Group",image:"Image"})[el.localName]||"Artwork element";let n=1;for(let prior=el.previousElementSibling;prior;prior=prior.previousElementSibling)if(prior.localName===el.localName)n++;return type+" "+n;};
 const isTiledMask=el=>el?.localName==="g"&&el.getAttribute("data-vf-raster")==="tile-mask";
 const isTiledRaster=el=>el?.localName==="g"&&["tile-layer","tile-mask"].includes(el.getAttribute("data-vf-raster"));
 const isRasterPaint=el=>isTiledRaster(el)&&!isTiledMask(el)||el?.localName==="image"&&el.getAttribute("data-vf-raster")==="paint";
 function rasterDimensions(el){if(isTiledRaster(el)){const raw=el.getAttribute("data-vf-raster-grid");if(!/^\d{1,4} \d{1,4}$/.test(raw||""))throw Error("Invalid tiled raster grid");const [w,h]=raw.split(" ").map(Number);return rasterTileGrid(w,h,el.getAttribute("data-vf-raster-quality")==="print");}return pngDimensions(el.getAttribute("href"),el.getAttribute("data-vf-raster-quality")==="print");}
 function validateTiledRaster(el,svg){
  const attrs=new Set(["id","x","y","width","height","data-vf-raster","data-vf-raster-grid","data-vf-raster-quality","data-vf-label",...(!isTiledMask(el)?["opacity","display","visibility","transform","mask","style", "data-vf-alpha-lock",CLIP_BASE,FOLDER_DISPLAY_ATTR]:[])]);
  if([...el.attributes].some(a=>a.namespaceURI!==XMLNS&&!attrs.has(a.name)))throw Error("Unsupported tiled layer attribute");
  if((isTiledMask(el)?el.parentNode?.localName!=="mask"||el.parentNode.parentNode?.localName!=="defs"||el.parentNode.children.length!==1:el.parentNode!==svg)||!["x","y","width","height"].every(k=>el.hasAttribute(k)&&Number.isFinite(Number(el.getAttribute(k))))||Number(el.getAttribute("width"))<=0||Number(el.getAttribute("height"))<=0)throw Error("Tiled paint layers require top-level registration.");
  const grid=rasterDimensions(el),vb=["x","y","width","height"].map(k=>Number(el.getAttribute(k))),seen=new Set();let allocatedPixels=0;
  const children=[...el.children];if(isTiledMask(el)){const background=children.shift();if(background?.localName!=="rect"||background.children.length||background.getAttribute("fill")!=="#fff"||[...background.attributes].some(a=>!["x","y","width","height","fill"].includes(a.name))||["x","y","width","height"].some((k,i)=>!background.hasAttribute(k)||Number(background.getAttribute(k))!==vb[i]))throw Error("Tiled mask must have implicit white registration.");}
  for(const tile of children){if(tile.localName!=="image"||tile.children.length||tile.getAttribute("data-vf-raster")!=="tile"||!/^\d{1,2} \d{1,2}$/.test(tile.getAttribute("data-vf-tile")||"")||[...tile.attributes].some(a=>!["data-vf-raster","data-vf-tile","x","y","width","height","preserveAspectRatio","href"].includes(a.name)))throw Error("Invalid tiled paint child");
   const key=tile.getAttribute("data-vf-tile");if(seen.has(key))throw Error("Duplicate raster tile");seen.add(key);const [col,row]=key.split(" ").map(Number),r=rasterTileRegistration(grid,vb,col,row),dim=pngDimensions(tile.getAttribute("href"));
   if(dim.width!==r.w||dim.height!==r.h||tile.getAttribute("preserveAspectRatio")!=="none"||["x","y","width","height"].some((k,i)=>!tile.hasAttribute(k)||!Number.isFinite(Number(tile.getAttribute(k)))||Math.abs(Number(tile.getAttribute(k))-r.box[i])>1e-8))throw Error("Raster tile pixel or artboard registration mismatch");allocatedPixels+=r.w*r.h;
  }return {width:grid.width,height:grid.height,type:isTiledMask(el)?"mask":"paint",tiled:true,allocatedPixels};
 }
 function parse(text,remap=false,strictPaths=false){
  if(!localSourceWithinBudget(text)||/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(text))throw Error("Artwork exceeds local source budget (3 MB vector markup, 12 MB hybrid) or contains a DTD or external stylesheet.");
  const doc=new DOMParser().parseFromString(text,"image/svg+xml"),svg=doc.documentElement;
  if(doc.querySelector("parsererror")||svg.namespaceURI!==NS||svg.localName!=="svg")throw Error("Not a valid SVG document.");
  normalizeTiledPaintSeams(svg);normalizeRenderedClips(svg);const all=[svg,...svg.querySelectorAll("*")];if(all.length>14000)throw Error("SVG has too many elements for this mobile preview.");
  const ids=new Map(),refs=[],clipRefs=[];let rasterCount=0,rasterMaskCount=0,pathOrdinal=0;const rasterInventory=[];
  for(const el of all){
   if(el.namespaceURI!==NS||!tags.has(el.localName)||el!==svg&&el.localName==="svg")throw Error(`Unsupported SVG element: ${el.localName}. Use paths and presentation attributes.`);
   if(isTiledRaster(el)){if(isTiledMask(el)?++rasterMaskCount>MAX_RASTER_LAYERS:++rasterCount>MAX_RASTER_LAYERS)throw Error("Raster layer count exceeded");rasterInventory.push(validateTiledRaster(el,svg));}
   if(el.localName==="image"){const type=el.getAttribute("data-vf-raster");if(type==="tile"){if(!isTiledRaster(el.parentNode))throw Error("Raster tile requires registered parent");}else {if(type==="paint"){if(el.parentNode!==svg||++rasterCount>MAX_RASTER_LAYERS)throw Error("Raster layers must be top-level and within the document layer budget.");}else if(type==="mask"){if(++rasterMaskCount>MAX_RASTER_LAYERS||el.parentNode?.localName!=="mask"||el.parentNode.parentNode?.localName!=="defs"||el.parentNode.children.length!==1)throw Error("Invalid raster mask.");}else throw Error("Only INKLITH embedded raster layers and masks are supported.");const quality=el.getAttribute("data-vf-raster-quality");if(quality!==null&&quality!=="print")throw Error("Invalid raster quality");rasterInventory.push({...pngDimensions(el.getAttribute("href"),quality==="print"),type});if(!["x","y","width","height"].every(k=>el.hasAttribute(k)&&Number.isFinite(Number(el.getAttribute(k))))||Number(el.getAttribute("width"))<=0||Number(el.getAttribute("height"))<=0)throw Error("Invalid raster registration.");}}
   for(const attr of Array.from(el.attributes)){
    const k=attr.localName,v=attr.value.trim();
    if(attr.namespaceURI===XMLNS)continue;
    if(!attr.namespaceURI&&discardMetadata.has(k)){el.removeAttributeNode(attr);continue;}
    if(attr.namespaceURI&&attr.namespaceURI!=="http://www.w3.org/1999/xlink"||!attrs.has(k))throw Error(`Unsupported attribute: ${attr.name}. Export plain SVG, not CSS or scripts.`);
    if(k==="style"){if(attr.namespaceURI||el.parentNode!==svg||!(isDrawingLayer(el,svg)||isRasterPaint(el)))throw Error("Blend styles belong to top-level paint or vector drawing layers.");readLayerBlendStyle(v);continue;}
    if(k===CLIP_BASE){if(attr.namespaceURI||!/^[A-Za-z_][\w:.-]*$/.test(v))throw Error("Invalid layer clip reference.");clipRefs.push([el,v]);continue;}
    if(k===FOLDER_DISPLAY_ATTR){if(attr.namespaceURI||el.parentElement!==svg||!(isDrawingLayer(el,svg)||isRasterPaint(el))||!validFolderDisplay(v))throw Error("Invalid saved folder visibility.");continue;}
    if(k===LAYER_FOLDERS_ATTR){if(el!==svg||attr.namespaceURI)throw Error("Layer folders belong to the artwork root.");decodeLayerFolders(v);continue;}
    if(k===LOGICAL_GROUP_ATTR){if(el!==svg||attr.namespaceURI)throw Error("Logical objects belong only to the SVG root.");decodeLogicalGroups(v);continue;}
    if(k==="id"){if(!/^[A-Za-z_][\w:.-]*$/.test(v)||ids.has(v))throw Error("Invalid or duplicate SVG ID.");ids.set(v,remap||!v.startsWith("vf-")?(isDrawingLayer(el,svg)?drawingLayerId():uid()):v);}
    else if(k==="href"){if(el.localName==="image"){if(attr.namespaceURI)throw Error("Raster image references must use plain href.");pngDimensions(v,el.getAttribute("data-vf-raster-quality")==="print");continue;}if(!/^#[A-Za-z_][\w:.-]*$/.test(v))throw Error("Only local SVG references are allowed.");refs.push([el,attr,v.slice(1),false]);}
    else if(/^url\(/i.test(v)){const m=v.match(/^url\(#([A-Za-z_][\w:.-]*)\)$/);if(!m||!["fill","stroke","clip-path","mask"].includes(k))throw Error("External or unsupported SVG reference.");refs.push([el,attr,m[1],true]);}
    else if(/url\s*\(/i.test(v)||/javascript:|https?:|data:/i.test(v))throw Error("External or unsafe SVG resource.");
    else if(k==="paint-order"&&(attr.namespaceURI||!validPaintOrder(v)))throw Error("Invalid SVG paint-order. Use normal or unique fill/stroke/markers keywords.");
    else if(paintAttrs.has(k)&&!validPaint(v))throw Error(`Unsupported paint: ${v}`);
    else if(k==="data-vf-brush"&&(attr.namespaceURI||el.localName!=="path"||v!=="smooth-ink"||el.closest("defs,mask,clipPath")))throw Error("Invalid smooth ink marker");
    else if(k==="data-vf-alpha-lock"&&(!isRasterPaint(el)||v!=="true"))throw Error("Invalid raster alpha lock");
    else if(k==="data-vf-raster"&&el.localName!=="image"&&!isTiledRaster(el))throw Error("Invalid raster element type");
    else if(k==="data-vf-raster-grid"&&!isTiledRaster(el))throw Error("Raster grid requires tiled layer");
    else if(k==="data-vf-tile"&&!(el.localName==="image"&&el.getAttribute("data-vf-raster")==="tile"))throw Error("Tile coordinate requires tiled image");
    else if(k==="data-vf-raster-quality"&&(el.localName!=="image"&&!isTiledRaster(el)||v!=="print"))throw Error("Invalid raster quality marker");
    else if(k==="data-vf-sculpt"){if(v.length>20000)throw Error("Sculpt metadata exceeds limit.");sculptSpec(JSON.parse(v));}
    else if(k==="data-vf-family"&&!/^IK-CF-[a-z0-9-]{1,90}$/.test(v))throw Error("Invalid color family ID.");
    else if(k==="data-vf-role"&&!COLOR_ROLES.includes(v))throw Error("Invalid color role.");
    else if(k==="data-vf-object-kind"&&(!OBJECT_KINDS.includes(v)||!(el.localName==="g"||el.matches(shapes))))throw Error("Invalid semantic object kind.");
    else if(k==="data-vf-art-role"&&(!ART_ROLES.includes(v)||!el.matches(shapes)))throw Error("Invalid artistic role.");
    else if(k==="d"){
     pathOrdinal++;
     // Preserve existing master/import syntax unless this is newly generated geometry.
     if(strictPaths||!/^[Mm][0-9eE.,+\-\sMmLlHhVvCcSsQqTtAaZz]*$/.test(v)){
      try{el.setAttribute("d",normalizePathData(v));}
      catch(e){const region=(el.getAttribute("data-vf-label")||el.id||"unnamed path").slice(0,100);throw Error("Invalid SVG path in component "+pathOrdinal+" ("+region+"): "+e.message);}
     }
    }
   }
  }
  checkRasterCapacity(rasterInventory);
  for(const el of all.filter(e=>isTiledMask(e)||e.localName==="image"&&e.getAttribute("data-vf-raster")==="mask")){const parent=el.parentNode,owners=refs.filter(([owner,attr,id])=>attr.localName==="mask"&&id===parent.id);if(owners.length!==1||!isRasterPaint(owners[0][0]))throw Error("Raster masks require exactly one raster layer owner.");const owner=owners[0][0];if(["x","y","width","height"].some(k=>Number(owner.getAttribute(k))!==Number(el.getAttribute(k))))throw Error("Raster mask registration differs from its layer.");const a=rasterDimensions(owner),b=rasterDimensions(el);if(a.width!==b.width||a.height!==b.height)throw Error("Raster mask pixel dimensions differ from layer.");}
  for(const [el,attr,id,isUrl] of refs){if(!ids.has(id))throw Error("Missing local SVG reference: "+id);attr.value=isUrl?`url(#${ids.get(id)})`:`#${ids.get(id)}`;}
  for(const [el,id] of clipRefs){if(!ids.has(id))throw Error("Clipping base missing.");el.setAttribute(CLIP_BASE,ids.get(id));}
  for(const el of all){if(el.hasAttribute("id"))el.id=ids.get(el.id);if(isRasterPaint(el)&&!el.id)el.id=uid();if(remap)el.removeAttribute("data-vf-owner");}
  remapLayerFolders(svg,ids);validateLayerFolders(svg,el=>isDrawingLayer(el,svg)||isRasterPaint(el));validateLayerClips(svg,el=>isDrawingLayer(el,svg)||isRasterPaint(el));for(const el of svg.querySelectorAll("["+CLIP_BASE+"]"))if(folderForLayer(svg,el.id)?.id!==folderForLayer(svg,el.getAttribute(CLIP_BASE))?.id)throw Error("A layer folder must include the clipping base and all its clipped layers, or leave them ungrouped.");
  if(!svg.hasAttribute("viewBox")){let w=Number(svg.getAttribute("width")),h=Number(svg.getAttribute("height"));if(!(w>0&&h>0))throw Error("SVG needs a viewBox or numeric width and height.");svg.setAttribute("viewBox",`0 0 ${w} ${h}`);}
  const vb=parseViewBox(svg.getAttribute("viewBox"));svg.setAttribute("width",vb[2]);svg.setAttribute("height",vb[3]);
  for(const el of regions(svg)){if(!el.id)el.id=uid();}
  for(const el of svg.querySelectorAll("g[data-vf-object-kind]"))if(!el.id)el.id=uid();
   if(svg.hasAttribute(LOGICAL_GROUP_ATTR))writeLogicalRegistry(svg,reconcileLogicalGroups(decodeLogicalGroups(svg.getAttribute(LOGICAL_GROUP_ATTR)),logicalSourceIds(svg),ids));
  return svg;
 }
 function fresh(svg=blank,name="Untitled study"){return {version:1,id:uid(),name,svg:serial(parse(svg)),effects:{}};}
 function normalized(raw){
  if(!raw||raw.version!==1||typeof raw.svg!=="string")throw Error("Unsupported project file.");
  const svg=parse(raw.svg),effects={};for(const el of regions(svg)){if(raw.effects&&Object.prototype.hasOwnProperty.call(raw.effects,el.id))effects[el.id]=materialSettings(raw.effects[el.id]);}
  return {version:1,id:typeof raw.id==="string"&&/^vf-[\w-]{1,100}$/.test(raw.id)?raw.id:uid(),name:String(raw.name||"Untitled study").slice(0,100),svg:serial(svg),effects};
 }
 function defs(svg){let d=Array.from(svg.children).find(el=>el.localName==="defs");if(!d){d=node("defs");svg.insertBefore(d,svg.firstChild);}return d;}
 function cloneRegion(el){const c=el.cloneNode(false);c.removeAttribute("id");c.removeAttribute("data-vf-label");c.removeAttribute("data-vf-owner");c.removeAttribute("data-vf-brush");return c;}
 function coat(el,paint,stroke,width,opacity=1){el.setAttribute("fill",paint);el.setAttribute("stroke",stroke);el.setAttribute("stroke-width",width);el.setAttribute("opacity",opacity);el.setAttribute("fill-opacity",1);el.setAttribute("stroke-opacity",1);el.setAttribute("stroke-linejoin","round");el.setAttribute("stroke-linecap","round");el.removeAttribute("stroke-dasharray");el.removeAttribute("stroke-dashoffset");return el;}

 function sampledGeometry(el,limit=180){
  if(typeof el.getTotalLength!=="function"||typeof el.getPointAtLength!=="function")return null;
  // Native path metrics may require a connected SVG on Safari. Use an isolated hidden host.
  const host=node("svg",{width:1,height:1,viewBox:"0 0 1 1"});host.style.cssText="position:fixed;left:-10000px;top:-10000px;visibility:hidden;pointer-events:none";
  const shape=cloneRegion(el);for(const a of ["transform","clip-path","mask","display","visibility","opacity"])shape.removeAttribute(a);shape.setAttribute("fill","#fff");shape.setAttribute("stroke","none");host.append(shape);document.body.append(host);
  try{
   const length=shape.getTotalLength();if(!Number.isFinite(length)||length<=0)return null;
   const sample=n=>Array.from({length:n+1},(_,i)=>{const p=shape.getPointAtLength(length*i/n);return [p.x,p.y];});
   const points=sample(Math.max(12,Math.min(limit,Math.ceil(length/2)))),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
   const b=shape.getBBox();
   const bounds=[b.x,b.y,b.width,b.height].every(Number.isFinite)&&b.width>0&&b.height>0?{x:b.x,y:b.y,width:b.width,height:b.height}:{x:Math.min(...xs),y:Math.min(...ys),width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys)};
   return {length,bounds,points};
  }catch{return null;}finally{host.remove();}
 }
 function curvedThread(svg,el,e,g){
  if(el.getAttribute("fill")==="none"||["line","polyline"].includes(el.localName))return false;
  const geo=sampledGeometry(el);if(!geo)return false;
  const radius=Math.hypot(geo.bounds.width,geo.bounds.height)/2,spacing=Math.max(e.spacing,2*radius/32),length=Math.max(e.length,2*radius/36);
  const field=flowStitches(geo.bounds,{...e,spacing,length},geo.points);if(!field)return false;
  const id=uid(),clip=node("clipPath",{id,clipPathUnits:"userSpaceOnUse"}),shape=cloneRegion(el);
  for(const a of ["transform","clip-path","mask","opacity","stroke-opacity","fill-opacity"])shape.removeAttribute(a);shape.setAttribute("fill","#fff");shape.setAttribute("stroke","none");if(shape.getAttribute("fill-rule"))shape.setAttribute("clip-rule",shape.getAttribute("fill-rule"));clip.append(shape);defs(svg).append(clip);
  const local=node("g",{"clip-path":"url(#"+id+")"});if(el.hasAttribute("transform"))local.setAttribute("transform",el.getAttribute("transform"));
  const shade=node("path",{d:field.dark,fill:"none",stroke:"#181426","stroke-width":field.spacing*.52,"stroke-opacity":e.strength*.64,"stroke-linecap":"round"});
  const sheen=node("path",{d:field.light,fill:"none",stroke:"#fff2d9","stroke-width":field.spacing*.21,"stroke-opacity":e.strength*.76,"stroke-linecap":"round"});
  local.append(shade,sheen);g.append(local);
  // Restore the original contour on top of the fill; original geometry stays unchanged.
  if(el.hasAttribute("stroke")&&el.getAttribute("stroke")!=="none"){const outline=cloneRegion(el);outline.setAttribute("fill","none");g.append(outline);}
  return true;
 }

 function texturedThread(svg,el,e,g){
  if(el.getAttribute("fill")==="none"||["line","polyline"].includes(el.localName)||el.hasAttribute("mask")||el.hasAttribute("clip-path"))return false;
  const geo=sampledGeometry(el);if(!geo)return false;
  const field=textileField(geo.bounds,e,geo.points);if(!field)return false;
  const id=uid(),clip=node("clipPath",{id,clipPathUnits:"userSpaceOnUse"}),shape=cloneRegion(el);
  for(const a of ["transform","clip-path","mask","opacity","stroke-opacity","fill-opacity"])shape.removeAttribute(a);shape.setAttribute("fill","#fff");shape.setAttribute("stroke","none");if(shape.hasAttribute("fill-rule"))shape.setAttribute("clip-rule",shape.getAttribute("fill-rule"));clip.append(shape);defs(svg).append(clip);
  const local=node("g",{"clip-path":"url(#"+id+")",...(el.hasAttribute("transform")?{transform:el.getAttribute("transform")}:{})});
  const baseColor=/^#[0-9a-f]{6}$/i.test(el.getAttribute("fill")||"")?el.getAttribute("fill"):null,thread=baseColor?colorRamp(baseColor,8,.9):null;
  const add=(d,color,width,opacity)=>{if(d&&opacity>0)local.append(node("path",{d,fill:"none",stroke:color,"stroke-width":width,"stroke-opacity":opacity,"stroke-linecap":"round"}));};
  add(field.dark,thread?.[4]||"#181426",field.bodyWidth*1.24,e.strength*.74);
  add(field.body,thread?.[2]||"#c8bcc8",field.bodyWidth,e.strength*.46);
  add(field.cross,thread?.[3]||"#625869",field.bodyWidth*.8,e.strength*.65);
  for(let j=0;j<4;j++)add(field.glints[j],thread?.[0]||"#fff2d9",field.sheenWidth,e.strength*field.gloss*(.25+j*.25));
  if(el.hasAttribute("opacity"))local.setAttribute("opacity",el.getAttribute("opacity"));g.append(local);
  if(el.hasAttribute("stroke")&&el.getAttribute("stroke")!=="none"){const outline=cloneRegion(el);outline.setAttribute("fill","none");g.append(outline);}return true;
 }

 function sourceSurfaceFill(el){for(let p=el;p;p=p.parentElement)if(p.hasAttribute("fill"))return p.getAttribute("fill");return "#000000";}
 function surfaceEligible(el){return !!el&&![ "line","polyline"].includes(el.localName)&&!["none","transparent"].includes(sourceSurfaceFill(el).trim().toLowerCase())&&!el.closest("[data-vf-owner]");}
 const {contourGeometry,componentSurfacePaint}=createSurfaceRenderer(uid);
 function fabricationEligible(el){if(!surfaceEligible(el)||el.hasAttribute("mask")||el.hasAttribute("clip-path"))return false;const fill=sourceSurfaceFill(el);if(!/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(fill))return false;return ["opacity","fill-opacity","stroke-opacity"].every(k=>!el.hasAttribute(k)||Number(el.getAttribute(k))===1);}
 function renderFabrication(svg,el,e){
  if(!fabricationEligible(el)||!e.strength)return false;
  const geo=sampledGeometry(el),p=geo&&fabricationGeometry(e,geo.bounds);if(!p)return false;
  const recipe=e.family==="vinyl"?{axis:materialBevel("rubber",e.lightAngle,1).axis,edge:"#eee7d9",stops:[[0,"#fffdf6"],[.25,"#e5d8c6"],[.52,"#b5a99f"],[.78,"#f6ebdd"],[1,"#7e736e"]]}:materialBevel(e.family,e.lightAngle,1,e.metalFinish);
  const id=uid(),gradId=uid(),[x1,y1,x2,y2]=recipe.axis,grad=node("linearGradient",{id:gradId,x1,y1,x2,y2}),clip=node("clipPath",{id,clipPathUnits:"userSpaceOnUse"}),shape=cloneRegion(el);
  for(const k of ["transform","mask","clip-path","opacity","fill-opacity","stroke-opacity"])shape.removeAttribute(k);
  shape.setAttribute("fill","#fff");shape.setAttribute("stroke","none");if(shape.hasAttribute("fill-rule"))shape.setAttribute("clip-rule",shape.getAttribute("fill-rule"));clip.append(shape);
  for(const [offset,color] of recipe.stops)grad.append(node("stop",{offset,"stop-color":color}));defs(svg).append(clip,grad);
  const group=node("g",{"data-vf-owner":el.id,"data-vf-label":"Manufactured contour / "+e.family}),local=node("g",{"clip-path":"url(#"+id+")",...(el.hasAttribute("transform")?{transform:el.getAttribute("transform")}:{})});
  const ring=(color,width,alpha)=>{if(alpha<=0)return;const r=cloneRegion(el);r.removeAttribute("transform");local.append(coat(r,"none",color,width,alpha));};
  ring("#17131c",p.shadowWidth,p.shadowOpacity);ring(recipe.edge,p.edgeWidth,p.edgeOpacity);ring("url(#"+gradId+")",p.shineWidth,p.shineOpacity);
  group.append(local);
  let stroke="none";for(let q=el;q;q=q.parentElement)if(q.hasAttribute("stroke")){stroke=q.getAttribute("stroke");break;}
  if(stroke!=="none"&&stroke!=="transparent"){const outline=cloneRegion(el);outline.setAttribute("fill","none");group.append(outline);}
  el.parentNode.insertBefore(group,el.nextSibling);return true;
 }
 function materialize(source,effects){
  const svg=parse(source);let advancedCount=0,contourCount=0;for(const [id,raw] of Object.entries(effects)){
   const el=lookup(svg,id);if(!el||!regions(svg).includes(el)||el.closest('[display="none"],[visibility="hidden"]'))continue;
   const e=materialSettings(raw);if(e.type==="fabricated"){renderFabrication(svg,el,e);continue;}if(e.type==="surface"){if(surfaceEligible(el)){const enabled=!e.formDetail||contourCount++<CONTOUR_LIMIT;el.setAttribute("fill",componentSurfacePaint(svg,e,el,enabled));}continue;}const parent=el.parentNode,g=node("g",{"data-vf-owner":id}),before=node("g",{"data-vf-owner":id});
   if(e.textile&&advancedCount<24&&texturedThread(svg,el,e,g)){advancedCount++;}
   else if(e.type==="satin"&&advancedCount<16&&curvedThread(svg,el,e,g)){advancedCount++;}
   else if(e.type==="satin"||e.type==="tatami"){
    const key=uid(),s=e.spacing,l=e.length,pat=node("pattern",{id:key,patternUnits:"userSpaceOnUse",width:e.type==="tatami"?s*2:s,height:e.type==="tatami"?l*2:l,patternTransform:`rotate(${e.angle})`});
    if(e.type==="satin"){
     pat.append(node("path",{d:`M${s*.2} 0 Q${s*.65} ${l*.5} ${s*.2} ${l}`,fill:"none",stroke:"#11121c","stroke-width":s*.48,"stroke-opacity":e.strength*.75}),node("path",{d:`M${s*.72} 0 Q${s*.95} ${l*.5} ${s*.72} ${l}`,fill:"none",stroke:"#fff3df","stroke-width":s*.22,"stroke-opacity":e.strength*.8}));
    }else{
     for(let j=0;j<2;j++){const x=s*(.35+j),y=j*l*.5;for(let k=-1;k<2;k++){const start=y+k*l;pat.append(node("path",{d:`M${x} ${start} v${l*.88}`,stroke:"#161322","stroke-width":s*.65,"stroke-opacity":e.strength*.75,"stroke-linecap":"round"}),node("path",{d:`M${x+s*.18} ${start} v${l*.82}`,stroke:"#fff2df","stroke-width":s*.19,"stroke-opacity":e.strength*.85,"stroke-linecap":"round"}));}}
    }
    defs(svg).append(pat);g.append(coat(cloneRegion(el),`url(#${key})`,"none",0));
   }else if(e.type==="sticker"||e.type==="binding"){
    const col=e.type==="sticker"?"#fffaf0":"#1c1a23";
    for(const [delta,opacity,extra] of [[.55,.10,1.8],[.4,.16,1.25],[.25,.18,.7]]){
     const shadow=node("g",{transform:`translate(${e.width*delta} ${e.width*delta})`,opacity:e.strength*opacity});shadow.append(coat(cloneRegion(el),"#423a3e","#423a3e",e.width*extra));before.append(shadow);
    }
    before.append(coat(cloneRegion(el),col,col,e.width*2));
    if(e.type==="binding"){const b=coat(cloneRegion(el),"none","#211e28",e.width);g.append(b);const shine=coat(cloneRegion(el),"none","#8f8995",e.width*.55,e.strength*.8);const geo=sampledGeometry(el);if(geo&&el.localName!=="line"&&el.localName!=="polyline"){const n=Math.max(5,Math.min(geo.points.length-1,Math.ceil(geo.length/Math.max(e.spacing,1))));const pts=Array.from({length:n+1},(_,i)=>geo.points[Math.round(i*(geo.points.length-1)/n)]);const d=edgeStitches(pts,e.width,e.spacing);if(d){const st=node("path",{d,fill:"none",stroke:"#8f8995","stroke-width":Math.max(.6,e.width*.17),"stroke-opacity":e.strength*.85,"stroke-linecap":"round"});if(el.hasAttribute("transform"))st.setAttribute("transform",el.getAttribute("transform"));g.append(st);}else{shine.setAttribute("stroke-dasharray",`${e.spacing*.6} ${e.spacing*.75}`);g.append(shine);}}else{shine.setAttribute("stroke-dasharray",`${e.spacing*.6} ${e.spacing*.75}`);g.append(shine);}}
   }else if(e.type==="enamel"){
    const key=uid(),grad=node("linearGradient",{id:key,x1:"0%",y1:"0%",x2:"95%",y2:"100%"});for(const [offset,color] of [["0%","#777783"],["25%","#20212c"],["48%","#0c0d13"],["72%","#474753"],["100%","#14141b"]])grad.append(node("stop",{offset,"stop-color":color}));defs(svg).append(grad);
    g.append(coat(cloneRegion(el),"none","#14141b",e.width*1.28),coat(cloneRegion(el),"none",`url(#${key})`,e.width,e.strength));
   }
   if(before.childNodes.length)parent.insertBefore(before,el);
   if(g.childNodes.length)parent.insertBefore(g,el.nextSibling);
  }return renderTiledPaintSeams(renderLayerClips(svg));
 }
 let draftSequence=0,draftQueue=Promise.resolve(),documentSession=null,documentSeed=null,documentApplying=false,documentReady=false;
 let readProductionSettings=()=>DEFAULT_SETTINGS.production,applyProductionSettings=()=>{},pigmentUI=null,exportPlacementPacket=null;
 function readSettings(){
  return normalizeSettings({editingLocks:editingLockRecord(),paintTarget:readPaintTarget(),fillReferenceId:fillReferenceProject===state.id?fillReferenceId:null,brush:{...currentBrushSettings(),hardness:Number($("raster-hardness").value),tilt:$("raster-tilt-shape").checked},pigments:pigmentUI?.readProject(),reference:keptReference,notes:$("project-notes").value,production:readProductionSettings(),appearance:{background:$("background").value,gray:$("gray").checked,effects:$("show-effects").checked,material:$("native-material").value,detail:Number($("native-detail").value)},assets:Object.fromEntries(ASSET_FIELDS.map(id=>[id,$(id).value])),tools:{materialStrength:Number($("asset-material-strength").value),lightAngle:Number($("asset-light-angle").value),ditherStrength:Number($("asset-dither-strength").value),rasterSymmetry:$("raster-symmetry").value,brushColor:$("brush-color").value,penColor:$("pen-color").value}});
 }
 function selectAssetReference(id,value){const el=$(id);if(value&&![...el.options].some(o=>o.value===value))el.append(new Option("Unavailable asset · "+value,value));el.value=value||"";}
 function applySettings(settings){
  documentApplying=true;try{const q=normalizeSettings(settings);if(q.editingLocks)restoreEditingLocks(q.editingLocks);fillReferenceProject=state?.id??null;fillReferenceId=q.fillReferenceId||"";applyProductionSettings(q.production);pigmentUI?.restoreProject(q.pigments);restoreProjectReference(q.reference,{keepTemporary:true});$("project-notes").value=q.notes||"";$("background").value=q.appearance.background;$("background").onchange();$("gray").checked=q.appearance.gray;$("gray").onchange();$("show-effects").checked=q.appearance.effects;$("native-material").value=q.appearance.material;$("native-detail").value=q.appearance.detail;for(const id of ASSET_FIELDS)selectAssetReference(id,q.assets[id]);applyBrushDynamics(q.brush);$("asset-material-strength").value=q.tools.materialStrength;$("asset-light-angle").value=q.tools.lightAngle;$("asset-dither-strength").value=q.tools.ditherStrength;$("raster-symmetry").value=q.tools.rasterSymmetry;$("brush-color").value=q.tools.brushColor;$("pen-color").value=q.tools.penColor;showAssetPalette();syncBrushInstrumentRecall();showBrushSample();if(state)render();if(nativeMesh)nativeSchedule();}finally{documentApplying=false;}
 }
 function documentStatus(message){$("document-status").textContent=message;}
 function beginDocumentSession(){
  const id=state.id,seed=documentSeed?.id===id?documentSeed:null,prior=draftQueue,session={id,data:null,changed:new Set(),failed:false,artwork:structuredClone(state)};documentSeed=null;documentSession=session;documentReady=false;
  documentStatus("Loading project settings and composition…");applySettings(DEFAULT_SETTINGS);
  session.load=(async()=>{const trace=startGroupingDiagnostic("document.reopen");try{let doc=seed;if(!doc){await prior.catch(()=>{});const stored=await readLocalDocument(await db(),id);if(stored){doc=readDocument(stored,normalized);if(doc.id!==id)throw Error("Stored project identity mismatch");}else{const legacy=await compositionStore.get(id);doc=makeDocument(session.artwork,{anatomy:legacy?validateSurfaceLayout(JSON.parse(legacy)):null});}}
   session.data={anatomy:doc.anatomy,settings:session.changed.size?mergeSettingChanges(doc.settings,session.pendingSettings,session.changed):doc.settings};if(documentSession===session){documentReady=true;applySettings(session.data.settings);restorePaintTarget(session.data.settings.paintTarget);documentStatus("Unified local project ready"+(doc.anatomy?" · tattoo composition retained":""));}finishGroupingDiagnostic(trace,"success","OK");return session.data;
  }catch(e){finishGroupingDiagnostic(trace,"failed","VALIDATION_FAILED");session.failed=true;if(documentSession===session){documentReady=false;documentStatus("Project recovery unavailable — existing data protected. "+e.message);}throw e;}})();session.load.catch(()=>{});return session;
 }
 function settingsChanged(event){if(documentApplying||!documentSession||documentSession.failed)return;const settings=readSettings(),session=documentSession;const ids=event?.target?.id?[event.target.id]:ASSET_FIELDS.concat(["asset-material-strength","asset-light-angle","asset-dither-strength"]);for(const id of ids)session.changed.add(id);session.pendingSettings=session.pendingSettings?mergeSettingChanges(session.pendingSettings,settings,ids):settings;if(session.data)session.data={...session.data,settings:mergeSettingChanges(session.data.settings,settings,ids)};saveDraft();}
 function documentCapture(project,session){const extras=session?.data;if(!session||session.id!==project.id)return Promise.reject(Error("Project document is not initialized"));return (extras?Promise.resolve(extras):session.load).then(data=>makeDocument(project,data));}
 function saveDraft(){const snapshot=structuredClone(state),editing=captureEditingHistory(snapshot,history,future),seq=++draftSequence,session=documentSession;if(!session||session.id!==snapshot.id)return;const capture=documentCapture(snapshot,session);capture.catch(()=>{});$("save-state").textContent="Saving unified project…";
  draftQueue=draftQueue.catch(()=>{}).then(async()=>{const trace=startGroupingDiagnostic("document.save");try{const doc=await capture;await writeLocalDocument(await db(),doc,{editing});finishGroupingDiagnostic(trace,"success","OK");if(seq===draftSequence){$("save-state").textContent="Unified local draft saved";if(compositionOwner===snapshot.id&&compositionReady)$("native-save-state").textContent="Composition saved with project on this device";}}catch(e){finishGroupingDiagnostic(trace,"failed","VALIDATION_FAILED");if(seq===draftSequence){$("save-state").textContent="Local save unavailable — export backup";if(compositionOwner===snapshot.id&&compositionReady)$("native-save-state").textContent="Composition autosave failed — export layout";status("Autosave unavailable: "+e.message);}}});}
 function commit(next,select=selected,transformKey=null){
  if(next.svg!==state.svg&&next.svg.includes(LOGICAL_GROUP_ATTR))next={...next,svg:serial(parse(next.svg))};
  try{assertLayerLocks(state,next);}catch(e){render();status(e.message);throw e;}
  const group=transformKey&&mode==="move"&&document.body.classList.contains("experience")&&document.body.dataset.activeWorkspace==="studio"&&next.id===state.id;
  const coalesce=group&&validTransformSession(transformKey);
  if(!coalesce){history.push(structuredClone(state));while(history.length>24||history.reduce((n,x)=>n+x.svg.length,0)>24000000&&history.length>1)history.shift();}
  future=[];const prior=state.id;state=next;selected=select;
  transformSession=group?{key:transformKey,last:state,anchor:history.at(-1)}:null;
  if(prior!==state.id){beginDocumentSession();nativeProjectChanged();}render();if(prior!==state.id)resumeWorkingSelection();else{persistWorkingSelection();persistPaintTarget();}saveDraft();
 }
 function edit(fn,message){try{const svg=parse(state.svg),el=lookup(svg,selected);if(!el)throw Error("Select a component first.");fn(el,svg);const next={...state,svg:serial(parse(serial(svg)))};commit(next);status(message);}catch(e){status(e.message);}}
 function replace(next){cancelRasterSelectionGesture();rasterSelection=null;selectionRefinementUndo=null;if(refURL){URL.revokeObjectURL(refURL);refURL=null;$("reference").removeAttribute("src");$("reference").hidden=true;}commit(next,null);$("name").value=state.name;}
 function selectedElement(){return lookup(parse(state.svg),selected);}
 let layerSet=new Set(),layerProject=null,transformDrag=null,rasterTransformActive=false,selectionMethod="object",transformSession=null,wholeTransformIds=null,layerPickMode=false,layerPickGesture=null,layerPickBase=null;
 function transformSessionKey(ids=transformIds()){return JSON.stringify([rasterTransformActive,!!wholeTransformIds,[...new Set(ids)].sort()]);}
 function validTransformSession(key=transformSessionKey()){return !!transformSession&&transformSession.key===key&&transformSession.last===state&&transformSession.anchor===history.at(-1);}
 function commitTransform(svg,items){commit({...state,svg:serial(parse(serial(svg)))},selected,transformSessionKey(items.map(i=>i.id)));}
 $("transform-reset-session").onclick=()=>{
  if(mode!=="move"||transformDrag||!validTransformSession())return;
  const ids=transformIds(),prior=state,raster=rasterTransformActive;
  $("undo").click();if(state===prior)return;
  if(!raster&&!wholeTransformIds){layerSet=new Set(ids);select(ids.at(-1)||null);}else drawTransforms();
  status("Transform session reset. Redo restores its final geometry.");
 };
 // ICE Layers: source-order browser with view-only collapse/search state.
 const collapsedLayerGroups=new Set();
 // Project editing locks retain independent layer/folder intent and portable
 // settings. Effective locks are derived from source ancestry; never destroy
 // existing child locks merely by toggling a parent.
 const editingLockRecords=new Map(),layerLockCache=new Map(),layerLockKey="inklith.layer-locks.v1.",editingLockKey="inklith.editing-locks.v2.";
 function editingLockRecord(project=state.id){
  if(!editingLockRecords.has(project)){let record=null;try{record=normalizeEditingLocks(JSON.parse(localStorage.getItem(editingLockKey+project)||"null"));if(!record){const old=JSON.parse(localStorage.getItem(layerLockKey+project)||"[]");record=normalizeEditingLocks({layers:old,folders:[]});}}catch{}editingLockRecords.set(project,record||{layers:[],folders:[]});}
  return editingLockRecords.get(project);
 }
 function restoreEditingLocks(raw){if(!state)return;const record=normalizeEditingLocks(raw);if(!record)return;editingLockRecords.set(state.id,record);layerLockCache.delete(state.id);try{localStorage.setItem(editingLockKey+state.id,JSON.stringify(record));}catch{}}
 function effectiveLockRecord(project=state.id,source=state.svg){
  const record=editingLockRecord(project),prior=layerLockCache.get(project);if(prior?.record===record&&prior?.source===source)return prior;if(!record.layers.length&&!record.folders.length){const result={record,source,roots:new Set(),expanded:new Set(),folderRoots:new Set()};layerLockCache.set(project,result);return result;}
  const svg=new DOMParser().parseFromString(source,"image/svg+xml").documentElement,folders=readLayerFolders(svg),roots=new Set(record.layers),expanded=new Set(),folderRoots=new Set();
  for(const folder of folders)if(record.folders.includes(folder.id))for(const id of folder.members){roots.add(id);folderRoots.add(id);}
  for(const el of svg.querySelectorAll("[id]")){if(!roots.has(el.id))continue;expanded.add(el.id);for(const child of el.querySelectorAll("[id]"))expanded.add(child.id);}
  const result={record,source,roots,expanded,folderRoots};layerLockCache.set(project,result);return result;
 }
 function layerLocks(project=state.id){return effectiveLockRecord(project).expanded;}
 function isLayerLocked(id){return !!id&&layerLocks().has(id);}
 function ownLayerLocked(id){return editingLockRecord().layers.includes(id);}
 function inheritedLayerLocked(id){const q=effectiveLockRecord();if(q.folderRoots.has(id))return true;if(!q.expanded.has(id))return false;if(!q.roots.has(id))return true;const live=$( "stage").querySelector("svg"),el=live&&lookup(live,id);return !!el&&lockChain(el,live).slice(1).some(n=>q.roots.has(n.id));}
 function folderLockState(svg,id){const folders=readLayerFolders(svg),own=new Set(editingLockRecord().folders),by=new Map(folders.map(f=>[f.id,f]));let f=by.get(id),inherited=false;while(f?.parentId){f=by.get(f.parentId);if(f&&own.has(f.id))inherited=true;}return {own:own.has(id),inherited,locked:own.has(id)||inherited};}
 function saveEditingLocks(record,message){
  const next=normalizeEditingLocks(record);if(!next)return;
  try{localStorage.setItem(editingLockKey+state.id,JSON.stringify(next));}catch(e){status("Editing protection could not be saved on this device. "+e.message);return;}
  editingLockRecords.set(state.id,next);layerLockCache.delete(state.id);cancelRasterStroke();cancelBrush();transformDrag=null;drag=null;if(draw){draw.path.remove();draw=null;}settingsChanged({target:{id:"editing-locks"}});render();status(message);
 }
 function toggleLayerLock(id){
  const svg=parse(state.svg),el=lookup(svg,id);if(!el||![...regions(svg),...rasterLayers(svg),...drawingLayers(svg)].includes(el))return;
  if(inheritedLayerLocked(id))return status("This layer inherits protection. Unlock its parent layer or folder first.");
  const record=editingLockRecord(),locks=new Set(record.layers),on=!locks.has(id);if(on)locks.add(id);else locks.delete(id);
  saveEditingLocks({...record,layers:[...locks]},on?"Layer locked · saved with this project.":"Layer unlocked.");
 }
 function toggleFolderLock(id){
  const svg=parse(state.svg),f=readLayerFolders(svg).find(q=>q.id===id);if(!f)return;const current=folderLockState(svg,id);if(current.inherited)return status("Unlock the parent folder first.");
  const record=editingLockRecord(),folders=new Set(record.folders);if(current.own)folders.delete(id);else folders.add(id);saveEditingLocks({...record,folders:[...folders]},current.own?"Folder unlocked; independent member locks retained.":"Folder and its descendants protected · saved with this project.");
 }
 // Canonical comparison ignores serialization attribute order, but retains source content,
 // referenced resources, material recipes, ancestor properties and existing sibling order.
 function lockAttributes(el,root=false){return [...el.attributes].filter(a=>a.namespaceURI!==XMLNS&&!(root&&[LOGICAL_GROUP_ATTR,LAYER_FOLDERS_ATTR].includes(a.name))).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0]));}
 function lockNode(el){return [el.localName,lockAttributes(el),[...el.children].map(lockNode),[...el.childNodes].filter(n=>n.nodeType===3&&n.nodeValue.trim()).map(n=>n.nodeValue)];}
 function lockReferences(svg,chain){
  const pending=[...chain],seen=new Set(),out=[];
  while(pending.length){const el=pending.pop();for(const a of el.attributes){const id=a.value.match(/^url\(#([^)]+)\)$/)?.[1]||(a.localName==="href"&&a.value.startsWith("#")?a.value.slice(1):null);if(!id||seen.has(id))continue;seen.add(id);const dep=lookup(svg,id);if(dep){out.push([id,lockNode(dep)]);pending.push(dep,...dep.querySelectorAll("*"));}else out.push([id,null]);}}
  return out.sort((a,b)=>a[0].localeCompare(b[0]));
 }
 function lockChain(el,svg){const chain=[];for(let n=el;n;n=n.parentElement){chain.push(n);if(n===svg)break;}return chain;}
 function lockSiblingOrder(a,b){
  const before=[...a.parentElement.children],after=[...b.parentElement.children],oldIds=new Set(before.map(e=>e.id).filter(Boolean)),newIds=new Set(after.map(e=>e.id).filter(Boolean));
  // Compare relative order to shared identified siblings; adding other layers is permitted.
  for(const id of oldIds){if(id===a.id||!newIds.has(id))continue;const x=before.findIndex(e=>e.id===id),y=after.findIndex(e=>e.id===id);if((x<before.indexOf(a))!==(y<after.indexOf(b)))return false;}
  return true;
 }
 function assertLayerLocks(before,after){
  if(!before||before.id!==after.id)return;
  const protection=effectiveLockRecord(before.id,before.svg),locks=protection.roots;if(!locks.size&&!protection.record.folders.length)return;
  if(before.svg===after.svg&&before.effects===after.effects)return;
  const old=parse(before.svg),next=parse(after.svg),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
  for(const id of protection.record.folders){const a=readLayerFolders(old).find(f=>f.id===id),b=readLayerFolders(next).find(f=>f.id===id);if(a&&!same(a,b))throw Error("Folder locked: "+a.name+". Unlock before restructuring it.");}
  for(const id of locks){
   const a=lookup(old,id);if(!a)continue;const b=lookup(next,id),fail=()=>{throw Error("Layer locked: "+label(a)+". Unlock it before applying this change.");};
   if(!b||!same(lockNode(a),lockNode(b))||!same(before.effects[id]??null,after.effects[id]??null))fail();
   const ac=lockChain(a,old),bc=lockChain(b,next);if(!same(folderPathForLayer(old,ac.at(-2)?.id).map(f=>f.id),folderPathForLayer(next,bc.at(-2)?.id).map(f=>f.id)))fail();
   if(ac.length!==bc.length||!same(ac.slice(1).map(n=>[n.localName,lockAttributes(n,n===old)]),bc.slice(1).map(n=>[n.localName,lockAttributes(n,n===next)])))fail();
   for(let i=0;i<ac.length-1;i++)if(!lockSiblingOrder(ac[i],bc[i]))fail();
   if(!same(lockReferences(old,[...ac,...a.querySelectorAll("*")]),lockReferences(next,[...bc,...b.querySelectorAll("*")])))fail();
   if(isDrawingLayer(a,old)){for(const child of regions(a)){if(!same(before.effects[child.id]??null,after.effects[child.id]??null))fail();}}
   const owned=s=>[...s.querySelectorAll("[data-vf-owner]")].filter(n=>n.getAttribute("data-vf-owner")===id).map(lockNode);
   if(!same(owned(old),owned(next)))fail();
  }
 }
 function layerHistoryAllowed(next){try{assertLayerLocks(state,next);return true;}catch(e){status(e.message);return false;}}

 let layerRasterFocus=false,paintProtectionProject=null,rasterFillArmed=false,rasterSelectionArmed=false,rasterSelectionDrag=null,rasterSelection=null,rasterColorSelectionBusy=false,rasterColorSelectionEpoch=0,selectionRefinement=null,selectionRefinementUndo=null;
 let drawingFocus=null,drawingProject=null,drawingLayerContext=null,layerIsolation=null;const expandedDrawingLayers=new Set();
 const secondaryLayers=new Set();let secondaryMarkMode=false;
 // Isolation is a transient view of one editable layer, never saved into SVG visibility.
 function clearLayerIsolation(){
  layerIsolation=null;const stage=$("stage");
  for(const el of stage.querySelectorAll("[data-vf-isolation-hidden]"))el.removeAttribute("data-vf-isolation-hidden");
  $("drawing-isolation-banner").hidden=true;
 }
 function syncLayerIsolation(){
  if(!layerIsolation)return;
  const scope=layerIsolation,stage=$("stage").querySelector("svg"),source=parse(state.svg),g=lookup(source,scope.id);
  if(scope.project!==state.id||document.body.dataset.activeWorkspace!=="studio"||!stage||!(isDrawingLayer(g,source)||rasterLayers(source).some(el=>el.id===scope.id))||g.getAttribute("display")==="none"||g.getAttribute("visibility")==="hidden"){clearLayerIsolation();return;}
  const live=lookup(stage,scope.id);
  if(!live||live.parentElement!==stage){clearLayerIsolation();return;}
  for(const child of stage.children){
   const structural=["defs","title","desc"].includes(child.localName);
   const owned=child.getAttribute("data-vf-owner"),owner=owned&&lookup(source,owned);
   const keep=child===live||structural||!!(owner&&g.contains(owner));
   child.toggleAttribute("data-vf-isolation-hidden",!keep);
  }
  $("drawing-isolation-label").textContent="Isolated "+label(g)+" · "+(isLayerLocked(g.id)||isPaintProtected(g.id)?"protected from paint":"paint only this layer");
  $("drawing-isolation-banner").hidden=false;
 }
 function exitLayerIsolation(refresh=true){
  if(!layerIsolation)return;clearLayerIsolation();if(refresh)refreshControls();status("Layer isolation ended. All saved visibility restored.");
 }
 function toggleLayerIsolation(id){
  if(layerIsolation?.id===id){exitLayerIsolation();return;}
  try{
   const svg=parse(state.svg),g=lookup(svg,id);
   const raster=rasterLayers(svg).some(el=>el.id===id);
   if(!(isDrawingLayer(g,svg)||raster)||g.getAttribute("display")==="none"||g.getAttribute("visibility")==="hidden")throw Error("Show the drawing layer before isolating it.");
   cancelRasterStroke();cancelBrush();if(draw){draw.path.remove();draw=null;}drag=null;transformDrag=null;sculptDrag=null;
   // Select no component so transform, sculpt and node overlays do not obscure the inspection.
   layerSet.clear();selected=null;rasterTransformActive=false;
   if(raster){focusRasterLayer(id);}else{layerRasterFocus=false;setDrawingFocus(id);}
   layerIsolation={id,project:state.id};
   setMode(raster?"raster-paint":"draw");
   status("Layer isolated. Draw or paint directly on this layer; other layers are hidden temporarily.");
  }catch(err){status(err.message);}
 }
 $("drawing-isolation-exit").onclick=()=>exitLayerIsolation();
 document.addEventListener("keydown",e=>{if($("shape-picker-dialog").open)return;if(e.key==="Escape"&&layerIsolation){e.preventDefault();e.stopPropagation();exitLayerIsolation();}},true);
 document.addEventListener("inklith-exit-layer-isolation",()=>exitLayerIsolation());
 function readPaintTarget(){
  if(!state)return {kind:"none"};
  // Focus setters and the canonical render reconcile validity before capture.
  if(layerRasterFocus&&rasterProject===state.id&&rasterSelected)return {kind:"raster",id:rasterSelected};
  if(drawingProject===state.id&&drawingFocus)return {kind:"vector",id:drawingFocus};
  return {kind:"none"};
 }
 function persistPaintTarget(){
  if(documentApplying||!documentReady||!documentSession||documentSession.id!==state.id||documentSession.failed)return;
  const next=readPaintTarget(),prior=documentSession.data?.settings?.paintTarget;
  if(JSON.stringify(next)!==JSON.stringify(prior))settingsChanged({target:{id:"paint-target-state"}});
 }
 function restorePaintTarget(target){
  if(!target)return;$("raster-mask-target").value="paint";const svg=parse(state.svg),id=target.id,owner=state.id;
  // A project import may get a new project ID but layer IDs remain in exact source.
  // Never redirect an invalid remembered target to an unrelated raster layer.
  documentApplying=true;try{
   if(target.kind==="raster"&&rasterLayers(svg).some(el=>el.id===id)){
    clearLayerIsolation();layerSet.clear();selected=null;layerRasterFocus=true;rasterProject=owner;rasterSelected=id;drawingLayerContext=null;rasterTransformActive=false;render();
   }else if(target.kind==="vector"&&isDrawingLayer(lookup(svg,id),svg)){
    layerRasterFocus=false;rasterTransformActive=false;setDrawingFocus(id);const current=lookup(svg,selected);if(current&&!lookup(svg,id).contains(current)){selected=null;layerSet.clear();}render();
   }else{
    layerRasterFocus=false;rasterTransformActive=false;setDrawingFocus(null);render();
    if(target.kind!=="none")status("Saved paint target no longer exists. Choose a layer before painting.");
   }
  }finally{documentApplying=false;}
 }
 function syncDrawingFocus(svg){
  if(drawingProject!==state.id){drawingProject=state.id;drawingFocus=null;drawingLayerContext=null;expandedDrawingLayers.clear();secondaryLayers.clear();secondaryMarkMode=false;try{drawingFocus=localStorage.getItem("inklith.drawing-layer."+state.id)||null;}catch{}}
  if(!drawingLayers(svg).some(g=>g.id===drawingFocus))drawingFocus=null;
 }
 function setDrawingFocus(id){if(layerIsolation&&layerIsolation.id!==id)clearLayerIsolation();if(drawingFocus!==(id||null))drawingLayerContext=null;drawingProject=state.id;drawingFocus=id||null;try{if(drawingFocus)localStorage.setItem("inklith.drawing-layer."+state.id,drawingFocus);else localStorage.removeItem("inklith.drawing-layer."+state.id);}catch{}}
 function drawingParent(svg,id){
  if(!id)return svg;const g=lookup(svg,id);
  if(!isDrawingLayer(g,svg))throw Error("Drawing layer no longer exists. Select a drawing layer.");
  if(isLayerLocked(id))throw Error("Drawing layer locked. Unlock before drawing.");
  if(g.getAttribute("display")==="none"||g.getAttribute("visibility")==="hidden")throw Error("Drawing layer hidden. Show it before drawing.");
  if(g.hasAttribute("clip-path")||g.hasAttribute("mask"))throw Error("Drawing into clipped or masked groups is not supported yet.");
  return g;
 }
 // New strokes are authored in artboard units even after a whole-layer transform.
 function newStrokeCompensation(svg,parent){return parent===svg||!parent.hasAttribute("transform")?{}:{transform:svgMatrix(inverse(artboardMatrix(svg,parent)))};}
 function activeDrawingId(svg){syncDrawingFocus(svg);return drawingFocus;}
 function renderDrawingLayers(svg){
  syncDrawingFocus(svg);const list=$("drawing-layer-target"),groups=drawingLayers(svg);
  list.replaceChildren(new Option("Ungrouped · new independent strokes",""),...groups.slice().reverse().map(g=>new Option(label(g)+(isLayerLocked(g.id)?" · Locked":"")+(g.getAttribute("display")==="none"?" · Hidden":""),g.id)));
  list.value=drawingFocus||"";const g=lookup(svg,drawingFocus),active=!!g&&!layerRasterFocus;
  syncClipOptions($("drawing-layer-clip"),svg,g,!active||isLayerLocked(g?.id));$("drawing-layer-blend").value=g?readLayerBlendStyle(g.getAttribute("style")):"normal";$("drawing-layer-blend").disabled=!active||isLayerLocked(g?.id);$("drawing-layer-name").value=g?label(g):"";$("drawing-layer-name").disabled=!active||isLayerLocked(g?.id);
  $("drawing-layer-visibility").disabled=!active||isLayerLocked(g?.id);$("drawing-layer-visibility").textContent=layerOwnHidden(g)?"Show layer":"Hide layer";
  $("drawing-layer-lock").disabled=!active||inheritedLayerLocked(g?.id);$("drawing-layer-lock").textContent=inheritedLayerLocked(g?.id)?"Parent locked":g&&isLayerLocked(g.id)?"Unlock layer":"Lock layer";
  const raster=layerRasterFocus?rasterLayer(svg):null,target=raster||g;
  const targetName=raster?label(raster):g?label(g):"Ungrouped drawing";
  const maskTarget=!!raster&&$("raster-mask-target").value==="mask"&&!!rasterMask(svg,raster);const kind=raster?(maskTarget?"Mask":"Raster"):g?"Vector":"Independent strokes",blocked=!!target&&(isLayerLocked(target.id)||target.getAttribute("display")==="none"||target.getAttribute("visibility")==="hidden"||(raster&&isPaintProtected(target.id)));
  $("drawing-layer-state").textContent=kind+" · "+targetName+(blocked?" · locked/hidden/protected":"");
  $("drawing-layer-state").dataset.targetName=targetName+(maskTarget?" · mask":"");$("drawing-layer-state").dataset.targetKind=kind;$("drawing-layer-state").dataset.targetBlocked=String(blocked);
  const paint=$("active-layer-paint");if(paint){paint.textContent=blocked?"Unlock or show layer to paint":raster?(maskTarget?"Edit mask for ":"Paint on ")+targetName:g?"Draw on "+targetName:"Draw on canvas";paint.disabled=blocked;}const isolate=$("active-layer-isolate");if(isolate){isolate.disabled=!target||target.getAttribute("display")==="none"||target.getAttribute("visibility")==="hidden";isolate.textContent=layerIsolation?.id===target?.id?"Exit layer isolation":"Isolate active layer";isolate.setAttribute("aria-pressed",String(!!target&&layerIsolation?.id===target.id));}

 }
 function focusDrawingLayer(id){
  $("raster-mask-target").value="paint";
  const svg=parse(state.svg);if(id&&!isDrawingLayer(lookup(svg,id),svg))throw Error("Drawing layer target not found: "+id);
  wholeTransformIds=null;cancelRasterStroke();cancelBrush();if(draw){draw.path.remove();draw=null;}transformDrag=null;layerRasterFocus=false;rasterTransformActive=false;layerSet.clear();setDrawingFocus(id);select(null);
  if(["raster-paint","raster-erase"].includes(mode))setMode(layerEditingMode(mode,"vector"));
  else if(mode==="move")setMode("select");else render();persistPaintTarget();
 }
 $("drawing-layer-target").onchange=()=>{try{focusDrawingLayer($("drawing-layer-target").value);}catch(e){render();status(e.message);}};
 function insertLayerAfter(svg,anchor,el){if(!el.hasAttribute(CLIP_BASE)){const base=anchor.getAttribute(CLIP_BASE)||anchor.id;while(anchor.nextElementSibling?.getAttribute(CLIP_BASE)===base)anchor=anchor.nextElementSibling;}anchor.after(el);insertFolderSibling(svg,anchor.id,el.id);}
 function insertAboveActiveLayer(svg,el){
  let anchor=lookup(svg,layerRasterFocus?rasterSelected:drawingFocus||selected);
  while(anchor&&anchor.parentElement!==svg)anchor=anchor.parentElement;
  if(anchor&&anchor.parentElement===svg)insertLayerAfter(svg,anchor,el);else svg.append(el);
 }
 $("drawing-layer-new").onclick=()=>{try{const svg=parse(state.svg);syncDrawingFocus(svg);const id=drawingLayerId(),g=node("g",{id,"data-vf-label":"Vector layer "+(drawingLayers(svg).length+1)});insertAboveActiveLayer(svg,g);commit({...state,svg:serial(parse(serial(svg)))},null);focusDrawingLayer(id);if(!["draw","brush"].includes(mode))setMode("draw");status("Vector drawing layer created — draw or brush on "+label(lookup(parse(state.svg),id))+".");}catch(e){status(e.message);}};
 function editDrawingGroup(id,fn,message){try{const svg=parse(state.svg),g=lookup(svg,id);if(!isDrawingLayer(g,svg))throw Error("Select a vector drawing layer.");if(isLayerLocked(id))throw Error("Drawing layer locked. Unlock before editing.");fn(g);commit({...state,svg:serial(parse(serial(svg)))},selected);status(message);}catch(e){render();status(e.message);}}
 // Build the reference graph from the sanitized source, including anonymous nodes.
 // Anonymous descendants contribute references to the nearest identified ancestor.
 function drawingReferenceGraph(svg,g){
  const subtree=el=>[el,...el.querySelectorAll("*")],ids=el=>subtree(el).map(n=>n.id).filter(Boolean),layerIds=ids(g),references=new Map(),definitionRoots=new Map();
  let anonymous=0;
  for(const el of subtree(svg)){
   if(el.closest("mask[data-vf-clip-owner]"))continue;
   let owner=el;while(owner&&!owner.id)owner=owner.parentElement;
   const key=owner?.id||"@anonymous-"+(++anonymous),refs=references.get(key)||[];
   for(const attr of el.attributes){const value=attr.localName==="mask"&&el.hasAttribute("data-vf-clip-render-mask")?originalLayerMask(el):attr.value;const ref=localReference(attr.localName,(value||"").trim());if(ref)refs.push(ref);}
   references.set(key,refs);
  }
  for(const defsNode of [...svg.children].filter(el=>el.localName==="defs")){
   for(const root of defsNode.children)if(root.id)definitionRoots.set(root.id,ids(root));
  }
  return {layerIds,references,definitionRoots};
 }
 function drawingGroupForMutation(svg,id){
  const g=lookup(svg,id);if(!isDrawingLayer(g,svg))throw Error("Drawing layer no longer exists.");
  if([g,...g.querySelectorAll("[id]")].some(el=>isLayerLocked(el.id)))throw Error("Unlock the drawing layer and its components before this operation.");
  return g;
 }
 function independentArtworkCopy(svg,source,allocateRoot){
  const graph=drawingReferenceGraph(svg,source);
  if(source.closest("[data-vf-owner]")||[...svg.querySelectorAll("[data-vf-owner]")].some(el=>!source.contains(el)&&graph.layerIds.includes(el.getAttribute("data-vf-owner"))))throw Error("Layer has externally owned artwork; independent duplication is not supported.");
  const plan=planLayerCopy({...graph,sourceLayerId:source.id,allocate:(_,root)=>root?allocateRoot():uid()});
  function independentClone(original){
   const copy=original.cloneNode(true);
   for(const el of [copy,...copy.querySelectorAll("*")]){
    if(el.id)el.id=plan.idMap.get(el.id)||el.id;
    for(const attr of [...el.attributes]){const value=remapLocalReference(attr.localName,attr.value.trim(),plan.idMap);if(value!==attr.value.trim())attr.value=value;}
   }
   return copy;
  }
  for(const key of plan.definitionRoots){const original=lookup(svg,key);if(!original)throw Error("Referenced definition no longer exists.");original.parentElement.append(independentClone(original));}
  return {copy:independentClone(source),idMap:plan.idMap,sourceIds:graph.layerIds};
 }
 function duplicateDrawingGroup(id){
  try{
   const svg=parse(state.svg),g=drawingGroupForMutation(svg,id),{copy,idMap,sourceIds}=independentArtworkCopy(svg,g,drawingLayerId);
   copy.setAttribute("data-vf-label",label(g).slice(0,95)+" copy");insertLayerAfter(svg,g,copy);
   const effects={...state.effects};for(const old of sourceIds)if(state.effects[old])effects[idMap.get(old)]=structuredClone(state.effects[old]);
   const next=serial(parse(serial(svg)));commit({...state,svg:next,effects},null);focusDrawingLayer(copy.id);status("Drawing layer duplicated with independent geometry and definitions.");
  }catch(err){status(err.message);}
 }
 function deleteDrawingGroup(id){
  try{
   const svg=parse(state.svg),g=drawingGroupForMutation(svg,id),graph=drawingReferenceGraph(svg,g);
   if(externalLayerReferences(graph.layerIds,graph.references).length)throw Error("Other artwork references this layer. Remove those dependencies before deleting.");
   const remaining=drawingLayers(svg).filter(el=>el!==g),siblings=[...svg.children],at=siblings.indexOf(g);
   const nextTarget=[...remaining].sort((x,y)=>Math.abs(siblings.indexOf(x)-at)-Math.abs(siblings.indexOf(y)-at))[0]?.id||null;
   // Keep shared definitions rather than potentially destroying another layer's resources.
   removeFolderMember(svg,id);g.remove();const effects={...state.effects};for(const key of graph.layerIds)delete effects[key];
   const next=serial(parse(serial(svg)));commit({...state,svg:next,effects},null);focusDrawingLayer(nextTarget);status("Drawing layer deleted. Undo restores its editable artwork.");
  }catch(err){status(err.message);}
 }
 function editDrawingLayer(fn,message){if(layerRasterFocus)return status("Select a vector drawing layer.");editDrawingGroup(drawingFocus,fn,message);}
 $("drawing-layer-name").onchange=()=>editDrawingLayer(g=>g.setAttribute("data-vf-label",$("drawing-layer-name").value.trim().slice(0,100)||"Vector layer"),"Vector layer renamed.");
 $("drawing-layer-visibility").onclick=()=>editDrawingLayer(g=>{setLayerOwnVisibility(g.ownerSVGElement,g,layerOwnHidden(g));},"Vector layer visibility updated.");
 $("drawing-layer-lock").onclick=()=>{if(!layerRasterFocus&&drawingFocus)toggleLayerLock(drawingFocus);};

 const paintProtected=new Set();
 function syncPaintProtection(){if(paintProtectionProject!==state.id){paintProtected.clear();paintProtectionProject=state.id;}}
 function isPaintProtected(id){syncPaintProtection();return paintProtected.has(id);}
 function canvasFirstStudio(){return document.body.classList.contains("experience")&&document.body.dataset.activeWorkspace==="studio";}
 function focusRasterLayer(id){if(!layerRasterFocus||rasterSelected!==id)$("raster-mask-target").value="paint";cancelRasterSelectionGesture();if(rasterSelection?.layer!==id){rasterSelection=null;selectionRefinementUndo=null;}cancelRasterFill();
  const svg=parse(state.svg);if(!rasterLayers(svg).some(el=>el.id===id))return;
  const next=layerEditingMode(mode,"raster"),experience=canvasFirstStudio();wholeTransformIds=null;if(layerIsolation?.id!==id)clearLayerIsolation();drawingLayerContext=null;
  rasterProject=state.id;rasterSelected=id;layerSet.clear();select(null);layerRasterFocus=true;
  if(experience||["draw","brush","erase","raster-paint","raster-erase"].includes(mode)){rasterTransformActive=next==="move";setMode(next);}
  else if(!["raster-paint","raster-erase","select"].includes(mode)||rasterTransformActive)setMode("select");
  renderRasterLayers();refreshControls();persistPaintTarget();
 }
 // Transient opacity previews belong to the mounted stage only, not the project or history.
 let opacityPreview=null;
 function opacityTarget(kind){return kind==="raster"?(layerRasterFocus?rasterSelected:null):selected;}
 function opacityInputs(kind){return kind==="raster"?[$("layer-raster-opacity-slider"),$("layer-raster-opacity")]:[$("layer-opacity-slider"),$("layer-opacity-value")];}
 function canPreviewOpacity(svg,el){
  return !!el&&!isLayerLocked(el.id)&&!state.effects[el.id]&&!el.closest("[data-vf-owner]")&&![...svg.querySelectorAll("[data-vf-owner]")].some(n=>n.getAttribute("data-vf-owner")===el.id);
 }
 function clearOpacityPreview(){
  const p=opacityPreview;if(!p)return;opacityPreview=null;
  if(p.live.isConnected){if(p.original===null)p.live.removeAttribute("opacity");else p.live.setAttribute("opacity",p.original);}
  for(const field of p.fields||opacityInputs(p.kind))field.value=p.start;
  if(p.indicator)p.indicator.textContent=p.start+"%";
 }
 // Group opacity uses the same stage-only preview transaction as individual layers.
 function bindDrawingOpacity(range,indicator,id){
  const cancel=()=>{if(opacityPreview?.kind==="drawing"&&opacityPreview.id===id)clearOpacityPreview();};
  range.addEventListener("input",()=>{
   if(range.disabled)return;
   if(opacityPreview&&(opacityPreview.kind!=="drawing"||opacityPreview.id!==id||opacityPreview.base!==state))clearOpacityPreview();
   if(!opacityPreview){
    const svg=parse(state.svg),el=lookup(svg,id),live=lookup($("stage").querySelector("svg"),id);
    if(!isDrawingLayer(el,svg)||isLayerLocked(id)||!live)return;
    opacityPreview={kind:"drawing",id,base:state,live,original:live.getAttribute("opacity"),start:Math.round(Number(el.getAttribute("opacity")??1)*100),fields:[range],indicator};
   }
   const p=opacityPreview,value=Number(range.value);
   if(!p.live.isConnected||!Number.isFinite(value)||value<0||value>100){cancel();return;}
   p.live.setAttribute("opacity",String(value/100));indicator.textContent=value+"%";
  });
  range.addEventListener("change",()=>{
   const p=opacityPreview;if(!p||p.kind!=="drawing"||p.id!==id)return;
   const value=Number(range.value);cancel();
   if(p.base!==state||drawingFocus!==id||layerRasterFocus||!Number.isFinite(value)||value<0||value>100||value===p.start)return;
   editDrawingGroup(id,el=>el.setAttribute("opacity",String(value/100)),"Vector layer opacity updated. Undo restores the previous value.");
  });
  range.addEventListener("pointercancel",cancel);range.addEventListener("blur",cancel);
  range.addEventListener("keydown",e=>{if(e.key==="Escape"&&opacityPreview?.kind==="drawing"){e.preventDefault();e.stopPropagation();cancel();}});
 }
 function syncOpacitySlider(kind,svg,el){
  const [slider,number]=opacityInputs(kind),editable=!!el&&!isLayerLocked(el.id),eligible=canPreviewOpacity(svg,el),value=el?Math.round(Number(el.getAttribute("opacity")??1)*100):100;
  slider.disabled=!eligible;slider.value=value;number.disabled=!editable;number.value=value;
  $(kind==="raster"?"layer-raster-opacity-apply":"layer-opacity-apply").disabled=!editable;
  if(kind==="vector")$("layer-opacity-hint").textContent=!el?"Select a vector component.":isLayerLocked(el.id)?"Unlock to adjust opacity.":!eligible?"Material or baked geometry: use numeric opacity and Apply.":"Drag to preview; release to apply.";
 }
 function previewOpacity(kind){
  const [slider,number]=opacityInputs(kind),id=opacityTarget(kind);
  if(slider.disabled||!id)return;
  if(opacityPreview&&(opacityPreview.kind!==kind||opacityPreview.id!==id||opacityPreview.base!==state))clearOpacityPreview();
  if(!opacityPreview){
   const svg=parse(state.svg),el=lookup(svg,id),stage=$("stage").querySelector("svg"),live=stage&&lookup(stage,id);
   if(!live||!canPreviewOpacity(svg,el))return;
   opacityPreview={kind,id,base:state,live,original:live.getAttribute("opacity"),start:Math.round(Number(el.getAttribute("opacity")??1)*100)};
  }
  const p=opacityPreview,value=Number(slider.value);if(!p.live.isConnected||!Number.isFinite(value)||value<0||value>100){clearOpacityPreview();return;}
  p.live.setAttribute("opacity",String(value/100));number.value=value;
 }
 function finishOpacity(kind){
  const p=opacityPreview,[slider]=opacityInputs(kind);if(!p||p.kind!==kind)return;
  const value=Number(slider.value);clearOpacityPreview();
  if(p.base!==state||p.id!==opacityTarget(kind)||isLayerLocked(p.id)||!Number.isFinite(value)||value<0||value>100||value===p.start)return;
  try{const svg=parse(state.svg),el=lookup(svg,p.id);if(!canPreviewOpacity(svg,el))throw Error("Opacity preview unavailable for this component.");el.setAttribute("opacity",String(value/100));commit({...state,svg:serial(parse(serial(svg)))},selected);status("Layer opacity updated. Undo restores the previous value.");}catch(e){render();status(e.message);}
 }
 for(const kind of ["vector","raster"]){
  const [slider]=opacityInputs(kind);
  slider.addEventListener("input",()=>previewOpacity(kind));slider.addEventListener("change",()=>finishOpacity(kind));
  slider.addEventListener("pointercancel",clearOpacityPreview);slider.addEventListener("blur",clearOpacityPreview);
  slider.addEventListener("keydown",e=>{if(e.key==="Escape"&&opacityPreview){e.preventDefault();e.stopPropagation();clearOpacityPreview();}});
 }
 window.addEventListener("blur",clearOpacityPreview);
 function syncClipOptions(select,svg,el,locked=false){const base=el?eligibleClipBase(svg,el,n=>isDrawingLayer(n,svg)||isRasterPaint(n)):null;select.replaceChildren(new Option("Not clipped",""),...(base?[new Option("Clip to "+label(base),base.id)]:[]));select.value=el?.getAttribute(CLIP_BASE)||"";select.disabled=!el||locked||!base;}
 function setClip(el,value){if(value)el.setAttribute(CLIP_BASE,value);else el.removeAttribute(CLIP_BASE);}
 function populateBlendOptions(select){for(const mode of LAYER_BLEND_MODES){const option=document.createElement("option");option.value=mode;option.textContent=mode[0].toUpperCase()+mode.slice(1).replaceAll("-"," ");select.append(option);}}
 populateBlendOptions($("layer-raster-blend"));populateBlendOptions($("drawing-layer-blend"));$("drawing-layer-clip").onchange=()=>editDrawingGroup(drawingFocus,el=>setClip(el,$("drawing-layer-clip").value),"Drawing layer clipping updated.");$("layer-raster-clip").onchange=()=>editRasterLayer((svg,el)=>{if(isLayerLocked(el.id))throw Error("Unlock layer before clipping.");setClip(el,$("layer-raster-clip").value);},"Layer clipping updated.");$("drawing-layer-blend").onchange=()=>editDrawingGroup(drawingFocus,el=>writeLayerBlend(el,$("drawing-layer-blend").value),"Drawing layer blend updated.");
 $("layer-raster-blend").onchange=()=>editRasterLayer((svg,el)=>{if(isLayerLocked(el.id))throw Error("Unlock layer before changing blend.");writeLayerBlend(el,$("layer-raster-blend").value);},"Layer blend updated. Undo restores the previous mode.");
 function syncSmudgeControls(){for(const id of ["raster-smudge-mode","layer-raster-smudge","brush-smudge"])if($(id))$(id).setAttribute("aria-pressed",String(rasterSmudge));for(const id of ["raster-clone-mode","layer-raster-clone","brush-clone"])if($(id))$(id).setAttribute("aria-pressed",String(rasterClone));if(rasterSmudge||rasterClone){for(const id of ["brush-start","raster-paint-mode"])$(id)?.setAttribute("aria-pressed","false");}}
 function startSmudge(){activatePaintTool("raster-paint");if(!rasterLayer(parse(state.svg)))return;rasterSmudge=true;$("raster-mask-target").value="paint";syncSmudgeControls();document.dispatchEvent(new Event("inklith-paint-return-to-canvas"));status("Smudge active · picks up existing pigment on the active layer; use brush size and flow.");}
 $("raster-smudge-mode").onclick=startSmudge;$("brush-smudge").onclick=startSmudge;$("layer-raster-smudge").onclick=startSmudge;
 function startClone(){activatePaintTool("raster-paint");if(!rasterLayer(parse(state.svg)))return;rasterClone=true;cloneSource=null;$("raster-mask-target").value="paint";syncSmudgeControls();document.dispatchEvent(new Event("inklith-paint-return-to-canvas"));drawCloneSource();status("Clone · tap a point on this paint layer to sample, then paint elsewhere. Select Clone again or Alt-click to resample.");}
 for(const id of ["raster-clone-mode","layer-raster-clone","brush-clone"])$(id).onclick=startClone;
 $("clone-resample").onclick=()=>{if(!rasterClone)return;cancelRasterStroke();cloneSource=null;render();status("Clone · tap a new source point.");};
 $("clone-exit").onclick=()=>activatePaintTool("raster-paint");

 function activeCloneSource(el){const d=el?rasterDimensions(el):null;return rasterClone&&cloneSource?.project===state.id&&cloneSource.layer===el?.id&&cloneSource.w===d?.width&&cloneSource.h===d?.height?cloneSource:null;}
 function drawCloneSource(){const svg=$("stage").querySelector("svg");if(!svg)return;svg.querySelectorAll("[data-vf-clone-guide]").forEach(n=>n.remove());const el=rasterLayer(svg),source=activeCloneSource(el),active=rasterClone&&mode==="raster-paint";$("clone-desk").hidden=!active;$("clone-resample").disabled=!source;$("clone-desk-status").textContent=source?"Clone · paint elsewhere":"Clone · tap source";if(!source||!active||!el.getScreenCTM())return;const box=rasterBox(el),x=box[0]+(source.x+.5)*box[2]/source.w,y=box[1]+(source.y+.5)*box[3]/source.h,scale=Math.hypot(el.getScreenCTM().a,el.getScreenCTM().b)||1,r=9/scale,g=node("g",{"data-vf-clone-guide":"1",transform:svgMatrix(artboardMatrix(svg,el)),"pointer-events":"none"});g.append(node("circle",{cx:x,cy:y,r,fill:"none",stroke:"#ffffff","stroke-width":3/scale}),node("circle",{cx:x,cy:y,r,fill:"none",stroke:"#008e86","stroke-width":1.7/scale}),node("path",{d:`M${x-r*1.4} ${y} H${x+r*1.4} M${x} ${y-r*1.4} V${y+r*1.4}`,stroke:"#008e86","stroke-width":1.7/scale,fill:"none"}));svg.append(g);}

 let fillReferenceProject=null,fillReferenceId="";
 function referenceLayerChoices(svg,target){return secondaryCandidates(svg).filter(el=>el.id!==target?.id&&el.getAttribute("display")!=="none"&&el.getAttribute("visibility")!=="hidden");}
 function syncRasterInspector(svg){
  const el=layerRasterFocus?rasterLayer(svg):null,box=$("layer-raster-inspector");box.hidden=!el;syncOpacitySlider("raster",svg,el);
  if(!el)return;
  const ref=$("layer-fill-reference");if(fillReferenceProject!==state.id){fillReferenceProject=state.id;fillReferenceId="";}const choices=referenceLayerChoices(svg,el),same=fillReferenceId===el.id;ref.replaceChildren(new Option(same?"Active paint layer (also reference)":"Active paint layer",""),...choices.map(x=>new Option(label(x),x.id)));if(fillReferenceId&&!same&&!choices.some(x=>x.id===fillReferenceId)){const unavailable=new Option("Reference unavailable · choose another",fillReferenceId);unavailable.disabled=true;ref.append(unavailable);}ref.value=same?"":fillReferenceId;
  const hasMask=!!rasterMask(svg,el),maskActive=hasMask&&$("raster-mask-target").value==="mask",canEdit=!isLayerLocked(el.id)&&!isPaintProtected(el.id)&&el.getAttribute("display")!=="none";
  if(!hasMask&&$("raster-mask-target").value==="mask")$("raster-mask-target").value="paint";
  $("layer-raster-mask").textContent=hasMask?"Edit mask":"Add mask";$("layer-raster-mask").disabled=!canEdit;$("layer-raster-mask").setAttribute("aria-pressed",String(maskActive));
  for(const id of ["layer-raster-mask-exit","layer-raster-mask-hide","layer-raster-mask-reveal"]){$(id).hidden=!maskActive;$(id).disabled=!canEdit;}
  syncClipOptions($("layer-raster-clip"),svg,el,isLayerLocked(el.id));$("layer-raster-name").value=label(el);$("layer-raster-blend").value=readLayerBlendStyle(el.getAttribute("style"));$("layer-raster-blend").disabled=isLayerLocked(el.id);
  $("layer-raster-smudge").disabled=$("layer-raster-clone").disabled=isLayerLocked(el.id)||isPaintProtected(el.id)||el.getAttribute("display")==="none";syncSmudgeControls();
  $("layer-raster-alpha-lock").checked=el.hasAttribute("data-vf-alpha-lock");$("layer-raster-alpha-lock").disabled=isLayerLocked(el.id);$("layer-raster-protect").checked=isPaintProtected(el.id);$("layer-raster-paint").disabled=isLayerLocked(el.id)||isPaintProtected(el.id)||el.getAttribute("display")==="none";
  $("layer-raster-erase").disabled=$("layer-raster-paint").disabled||el.hasAttribute("data-vf-alpha-lock");$("layer-raster-fill").disabled=$("layer-raster-paint").disabled;$("layer-raster-tone").disabled=$("layer-raster-paint").disabled;$("layer-raster-duplicate").disabled=isLayerLocked(el.id);const merge=mergeRasterPair(svg,el);$("layer-raster-merge").disabled=!merge;$("layer-raster-merge").title=merge?"Merge into "+label(merge)+"; undo restores separate layers":"Requires adjacent normal-blend raster layers with identical registration and no mask or clip";$("layer-raster-convert").disabled=isLayerLocked(el.id)||isTiledRaster(el);$("layer-raster-convert").hidden=isTiledRaster(el);$("layer-raster-select").disabled=$("layer-raster-paint").disabled;$("layer-raster-color-select").disabled=$("layer-raster-paint").disabled;
 }
 $("layer-add-vector").onclick=()=>{$("add-shape").click();};$("layer-add-drawing").onclick=()=>$("drawing-layer-new").click();
 $("layer-add-raster").onclick=()=>{try{addRasterLayer(null,"Raster paint "+(rasterLayers(parse(state.svg)).length+1),true);focusRasterLayer(rasterSelected);activatePaintTool("raster-paint");}catch(e){status(e.message);}};
 $("layer-raster-name").onchange=()=>{$("raster-layer-name").value=$("layer-raster-name").value;$("raster-layer-name").dispatchEvent(new Event("change",{bubbles:true}));};
 $("layer-raster-opacity-apply").onclick=()=>{const f=$("layer-raster-opacity"),v=Number(f.value);if(!f.value.trim()||!Number.isFinite(v)||v<0||v>100)return status("Enter opacity from 0 to 100%.");$("raster-layer-opacity").value=v;$("raster-layer-opacity").dispatchEvent(new Event("change",{bubbles:true}));};
 for(const [id,action] of [["layer-raster-paint","raster-paint-mode"],["layer-raster-erase","raster-erase-mode"],["layer-raster-transform","raster-transform"],["layer-raster-up","raster-layer-up"],["layer-raster-down","raster-layer-down"],["layer-raster-remove","raster-layer-remove"]])$(id).onclick=()=>$(action).click();
 function chooseMaskTool(hide=false){const svg=parse(state.svg),el=rasterLayer(svg);if(!el||!layerRasterFocus||isLayerLocked(el.id)||isPaintProtected(el.id)||el.getAttribute("display")==="none")return status("Select an editable visible paint layer.");if(!rasterMask(svg,el)){$("raster-mask-add").click();if(!rasterMask(parse(state.svg),rasterLayer(parse(state.svg))))return;} $("raster-mask-target").value="mask";activatePaintTool(hide?"raster-erase":"raster-paint");render();status(hide?"Mask hide brush · black hides original pigment.":"Mask reveal brush · white reveals original pigment.");document.dispatchEvent(new Event("inklith-paint-return-to-canvas"));}
 $("layer-raster-mask").onclick=()=>chooseMaskTool(true);$("layer-raster-mask-hide").onclick=()=>chooseMaskTool(true);$("layer-raster-mask-reveal").onclick=()=>chooseMaskTool(false);$("layer-raster-mask-exit").onclick=()=>{$("raster-mask-target").value="paint";activatePaintTool("raster-paint");render();status("Pigment painting restored.");};
 $("raster-mask-target").addEventListener("change",()=>{cancelRasterStroke();render();});
 $("layer-fill-reference").onchange=()=>{fillReferenceId=$("layer-fill-reference").value;fillReferenceProject=state.id;cancelRasterFill();cancelRasterSelectionGesture();syncSelectionLiftControls();settingsChanged({target:{id:"layer-fill-reference"}});};
 $("layer-raster-protect").onchange=()=>{syncPaintProtection();if(!rasterSelected)return;const on=$("layer-raster-protect").checked;if(on){paintProtected.add(rasterSelected);cancelRasterStroke();}else paintProtected.delete(rasterSelected);render();status(on?"Raster paint protected for this project session; pixel and mask strokes blocked.":"Raster paint protection removed.");};
 function layerGroupPath(el,svg){
  const path=[];for(let p=el.parentElement;p&&p!==svg;p=p.parentElement){if(p.localName==="g")path.unshift({key:p.id||"@"+[...p.parentElement.children].indexOf(p),name:p.getAttribute("data-vf-label")||p.id||"Group"});}
  return {key:JSON.stringify(path.map(p=>p.key)),name:path.map(p=>p.name).join(" / ")||"Ungrouped"};
 }
 // Standalone, cached source composites preserve SVG masks, paint order and transforms.
 // No duplicate IDs enter the live DOM; the previews are local Blob URLs.
 let thumbnailSource=null,thumbnailBytes=0;const layerThumbnailCache=new Map();
 function compositeLayerThumbnail(svg,el){
  const sw=document.createElement("span");sw.className="object-swatch object-thumbnail";sw.setAttribute("aria-hidden","true");sw.title="Complete layer source preview (without procedural effects)";
  if(thumbnailSource!==state.svg){for(const url of layerThumbnailCache.values())if(url)URL.revokeObjectURL(url);layerThumbnailCache.clear();thumbnailBytes=0;thumbnailSource=state.svg;}
  if(!layerThumbnailCache.has(el.id)){
   let url=null;try{
    if(layerThumbnailCache.size>=64)throw Error("Preview count budget");
    const clone=el.cloneNode(true);clone.removeAttribute("display");clone.removeAttribute("visibility");
    const root=svg.cloneNode(false);root.removeAttribute("id");root.setAttribute("width","96");root.setAttribute("height","96");
    const roots=[...svg.children].filter(n=>n.localName==="defs").flatMap(n=>[...n.children]),byId=new Map(),included=new Set(),own=new Set([el,...el.querySelectorAll("[id]")].map(n=>n.id).filter(Boolean));
    for(const def of roots)for(const n of [def,...def.querySelectorAll("[id]")])if(n.id)byId.set(n.id,def);
    const inspect=n=>{for(const child of [n,...n.querySelectorAll("*")])for(const attr of child.attributes){
     if(attr.localName==="data-vf-owner")continue;const ref=localReference(attr.localName,attr.value.trim());if(!ref||own.has(ref))continue;
     const def=byId.get(ref);if(!def)throw Error("External paint reference");if(!included.has(def)){included.add(def);inspect(def);}
    }};
    inspect(el);const definition=node("defs");for(const def of roots)if(included.has(def))definition.append(def.cloneNode(true));if(definition.childNodes.length)root.append(definition);root.append(clone);
    const blob=new Blob([serial(root)],{type:"image/svg+xml"});if(blob.size>3500000||thumbnailBytes+blob.size>8000000)throw Error("Preview size budget");
    thumbnailBytes+=blob.size;url=URL.createObjectURL(blob);
   }catch{/* Never substitute a representative shape for a whole-layer composite. */}
   layerThumbnailCache.set(el.id,url);
  }
  const url=layerThumbnailCache.get(el.id);if(url){const im=document.createElement("img");im.alt="";im.src=url;im.className="whole-layer-preview";sw.append(im);}else{sw.textContent="—";sw.title="Composite preview unavailable (reference or preview budget).";}
  return sw;
 }
 function layerThumbnail(el,mounted){
  const sw=document.createElement("span");sw.className="object-swatch";sw.setAttribute("aria-hidden","true");
  const fill=el.getAttribute("fill");if(/^#[0-9a-f]{3,8}$/i.test(fill||""))sw.style.background=fill;
  if(!mounted)return sw;
  try{
   const box=mounted.getBBox();if(![box.x,box.y,box.width,box.height].every(Number.isFinite)||Math.max(box.width,box.height)<=0)return sw;
   const shape=node(el.localName),style=getComputedStyle(mounted);
   for(const key of ["d","x","y","width","height","rx","ry","cx","cy","r","x1","y1","x2","y2","points","fill-rule","stroke-linecap","stroke-linejoin"])if(el.hasAttribute(key))shape.setAttribute(key,el.getAttribute(key));
   const paint=v=>v==="none"||/^(?:#[0-9a-f]{3,8}|rgba?\([\d., %]+\))$/i.test(v)?v:"currentColor";
   shape.setAttribute("fill",paint(style.fill));shape.setAttribute("stroke",paint(style.stroke));const width=Math.max(0,parseFloat(style.strokeWidth)||0);shape.setAttribute("stroke-width",String(width));
   const size=Math.max(box.width,box.height),pad=Math.max(size*.12,width*.75,1),thumb=node("svg",{viewBox:[box.x-pad,box.y-pad,box.width+2*pad,box.height+2*pad].join(" "),preserveAspectRatio:"xMidYMid meet","aria-hidden":"true",focusable:"false"});thumb.append(shape);sw.style.background="";sw.classList.add("object-thumbnail");sw.append(thumb);
  }catch{/* Degenerate/unavailable source geometry retains the color swatch. */}
  return sw;
 }
 function filterLayerRows(){
  const query=$("layer-search").value.trim().toLowerCase();
  for(const group of $("object-list").querySelectorAll(".object-section")){
   const drawingId=group.dataset.drawingLayerId,open=!!query||(drawingId?expandedDrawingLayers.has(drawingId):!collapsedLayerGroups.has(group.dataset.groupKey)),parentMatch=!!drawingId&&(!query||group.dataset.search.includes(query));
   let matches=0;for(const row of group.querySelectorAll(".object-entry")){const match=!query||parentMatch||row.dataset.search.includes(query);row.hidden=!match||!open;if(match)matches++;}
   group.hidden=!matches&&!parentMatch;const header=group.querySelector(".object-group");header.setAttribute("aria-expanded",String(open));header.querySelector(".object-group-arrow").textContent=open?"▾":"▸";
  }
  for(const f of $("object-list").querySelectorAll(".layer-folder")){const body=f.querySelector(":scope > .layer-folder-body");body.hidden=closedLayerFolders.has(f.dataset.folderId)&&!query;f.hidden=!!query&&[...body.querySelectorAll(".object-section")].every(g=>g.hidden);}
 }
 function toggleComponentVisibility(id){
  try{const svg=parse(state.svg),el=lookup(svg,id);if(!el||!regions(svg).includes(el))throw Error("Component no longer available.");const hide=el.getAttribute("display")!=="none";if(hide)el.setAttribute("display","none");else el.removeAttribute("display");for(const g of svg.querySelectorAll("[data-vf-owner]"))if(g.getAttribute("data-vf-owner")===id){if(hide)g.setAttribute("display","none");else g.removeAttribute("display");}commit({...state,svg:serial(parse(serial(svg)))},selected);status(hide?"Component hidden.":"Component shown.");}catch(e){status(e.message);}
 }
 $("layer-search").oninput=filterLayerRows;
 $("layer-expand-all").onclick=()=>{collapsedLayerGroups.clear();for(const group of $("object-list").querySelectorAll("[data-drawing-layer-id]"))expandedDrawingLayers.add(group.dataset.drawingLayerId);filterLayerRows();};
 $("layer-collapse-all").onclick=()=>{expandedDrawingLayers.clear();for(const section of $("object-list").querySelectorAll(".object-section"))collapsedLayerGroups.add(section.dataset.groupKey);filterLayerRows();};
 // Reorder within a contiguous run of editable siblings; never reparent or move baked geometry.
 function reorderComponent(id,targetId,side){
  try{
   if(!id||!targetId||id===targetId)return false;
   const svg=parse(state.svg),source=lookup(svg,id),target=lookup(svg,targetId),editable=new Set(regions(svg));
   if(!source||!target||!editable.has(source)||!editable.has(target)||source.parentNode!==target.parentNode)throw Error("Reorder components within the same source group.");
   const parent=source.parentNode,order=[...parent.children],a=order.indexOf(source),b=order.indexOf(target),span=order.slice(Math.min(a,b),Math.max(a,b)+1);
   const owned=new Set([...svg.querySelectorAll("[data-vf-owner]")].map(g=>g.getAttribute("data-vf-owner")));
   if(span.some(el=>!editable.has(el)||el.closest("[data-vf-owner]")||owned.has(el.id)))throw Error("Cannot move across a group, raster layer or baked material boundary.");
   // List order is reversed SVG paint order: above means later in the SVG.
   const anchor=side==="above"?target.nextSibling:target;
   if(anchor===source||source.nextSibling===anchor)return false;
   parent.insertBefore(source,anchor);
   commit({...state,svg:serial(parse(serial(svg)))},selected);status("Component reordered. Undo restores the prior stacking order.");return true;
  }catch(e){status(e.message);return false;}
 }
 function wholeLayerStack(svg){
  return [...svg.children].filter(el=>!["defs","title","desc"].includes(el.localName)).map(el=>{
   const eligible=(isDrawingLayer(el,svg)||isRasterPaint(el))&&!el.hasAttribute("data-vf-owner");
   const ids=new Set([el.id,...regions(el).map(n=>n.id)]);ids.delete("");
   const externalOwned=[...svg.querySelectorAll("[data-vf-owner]")].some(n=>ids.has(n.getAttribute("data-vf-owner"))&&!el.contains(n));
   return {el,eligible:eligible&&!externalOwned,locked:[...ids].some(isLayerLocked)};
  });
 }
 function reorderWholeLayer(id,targetId,side){
  try{
   const svg=parse(state.svg),stack=wholeLayerStack(svg),from=stack.findIndex(e=>e.el.id===id),to=stack.findIndex(e=>e.el.id===targetId),index=wholeLayerMoveIndex(stack,from,to,side);
   if(index===null){status("Cannot reorder across locked or unsupported artwork boundaries, or the layer is already there.");return false;}
   const source=stack[from].el,remaining=stack.filter((_,i)=>i!==from),anchor=remaining[index]?.el||null;
   svg.insertBefore(source,anchor);commit({...state,svg:serial(parse(serial(svg)))},selected);status("Layer reordered. Undo restores the prior paint order.");return true;
  }catch(e){status(e.message);return false;}
 }
 function stepWholeLayer(id,side){
  const svg=parse(state.svg),stack=wholeLayerStack(svg),from=stack.findIndex(e=>e.el.id===id),to=from+(side==="above"?1:-1);
  if(wholeLayerMoveIndex(stack,from,to,side)===null){status("Layer is at a stacking boundary or locked.");return;}
  reorderWholeLayer(id,stack[to].el.id,side);
 }
 function stepComponent(id,direction){
  const svg=parse(state.svg),el=lookup(svg,id),other=direction==="above"?el?.nextElementSibling:el?.previousElementSibling;
  if(!other){status("Component is already at the edge of its group.");return;}
  reorderComponent(id,other.id,direction);
 }
 let layerReorderDrag=null;
 function bindLayerReorder(handle,id,whole=false){
  handle.addEventListener("pointerdown",e=>{
   if(e.button!==0||layerReorderDrag)return;e.preventDefault();e.stopPropagation();
   layerReorderDrag={pointer:e.pointerId,id,project:state.id,source:state.svg,startY:e.clientY,target:null,side:null};handle.setPointerCapture(e.pointerId);
  });
  const clear=()=>{for(const r of $("object-list").querySelectorAll(".object-drop-above,.object-drop-below"))r.classList.remove("object-drop-above","object-drop-below");};
  handle.addEventListener("pointermove",e=>{
   const g=layerReorderDrag;if(!g||g.pointer!==e.pointerId)return;e.preventDefault();clear();g.target=null;
   if(Math.abs(e.clientY-g.startY)<8)return;
   const hit=document.elementFromPoint(e.clientX,e.clientY),row=hit?.closest(whole?".drawing-layer-row,.object-entry":".object-entry");
   if(!row||!$("object-list").contains(row))return;
   const target=whole?(row.querySelector("[data-drawing-target]")?.dataset.drawingTarget||row.querySelector('.object-row[data-layer-type="raster"]')?.dataset.objectId):row.querySelector(".object-row")?.dataset.objectId;
   if(!target||target===g.id)return;const rect=row.getBoundingClientRect();g.target=target;g.side=e.clientY<rect.top+rect.height/2?"above":"below";row.classList.add("object-drop-"+g.side);
  });
  const finish=(e,cancel=false)=>{const g=layerReorderDrag;if(!g||g.pointer!==e.pointerId)return;layerReorderDrag=null;clear();if(!cancel&&g.target&&g.project===state.id&&g.source===state.svg)(whole?reorderWholeLayer:reorderComponent)(g.id,g.target,g.side);};
  handle.addEventListener("pointerup",e=>finish(e));handle.addEventListener("pointercancel",e=>finish(e,true));handle.addEventListener("lostpointercapture",e=>finish(e,true));
  handle.addEventListener("keydown",e=>{if(e.key==="ArrowUp"||e.key==="ArrowDown"){e.preventDefault();(whole?stepWholeLayer:stepComponent)(id,e.key==="ArrowUp"?"above":"below");}});
 }
 // Session-only secondary whole-layer marks. Never feed these into component transforms.
 function activeWholeLayer(){return layerRasterFocus?rasterSelected:drawingFocus;}
 function secondaryCandidates(svg){return [...drawingLayers(svg),...rasterLayers(svg).filter(el=>el.parentElement===svg&&!el.hasAttribute("data-vf-owner"))];}
 function syncSecondaryLayers(svg){
  const enabled=canvasFirstStudio(),ids=secondaryCandidates(svg).map(el=>el.id),valid=reconcileSecondaryLayers(secondaryLayers,ids,activeWholeLayer());
  secondaryLayers.clear();for(const id of valid)secondaryLayers.add(id);
  const controls=$("secondary-layer-controls");controls.hidden=!enabled;
  $("secondary-layer-mode").setAttribute("aria-pressed",String(secondaryMarkMode));$("secondary-layer-mode").textContent=secondaryMarkMode?"Done marking":"Mark layers";
  $("secondary-layer-count").textContent=secondaryLayers.size+" secondary "+(secondaryLayers.size===1?"layer":"layers")+(secondaryMarkMode?" · tap a layer to mark":"");
  for(const id of ["secondary-layer-clear","secondary-layer-hide","secondary-layer-show"])$(id).disabled=!secondaryLayers.size;
  $("secondary-layer-group").disabled=!enabled||new Set([activeWholeLayer(),...secondaryLayers].filter(id=>ids.includes(id))).size<2;
  $("whole-layer-transform").disabled=!enabled||!ids.includes(activeWholeLayer())&&!secondaryLayers.size;
 }
 function toggleSecondaryLayer(id){
  if(!canvasFirstStudio())return;
  if(wholeTransformIds){status("Finish the whole-layer transform before changing marks.");return;}
  const svg=parse(state.svg);
  if(id===activeWholeLayer()){status("The active painting layer stays separate from secondary marks.");return;}
  if(!secondaryCandidates(svg).some(el=>el.id===id))return;
  const focus=document.activeElement?.matches(".drawing-layer-select,.object-row");
  if(secondaryLayers.has(id))secondaryLayers.delete(id);else secondaryLayers.add(id);
  refreshControls();
  if(focus){const buttons=$("object-list").querySelectorAll(".drawing-layer-select,.object-row");[...buttons].find(el=>(el.dataset.drawingTarget||el.dataset.objectId)===id)?.focus({preventScroll:true});}
  status(secondaryLayers.size+" secondary layers marked. Active painting target unchanged.");
 }
 function markedVisibility(show){
  try{
   if(!canvasFirstStudio()||!secondaryLayers.size)return;
   const svg=parse(state.svg),stack=wholeLayerStack(svg),ids=reconcileSecondaryLayers(secondaryLayers,secondaryCandidates(svg).map(el=>el.id),activeWholeLayer());
   const entries=ids.map(id=>stack.find(entry=>entry.el.id===id));
   if(entries.some(entry=>!entry?.eligible||entry.locked))throw Error("Unlock marked layers or remove unsupported artwork dependencies before changing visibility.");
   let changed=0;for(const {el} of entries){const hidden=layerOwnHidden(el);if(hidden===!show)continue;setLayerOwnVisibility(svg,el,show);changed++;}
   if(!changed){status("Marked layers already have the requested visibility.");return;}
   commit({...state,svg:serial(parse(serial(svg)))},selected);status(changed+" marked layers "+(show?"shown":"hidden")+". Undo restores prior visibility.");
  }catch(err){status(err.message);}
 }
 $("secondary-layer-mode").onclick=()=>{secondaryMarkMode=!secondaryMarkMode;refreshControls();};
 $("secondary-layer-clear").onclick=()=>{secondaryLayers.clear();secondaryMarkMode=false;refreshControls();status("Secondary layer marks cleared.");};
 $("secondary-layer-hide").onclick=()=>markedVisibility(false);
 $("secondary-layer-show").onclick=()=>markedVisibility(true);
 $("secondary-layer-group").onclick=()=>{try{const svg=parse(state.svg),stack=wholeLayerStack(svg),wanted=new Set([activeWholeLayer(),...secondaryLayers].filter(Boolean)),entries=stack.filter(e=>wanted.has(e.el.id));if(entries.length!==wanted.size||entries.length<2||entries.some(e=>!e.eligible||e.locked))throw Error("Choose two or more adjacent unlocked whole layers.");const indices=entries.map(e=>stack.indexOf(e));if(indices.at(-1)-indices[0]+1!==indices.length)throw Error("Group members must be adjacent in paint order; reorder them first.");const name=$("layer-folder-name").value.trim().slice(0,100)||"Layer group";createLayerFolder(svg,{id:"folder-"+uid(),name,members:entries.map(e=>e.el.id)});const next=serial(parse(serial(svg)));secondaryLayers.clear();secondaryMarkMode=false;$("layer-folder-name").value="";commit({...state,svg:next},selected);status("Grouped "+entries.length+" layers without changing paint order or pixels.");}catch(e){status(e.message);}};

 function wholeTransformEntries(svg,ids){
  const stack=wholeLayerStack(svg),entries=ids.map(id=>stack.find(e=>e.el.id===id));
  if(!entries.length||entries.some(e=>!e?.eligible||e.locked||e.el.closest('[display="none"],[visibility="hidden"]')))throw Error("Select visible, unlocked whole layers without external owned artwork.");
  for(const {el} of entries){const graph=drawingReferenceGraph(svg,el);if(externalLayerReferences(graph.layerIds,graph.references).length)throw Error("Other artwork references this layer; independent transformation is not supported.");}
  return entries.map(e=>e.el);
 }
 function beginWholeLayerTransform(ids){
  try{
   const svg=parse(state.svg);
   wholeTransformEntries(svg,ids);clearLayerIsolation();layerSet.clear();selected=null;rasterTransformActive=false;wholeTransformIds=ids;transformSession=null;secondaryMarkMode=false;setMode("move");
   // Existing transform handles, toolbar commands and history are the single engine.
   if(document.body.classList.contains("phone-shell"))setPhoneSheet("canvas");
   else if(mobileMedia.matches){if(!document.body.classList.contains("mobile-controls-closed"))$("mobile-controls").click();}
   else if(!document.body.classList.contains("inspector-collapsed"))$("inspector-toggle").click();
   status(ids.length+" whole layers selected for transformation. Done exits this transform scope.");
  }catch(err){wholeTransformIds=null;status(err.message);}
 }
 $("whole-layer-transform").onclick=()=>{if(!canvasFirstStudio())return;const svg=parse(state.svg),available=secondaryCandidates(svg).map(el=>el.id);beginWholeLayerTransform(orderedLayerHits([activeWholeLayer(),...secondaryLayers],available));};
 // Explicit one-shot layer picking uses the actual painted browser hit stack.
 // A raster hit is its image rectangle, not a decoded alpha-pixel hit.
 function cancelLayerPick(){layerPickMode=false;layerPickGesture=null;layerPickBase=null;$("selection-layer-pick").setAttribute("aria-pressed","false");$("layer-pick-options").hidden=true;$("layer-pick-choice").replaceChildren();}
 function startLayerPick(){if(!canvasFirstStudio())return;if(layerPickMode){cancelLayerPick();return;}clearLayerIsolation();setMode("select");layerPickMode=true;layerPickBase=state;$("selection-layer-pick").setAttribute("aria-pressed","true");status("Tap artwork to pick its whole layer. Overlap choices appear below.");}
 $("selection-layer-pick").onclick=startLayerPick;
 $("layer-pick-cancel").onclick=cancelLayerPick;
 function choosePickedLayer(id){
  if(layerPickBase!==state||!canvasFirstStudio()){cancelLayerPick();status("Artwork changed; pick again.");return;}
  const svg=parse(state.svg),el=secondaryCandidates(svg).find(n=>n.id===id);cancelLayerPick();if(!el)return;
  if(isRasterPaint(el))focusRasterLayer(id);else focusDrawingLayer(id);status("Picked "+label(el)+".");
 }
 $("layer-pick-apply").onclick=()=>choosePickedLayer($("layer-pick-choice").value);
 function finishLayerPick(e){
  const g=layerPickGesture;if(!g||g.id!==e.pointerId)return false;layerPickGesture=null;
  if(!layerPickMode||layerPickBase!==state||Math.hypot(e.clientX-g.x,e.clientY-g.y)>8)return true;
  const source=parse(state.svg),available=secondaryCandidates(source).map(el=>el.id),live=$("stage").querySelector("svg");
  const hits=document.elementsFromPoint(e.clientX,e.clientY).filter(el=>live.contains(el)).map(el=>{
   const owner=el.closest("[data-vf-owner]")?.getAttribute("data-vf-owner");let sourceEl=lookup(source,owner||el.closest("[id]")?.id);
   while(sourceEl&&sourceEl.parentElement!==source)sourceEl=sourceEl.parentElement;return sourceEl?.id;
  });
  const ids=orderedLayerHits(hits,available);
  if(!ids.length){status("No eligible drawing or raster layer at this point. Tap artwork again.");return true;}
  if(ids.length===1){choosePickedLayer(ids[0]);return true;}
  $("layer-pick-choice").replaceChildren(...ids.map(id=>new Option(label(lookup(source,id)),id)));$("layer-pick-options").hidden=false;status("Multiple layers hit. Choose the intended layer.");return true;
 }
 document.addEventListener("keydown",e=>{if($("shape-picker-dialog").open)return;if(e.key==="Escape"&&layerPickMode){cancelLayerPick();e.preventDefault();e.stopPropagation();}},true);
 function bindWholeLayerGesture(main,id,actions=null,raster=false){
  let gesture=null,suppress=false,suppressTimer=null;
  function consume(e){suppress=true;main.dataset.gestureSuppress="true";clearTimeout(suppressTimer);suppressTimer=setTimeout(()=>{suppress=false;delete main.dataset.gestureSuppress;},400);e.preventDefault();}
  main.addEventListener("pointerdown",e=>{
   if(!gesture&&e.isPrimary){suppress=false;delete main.dataset.gestureSuppress;clearTimeout(suppressTimer);}
   if(e.button!==0||!["touch","pen"].includes(e.pointerType))return;
   if(!gesture){if(!e.isPrimary)return;suppress=false;delete main.dataset.gestureSuppress;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,time:performance.now(),scroll:false,points:new Map([[e.pointerId,{x:e.clientX,y:e.clientY,dx:0,dy:0,up:false}]]),pair:false,cancelled:false};return;}
   const g=gesture;if(e.pointerType!=="touch"||g.points.size!==1||performance.now()-g.time>280||g.scroll){g.cancelled=true;return;}
   g.pair=true;g.points.set(e.pointerId,{x:e.clientX,y:e.clientY,dx:0,dy:0,up:false});e.preventDefault();
  });
  function update(e){const g=gesture,p=g?.points.get(e.pointerId);if(!p)return null;p.dx=e.clientX-p.x;p.dy=e.clientY-p.y;if(layerRowGesture(p.dx,p.dy)==="scroll")g.scroll=true;return p;}
  main.addEventListener("pointermove",update);
  main.addEventListener("pointerup",e=>{
   const g=gesture,p=update(e);if(!g||!p)return;p.up=true;
   if(g.pair){consume(e);if([...g.points.values()].some(q=>!q.up))return;gesture=null;if(g.cancelled||g.scroll)return;
    const pts=[...g.points.values()],still=pts.every(q=>Math.hypot(q.dx,q.dy)<=10),right=pts.every(q=>q.dx>=30&&q.dx>=1.5*Math.abs(q.dy))&&pts.reduce((n,q)=>n+q.dx,0)/2>=40;
    try{
     if(raster&&right){const el=lookup(parse(state.svg),id);if(!el||isLayerLocked(id))throw Error("Unlock this raster layer before changing alpha lock.");setRasterAlphaLock(!el.hasAttribute("data-vf-alpha-lock"),id);}
     else if(still&&performance.now()-g.time>=450&&raster){if(rasterSelected!==id||!layerRasterFocus)focusRasterLayer(id);selectLayerAlpha(false,"replace");}
     else if(still&&actions)actions();
    }catch(err){status(err.message);}return;
   }
   gesture=null;if(g.cancelled||g.scroll)return;const kind=layerRowGesture(e.clientX-g.x,e.clientY-g.y);if(kind==="secondary"||(kind==="actions"&&actions)){consume(e);if(kind==="secondary")toggleSecondaryLayer(id);else actions();}
  });
  for(const event of ["pointercancel","lostpointercapture"])main.addEventListener(event,e=>{if(gesture?.points.has(e.pointerId)&&!gesture.points.get(e.pointerId).up){if(gesture.pair)consume(e);gesture=null;}});
  // Clear a suppressed browser synthetic click even on the currently selected row.
  main.addEventListener("click",e=>{if(suppress){suppress=false;delete main.dataset.gestureSuppress;e.preventDefault();e.stopImmediatePropagation();}},{capture:true});
  return e=>{if(suppress){suppress=false;delete main.dataset.gestureSuppress;return true;}if(canvasFirstStudio()&&(secondaryMarkMode||e.shiftKey)){toggleSecondaryLayer(id);return true;}return false;};
 }
 function renderDrawingLayerSection(svg,g,mounted){
  const id=g.id,name=label(g),members=regions(g),active=drawingFocus===id&&!layerRasterFocus,locked=isLayerLocked(id),hidden=layerOwnHidden(g),inherited=g.hasAttribute(FOLDER_DISPLAY_ATTR),opacity=Math.round(Number(g.getAttribute("opacity")??1)*100);
  const section=document.createElement("div");section.className="object-section drawing-layer-section";section.dataset.drawingLayerId=id;section.dataset.groupKey=JSON.stringify([id]);section.dataset.search=(folderPathForLayer(svg,id).map(f=>f.name).join(" ")+" "+name+" vector layer").toLowerCase();
  const row=document.createElement("div");row.className="drawing-layer-row";row.dataset.active=String(active);row.dataset.isolated=String(layerIsolation?.id===id);
  const btn=(cls,text,aria,fn)=>{const b=document.createElement("button");b.type="button";b.className=cls;b.textContent=text;b.setAttribute("aria-label",aria);b.onclick=fn;return b;};
  const expand=btn("object-group drawing-layer-expand","", "Expand or collapse "+name,()=>{if(expandedDrawingLayers.has(id))expandedDrawingLayers.delete(id);else expandedDrawingLayers.add(id);$("layer-search").value="";filterLayerRows();});
  const arrow=document.createElement("span");arrow.className="object-group-arrow";expand.append(arrow);
  function openActions(){try{if(!active)focusDrawingLayer(id);drawingLayerContext=id;refreshControls();}catch(err){status(err.message);}}
  let intercept=()=>false;
  const main=btn("drawing-layer-select","", "Select drawing layer "+name,e=>{if(intercept(e))return;try{if(active&&drawingLayerContext===id){drawingLayerContext=null;refreshControls();}else if(active)openActions();else{drawingLayerContext=null;focusDrawingLayer(id);}}catch(err){status(err.message);}});
  main.addEventListener("contextmenu",e=>{e.preventDefault();e.stopPropagation();openActions();});
  intercept=bindWholeLayerGesture(main,id,openActions);
  row.dataset.secondary=String(secondaryLayers.has(id));main.title="Tap to select; swipe right or Shift-click to mark a secondary layer";if(secondaryLayers.has(id))main.setAttribute("aria-label","Select drawing layer "+name+" (secondary marked)");
  main.dataset.drawingTarget=id;main.setAttribute("aria-pressed",String(active));main.setAttribute("aria-expanded",String(active&&drawingLayerContext===id));
  const thumb=compositeLayerThumbnail(svg,g);thumb.classList.add("drawing-layer-thumb");
  const words=document.createElement("span"),title=document.createElement("strong"),meta=document.createElement("small");title.textContent=name;meta.textContent="Vector · "+members.length+(members.length===1?" component":" components")+(inheritedLayerLocked(id)?" · Parent locked":locked?" · Locked":"")+(hidden?" · Hidden":inherited?" · Hidden by folder":"")+(layerIsolation?.id===id?" · Isolated":"")+(secondaryLayers.has(id)?" · Marked":"");words.append(title,meta);main.append(thumb,words);
  const alpha=btn("drawing-layer-alpha",opacity+"%","Layer actions and opacity for "+name,openActions);alpha.title="Layer actions · opacity";alpha.setAttribute("aria-expanded",String(active&&drawingLayerContext===id));
  const eye=btn("drawing-layer-eye","", (hidden?"Show ":"Hide ")+name,()=>editDrawingGroup(id,el=>setLayerOwnVisibility(el.ownerSVGElement,el,hidden),"Vector layer visibility updated."));
  const icon=node("svg",{viewBox:"0 0 24 24",width:20,height:20,fill:"none",stroke:"currentColor","stroke-width":1.7,"stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"});icon.append(node("path",{d:"M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"}),node("circle",{cx:12,cy:12,r:3}));if(hidden)icon.append(node("path",{d:"M3 3L21 21"}));eye.append(icon);eye.disabled=locked;
  row.append(expand,main,alpha,eye);section.append(row);
  if(active&&drawingLayerContext===id){
   const context=document.createElement("div");context.className="drawing-layer-actions";
   const rename=document.createElement("input");rename.type="text";rename.maxLength=100;rename.value=name;rename.disabled=locked;rename.setAttribute("aria-label","Rename drawing layer "+name);rename.onchange=()=>editDrawingGroup(id,el=>el.setAttribute("data-vf-label",rename.value.trim().slice(0,100)||"Vector layer"),"Vector layer renamed.");
   const range=document.createElement("input");range.type="range";range.min="0";range.max="100";range.step="1";range.value=String(opacity);range.disabled=locked;range.setAttribute("aria-label","Drawing layer opacity "+name);bindDrawingOpacity(range,alpha,id);
   const inheritedProtection=inheritedLayerLocked(id),lock=btn("drawing-layer-lock-action",inheritedProtection?"Parent locked":locked?"Unlock":"Lock",(inheritedProtection?"Protected by parent ":locked?"Unlock ":"Lock ")+name,()=>toggleLayerLock(id));lock.disabled=inheritedProtection;lock.setAttribute("aria-pressed",String(locked));
   const close=btn("drawing-layer-close","Done","Close drawing layer actions",()=>{drawingLayerContext=null;refreshControls();});
   const stack=wholeLayerStack(svg),from=stack.findIndex(e=>e.el.id===id);
   const up=btn("drawing-layer-step","Move up","Move "+name+" up",()=>stepWholeLayer(id,"above")),down=btn("drawing-layer-step","Move down","Move "+name+" down",()=>stepWholeLayer(id,"below"));
   up.disabled=wholeLayerMoveIndex(stack,from,from+1,"above")===null;down.disabled=wholeLayerMoveIndex(stack,from,from-1,"below")===null;
   const grip=btn("drawing-layer-reorder","Drag to reorder","Drag to reorder "+name,()=>{});grip.disabled=up.disabled&&down.disabled;grip.title="Drag onto another layer, or use arrow keys";bindLayerReorder(grip,id,true);
   const isolate=btn("drawing-layer-isolate",layerIsolation?.id===id?"Exit isolation":"Isolate",layerIsolation?.id===id?"Exit isolation for "+name:"Isolate "+name,()=>toggleLayerIsolation(id));isolate.disabled=hidden&&layerIsolation?.id!==id;isolate.setAttribute("aria-pressed",String(layerIsolation?.id===id));
   const protectedMember=locked||members.some(el=>isLayerLocked(el.id));
   const duplicate=btn("drawing-layer-copy","Duplicate","Duplicate "+name,()=>duplicateDrawingGroup(id));
   const remove=btn("drawing-layer-delete","Delete","Delete "+name,()=>{if(window.confirm("Delete "+name+" and its "+members.length+" components? Undo can restore this layer."))deleteDrawingGroup(id);});
   duplicate.disabled=remove.disabled=protectedMember;
   const blendLabel=document.createElement("label"),blend=document.createElement("select");blendLabel.textContent="Blend";blend.setAttribute("aria-label","Drawing layer blend "+name);populateBlendOptions(blend);blend.value=readLayerBlendStyle(g.getAttribute("style"));blend.disabled=locked;blend.onchange=()=>editDrawingGroup(id,el=>writeLayerBlend(el,blend.value),"Drawing layer blend updated.");blendLabel.append(blend);const clipLabel=document.createElement("label"),clip=document.createElement("select");clipLabel.textContent="Clipping";clip.setAttribute("aria-label","Drawing layer clipping "+name);syncClipOptions(clip,svg,g,locked);clip.onchange=()=>editDrawingGroup(id,el=>setClip(el,clip.value),"Drawing layer clipping updated.");clipLabel.append(clip);context.append(rename,range,blendLabel,clipLabel,lock,close,up,down,grip,isolate,duplicate,remove);section.append(context);
  }
  return section;
 }
 const closedLayerFolders=new Set(),openLayerFolderActions=new Set(),folderDraftMembers=new Set();let folderDraftProject=null;
 function changeFolder(id,action){try{const svg=parse(state.svg),folders=readLayerFolders(svg),folder=folders.find(f=>f.id===id);if(!folder)throw Error("Layer folder no longer exists.");action(svg,folders,folder);writeLayerFolders(svg,folders);commit({...state,svg:serial(parse(serial(svg)))},selected);status("Layer folder updated. Undo restores the previous arrangement.");}catch(e){status(e.message);}}
 function folderVisibility(id,show){changeFolder(id,(svg,folders,f)=>{const entries=wholeLayerStack(svg).filter(e=>f.members.includes(e.el.id));if(entries.some(e=>e.locked||!e.eligible))throw Error("Unlock folder layers before changing visibility.");setFolderHidden(svg,id,!show);folders.splice(0,folders.length,...readLayerFolders(svg));});}
 function moveLayerFolder(id,direction){try{const svg=parse(state.svg),folders=readLayerFolders(svg),folder=folders.find(f=>f.id===id);if(!folder)throw Error("Layer folder no longer exists.");const stack=wholeLayerStack(svg),positions=folder.members.map(m=>stack.findIndex(e=>e.el.id===m)),lo=Math.min(...positions),hi=Math.max(...positions),neighbor=stack[direction>0?hi+1:lo-1];if(!neighbor)throw Error("Folder is already at the edge of its stack.");const parent=folder.parentId??null,path=folderPathForLayer(svg,neighbor.el.id);if(parent&&!path.some(f=>f.id===parent))throw Error("Cannot move a subgroup outside its parent folder.");const sibling=path.find(f=>(f.parentId??null)===parent),neighborIds=sibling?.members||[neighbor.el.id];const moving=stack.filter(e=>folder.members.includes(e.el.id)),other=stack.filter(e=>neighborIds.includes(e.el.id));if(!moving.length||!other.length||[...moving,...other].some(e=>e.locked||!e.eligible))throw Error("Unlock both adjacent layer units before moving.");const anchor=direction>0?other.at(-1).el.nextSibling:other[0].el;for(const item of moving)svg.insertBefore(item.el,anchor);const next=serial(parse(serial(svg)));commit({...state,svg:next},selected);status("Folder moved as a unit; member order and editable pixels preserved.");}catch(e){status(e.message);}}
 function renderFolderMaker(svg){if(folderDraftProject!==state.id){folderDraftProject=state.id;folderDraftMembers.clear();closedLayerFolders.clear();openLayerFolderActions.clear();}const host=$("layer-folder-members"),available=wholeLayerStack(svg).filter(e=>e.eligible&&!e.locked);host.replaceChildren();for(const e of available){const labelEl=document.createElement("label"),input=document.createElement("input");input.type="checkbox";input.checked=folderDraftMembers.has(e.el.id);input.setAttribute("aria-label","Folder member "+label(e.el));input.onchange=()=>{if(input.checked)folderDraftMembers.add(e.el.id);else folderDraftMembers.delete(e.el.id);$("layer-folder-create").disabled=folderDraftMembers.size<2;};const path=folderPathForLayer(svg,e.el.id).map(f=>f.name).join(" / ");labelEl.append(input,document.createTextNode(" "+label(e.el)+(path?" · "+path:"")));host.append(labelEl);}for(const id of folderDraftMembers)if(!available.some(e=>e.el.id===id))folderDraftMembers.delete(id);$("layer-folder-create").disabled=folderDraftMembers.size<2;}
 $("layer-folder-create").onclick=()=>{try{const svg=parse(state.svg),ids=wholeLayerStack(svg).filter(e=>folderDraftMembers.has(e.el.id)&&e.eligible&&!e.locked).map(e=>e.el.id);if(ids.length<2)throw Error("Choose at least two adjacent unlocked whole layers.");createLayerFolder(svg,{id:"folder-"+uid(),name:$("layer-folder-name").value.trim().slice(0,100)||"Layer folder",members:ids});const next=serial(parse(serial(svg)));folderDraftMembers.clear();$("layer-folder-name").value="";$("layer-folders-create").open=false;commit({...state,svg:next},selected);status("Layer folder created without changing paint order or raster pixels.");}catch(e){status(e.message);}};
 function makeFolderSection(svg,folder){const wrap=document.createElement("div"),header=document.createElement("div"),body=document.createElement("div"),toggle=document.createElement("button"),actions=document.createElement("div");wrap.className="layer-folder";wrap.dataset.folderId=folder.id;header.className="layer-folder-heading";body.className="layer-folder-body";const protection=folderLockState(svg,folder.id);if(folder.parentId)wrap.classList.add("layer-folder-nested");toggle.type="button";toggle.className="layer-folder-toggle";toggle.textContent=(closedLayerFolders.has(folder.id)?"▸ ":"▾ ")+folder.name+" · "+folder.members.length+(folder.hidden?" · Hidden":"")+(protection.inherited?" · Parent locked":protection.own?" · Locked":"");toggle.setAttribute("aria-expanded",String(!closedLayerFolders.has(folder.id)));toggle.onclick=()=>{if(closedLayerFolders.has(folder.id))closedLayerFolders.delete(folder.id);else closedLayerFolders.add(folder.id);refreshControls();};const menu=document.createElement("button");menu.type="button";menu.className="layer-folder-action-toggle";menu.textContent="⋯";menu.setAttribute("aria-label","Folder actions "+folder.name);menu.setAttribute("aria-expanded",String(openLayerFolderActions.has(folder.id)));menu.onclick=()=>{const opening=!openLayerFolderActions.has(folder.id);openLayerFolderActions.clear();for(const el of $("object-list").querySelectorAll(".layer-folder-actions"))el.hidden=true;for(const button of $("object-list").querySelectorAll(".layer-folder-action-toggle"))button.setAttribute("aria-expanded","false");if(opening)openLayerFolderActions.add(folder.id);actions.hidden=!opening;menu.setAttribute("aria-expanded",String(opening));};header.append(toggle,menu);wrap.append(header,actions,body);actions.className="layer-folder-actions";actions.dataset.protection=protection.locked?"locked":"editable";actions.hidden=!openLayerFolderActions.has(folder.id);
  const add=(title,fn,disabled=protection.locked)=>{const b=document.createElement("button");b.type="button";b.textContent=title;b.setAttribute("aria-label",title+" "+folder.name);b.onclick=fn;b.disabled=disabled;actions.append(b);};add(protection.inherited?"Parent locked":protection.own?"Unlock folder":"Lock folder",()=>toggleFolderLock(folder.id),protection.inherited);if(protection.locked){const hint=document.createElement("p");hint.className="folder-protection-hint hint";hint.textContent=protection.inherited?"Unlock the parent folder to edit these layers.":"Unlock to edit this folder. Independent layer locks will be retained.";actions.append(hint);}add("Hide",()=>folderVisibility(folder.id,false));add("Show",()=>folderVisibility(folder.id,true));add("Transform",()=>beginWholeLayerTransform(folder.members));add("Move up",()=>moveLayerFolder(folder.id,1));add("Move down",()=>moveLayerFolder(folder.id,-1));add("Dissolve",()=>changeFolder(folder.id,(svg,fs,f)=>{dissolveLayerFolder(svg,f.id);fs.splice(0,fs.length,...readLayerFolders(svg));}));const rename=document.createElement("input");rename.type="text";rename.maxLength=100;rename.value=folder.name;rename.disabled=protection.locked;rename.setAttribute("aria-label","Rename folder "+folder.name);rename.onchange=()=>changeFolder(folder.id,(svg,fs,f)=>{f.name=rename.value.trim().slice(0,100)||"Layer folder";});actions.append(rename);return {wrap,body};}
 function renderObjectList(svg,list){
  if(layerProject!==state.id){layerSet.clear();collapsedLayerGroups.clear();layerRasterFocus=false;$("layer-search").value="";layerProject=state.id;}if(selected)layerRasterFocus=false;syncPaintProtection();
  const available=new Set(list.map(el=>el.id));for(const id of layerSet)if(!available.has(id))layerSet.delete(id);
  const target=$("object-list"),frag=document.createDocumentFragment(),mounted=new Map([...$("stage").querySelectorAll("svg [id]")].map(el=>[el.id,el]));let lastGroup=null,section=null,previewCount=0;
  syncDrawingFocus(svg);syncSecondaryLayers(svg);renderFolderMaker(svg);const folders=new Map();function appendSection(section,el){let root=el;while(root.parentElement&&root.parentElement!==svg)root=root.parentElement;const path=folderPathForLayer(svg,root.id);let host=frag;for(const folder of path){if(!folders.has(folder.id)){const f=makeFolderSection(svg,folder);folders.set(folder.id,f);host.append(f.wrap);}host=folders.get(folder.id).body;}host.append(section);}
  const editable=new Set([...list,...rasterLayers(svg)]),stack=[...svg.children].reverse().flatMap(el=>{
   const descendants=[...el.querySelectorAll(shapes+',image[data-vf-raster="paint"]')].filter(n=>editable.has(n)).reverse();
   if(canvasFirstStudio()&&isDrawingLayer(el,svg))return [el,...descendants];
   return editable.has(el)?[el,...descendants]:descendants;
  });
  if(layerRasterFocus&&!rasterLayers(svg).some(el=>el.id===rasterSelected))layerRasterFocus=false;
  for(const el of stack){
   if(canvasFirstStudio()&&isDrawingLayer(el,svg)){section=renderDrawingLayerSection(svg,el,mounted);appendSection(section,el);lastGroup=section.dataset.groupKey;continue;}
   const parent=canvasFirstStudio()?el.closest('g[id^="vf-drawing-layer-"]'):null,group=isDrawingLayer(parent,svg)?{key:JSON.stringify([parent.id]),name:label(parent)}:layerGroupPath(el,svg),raster=isRasterPaint(el);
   let folderRoot=el;while(folderRoot.parentElement&&folderRoot.parentElement!==svg)folderRoot=folderRoot.parentElement;const enclosingFolder=folderForLayer(svg,folderRoot.id);if(enclosingFolder&&!isDrawingLayer(parent,svg)){group.key=JSON.stringify([enclosingFolder.id,group.key]);if(group.name==="Ungrouped")group.name="Layers";}
   if(lastGroup!==group.key){section=document.createElement("div");section.className="object-section";section.dataset.groupKey=group.key;const h=document.createElement("button");h.type="button";h.className="object-group";const arrow=document.createElement("span");arrow.className="object-group-arrow";arrow.setAttribute("aria-hidden","true");const title=document.createElement("span");title.textContent=group.name;h.append(arrow,title);h.onclick=()=>{if($("layer-search").value.trim())$("layer-search").value="";if(collapsedLayerGroups.has(group.key))collapsedLayerGroups.delete(group.key);else collapsedLayerGroups.add(group.key);filterLayerRows();};section.append(h);appendSection(section,el);lastGroup=group.key;}
   const hidden=raster?layerOwnHidden(el):el.getAttribute("display")==="none",inherited=raster&&el.hasAttribute(FOLDER_DISPLAY_ATTR),locked=isLayerLocked(el.id),b=document.createElement("button");b.type="button";b.className="object-row";b.dataset.layerType=raster?"raster":"vector";b.setAttribute("aria-pressed",String(raster?layerRasterFocus&&el.id===rasterSelected:el.id===selected));b.dataset.objectId=el.id;
   let sw;if(raster){sw=compositeLayerThumbnail(svg,el);}else sw=layerThumbnail(el,previewCount++<96?mounted.get(el.id):null);
   const t=document.createElement("span");t.textContent=(hidden?"Hidden · ":inherited?"Folder hidden · ":"")+label(el)+(raster?" · Raster"+(isPaintProtected(el.id)?" · Paint protected":""):"")+(inheritedLayerLocked(el.id)?" · Parent locked":locked?" · Locked":"");b.append(sw,t);
   const secondaryRaster=raster&&canvasFirstStudio()&&el.parentElement===svg&&!el.hasAttribute("data-vf-owner"),interceptRaster=secondaryRaster?bindWholeLayerGesture(b,el.id,()=>{if(!layerRasterFocus||rasterSelected!==el.id)focusRasterLayer(el.id);document.dispatchEvent(new CustomEvent("inklith-layer-gesture-actions",{detail:{id:el.id}}));},true):()=>false;
   if(secondaryRaster){b.dataset.secondary=String(secondaryLayers.has(el.id));b.title="Tap to select; one-finger swipe right marks, two-finger swipe right alpha-locks, two-finger tap opens actions, two-finger hold selects pigment";if(secondaryLayers.has(el.id))t.textContent+=" · Marked";}
   b.onclick=e=>{if(interceptRaster(e))return;closeReview();if(raster){focusRasterLayer(el.id);return;}const experience=canvasFirstStudio(),next=layerEditingMode(mode,"vector"),wasRasterTransform=rasterTransformActive;drawingLayerContext=null;layerRasterFocus=false;
    if(experience){rasterTransformActive=false;if(next==="move"||next==="select"){layerSet.clear();layerSet.add(el.id);}else{layerSet.clear();}select(el.id);if(next!==mode||wasRasterTransform)setMode(next);}
    else{if(["raster-paint","raster-erase"].includes(mode)||wasRasterTransform)setMode("select");if(mode==="move"||mode==="select"&&document.body.classList.contains("experience")){layerSet.clear();layerSet.add(el.id);}select(el.id);}
   };
   const row=document.createElement("div");row.className="object-entry";row.dataset.search=(folderPathForLayer(svg,folderRoot.id).map(f=>f.name).join(" ")+" "+group.name+" "+label(el)+" "+el.localName).toLowerCase();
   const check=document.createElement("input");check.type="checkbox";check.checked=!raster&&layerSet.has(el.id);check.disabled=raster;check.setAttribute("aria-label",raster?"Raster layers are not eligible for vector batch operations":"Include "+label(el)+" in batch");check.onchange=()=>{if(check.checked)layerSet.add(el.id);else layerSet.delete(el.id);$("layer-count").textContent=layerSet.size+" components selected for batch";drawTransforms();persistWorkingSelection();};
   const eye=document.createElement("button");eye.type="button";eye.className="object-visibility";eye.setAttribute("aria-label",(hidden?"Show ":"Hide ")+label(el));eye.title=(hidden?"Show":"Hide")+" component";
   const icon=node("svg",{viewBox:"0 0 24 24",width:20,height:20,fill:"none",stroke:"currentColor","stroke-width":1.7,"stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"});icon.append(node("path",{d:"M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"}),node("circle",{cx:12,cy:12,r:3}));if(hidden)icon.append(node("path",{d:"M3 3L21 21"}));eye.append(icon);eye.onclick=()=>{if(!raster)return toggleComponentVisibility(el.id);try{const next=parse(state.svg),image=lookup(next,el.id);if(!image||!rasterLayers(next).includes(image))throw Error("Raster layer no longer available.");setLayerOwnVisibility(next,image,layerOwnHidden(image));rasterCommit(next,"Raster visibility updated.");}catch(e){status(e.message);}};const grip=document.createElement("button");grip.type="button";grip.className="object-reorder";grip.textContent="⋮⋮";grip.title="Drag to reorder, or use arrow keys";grip.setAttribute("aria-label","Reorder "+label(el));if(raster&&secondaryRaster){grip.disabled=locked;bindLayerReorder(grip,el.id,true);}else if(raster){grip.disabled=true;grip.title="Select raster layer to use its stacking controls";}else bindLayerReorder(grip,el.id);const lock=document.createElement("button");lock.type="button";lock.className="object-lock";lock.title=inheritedLayerLocked(el.id)?"Protected by parent layer or folder":locked?"Unlock layer":"Lock layer";lock.disabled=inheritedLayerLocked(el.id);lock.setAttribute("aria-label",(inheritedLayerLocked(el.id)?"Protected by parent ":locked?"Unlock ":"Lock ")+label(el));lock.setAttribute("aria-pressed",String(locked));const li=node("svg",{viewBox:"0 0 24 24",width:19,height:19,fill:"none",stroke:"currentColor","stroke-width":1.7,"stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"});li.append(node("rect",{x:5,y:10,width:14,height:11,rx:2}),node("path",{d:locked?"M8 10V7a4 4 0 0 1 8 0v3":"M8 10V7a4 4 0 0 1 7-2"}));lock.append(li);lock.onclick=()=>toggleLayerLock(el.id);const more=document.createElement("button");more.type="button";more.className="object-more";more.textContent="⋯";more.title="Layer actions";more.setAttribute("aria-label","Actions for "+label(el));more.setAttribute("aria-expanded","false");row.append(check,b,eye,grip,lock,more);section.append(row);
  }
  target.replaceChildren(frag);filterLayerRows();syncRasterInspector(svg);renderDrawingLayers(svg);$("layer-count").textContent=layerSet.size+" components selected for batch";
 }

 // Local and transient; never send reports through the share or Director audit paths.
 const diagnosticLabel=document.querySelector(".ik-edition em");
 const diagnosticCore=createDiagnosticCore({level:"OFF",version:diagnosticLabel?.textContent.trim().split(" ")[0],sourceRevision:diagnosticLabel?.title.match(/^Build ([a-f0-9]{40})$/)?.[1]});
 invalidateArtwork3D=installProceduralGeometry($("procedural-geometry"),download,diagnosticCore,()=>{
  const svg=parse(state.svg), ids=currentObjectIds();
  if(ids.length!==1)throw Error("Select exactly one vector shape.");
  return precisionOperand(lookup(svg,ids[0]),svg);
 },()=>motionProjectIdentity(structuredClone(state)),()=>{
  const svg=parse(state.svg),ids=new Set(layerSet.size>=2?[...layerSet]:currentObjectIds()),els=regions(svg).filter(el=>ids.has(el.id));
  if(els.length!==ids.size||els.length<2)throw Error("Select two or more individual closed components.");
  const refs=logicalReferenceIndex(logicalRegistry(svg)),owners=new Map();
  for(const el of els){const ref=refs.owner(el.id);if(ref&&!owners.has(ref.object.id))owners.set(ref.object.id,el.id);}
  return els.map((el,i)=>{
   let fill=el.getAttribute("fill")||"";if(!/^#[0-9a-f]{6}$/i.test(fill)||state.effects?.[el.id]||lockChain(el,svg).some(n=>isLayerLocked(n.id)))throw Error("Only editable solid-color components without baked effects are supported.");
   const ref=refs.owner(el.id);let parentId=null;
   if(i&&ref){const owner=owners.get(ref.object.id);if(owner!==el.id)parentId=owner;else if(refs.object(ref.object.id).parent)parentId=owners.get(refs.object(ref.object.id).parent)??null;}
   const outline=precisionOperand(el,svg);
   if(/[Aa]/.test(outline.d)){const d=outline.d;if((d.match(/[Mm]/g)||[]).length!==1||!/[Zz]$/.test(d.trim()))throw Error("Split compound shapes before constructing volumes.");const path=document.createElementNS("http://www.w3.org/2000/svg","path");path.setAttribute("d",d);const length=path.getTotalLength();if(!Number.isFinite(length)||length<=0)throw Error("Invalid closed contour.");outline.d=Array.from({length:64},(_,i)=>{const p=path.getPointAtLength(i*length/64);return (i?"L":"M")+p.x+" "+p.y;}).join(" ")+" Z";}
   return {id:el.id,label:label(el),outline,material:[1,3,5].map(j=>parseInt(fill.slice(j,j+2),16)/255).concat(1),parentId};
  });
 },async()=>{const base=structuredClone(state),sample=await sampleArtwork(base,320);if(JSON.stringify(base)!==JSON.stringify(state))throw Error("Artwork changed during discovery. Try again.");return sample;},async(frame,name,identity)=>{
  if(nativeBusy)throw Error("Wait for the current Body Studio operation.");
  nativeBusy=true;const epoch=compositionEpoch;let image;
  try{const exact=await motionProjectIdentity(structuredClone(state));if(exact.projectId!==identity.projectId||exact.revision!==identity.revision)throw Error("Artwork changed before placement.");await nativeLoad();if(epoch!==compositionEpoch)throw Error("Project changed before placement.");const check=await motionProjectIdentity(structuredClone(state));if(check.projectId!==identity.projectId||check.revision!==identity.revision||epoch!==compositionEpoch)throw Error("Artwork changed before placement.");image=reducedImage(frame);nativeAdd(image,name);image=null;setPanel("body3d");nativeStatus("Rendered 3D frame added as a separate tattoo. Drag to move; editable geometry is preserved.");}
  finally{if(image)releaseImage(image);nativeBusy=false;}
 },options=>sampleAuthoredVolumeParts(options),options=>geometryProductionSource(options));
 const diagnosticTTL=300000;
 let diagnosticTimer=null,diagnosticEpoch=0,diagnosticHasCapture=false;
 const diagnosticStatus=text=>{$("diagnostics-status").textContent=text;};
 function stopDiagnosticCapture(){
  diagnosticEpoch++;diagnosticHasCapture=false;clearTimeout(diagnosticTimer);diagnosticCore.configure("OFF");
  $("diagnostics-start").disabled=false;$("diagnostics-stop").disabled=true;$("diagnostics-export").disabled=true;
  diagnosticStatus("Capture is off. This tab’s report was cleared.");
 }
 $("diagnostics-start").onclick=()=>{
  diagnosticCore.configure("OFF");
  if(!diagnosticCore.configure("TRACE",{ttlMs:diagnosticTTL}))return diagnosticStatus("Local capture could not start.");
  diagnosticEpoch++;diagnosticHasCapture=true;
  $("diagnostics-start").disabled=true;$("diagnostics-stop").disabled=false;$("diagnostics-export").disabled=false;
  diagnosticStatus("Capturing diagnostic activity locally for five minutes.");
  clearTimeout(diagnosticTimer);
  diagnosticTimer=setTimeout(()=>{
   if(!diagnosticHasCapture)return;
   $("diagnostics-start").disabled=false;
   diagnosticStatus("Capture ended. Download the retained report or clear it.");
  },diagnosticTTL);
 };
 $("diagnostics-stop").onclick=stopDiagnosticCapture;
 // Clear when leaving, including when the page enters the back-forward cache.
 window.addEventListener("pagehide",stopDiagnosticCapture);
 $("diagnostics-export").onclick=async()=>{
  const epoch=diagnosticEpoch;if(!diagnosticHasCapture)return;
  $("diagnostics-export").disabled=true;
  try{
   const report=await diagnosticCore.exportBundle();
   if(epoch!==diagnosticEpoch||!diagnosticHasCapture)return;
   const url=URL.createObjectURL(new Blob([JSON.stringify(report)],{type:"application/json"})),a=document.createElement("a");
   a.href=url;a.download="INKLITH-local-diagnostics.json";document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
   diagnosticStatus("Downloaded a local-only diagnostic report. Review before sharing.");
  }catch{if(epoch===diagnosticEpoch)diagnosticStatus("Could not verify this report. Use Studio in a secure browser context.");}
  finally{if(epoch===diagnosticEpoch&&diagnosticHasCapture)$("diagnostics-export").disabled=false;}
 };
 // Only fully allowlisted metadata is handed to the diagnostic core. No error object or IDs.
 function startGroupingDiagnostic(operation){
  return diagnosticCore.enabled("TRACE")?diagnosticCore.begin(operation):null;
 }
 function finishGroupingDiagnostic(handle,status,code,metrics){
  if(handle)diagnosticCore.finish(handle,{status,code,metrics});
 }

 // Logical objects are metadata, not SVG containers.
 function logicalSourceIds(svg){return regions(svg).filter(el=>!el.closest("[data-vf-owner]")).map(el=>el.id);}
 function logicalRegistry(svg){return decodeLogicalGroups(svg.getAttribute(LOGICAL_GROUP_ATTR));}
 function writeLogicalRegistry(svg,value){if(value.groups.length)svg.setAttribute(LOGICAL_GROUP_ATTR,encodeLogicalGroups(value));else svg.removeAttribute(LOGICAL_GROUP_ATTR);}
 let logicalProject=null,logicalDisplayKey=null,spatialSnapshot=null,groupingSnapshot=null,groupingEpoch=0;
 function clearGrouping(message){
  groupingSnapshot=null;$("logical-proposals").replaceChildren();$("logical-proposal-apply").disabled=true;$("logical-proposal-discard").disabled=true;$("logical-proposal-status").textContent=message;
 }
 function groupingCurrent(){
  return groupingSnapshot&&groupingSnapshot.project===state.id&&groupingSnapshot.svg===state.svg&&groupingSnapshot.effects===state.effects&&(!groupingSnapshot.contextual||groupingSnapshot.locks===layerLocks());
 }
 function refreshGrouping(){
  if(groupingSnapshot&&!groupingCurrent())clearGrouping("Artwork or layer locks changed. Generate fresh proposals.");
 }
 function refreshGroupingReview(){const rows=groupingCurrent()?groupingSnapshot.rows.filter(r=>r.choose.checked):[];$("logical-proposal-apply").disabled=!rows.length||rows.some(r=>r.members.filter(m=>m.check.checked).length<2);}
 $("logical-propose").onclick=()=>{
  clearGrouping("Analyzing source regions…");
  const svg=parse(state.svg),host=node("svg",{width:1,height:1});
  host.style.cssText="position:fixed;left:-10000px;top:-10000px;visibility:hidden;pointer-events:none";
  host.append(svg);document.body.append(host);
  let diagnosticHandle=null;
  try{
   const registry=logicalRegistry(svg),owners=new Map(registry.groups.flatMap(g=>g.members.map(id=>[id,g.id]))),scope=$("logical-proposal-scope").value;
   const elements=regions(svg),available=elements.filter(el=>scope==="all"||layerSet.has(el.id));
   if(!available.length||available.length>512)throw Error("Choose a nonempty scope of at most 512 source regions. Use Layers batch selection for larger artwork.");
   // Preserve full-document paint indices even in a batch.
   const indices=new Map(elements.map((el,i)=>[el.id,i]));
   const measured=measureSemanticSources(svg,available,owners,state.effects);
   const method=$("logical-proposal-method").value,contextual=method==="context-review";
   const locked=new Set(contextual?available.filter(el=>{for(let e=el;e&&e!==svg;e=e.parentElement)if(isLayerLocked(e.id))return true;return false;}).map(el=>el.id):[]);
   const records=measured.records.filter(r=>!locked.has(r.id)).map(r=>({...r,paintIndex:indices.get(r.id)}));
   const revision="studio-review-"+(++groupingEpoch),live={revision,root:svg,elements:available,records};
   diagnosticHandle=startGroupingDiagnostic(contextual?"semantic.context-review":"semantic.grouping");
   const reviewSession=contextual?prepareContextReview(records,svg,available,{revision}):null;
   const initial=reviewSession?.inspect()??proposeSemanticGroups(records,{threshold:Number($("logical-proposal-threshold").value),method});
   // Compute both read-only alternatives against the same connected source; detach it after analysis.
   // An explicit choice and subsequent transaction still require the exact live editor snapshot.
   const choices=initial.review?Object.fromEntries(["background","container"].map(interpretation=>[interpretation,reviewSession.choose({anchor:initial.review.anchor,interpretation},live)])):null;
   const names=new Map(available.map(el=>[el.id,label(el)])),roles=new Map(available.map(el=>[el.id,el.getAttribute("data-vf-art-role")]));
   const target=$("logical-proposals"),rowsHost=document.createElement("div");
   const snapshot={project:state.id,svg:state.svg,effects:state.effects,contextual,locks:contextual?layerLocks():null,rows:[],result:initial,available:records.filter(r=>r.owner===null).map(r=>r.id)};
   groupingSnapshot=snapshot;
   const showRows=result=>{
   snapshot.result=result;rowsHost.replaceChildren();if(contextual&&result.contourVetoes){const note=document.createElement("p");note.className="hint";note.textContent=result.contourVetoes+" overlapping-envelope relationship"+(result.contourVetoes===1?"":"s")+" excluded by the actual sampled contour evidence. Unresolved parts remain available for manual review.";rowsHost.append(note);}
   snapshot.rows=result.proposals.map((p,i)=>{
    const box=document.createElement("fieldset"),legend=document.createElement("legend"),choose=document.createElement("input"),pick=document.createElement("label"),title=document.createElement("input"),detail=document.createElement("p");
    legend.textContent="Candidate "+(i+1)+(p.minimumAffinity<result.threshold?" · expanded fragment":"")+(p.ambiguous?" · competing relationship":"");
    choose.type="checkbox";pick.append(choose,document.createTextNode(" Accept candidate"));box.append(legend,pick);
    title.type="text";title.maxLength=80;title.value="Semantic object "+(i+1);title.setAttribute("aria-label","Candidate "+(i+1)+" name");box.append(title);
    const kind=document.createElement("select");kind.setAttribute("aria-label","Candidate "+(i+1)+" object kind");kind.replaceChildren(...OBJECT_KINDS.map(value=>new Option(value,value)));kind.value="other";box.append(kind);
    detail.className="hint";detail.textContent=p.members.length+(contextual?" regions · sampled contour hypothesis; not an ownership decision":" regions · minimum affinity "+p.minimumAffinity.toFixed(2)+" · competing affinity "+p.competingAffinity.toFixed(2));box.append(detail);
    const members=p.members.map(id=>{const label=document.createElement("label"),check=document.createElement("input");check.type="checkbox";check.checked=true;check.dataset.sourceId=id;check.setAttribute("aria-label","Include "+(names.get(id)||id)+" in candidate "+(i+1));label.append(check,document.createTextNode(" "+(names.get(id)||id)+(roles.get(id)?" · declared role: "+roles.get(id):"")));box.append(label);return {id,check};});
    const inspect=document.createElement("button"),review=document.createElement("p");inspect.type="button";inspect.textContent="Select checked members";inspect.setAttribute("aria-label","Select checked members of candidate "+(i+1));review.className="hint";review.setAttribute("role","status");box.append(inspect,review);
    const checked=()=>members.filter(m=>m.check.checked).map(m=>m.id);
    const update=()=>{const n=checked().length;inspect.disabled=n===0;review.textContent=n+" of "+members.length+" checked"+(n<2?" · choose at least two to accept":"");refreshGroupingReview();};
    inspect.onclick=()=>{if(!groupingCurrent()||!groupingSnapshot.rows.some(r=>r.choose===choose))return status("Proposal is stale. Generate fresh proposals.");const ids=checked();if(!ids.length)return;layerSet.clear();for(const id of ids)layerSet.add(id);select(ids[0]);drawTransforms();status(ids.length+" reviewed source regions selected; artwork unchanged.");};
    const anchor=document.createElement("select"),measure=document.createElement("button"),evidence=document.createElement("div"),evidenceStatus=document.createElement("p");
    anchor.setAttribute("aria-label","Contour anchor for candidate "+(i+1));measure.type="button";measure.textContent="Measure checked contour relationships";measure.setAttribute("aria-label","Measure contour evidence for candidate "+(i+1));evidence.dataset.candidateEvidence="true";evidenceStatus.className="hint";evidenceStatus.setAttribute("role","status");box.append(anchor,measure,evidenceStatus,evidence);
    const describe=id=>(names.get(id)||id)+" ["+id+"]";
    const invalidateEvidence=()=>{evidence.replaceChildren();evidenceStatus.textContent=checked().length<2?"Check at least two members to measure.":"Choose an anchor and measure checked members. Read-only samples; not grouping confidence or rendered occlusion.";};
    const refreshEvidenceScope=()=>{const prior=anchor.value,ids=checked();anchor.replaceChildren(...ids.map(id=>new Option(describe(id),id)));anchor.value=ids.includes(prior)?prior:(ids[0]||"");anchor.disabled=measure.disabled=ids.length<2;invalidateEvidence();};
    anchor.onchange=invalidateEvidence;
    measure.onclick=()=>{
     if(!groupingCurrent()||!groupingSnapshot.rows.some(r=>r.choose===choose))return status("Proposal is stale. Generate fresh proposals.");
     invalidateEvidence();const ids=checked();let evidenceHost;
     try{
      const neighborhood=analyzeSemanticCandidate(records,ids,anchor.value),source=parse(state.svg),wanted=new Set(ids);
      evidenceHost=node("svg",{width:1,height:1});evidenceHost.style.cssText="position:fixed;left:-10000px;top:-10000px;visibility:hidden;pointer-events:none";evidenceHost.append(source);document.body.append(evidenceHost);
      const measuredFill=new Map(measureSemanticFillEvidence(source,regions(source).filter(el=>wanted.has(el.id)),neighborhood,shapePath).map(item=>[item.id,item]));
      evidenceStatus.textContent="Anchor: "+describe(neighborhood.anchor.id)+" · "+neighborhood.neighbors.length+" of "+neighborhood.relationshipCount+" checked neighbors measured. "+(neighborhood.complete?"":"Choose another anchor or fewer members to inspect other relationships. ")+"Source-fill samples and approximate edge separation; not a grouping decision.";
      const pct=x=>x.coverage===null?"unresolved":Math.round(x.coverage*100)+"% ("+x.shared+"/"+x.inside+" samples)";
      for(const item of neighborhood.neighbors){
       const line=document.createElement("div"),heading=document.createElement("strong"),details=document.createElement("p"),fillInfo=document.createElement("p"),edgeInfo=document.createElement("p");line.dataset.candidateNeighbor=item.id;heading.textContent=describe(item.id);details.className=fillInfo.className=edgeInfo.className="hint";
       details.textContent=item.relativePaintOrder+" anchor in paint order · envelope overlap "+Math.round(item.envelopeOverlap*100)+"% · envelope gap "+item.gap.toFixed(2)+" artboard units";
       const f=measuredFill.get(item.id),edge=f?.boundary;
       fillInfo.textContent=f&&!f.reason?"Sampled source-fill coverage · anchor "+pct(f.anchor)+" · neighbor "+pct(f.neighbor)+" · "+f.grid+"×"+f.grid+" per envelope; not rendered occlusion.":"Sampled source-fill unavailable · "+(f?.reason||"measurement unavailable");
       edgeInfo.textContent=edge&&!edge.reason&&edge.distance!==null?"Sampled fill-edge separation · "+edge.distance.toFixed(2)+" artboard units · "+edge.anchor.samples+"/"+edge.anchor.edgeCount+" and "+edge.neighbor.samples+"/"+edge.neighbor.edgeCount+" edge samples; not exact contour contact.":edge&&!edge.reason?"Sampled fill-edge separation unresolved · no occupied edge samples.":"Sampled fill-edge separation unavailable · "+(edge?.reason||f?.reason||"measurement unavailable");
       line.append(heading,details,fillInfo,edgeInfo);evidence.append(line);
      }
     }catch(e){evidence.replaceChildren();evidenceStatus.textContent=e.message||"Contour evidence unavailable.";}finally{evidenceHost?.remove();}
    };
    choose.onchange=update;for(const m of members)m.check.onchange=()=>{update();refreshEvidenceScope();};review.textContent=members.length+" of "+members.length+" checked";refreshEvidenceScope();
    rowsHost.append(box);return {choose,title,kind,members};
   });
   $("logical-proposal-status").textContent=(contextual?"Contextual contour review · ":result.method==="multi-scale-aabb-affinity"?"Experimental multi-scale · ":"Conservative complete-link · ")+result.proposals.length+" candidate groups · "+result.unassigned.length+" measurable unassigned · "+result.protectedCount+" existing members protected · "+(measured.excluded.length+locked.size)+" excluded · "+result.degenerateCount+" degenerate · "+result.omittedGroups+" groups omitted by limit. "+(contextual?"Overlapping contours do not establish ownership. "+result.unsupported.length+" regions lack contour samples. "+(result.separateShells?result.separateShells+" independent shells withheld; interior branches remain individually reviewable. ":""):"Affinity is not probability. ")+"Select checked members to inspect on canvas; object kind is your decision. Batch scope is captured at analysis.";
   refreshGroupingReview();
   };
   if(choices){
    const label=document.createElement("label"),choice=document.createElement("select"),hint=document.createElement("p");
    label.textContent="Interpret "+(names.get(initial.review.anchor)||initial.review.anchor)+" ";
    choice.id="logical-context-choice";choice.replaceChildren(new Option("Choose an interpretation",""),new Option("Background — keep contained branches separate","background"),new Option("One object — include the container and its parts","container"));
    hint.className="hint";hint.textContent="Changing interpretation clears all candidate checks. Nothing is applied until you approve.";
    label.append(choice);target.append(label,hint);
    const display=()=>{
     if(!groupingCurrent()||groupingSnapshot!==snapshot){clearGrouping("Artwork changed. Generate fresh proposals.");return false;}
     if(Object.hasOwn(choices,choice.value))showRows(choices[choice.value]);
     else {snapshot.rows=[];rowsHost.replaceChildren();refreshGroupingReview();$("logical-proposal-status").textContent="Choose how to interpret the outer contour before selecting candidates.";}
     return true;
    };
    choice.onchange=()=>{
     const handle=startGroupingDiagnostic("semantic.context-choice");
     if(!display()){finishGroupingDiagnostic(handle,"rejected","STALE_REVIEW");return;}
     finishGroupingDiagnostic(handle,"success","ARTIST_REVIEW",{
      chosenBackground:Number(choice.value==="background"),chosenContainer:Number(choice.value==="container")
     });
    };target.append(rowsHost);display();
   }else{target.append(rowsHost);showRows(initial);}
   $("logical-proposal-discard").disabled=false;
   finishGroupingDiagnostic(diagnosticHandle,"success",choices?"AMBIGUOUS":"OK",{
    sourceCount:records.length,eligibleCount:initial.eligibleCount,protectedCount:initial.protectedCount,
    proposalCount:initial.proposals.length,unassignedCount:initial.unassigned.length,alternativeCount:choices?2:0
   });
  }catch(e){finishGroupingDiagnostic(diagnosticHandle,"failed","VALIDATION_FAILED");clearGrouping(e.message);}finally{host.remove();}
 };
 for(const id of ["logical-proposal-method","logical-proposal-scope","logical-proposal-threshold"])$(id).onchange=()=>{$("logical-proposal-threshold").disabled=$("logical-proposal-method").value==="context-review";if(groupingSnapshot)clearGrouping("Grouping settings changed. Generate fresh proposals.");};
 $("logical-proposal-discard").onclick=()=>{
  const handle=startGroupingDiagnostic("semantic.grouping");
  clearGrouping("Proposals discarded; no changes applied.");
  finishGroupingDiagnostic(handle,"cancelled","CANCELLED");
 };
 $("logical-proposal-apply").onclick=()=>{
  const handle=startGroupingDiagnostic("semantic.grouping");
  try{
   if(!groupingCurrent()){finishGroupingDiagnostic(handle,"rejected","STALE_REVIEW");throw Error("Proposal is stale. Generate fresh proposals.");}
   const snap=groupingSnapshot,svg=parse(state.svg),available=new Set(logicalSourceIds(svg));
   const groups=snap.rows.flatMap((row,i)=>row.choose.checked?[{proposalIndex:i,id:"soi-"+uid().slice(3),name:row.title.value,kind:row.kind.value,members:row.members.filter(m=>m.check.checked).map(m=>m.id)}]:[]);
   if(snap.contextual&&groups.some(g=>g.members.some(id=>{for(let e=lookup(svg,id);e&&e!==svg;e=e.parentElement)if(isLayerLocked(e.id))return true;return false;})))throw Error("A candidate includes a newly locked region. Generate fresh proposals.");
   const next=applyReviewedLogicalGroups(logicalRegistry(svg),groups,snap.available.filter(id=>available.has(id)),snap.result.proposals);
   writeLogicalRegistry(svg,next);clearGrouping("Reviewed proposals applied; paint order unchanged.");
   commit({...state,svg:serial(svg)},selected);
   finishGroupingDiagnostic(handle,"success","ARTIST_REVIEW",{proposalCount:groups.length});
   refreshLogicalGroups(parse(state.svg),groups[0].id);status(groups.length+" reviewed semantic objects created in one undoable action.");
  }catch(e){finishGroupingDiagnostic(handle,"rejected","VALIDATION_FAILED");$("logical-proposal-status").textContent=e.message;status(e.message);}
 };
 function refreshSemanticSpatial(){
  refreshGrouping();
  $("logical-analyze").disabled=!selected;
  if(spatialSnapshot&&(spatialSnapshot.svg!==state.svg||spatialSnapshot.effects!==state.effects||spatialSnapshot.id!==selected||spatialSnapshot.project!==state.id)){
   spatialSnapshot=null;$("logical-spatial-results").replaceChildren();$("logical-spatial-status").textContent="Selection or artwork changed. Analyze again.";
  }
 }
 $("logical-analyze").onclick=()=>{
  const svg=parse(state.svg),host=node("svg",{width:1,height:1});
  host.style.cssText="position:fixed;left:-10000px;top:-10000px;visibility:hidden;pointer-events:none";
  $("logical-spatial-results").replaceChildren();spatialSnapshot=null;
  host.append(svg);document.body.append(host);
  try{
   const owners=new Map(logicalRegistry(svg).groups.flatMap(g=>g.members.map(id=>[id,g.id])));
   const measured=measureSemanticSources(svg,regions(svg),owners,state.effects);
   const result=analyzeSemanticNeighborhood(measured.records,selected),names=new Map(regions(svg).map(el=>[el.id,label(el)])),roles=new Map(regions(svg).map(el=>[el.id,el.getAttribute("data-vf-art-role")]));
   let fillEvidence;try{fillEvidence=new Map(measureSemanticFillEvidence(svg,regions(svg),result,shapePath).map(x=>[x.id,x]));}catch{fillEvidence=new Map();}
   spatialSnapshot={svg:state.svg,effects:state.effects,id:selected,project:state.id};
   $("logical-spatial-status").textContent="Envelope evidence for "+(names.get(selected)||selected)+" · "+result.sourceCount+" measured, "+measured.excluded.length+" excluded · "+result.neighbors.length+" of "+result.relationshipCount+" neighbors. Not a grouping decision.";
   for(const item of result.neighbors){
    const line=document.createElement("div"),name=document.createElement("strong"),details=document.createElement("div");name.textContent=names.get(item.id)||item.id;
    details.textContent=item.relativePaintOrder+" in paint order · envelope overlap "+Math.round(item.envelopeOverlap*100)+"% · gap "+item.gap.toFixed(2)+" artboard units · "+item.envelopeContainment+(item.solidColorSimilarity===null?" · solid color unavailable":" · RGB similarity "+Math.round(item.solidColorSimilarity*100)+"%")+(item.owner?" · assigned logical member":" · unassigned");
    const fill=fillEvidence.get(item.id),sample=document.createElement("div");sample.className="hint";sample.dataset.semanticFill="true";
    const pct=x=>x.coverage===null?"unresolved":Math.round(x.coverage*100)+"% ("+x.shared+"/"+x.inside+" samples)";
    sample.textContent=fill&&!fill.reason?"Sampled source-fill coverage · selected "+pct(fill.anchor)+" · neighbor "+pct(fill.neighbor)+" · "+fill.grid+"×"+fill.grid+" per envelope; not rendered overlap or occlusion.":"Sampled source-fill unavailable · "+(fill?.reason||"measurement unavailable");
    const boundary=document.createElement("div");boundary.className="hint";boundary.dataset.semanticBoundary="true";
    const edge=fill?.boundary;
    boundary.textContent=edge&&!edge.reason&&edge.distance!==null?"Sampled fill-edge separation · "+edge.distance.toFixed(2)+" artboard units · "+edge.anchor.samples+"/"+edge.anchor.edgeCount+" and "+edge.neighbor.samples+"/"+edge.neighbor.edgeCount+" edge samples · "+edge.grid+"×"+edge.grid+" occupancy grids; not exact contour contact.":edge&&!edge.reason?"Sampled fill-edge separation unresolved · no occupied edge samples for one or both sources.":"Sampled fill-edge separation unavailable · "+(edge?.reason||fill?.reason||"measurement unavailable");
    const cue=document.createElement("div");cue.className="hint";cue.dataset.semanticPaintCue="true";
    const lower=item.relativePaintOrder==="above"?fill?.anchor:fill?.neighbor,upper=item.relativePaintOrder==="above"?(names.get(item.id)||item.id):(names.get(selected)||selected);
    cue.textContent=(!fill||fill.reason||!lower||lower.coverage===null?"Paint-order overlap cue unresolved":upper+" is painted above; its source fill intersects "+Math.round(lower.coverage*100)+"% of sampled lower-source fill ("+lower.shared+"/"+lower.inside+"). Not rendered occlusion; opacity, intervening layers and effects are not resolved.")+" · selected declared role: "+(roles.get(selected)||"unassigned")+" · neighbor declared role: "+(roles.get(item.id)||"unassigned");
    details.className="hint";line.append(name,details,sample,boundary,cue);$("logical-spatial-results").append(line);
   }
  }catch(e){$("logical-spatial-status").textContent=e.message;}finally{host.remove();}
 };
 const collapsedLogicalGroups=new Set();let logicalTreeProject=null;
 function renderLogicalTree(groups,selectedGroup){
  const host=$("logical-tree");
  if(logicalTreeProject!==state.id){collapsedLogicalGroups.clear();logicalTreeProject=state.id;}
  const children=new Map();for(const g of groups){const p=g.parentId??null;if(!children.has(p))children.set(p,[]);children.get(p).push(g);}
  const choose=g=>{const picker=$("logical-group");picker.value=g.id;picker.dispatchEvent(new Event("change",{bubbles:true}));};
  const branch=g=>{
   const entry=document.createElement("div");entry.className="logical-tree-entry";entry.dataset.logicalId=g.id;
   const nested=children.get(g.id)||[],row=document.createElement("div");row.className="logical-tree-row";entry.append(row);
   const exp=document.createElement("button");exp.type="button";exp.className="logical-tree-expand";exp.textContent=nested.length?(collapsedLogicalGroups.has(g.id)?"▸":"▾"):"·";exp.disabled=!nested.length;
   exp.setAttribute("aria-label",(collapsedLogicalGroups.has(g.id)?"Expand ":"Collapse ")+g.name);exp.setAttribute("aria-expanded",String(nested.length>0&&!collapsedLogicalGroups.has(g.id)));
   const pick=document.createElement("button");pick.type="button";pick.className="logical-tree-select";pick.dataset.logicalSelect=g.id;pick.setAttribute("aria-pressed",String(g.id===selectedGroup));
   const name=document.createElement("strong"),meta=document.createElement("small");name.textContent=g.name;meta.textContent=g.kind+" · "+g.members.length+" direct"+(nested.length?" · "+nested.length+" child"+(nested.length===1?"":"ren"):"");
   pick.append(name,meta);pick.onclick=()=>choose(g);row.append(exp,pick);
   if(nested.length){const sub=document.createElement("div");sub.className="logical-tree-children";sub.hidden=collapsedLogicalGroups.has(g.id);for(const child of nested)sub.append(branch(child));entry.append(sub);exp.onclick=()=>{if(collapsedLogicalGroups.has(g.id))collapsedLogicalGroups.delete(g.id);else collapsedLogicalGroups.add(g.id);sub.hidden=collapsedLogicalGroups.has(g.id);exp.textContent=sub.hidden?"▸":"▾";exp.setAttribute("aria-expanded",String(!sub.hidden));exp.setAttribute("aria-label",(sub.hidden?"Expand ":"Collapse ")+g.name);};}
   return entry;
  };
  host.replaceChildren();if(!groups.length){const empty=document.createElement("p");empty.className="hint";empty.textContent="No logical objects yet. Select source components in Layers, then create an object below.";host.append(empty);return;}
  for(const root of children.get(null)||[])host.append(branch(root));
 }
 let semanticEdit=null,semanticEditTarget=null;
 const portion=count=>count+" "+(count===1?"component":"components");
 function updateSemanticEditScope(){
  const label=$("logical-edit-target"),note=$("logical-edit-scope-note"),button=$("logical-edit-preview");
  const kind=$("logical-edit-channel").value,move=kind==="move",rotate=kind==="rotate",scale=kind==="scale";
  $("logical-edit-color-field").hidden=move||rotate||scale;$("logical-edit-offsets").hidden=!move;
  $("logical-edit-rotation").hidden=!rotate;$("logical-edit-scale").hidden=!scale;
  $("logical-edit-operation-hint").textContent=move?"Preview moves only matching components in artboard units. Positive values move right or down. Locked, masked, clipped, and effect-owned components stay protected.":rotate||scale?"Rotate or scale only the matching components around their combined artboard envelope center. Protected components block the edit.":"Preview is safe to discard. Paint edits use solid colors or local gradient recoloring that preserves shading. Unsupported gradients, masks, effects and locks stay protected.";
  if(!semanticEditTarget){
   label.textContent="Choose an object first.";note.textContent="Select one from the Objects list, or select an assigned layer in the canvas.";button.disabled=true;return;
  }
  const {ref,roles}=semanticEditTarget,tree=$("logical-edit-scope").value==="tree",role=$("logical-edit-role").value;
  const ids=tree?ref.descendantMembers:ref.directMembers;
  const count=role==="all"?ids.length:ids.filter(id=>roles.get(id)===role).length;
  label.textContent="Editing: "+ref.object.name;
  note.textContent=count?portion(count)+(tree?" in this object and its children.":" directly in this object.")+" A protected component blocks the edit.":tree?"No components match that role. Try All roles.":"No direct components match. Include children or try All roles.";
  button.disabled=!count||ids.length>48;
  if(ids.length>48)note.textContent="This scope contains more than 48 components. Choose a smaller object.";
 }
 function openSemanticFromSelection(exactId){
  const svg=parse(state.svg),refs=logicalReferenceIndex(logicalRegistry(svg)),owner=typeof exactId==="string"?refs.object(exactId):refs.owner(selected);
  if(document.body.classList.contains("experience"))$("layer-view-switch").querySelector('[data-layer-view="objects"]')?.click();
  $("layer-artistic-objects").open=true;
  if(isPhone())setPhoneSheet("controls");
  if(owner){
   refreshLogicalGroups(svg,owner.object.id);$("logical-edit").open=true;
   $("logical-edit").querySelector(":scope > summary").focus();
  }else{
   $("logical-group").focus();
  }
 }
 $("layer-object-quick-open").onclick=openSemanticFromSelection;
 const editNoun=(kind,count)=>(["move","rotate","scale"].includes(kind)?"component":kind)+(count===1?"":"s");
 const editRole=$("logical-edit-role");
 for(const role of ART_ROLES)editRole.append(new Option(role[0].toUpperCase()+role.slice(1),role));
 function clearSemanticEdit(message){
  if(semanticEdit)for(const url of semanticEdit.urls)URL.revokeObjectURL(url);
  semanticEdit=null;
  for(const id of ["logical-edit-before","logical-edit-after"])$(id).removeAttribute("src");
  $("logical-edit-apply").textContent="Apply changes";
  $("logical-edit-compare").hidden=true;
  $("logical-edit-apply").disabled=$("logical-edit-discard").disabled=true;
  $("logical-edit-status").textContent=message;
 }
 function semanticEditMatches(preview,id){return preview.id===id&&preview.state===state&&preview.locks===layerLocks();}
 function semanticParentMatrix(el,svg){
  const chain=lockChain(el,svg);
  if(chain.at(-1)!==svg||chain.slice(1,-1).some(n=>n.localName!=="g"))return null;
  let parent=IDENTITY;
  // SVGTransformList is used read-only; consolidate would mutate the authored transform.
  for(const n of chain.slice(0,-1).reverse()){
   const raw=n.getAttribute("transform");
   if(!raw?.trim())continue;
   const rx=/(?:matrix|translate|scale|rotate|skewX|skewY)\s*\(\s*[-+eE.0-9,\s]+\)/g;
   const matches=raw.match(rx),rest=raw.replace(rx,"").replace(/[\s,]/g,""),list=n.transform?.baseVal;
   if(rest||!matches?.length||list?.numberOfItems!==matches.length)return null;
   const matrices=Array.from({length:list.numberOfItems},(_,i)=>matrixArray(list.getItem(i).matrix));
   if(matrices.some(m=>!m.every(Number.isFinite)))return null;
   if(n!==el)for(const matrix of matrices)parent=multiply(parent,matrix);
  }
  return parent;
 }
 function semanticDraft(){
  const svg=parse(state.svg),ref=$("logical-group").value;
  const sourceIds=new Set(logicalSourceIds(svg)),projectState=state;
  const referenced=new Set();
  for(const node of [svg,...svg.querySelectorAll("*")])for(const a of node.attributes){
   if((a.localName==="href"||a.name==="data-vf-owner")&&a.value.startsWith("#"))referenced.add(a.value.slice(1));
   if(a.name==="data-vf-owner")referenced.add(a.value);
   for(const m of a.value.matchAll(/url\(\s*["']?#([\w-]+)["']?\s*\)/g))referenced.add(m[1]);
  }
  const kind=$("logical-edit-channel").value,scope=$("logical-edit-scope").value,role=$("logical-edit-role").value;
  const registry=logicalRegistry(svg),geometric=["move","rotate","scale"].includes(kind),measured=new Map();
  if(kind==="rotate"||kind==="scale"){
   const o=logicalReferenceIndex(registry).object(ref),ids=scope==="direct"?o.directMembers:o.descendantMembers,host=node("svg",{width:1,height:1});
   if(ids.length>48)throw Error("Choose at most 48 source components.");
   host.style.cssText="position:fixed;left:-10000px;top:-10000px;visibility:hidden;pointer-events:none";host.append(svg);document.body.append(host);
   try{const elements=ids.map(id=>lookup(svg,id)).filter(el=>el&&(role==="all"||el.getAttribute("data-vf-art-role")===role));for(const row of measureSemanticSources(svg,elements).records)measured.set(row.id,row.bounds);}
   finally{host.remove();}
  }
  const source=id=>{
   const el=sourceIds.has(id)?lookup(svg,id):null;if(!el)return null;
   const blocked=lockChain(el,svg).some(n=>isLayerLocked(n.id)||referenced.has(n.id)||n.hasAttribute("mask")||n.hasAttribute("clip-path")||n.hasAttribute("filter")||n.hasAttribute("data-vf-owner")||n.getAttribute("display")==="none"||["hidden","collapse"].includes(n.getAttribute("visibility"))||Object.hasOwn(projectState.effects,n.id));
   const part={id,shape:el.localName,role:el.getAttribute("data-vf-art-role"),fill:el.getAttribute("fill"),stroke:el.getAttribute("stroke"),protected:blocked};
   if(!geometric&&!blocked)part.gradient=readSemanticGradient(svg,part[kind]);
   if(geometric&&!blocked&&(role==="all"||part.role===role)){
    part.parent=semanticParentMatrix(el,svg);part.transform=el.getAttribute("transform");part.bounds=measured.get(id);
   }
   return part;
  };
  const plan=kind==="move"?planSemanticMove(registry,ref,scope,role,$("logical-edit-x").valueAsNumber,$("logical-edit-y").valueAsNumber,source):geometric?planSemanticTransform(registry,ref,scope,role,{kind,angle:$("logical-edit-angle").valueAsNumber,sx:$("logical-edit-scale-x").valueAsNumber/100,sy:$("logical-edit-scale-y").valueAsNumber/100},source):planSemanticColor(registry,ref,scope,role,$("logical-edit-fill").value,source,kind);
  (kind==="move"?applySemanticMovePlan:geometric?applySemanticTransformPlan:applySemanticColorPlan)(plan,id=>lookup(svg,id),svg);
  const draft={...projectState,svg:serial(svg)};
  assertLayerLocks(projectState,draft);
  return {draft,signature:JSON.stringify([kind,plan]),kind,count:plan.length};
 }
 $("logical-edit-preview").onclick=()=>{
  clearSemanticEdit("Preparing preview…");const urls=[];
  try{
   const result=semanticDraft();
   for(const project of [state,result.draft]){
    const view=materialize(project.svg,project.effects);
    urls.push(URL.createObjectURL(new Blob([serial(view)],{type:"image/svg+xml;charset=utf-8"})));
   }
   semanticEdit={state,id:$("logical-group").value,locks:layerLocks(),signature:result.signature,urls};
   $("logical-edit-before").src=urls[0];$("logical-edit-after").src=urls[1];
   $("logical-edit-compare").hidden=false;$("logical-edit-apply").disabled=$("logical-edit-discard").disabled=false;
   $("logical-edit-apply").textContent=(result.kind==="move"?"Move ":result.kind==="rotate"?"Rotate ":result.kind==="scale"?"Scale ":"Apply ")+result.count+" "+editNoun(result.kind,result.count);
   $("logical-edit-status").textContent=result.count+" "+editNoun(result.kind,result.count)+(result.kind==="move"?" would move. Paint order, paths and unrelated objects stay unchanged.":["rotate","scale"].includes(result.kind)?" would "+(result.kind==="rotate"?"rotate":"scale")+". Paint order, paths and unrelated objects stay unchanged.":" would change. Paint order, paths and other objects stay as they are.");
   $("logical-edit-status").focus();
  }catch(e){for(const url of urls)URL.revokeObjectURL(url);clearSemanticEdit(e.message);}
 };
 $("logical-edit-apply").onclick=()=>{
  const expected=semanticEdit,id=$("logical-group").value;
  try{
   if(!expected||!semanticEditMatches(expected,id))throw Error("Artwork or layer locks changed. Preview again.");
   const current=semanticDraft();if(current.signature!==expected.signature)throw Error("Edit targets changed. Preview again.");
   clearSemanticEdit("");commit(current.draft,selected);refreshLogicalGroups(parse(state.svg),id);
   $("logical-edit-status").textContent=(current.kind==="move"?"Moved ":current.kind==="rotate"?"Rotated ":current.kind==="scale"?"Scaled ":"Applied ")+current.count+" "+editNoun(current.kind,current.count)+" in one undoable edit.";
  }catch(e){clearSemanticEdit(e.message);}
 };
 $("logical-edit-discard").onclick=()=>clearSemanticEdit("Preview discarded. Artwork unchanged.");
 for(const id of ["logical-edit-scope","logical-edit-role","logical-edit-fill","logical-edit-channel","logical-edit-x","logical-edit-y","logical-edit-angle","logical-edit-scale-x","logical-edit-scale-y"])$(id).addEventListener("input",()=>{if(semanticEdit)clearSemanticEdit("Edit settings changed. Preview again.");updateSemanticEditScope();});
 window.addEventListener("pagehide",()=>{if(semanticEdit)clearSemanticEdit("");});

 function refreshLogicalGroups(svg,preferred){
  refreshSemanticSpatial();
  const registry=logicalRegistry(svg),picker=$("logical-group"),prior=preferred??(logicalProject===state.id?picker.value:""),groups=logicalGroupRows(registry),refs=logicalReferenceIndex(registry),nameCounts=new Map();
  for(const g of groups)nameCounts.set(g.name,(nameCounts.get(g.name)||0)+1);
  const displayName=g=>g.name+(nameCounts.get(g.name)>1?" ["+g.id+"]":"");
  logicalProject=state.id;picker.replaceChildren(new Option("Select logical object…",""),...groups.map(g=>new Option("— ".repeat(g.depth)+displayName(g)+" · "+g.kind,g.id)));
  picker.value=groups.some(g=>g.id===prior)?prior:"";renderLogicalTree(groups,picker.value);
  if(picker.value&&$("logical-edit-status").textContent==="Select a logical object.")$("logical-edit-status").textContent="Choose the scope, role and color, then preview.";
  if(semanticEdit&&!semanticEditMatches(semanticEdit,picker.value))clearSemanticEdit("Object, artwork or layer locks changed. Preview again.");
  const group=groups.find(g=>g.id===picker.value),key=group?JSON.stringify([state.id,group.id,group.name,group.kind,group.parentId??null]):null;
  const ref=group?refs.object(group.id):null,members=ref?.descendantMembers??[],parent=$("logical-parent"),currentParent=group?.parentId??"",oldParent=parent.value;
  parent.replaceChildren(new Option("Top level / no parent",""),...groups.filter(g=>g.id!==group?.id).map(g=>new Option("— ".repeat(g.depth)+displayName(g),g.id)));
  parent.value=preferred!==undefined||logicalDisplayKey!==key?currentParent:groups.some(g=>g.id===oldParent&&g.id!==group?.id)?oldParent:"";
  $("logical-status").textContent=group?members.length+" source regions ("+group.members.length+" direct) · paint order unchanged"+(members.length>48?" · showing first 48":""):groups.length+" logical objects · use Layers batch selection to create one.";
  $("logical-members").replaceChildren(...members.slice(0,48).map(id=>{const item=document.createElement("div"),el=lookup(svg,id),owner=refs.owner(id);item.textContent=(el?label(el):id)+" ["+id+"] · "+(owner?.object.id===group?.id?"direct":"descendant of "+(owner?displayName(owner.object):"unknown"));return item;}));
  const owner=refs.owner(selected),ownerButton=$("logical-open-owner");ownerButton.disabled=!owner;
  semanticEditTarget=ref?{ref,roles:new Map(members.slice(0,48).map(id=>[id,lookup(svg,id)?.getAttribute("data-vf-art-role")]))}:null;
  updateSemanticEditScope();
  const quick=$("layer-object-quick"),quickButton=$("layer-object-quick-open"),quickStatus=$("layer-object-quick-status");
  quick.hidden=!owner&&!groups.length;
  quickButton.textContent=owner?"Edit object":"Browse objects";
  quickStatus.textContent=owner?"Selected layer belongs to "+owner.object.name+".":selected?"This layer is not assigned to an object.":"Select a layer to jump to its object, or browse all objects.";

  $("logical-owner-status").textContent=owner?"Selected region belongs to "+owner.path.map(displayName).join(" / ")+" ["+owner.object.id+"]":selected?"Selected region has no logical owner.":"Select a source region to locate its logical owner.";
  $("logical-reference-status").textContent=ref?"Object ID: "+ref.object.id+" · "+ref.directMembers.length+" direct / "+ref.descendantMembers.length+" total regions · "+ref.children.length+" children. Artist-defined hierarchy, not paint order or motion parenting.":"Select a logical object to inspect its stable reference.";
  const path=$("logical-reference-path");path.replaceChildren();
  if(ref)for(const part of ref.path){const button=document.createElement("button");button.type="button";button.textContent=displayName(part);button.setAttribute("aria-label","Open semantic reference "+part.name+" ["+part.id+"]");button.dataset.semanticReference=part.id;button.disabled=part.id===ref.object.id;button.onclick=()=>{const current=parse(state.svg);try{logicalReferenceIndex(logicalRegistry(current)).object(part.id);refreshLogicalGroups(current,part.id);}catch(e){status(e.message);}};path.append(button);}
  $("logical-select-direct").disabled=!ref?.directMembers.length;
  for(const id of ["logical-update","logical-replace","logical-delete","logical-select","logical-reparent","logical-wrap","logical-parent","logical-parent-name"])$(id).disabled=!group;
  if(group&&(preferred!==undefined||logicalDisplayKey!==key)){$("logical-name").value=group.name;$("logical-kind").value=group.kind;}logicalDisplayKey=key;
 }
 function logicalAction(action,replaceMembers=false){
  try{
   const svg=parse(state.svg),registry=logicalRegistry(svg),id=action==="create"?"soi-"+uid().slice(3):$("logical-group").value,current=registry.groups.find(g=>g.id===id);
   const members=action==="create"||replaceMembers?(layerSet.size?[...layerSet]:selected?[selected]:[]):current?.members;
   const value=changeLogicalGroup(registry,{action,id,name:$("logical-name").value,kind:$("logical-kind").value,members},logicalSourceIds(svg));
   writeLogicalRegistry(svg,value);commit({...state,svg:serial(svg)},selected);refreshLogicalGroups(parse(state.svg),action==="delete"?"":id);
   status("Logical object "+(action==="delete"?"removed":action==="create"?"created":"updated")+"; drawing order unchanged.");
  }catch(e){$("logical-status").textContent=e.message;status(e.message);}
 }
 $("logical-group").onchange=()=>refreshLogicalGroups(parse(state.svg),$("logical-group").value);
 $("logical-create").onclick=()=>logicalAction("create");
 $("logical-update").onclick=()=>logicalAction("update");
 $("logical-replace").onclick=()=>logicalAction("update",true);
 $("logical-delete").onclick=()=>logicalAction("delete");
 $("logical-open-owner").onclick=()=>{try{const svg=parse(state.svg),owner=logicalReferenceIndex(logicalRegistry(svg)).owner(selected);if(!owner)throw Error("Selected region has no logical owner.");refreshLogicalGroups(svg,owner.object.id);}catch(e){status(e.message);}};
 function selectLogicalReference(direct){try{const svg=parse(state.svg),ref=logicalReferenceIndex(logicalRegistry(svg)).object($("logical-group").value),members=direct?ref.directMembers:ref.descendantMembers;if(!members.length)throw Error("No source regions in this semantic scope.");layerSet.clear();for(const id of members)layerSet.add(id);select(members[0]);drawTransforms();status(members.length+(direct?" direct":" logical member")+" regions selected.");}catch(e){status(e.message);}}
 $("logical-select").onclick=()=>selectLogicalReference(false);
 $("logical-select-direct").onclick=()=>selectLogicalReference(true);
 function logicalHierarchyAction(wrap){
  try{
   const svg=parse(state.svg),registry=logicalRegistry(svg),id=$("logical-group").value,parentId=wrap?"soi-"+uid().slice(3):$("logical-parent").value||null;
   const next=wrap?wrapLogicalGroup(registry,id,{id:parentId,name:$("logical-parent-name").value,kind:"other"}):reparentLogicalGroup(registry,id,parentId);
   if(encodeLogicalGroups(next)===encodeLogicalGroups(registry)){status("Semantic parent unchanged.");return;}
   writeLogicalRegistry(svg,next);commit({...state,svg:serial(svg)},selected);refreshLogicalGroups(parse(state.svg),wrap?parentId:id);if(wrap)$("logical-parent-name").value="";
   status("Semantic hierarchy updated; drawing order unchanged.");
  }catch(e){$("logical-status").textContent=e.message;status(e.message);}
 }
 $("logical-reparent").onclick=()=>logicalHierarchyAction(false);
 $("logical-wrap").onclick=()=>logicalHierarchyAction(true);
 // Explicit semantic roles on native SVG objects; all mutations go through normal undo/autosave.
 function artisticObjects(svg){return [...svg.querySelectorAll("[data-vf-object-kind]")].filter(el=>el.id&&!el.closest("defs,clipPath,mask,pattern,[data-vf-owner]")&&(el.localName==="g"||regions(svg).includes(el)));}
 function artisticMembers(svg,object){
  if(!object||!artisticObjects(svg).includes(object))return [];
  return regions(svg).filter(el=>(el===object||object.contains(el))&&!el.closest("[data-vf-owner], [display='none'], [visibility='hidden']"));
 }
 function refreshArtisticScene(svg){
  const picker=$("scene-object"),prior=picker.value,objects=artisticObjects(svg),el=lookup(svg,selected);
  picker.replaceChildren(new Option("Select a semantic object…",""),...objects.map(o=>new Option((o.getAttribute("data-vf-label")||o.id)+" · "+o.getAttribute("data-vf-object-kind"),o.id)));
  const closest=el?.closest("[data-vf-object-kind]");picker.value=objects.some(o=>o.id===prior)?prior:closest&&objects.includes(closest)?closest.id:"";
  $("scene-role").value=el?.getAttribute("data-vf-art-role")||"";
  $("scene-kind").value=closest?.getAttribute("data-vf-object-kind")||"other";
  updateArtisticMembers(svg);
 }
 function updateArtisticMembers(svg=parse(state.svg)){
  const target=lookup(svg,$("scene-object").value),members=artisticMembers(svg,target),list=$("scene-members");
  list.replaceChildren(...members.slice(0,48).map(el=>{const item=document.createElement("div");item.textContent=label(el)+" · "+(el.getAttribute("data-vf-art-role")||"unassigned role");return item;}));
  $("scene-status").textContent=target?members.length+" visible source regions · "+(members.length>48?"scope exceeds 48-region revision limit":"paint/material-only scope"):"Select or register an object. Group adjacent siblings first to organize multipart artwork.";
  sceneMaterialStatus();
 }

 function localSceneMaterialPlan(){
  const svg=parse(state.svg),object=lookup(svg,$("scene-object").value);
  const members=artisticMembers(svg,object).filter(el=>el.closest("[data-vf-object-kind]")===object);
  const owned=new Set([...svg.querySelectorAll("[data-vf-owner]")].map(el=>el.getAttribute("data-vf-owner")));
  const descriptors=members.map(el=>{let color=sourceSurfaceFill(el).trim();if(/^#[0-9a-f]{3}$/i.test(color))color="#"+[...color.slice(1)].map(c=>c+c).join("");
   // Reject masked/clipped/sculpted/translucent and baked geometry instead of guessing effective color/alpha.
   let opaque=true;for(let cur=el;cur;cur=cur.parentElement){if(["opacity","fill-opacity"].some(k=>cur.hasAttribute(k)&&Number(cur.getAttribute(k))!==1)){opaque=false;break;}}
   return {id:el.id,role:el.getAttribute("data-vf-art-role")||"",color,eligible:surfaceEligible(el)&&!el.closest("[mask],[clip-path],[data-vf-sculpt]")&&!owned.has(el.id)&&opaque};
  });
  return planSceneMaterial(descriptors,state.effects,{material:$("scene-material").value,strength:Number($("scene-material-strength").value)/100,angle:Number($("scene-material-angle").value),replaceExisting:$("scene-material-replace").checked,form:$("scene-material-form").value,protectInk:$("scene-material-protect-ink").checked});
 }
 function sceneMaterialStatus(){
  if(!state)return;
  try{const plan=localSceneMaterialPlan(),counts={};for(const row of plan.rows)counts[row.status]=(counts[row.status]||0)+1;
   $("scene-material-status").textContent=Object.entries(counts).map(([k,v])=>v+" "+k).join(" · ")+". Nested registered objects excluded.";
   $("scene-material-preview").disabled=!plan.changed||directorBusy||localBusy;
  }catch(e){$("scene-material-status").textContent=e.message;$("scene-material-preview").disabled=true;}
 }
 for(const id of ["scene-material","scene-material-strength","scene-material-angle","scene-material-replace","scene-material-form","scene-material-protect-ink"])$(id).addEventListener("input",sceneMaterialStatus);
 $("scene-material-preview").onclick=()=>{if(localBusy||directorBusy)return;try{
  const key=JSON.stringify(state),plan=localSceneMaterialPlan();if(!plan.changed)throw Error("No eligible tagged base or plane regions.");
  const next={...structuredClone(state),effects:plan.effects,name:treatmentName(state,"Role-aware material")};
  showLocalFinish(next,key,"geometry","Role-aware "+$("scene-material").value+" · "+plan.changed+" surface assignments · source geometry unchanged · no paid request");
 }catch(e){$("scene-material-status").textContent=e.message;status(e.message);}};

 $("scene-object").onchange=()=>updateArtisticMembers();
 $("scene-register").onclick=()=>{try{
  const svg=parse(state.svg),el=lookup(svg,selected);if(!el||!regions(svg).includes(el)||el.closest("[data-vf-owner]"))throw Error("Select an editable source path first.");
  const object=$("scene-register-scope").value==="parent"?el.parentElement:el;if(!object||object===svg||object.localName!=="g"&&object!==el)throw Error("Group adjacent siblings first, or register the selected path.");
  const name=$("scene-name").value.trim(),kind=$("scene-kind").value;if(!name||name.length>80||!OBJECT_KINDS.includes(kind))throw Error("Enter an object name and type.");
  if(!object.id)object.id=uid();object.setAttribute("data-vf-label",name);object.setAttribute("data-vf-object-kind",kind);
  const id=object.id;commit({...state,svg:serial(parse(serial(svg)))},selected);$("scene-object").value=id;updateArtisticMembers();status("Semantic object registered; artwork geometry unchanged.");
 }catch(e){status(e.message);$("scene-status").textContent=e.message;}};
 $("scene-role-apply").onclick=()=>edit(el=>{const role=$("scene-role").value;if(role){if(!ART_ROLES.includes(role))throw Error("Invalid artistic role.");el.setAttribute("data-vf-art-role",role);}else el.removeAttribute("data-vf-art-role");},"Artistic role updated; geometry unchanged.");
 $("scene-select-members").onclick=()=>{try{const svg=parse(state.svg),members=artisticMembers(svg,lookup(svg,$("scene-object").value));if(!members.length)throw Error("Choose an object.");layerSet.clear();for(const el of members)layerSet.add(el.id);select(members[0].id);status(members.length+" object regions selected.");}catch(e){status(e.message);}};
 $("scene-revise").onclick=async()=>{
  if(localBusy||directorBusy)return;
  const msg=s=>{$("scene-revision-status").textContent=s;status(s);};
  let scope,base,key,context,prompt;
  try{
   const svg=parse(state.svg),object=lookup(svg,$("scene-object").value),members=artisticMembers(svg,object),direction=$("scene-revision-direction").value.trim();
   if(!direction||direction.length>4000)throw Error("Enter a specific color or material revision direction.");
   if(!$("scene-consent").checked)throw Error("Explicitly approve transmitting the current vector artwork and preview.");
   scope=validateComponentScope(members.map(el=>el.id));if(hasEmbeddedRaster(state.svg)||!documentBudget(state).ai)throw Error("Use vector-only artwork within the AI budget.");
   if(members.some(el=>el.closest("[mask],[clip-path],[data-vf-sculpt]")||[...svg.querySelectorAll("[data-vf-owner]")].some(g=>g.getAttribute("data-vf-owner")===el.id)))throw Error("Choose unmasked source regions without baked effects or sculpt profiles.");
   base=structuredClone(state);key=JSON.stringify(state);
   context=JSON.stringify({object:{id:object.id,label:object.getAttribute("data-vf-label"),kind:object.getAttribute("data-vf-object-kind")},regions:members.map(el=>({id:el.id,label:label(el),type:el.localName,role:el.getAttribute("data-vf-art-role")||"unassigned"}))});
   if(context.length>16000)throw Error("Semantic scope metadata exceeds budget.");
   prompt="Revise only the specified semantic object using existing paint and material operations. Preserve all contours, path geometry, positions and unrelated components. Respect assigned artistic roles. Artist direction:\n"+direction;
  }catch(e){return msg(e.message+" No paid request sent.");}
  localBusy=true;setBusy(true);$("scene-revise").disabled=true;let control=null,sent=false;
  try{
   const image=await scenePreview(base);if(JSON.stringify(state)!==key||!$("scene-consent").checked)throw Error("Artwork or consent changed before submission.");
   control=aiSignal(450000);sent=true;msg("Submitting one paid component revision.");
   const data=await api("/api/ai/propose",{method:"POST",signal:control.signal,headers:{"Content-Type":"application/json"},body:JSON.stringify({mode:"edit",prompt,svg:base.svg,context,selected:"",selectedOnly:false,componentScope:scope,images:[image],portfolio:false,finish:"none",finishRenderer:"ai"})});
   if(JSON.stringify(state)!==key)throw Error("Artwork changed during revision.");
   assertComponentOperations(data.proposal?.operations,scope);
   const next=candidateFromProposal(data.proposal,base,"edit",null);if(!next)throw Error("No proposed changes.");
   showLocalFinish({...next,name:treatmentName(base,"Semantic component revision")},key,"geometry","Scoped component revision · "+scope.length+" permitted source regions · structural geometry unchanged");
   msg("Scoped candidate ready. Inspect the before/after study before applying.");
  }catch(e){msg("Component revision failed: "+e.message+(sent?"":" No paid request sent."));}
  finally{control?.dispose();$("scene-consent").checked=false;$("scene-revise").disabled=false;localBusy=false;setBusy(false);}
 };

 function refreshControls(){
  clearOpacityPreview();syncLayerIsolation();syncLineExports();
  const svg=parse(state.svg),list=regions(svg);if(!lookup(svg,selected))selected=null;
  const ids=currentObjectIds().join("\u0000");
  if(artwork3DSource?.svg!==state.svg||artwork3DSource?.ids!==ids){
   artwork3DSource={svg:state.svg,ids};invalidateArtwork3D?.();
  }
  $("regions").replaceChildren(new Option("Select region…",""),...list.map(el=>new Option(label(el),el.id)));$("regions").value=selected||"";
  const el=lookup(svg,selected);$("selection").textContent=el?label(el):"Tap a region on the canvas or choose a component.";
  $("geometry-controls").hidden=!el;syncOpacitySlider("vector",svg,el);
  $("name").value=state.name;$("project-heading").textContent=state.name;
  $("canvas-stats").textContent=list.length+" regions · "+Object.keys(state.effects).length+" effects";renderObjectList(svg,list);refreshArtisticScene(svg);refreshLogicalGroups(svg);if($("layer-visibility")){$("layer-visibility").disabled=!el;$("layer-visibility").textContent=el?.getAttribute("display")==="none"?"Show selected":"Hide selected";}
  if(el){$("component-name").value=el.getAttribute("data-vf-label")||"";$("path-data").value=el.getAttribute("d")||"";$("path-data").disabled=el.localName!=="path";$("apply-path").disabled=el.localName!=="path";
   for(const k of ["fill","stroke"]){const v=el.getAttribute(k)||(k==="fill"?"#000000":"none");$(k+"-value").value=v;if(/^#[\da-f]{6}$/i.test(v))$(k+"-color").value=v;}
   $("stroke-width").value=el.getAttribute("stroke-width")||0;$("opacity").value=Number(el.getAttribute("opacity")??1)*100;
   const e=state.effects[selected];if(e){$("material-type").value=e.type;writeComponentEffectControls(e);}
   $("material-state").textContent=e?`Active: ${e.type==="surface"?SURFACE_RECIPES[surfaceSettings(e).recipe].label:e.type==="fabricated"?FABRICATION_FAMILIES[fabricationSettings(e).family]:e.type}. Editing source geometry regenerates the effect.`:"No effect on selected region.";
  }else $("material-state").textContent="Select a region.";
  syncComponentMaterial();syncPixelProtection(svg);syncMaterialRecipeButtons();
  $("undo").disabled=!history.length;$("redo").disabled=!future.length;if(document.body.classList.contains("anatomy-workspace"))compositionButtons();
  syncPhoneActions();
  $("stats").textContent=`${list.length} editable regions · ${Object.keys(state.effects).length} material effects · ${svg.getAttribute("viewBox")} viewBox`;const budget=documentBudget(state);for(const id of ["project-budget","ai-budget","export-budget"])$(id).textContent=hasEmbeddedRaster(state.svg)?(state.svg.length/1000000).toFixed(2)+"/12 MB · Hybrid artwork is local-only; AI and shared revisions unavailable.":budgetMessage(budget);
 }
 let viewRotation=0;
 function fit(){
  const svg=$("stage").querySelector("svg");if(!svg)return;
  const v=parseViewBox(svg.getAttribute("viewBox")),vp=$("viewport"),z=Number($("zoom").value)/100;
  if(vp.hidden||vp.clientWidth<40||vp.clientHeight<40)return;
  const style=getComputedStyle(vp),padding=[style.paddingTop,style.paddingRight,style.paddingBottom,style.paddingLeft].map(Number.parseFloat),fitted=fitViewportSize(vp.clientWidth,vp.clientHeight,v[2],v[3],z,padding);if(!fitted)return;
  $("zoom-value").textContent=Math.round(z*100)+"%";
  const {width:w,height:h}=fitted,size=rotatedViewBounds(w,h,viewRotation),paper=$("paper"),frame=$("paper-frame");frame.style.width=size.width+"px";frame.style.height=size.height+"px";paper.style.width=w+"px";paper.style.height=h+"px";paper.style.transform="translate(-50%,-50%) rotate("+viewRotation+"deg)";$("rotation-value").textContent=Math.round(viewRotation)+"°";drawTransforms();
 }
 let printReviewArtwork=null;
 function render(){
  if(printReviewArtwork&&printReviewArtwork!==state){$("print-review-canvas").hidden=true;printReviewArtwork=null;}
  cancelRasterStroke();cancelBrush();try{const svg=$("show-effects").checked&&!["move","nodes"].includes(mode)?materialize(state.svg,state.effects):renderTiledPaintSeams(renderLayerClips(parse(state.svg)));const el=lookup(svg,selected);if(el)el.classList.add("vf-selected");$("stage").replaceChildren(svg);refreshControls();fit();drawNodes();renderRasterLayers();drawRasterSymmetryGuide();drawRasterSelectionGuide();drawCloneSource();drawSculptHandles();syncObjectSelection();pigmentUI?.invalidateArtworkIfStale?.();referenceDesk?.refresh();}catch(e){status("Render error: "+e.message);}
 }
 function persistWorkingSelection(){try{if(state)rememberSelection(localStorage,state.id,selected,[...layerSet]);}catch{}}
 function resumeWorkingSelection(){try{const available=new Set(selectionCandidates(parse(state.svg)).map(e=>e.id)),saved=recoverSelection(localStorage,state.id,available);if(saved){layerSet=new Set(saved.batch);selected=saved.selected;render();}}catch{}}
 function select(id){clearOpacityPreview();if(layerIsolation&&id){const source=parse(state.svg);if(!lookup(source,layerIsolation.id)?.contains(lookup(source,id)))clearLayerIsolation();}if(id){layerRasterFocus=false;{const source=parse(state.svg),el=lookup(source,id),group=el?.closest('g[id^="vf-drawing-layer-"]');setDrawingFocus(isDrawingLayer(group,source)?group.id:null);}}selected=id||null;const svg=$("stage").querySelector("svg");if(svg){svg.querySelectorAll(".vf-selected").forEach(el=>el.classList.remove("vf-selected"));lookup(svg,selected)?.classList.add("vf-selected");}refreshControls();drawNodes();syncObjectSelection();persistWorkingSelection();if(id)persistPaintTarget();}
 function setMode(next){if(next!=="raster-paint"){rasterSmudge=false;rasterClone=false;cloneSource=null;syncSmudgeControls();}cancelRasterSelectionGesture();cancelRasterFill();cancelLayerPick();if(next!=="move")wholeTransformIds=null;document.body.classList.toggle("whole-layer-transform-scope",!!wholeTransformIds&&next==="move");$("transform-multi").disabled=!!wholeTransformIds||rasterTransformActive&&next==="move";if(layerIsolation&&!["draw","brush","erase","raster-paint","raster-erase","pan"].includes(next))clearLayerIsolation();if(mode!==next)transformSession=null;if(mode!==next&&phoneShellReady){clearInkPick();navPoints.clear();navStart=null;if(touchSession){stopTouchHistory();cancelTouchEdit();touchSession.cancelled=true;}}cancelRasterStroke();cancelBrush();transformDrag=null;if(next!=="move")rasterTransformActive=false;mode=next;$("raster-transform").setAttribute("aria-pressed",String(rasterTransformActive&&mode==="move"));$("transform-bar").hidden=mode!=="move";$("selection-bar").hidden=mode!=="select";$("stage").classList.toggle("drawing",mode!=="select");$("viewport").classList.toggle("navigating",mode==="pan");for(const k of ["select","draw","brush","erase","move","nodes","pan","raster-paint","raster-erase","sculpt"])$(k+"-mode").setAttribute("aria-pressed",String(mode===k));if($("brush-start")){$("brush-start").setAttribute("aria-pressed",String(["brush","raster-paint"].includes(mode)));$("brush-erase").setAttribute("aria-pressed",String(["erase","raster-erase"].includes(mode)));}render();syncObjectSelection();status(mode==="raster-paint"?"Paint pixels on the selected raster layer.":mode==="raster-erase"?"Erase pixels from the selected raster layer, or paint its mask.":mode==="sculpt"?"Drag a width handle on the loaded contour. Apply to commit.":mode==="brush"?"Paint using the selected brush tip.":mode==="erase"?"Erase within a Brush Forge stroke. Tap a stroke to target it.":mode==="pan"?"Drag to pan; use two fingers to zoom and rotate the view.":mode==="draw"?"Draw on canvas.":mode==="move"?"Drag artwork, scale handles or rotation handle. Shift-click adds to selection; drag empty canvas for marquee. Materials preview resumes in Select mode.":mode==="nodes"?"Select an absolute M/L/C/Q/Z path and drag its handles. Materials preview resumes in Select mode.":"Tap a component to select it.");}

 function matrixArray(m){return [m.a,m.b,m.c,m.d,m.e,m.f];}
 function artboardMatrix(svg,el){const root=svg.getScreenCTM(),m=el.getScreenCTM();if(!root||!m)throw Error("Canvas geometry unavailable");return multiply(inverse(matrixArray(root)),matrixArray(m));}
 function transformIds(){return wholeTransformIds?[...wholeTransformIds]:rasterTransformActive?(rasterSelected?[rasterSelected]:[]):layerSet.size?[...layerSet]:selected?[selected]:[];}
 function selectionCandidates(svg){return regions(svg).filter(el=>el.id&&!el.closest('[display="none"],[visibility="hidden"],[data-vf-owner]'));}
 function currentObjectIds(){return selected?(layerSet.has(selected)?[...layerSet]:[selected]):[];}
 function syncObjectSelection(){
  const svg=$("stage").querySelector("svg"),ids=new Set(currentObjectIds());
  let exact=null;
  if(selected&&ids.size&&document.body.classList.contains("experience")){
   const source=parse(state.svg),refs=logicalReferenceIndex(logicalRegistry(source)),owner=refs.owner(selected),visible=new Set(selectionCandidates(source).map(el=>el.id));
   for(const candidate of owner?.path.slice().reverse()||[]){
    const members=new Set(refs.object(candidate.id).descendantMembers.filter(id=>visible.has(id)));
    if(members.size===ids.size&&[...ids].every(id=>members.has(id))){exact=candidate;break;}
   }
  }
  $("selection-count").textContent=ids.size+" selected"+(exact?" · "+exact.name:"");
  $("selection-edit-object").hidden=!exact;
  $("selection-edit-object").onclick=exact?()=>openSemanticFromSelection(exact.id):null;
  $("selection-transform").disabled=!ids.size&&!layerRasterFocus;
  if(svg&&mode==="select"&&document.body.classList.contains("experience")){if(!transformDrag)svg.querySelectorAll("[data-vf-transform-overlay]").forEach(el=>el.remove());for(const el of regions(svg))el.classList.toggle("vf-selected",ids.has(el.id));}
 }
 function applyObjectSelection(hits,op=$("selection-operation").value,prior=currentObjectIds()){
  const ids=combineObjectSelection(prior,hits,op);layerSet=new Set(ids);select(ids.at(-1)||null);
 }
 for(const btn of $("selection-bar").querySelectorAll("[data-selection-method]"))btn.onclick=()=>{selectionMethod=btn.dataset.selectionMethod;document.body.dataset.selectionMethod=selectionMethod;for(const b of $("selection-bar").querySelectorAll("[data-selection-method]"))b.setAttribute("aria-pressed",String(b===btn));status(selectionMethod==="semantic"?"Tap artwork to select its named object and visible children.":selectionMethod==="object"?"Tap visible source components.":"Drag to select vector components by bounds center; not a pixel selection.");};
 $("selection-all").onclick=()=>applyObjectSelection(selectionCandidates(parse(state.svg)).map(el=>el.id),"replace");
 $("selection-clear").onclick=()=>{layerRasterFocus=false;applyObjectSelection([],"replace");persistPaintTarget();};
 $("selection-invert").onclick=()=>{const prior=new Set(currentObjectIds());applyObjectSelection(selectionCandidates(parse(state.svg)).map(el=>el.id).filter(id=>!prior.has(id)),"replace");};
 $("selection-transform").onclick=()=> $("move-mode").click();
 function syncTransformModeButtons(){const uniform=$("transform-lock").checked;$("transform-freeform").setAttribute("aria-pressed",String(!uniform));$("transform-uniform").setAttribute("aria-pressed",String(uniform));}
 $("transform-freeform").onclick=()=>{$("transform-lock").checked=false;syncTransformModeButtons();};
 $("transform-uniform").onclick=()=>{$("transform-lock").checked=true;syncTransformModeButtons();};
 $("transform-lock").addEventListener("change",syncTransformModeButtons);
 $("transform-done").onclick=()=>setMode("select");
 for(const btn of $("transform-bar").querySelectorAll("[data-transform-command]"))btn.onclick=()=>{
  try{if(mode!=="move"||transformDrag)throw Error("Finish the current gesture first.");const live=$("stage").querySelector("svg"),items=transformItems(live),b=transformBounds(items);if(!b)throw Error("Select editable artwork.");
   const delta=toolbarTransformMatrix(btn.dataset.transformCommand,b,parseViewBox(live.getAttribute("viewBox")));
   applySelectionTransformDelta(items,delta);status("Artwork transformed · same selection shares a history step.");
  }catch(e){render();status(e.message);}
 };
 function applySelectionTransformDelta(items,delta){
  const svg=parse(state.svg);
  for(const item of items){const el=lookup(svg,item.id);if(!el)throw Error("Selection changed.");el.setAttribute("transform",svgMatrix(transformInParent(delta,item.parent,item.local)));}
  commitTransform(svg,items);
 }
 const precisionDialog=$("transform-precision-dialog");
 let precisionContext=null;
 function syncPrecisionFields(){
  const kind=$("transform-precision-operation").value,position=kind==="position",size=kind==="size";
  for(const group of precisionDialog.querySelectorAll("[data-precision-fields]"))group.hidden=group.dataset.precisionFields!==(position?"position":size?"size":"angle");
  $("transform-precision-anchor-row").hidden=position;
  const angle=$("transform-precision-angle");angle.min=kind==="rotate"?"-360":"-75";angle.max=kind==="rotate"?"360":"75";
  $("transform-precision-hint").textContent=position?"Set the selection’s top-left in artboard units, not screen pixels.":size?"Set the current selection’s content dimensions in artboard units. The anchor stays fixed.":kind==="rotate"?"Rotate from the current orientation around the chosen anchor.":"Affine shear retains editable geometry and native pixels. It is not perspective or a resampling warp.";
  $("transform-precision-feedback").textContent="";
 }
 function syncPrecisionAspect(){
  const uniform=$("transform-precision-uniform").checked,b=precisionContext?.bounds,height=$("transform-precision-height"),w=$("transform-precision-width").valueAsNumber;
  height.disabled=uniform;
  if(uniform&&b&&b.width>0&&Number.isFinite(w))height.value=String(Number((w*b.height/b.width).toFixed(9)));
 }
 $("transform-precision").onclick=()=>{try{
  if(mode!=="move"||transformDrag)throw Error("Finish the current gesture first.");
  const live=$("stage").querySelector("svg"),items=transformItems(live),b=transformBounds(items);if(!b)throw Error("Select editable artwork.");
  precisionContext={base:state,key:transformSessionKey(items.map(i=>i.id)),bounds:b};
  $("transform-precision-bounds").textContent="Current selection: X "+Number(b.x.toFixed(3))+" · Y "+Number(b.y.toFixed(3))+" · W "+Number(b.width.toFixed(3))+" · H "+Number(b.height.toFixed(3));
  for(const [id,n] of [["x",b.x],["y",b.y],["width",b.width],["height",b.height],["angle",0]])$("transform-precision-"+id).value=String(Number(n.toFixed(9)));
  $("transform-precision-operation").value="position";$("transform-precision-anchor").value="center";$("transform-precision-uniform").checked=$("transform-lock").checked;syncPrecisionAspect();syncPrecisionFields();precisionDialog.showModal();$("transform-precision-operation").focus();
 }catch(e){precisionContext=null;status(e.message);}};
 $("transform-precision-operation").onchange=syncPrecisionFields;
 $("transform-precision-width").oninput=syncPrecisionAspect;$("transform-precision-uniform").onchange=syncPrecisionAspect;
 $("transform-precision-close").onclick=()=>precisionDialog.close();
 precisionDialog.addEventListener("close",()=>{precisionContext=null;});
 $("transform-precision-form").onsubmit=e=>{
  e.preventDefault();
  try{
   const context=precisionContext;if(!context||state!==context.base||mode!=="move"||transformDrag)throw Error("Selection changed; close and reopen Precision.");
   const live=$("stage").querySelector("svg"),items=transformItems(live),b=transformBounds(items);if(!b||context.key!==transformSessionKey(items.map(i=>i.id)))throw Error("Selection changed; close and reopen Precision.");
   const value=key=>$("transform-precision-"+key).valueAsNumber,kind=$("transform-precision-operation").value;
   const delta=precisionTransformMatrix(kind,b,{x:value("x"),y:value("y"),width:value("width"),height:value("height"),degrees:value("angle"),anchor:$("transform-precision-anchor").value,uniform:$("transform-precision-uniform").checked});
   if(delta.every((n,i)=>Math.abs(n-IDENTITY[i])<1e-8)){precisionDialog.close();status("Selection unchanged.");return;}
   applySelectionTransformDelta(items,delta);precisionDialog.close();status("Precision transform applied · one undoable selection edit.");
  }catch(err){$("transform-precision-feedback").textContent=err.message;}
 };
 function transformItems(svg,ids=transformIds()){
  const wanted=new Set(ids),all=wholeTransformIds?wholeTransformEntries(svg,ids):rasterTransformActive?rasterLayers(svg):regions(svg),items=[],owned=new Set([...svg.querySelectorAll("[data-vf-owner]")].map(g=>g.getAttribute("data-vf-owner")));
  for(const el of all){if(!wanted.has(el.id)||el.closest('[display="none"],[visibility="hidden"]'))continue;if(isLayerLocked(el.id))throw Error("Layer locked: "+label(el)+". Unlock before transforming.");
   if(el.closest("[data-vf-owner]")||el.hasAttribute("data-vf-owner")||owned.has(el.id))throw Error("Baked material geometry cannot be transformed safely. Use the uncoated master.");
   const box=isRasterPaint(el)?rasterTransformBox(el):el.getBBox();if(wholeTransformIds&&!(box.width>0||box.height>0))throw Error("Empty layer cannot be transformed: "+label(el));const parent=artboardMatrix(svg,el.parentNode),global=artboardMatrix(svg,el),local=multiply(inverse(parent),global),points=corners(box).map(p=>apply(global,p));items.push({el,id:el.id,parent,local,points});
  }return items;
 }
 function transformBounds(items){return bounds(items.flatMap(x=>x.points));}
 function drawTransforms(preview=null){
  if(!preview)$("transform-feedback").textContent="";$("transform-reset-session").disabled=mode!=="move"||!!transformDrag||!validTransformSession();for(const b of $("transform-bar").querySelectorAll("[data-transform-command]"))b.disabled=true;$("transform-precision").disabled=true;
  const svg=$("stage").querySelector("svg");if(!svg)return;svg.querySelectorAll("[data-vf-transform-overlay]").forEach(el=>el.remove());if(mode!=="move"||!svg.getScreenCTM())return;
  let items,b;try{items=preview&&transformDrag?.items?transformDrag.items:transformItems(svg);b=preview||transformBounds(items);}catch(e){$("transform-status").textContent=e.message;return;}
  $("transform-status").textContent=wholeTransformIds?items.length+" whole layers · drag box or handles":rasterTransformActive?(items.length?"Raster paint bounds · drag box or handles; mask and source registration preserved":"Select a visible raster layer"):items.length?items.length+" selected · drag artwork or handles":"Select artwork or drag a selection rectangle";if(!b)return;for(const btn of $("transform-bar").querySelectorAll("[data-transform-command]"))btn.disabled=false;$("transform-precision").disabled=!!transformDrag;
  const m=svg.getScreenCTM(),scale=Math.max(.00001,Math.hypot(m.a,m.b)),touchHandles=document.body.classList.contains("experience")&&matchMedia("(any-pointer:coarse)").matches,hit=transformHandleRadius(b.width,b.height,scale,touchHandles),r=Math.min((touchHandles?7:5)/scale,hit),g=node("g",{"data-vf-transform-overlay":"1"});
  const x=b.x,y=b.y,w=Math.max(b.width,r),h=Math.max(b.height,r),cx=x+w/2,cy=y+h/2,orange="#f26c48",vb=parseViewBox(svg.getAttribute("viewBox")),rotationY=y-36/scale>=vb[1]?y-36/scale:y+36/scale;
  if(rasterTransformActive||wholeTransformIds)g.append(node("rect",{"data-vf-transform-handle":"move",x,y,width:w,height:h,fill:"transparent","pointer-events":"all"}));
  g.append(node("rect",{x,y,width:w,height:h,fill:"none",stroke:orange,"stroke-width":r*.24,"pointer-events":"none"}),node("path",{d:"M"+cx+" "+y+" V"+rotationY,stroke:orange,"stroke-width":r*.24,"pointer-events":"none"}));
  for(const [kind,hx,hy] of [["nw",x,y],["n",cx,y],["ne",x+w,y],["e",x+w,cy],["se",x+w,y+h],["s",cx,y+h],["sw",x,y+h],["w",x,cy],["rotate",cx,rotationY]]){
   const handle=node("g",{"data-vf-transform-handle":kind});handle.append(node("circle",{cx:hx,cy:hy,r:hit,fill:"transparent"}));if(kind==="rotate")handle.append(node("circle",{cx:hx,cy:hy,r,fill:"#fff",stroke:orange,"stroke-width":r*.25,"pointer-events":"none"}));else handle.append(node("rect",{x:hx-r,y:hy-r,width:2*r,height:2*r,fill:"#fff",stroke:orange,"stroke-width":r*.25,"pointer-events":"none"}));g.append(handle);
  }svg.append(g);
 }
 function transformSelect(id,add=false){if(!add)layerSet.clear();if(id){if(add&&layerSet.has(id))layerSet.delete(id);else layerSet.add(id);}select(id&&layerSet.has(id)?id:[...layerSet].at(-1)||null);}
 function beginTransform(e,svg){
  const handle=e.target.closest?.("[data-vf-transform-handle]")?.getAttribute("data-vf-transform-handle"),id=e.target.closest?.(shapes)?.id,add=e.shiftKey||$("transform-multi").checked,start=point(e,svg);
  if(rasterTransformActive||wholeTransformIds){if(!handle)return;let items;try{items=transformItems(svg);}catch(err){status(err.message);return;}const b=transformBounds(items);if(!b)return;transformDrag={kind:handle,id:e.pointerId,start,svg,items,b,base:state.svg,delta:IDENTITY,moved:false};e.preventDefault();$("stage").setPointerCapture(e.pointerId);return;}
  if(!handle&&id&&add){transformSelect(id,true);return;}
  if(!handle&&!id){if(!add)transformSelect(null);transformDrag={kind:"marquee",id:e.pointerId,start,svg,add,prior:new Set(layerSet),base:state.svg};}
  else{if(!handle&&!layerSet.has(id))transformSelect(id);let items;try{items=transformItems(svg);}catch(e){status(e.message);return;}const b=transformBounds(items);if(!b)return;transformDrag={kind:handle||"move",id:e.pointerId,start,svg,items,b,base:state.svg,delta:IDENTITY,moved:false};}
  e.preventDefault();$("stage").setPointerCapture(e.pointerId);
 }
 function moveTransformGesture(e){
  const g=transformDrag;if(!g||g.id!==e.pointerId)return false;e.preventDefault();const p=point(e,g.svg),m=g.svg.getScreenCTM(),threshold=3/(Math.hypot(m.a,m.b)||1);if(Math.hypot(p.x-g.start.x,p.y-g.start.y)>threshold)g.moved=true;if(!g.moved)return true;
  if(g.kind==="object-area"){if(g.method==="lasso"){if(g.points.length<512)g.points.push(p);else g.points[g.points.length-1]=p;}else g.points=[g.start,p];const r=bounds(g.points);g.svg.querySelectorAll("[data-vf-transform-overlay]").forEach(el=>el.remove());const attrs={"data-vf-transform-overlay":"1",fill:"#32b9af","fill-opacity":.13,stroke:"#32b9af","stroke-width":threshold*.4,"pointer-events":"none"};const shape=g.method==="lasso"?node("polygon",{...attrs,points:g.points.map(q=>q.x+","+q.y).join(" ")}):g.method==="ellipse"?node("ellipse",{...attrs,cx:r.x+r.width/2,cy:r.y+r.height/2,rx:r.width/2,ry:r.height/2}):node("rect",{...attrs,...r});g.svg.append(shape);return true;}
  if(g.kind==="marquee"){g.box=bounds([g.start,p]);g.svg.querySelectorAll("[data-vf-transform-overlay]").forEach(el=>el.remove());g.svg.append(node("rect",{"data-vf-transform-overlay":"1",x:g.box.x,y:g.box.y,width:g.box.width,height:g.box.height,fill:"#f26c48","fill-opacity":.13,stroke:"#f26c48","stroke-width":threshold*.4,"pointer-events":"none"}));return true;}
  try{g.delta=gestureMatrix(g.kind,g.start,p,g.b,{lock:e.shiftKey||$("transform-lock").checked,center:e.altKey||$("transform-center").checked,snap:$("transform-snap").checked?Number($("transform-grid-step").value):0,angleSnap:e.shiftKey||$("transform-snap").checked,angleStep:Number($("transform-angle-step").value)});for(const item of g.items)item.el.setAttribute("transform",svgMatrix(transformInParent(g.delta,item.parent,item.local)));refreshRenderedClips(g.svg);drawTransforms(bounds(g.items.flatMap(item=>item.points.map(p=>apply(g.delta,p)))));const info=transformFeedback(g.kind,g.delta),fmt=n=>(Math.abs(n)<.05?0:n).toFixed(1);$("transform-feedback").textContent=info.kind==="move"?"ΔX "+fmt(info.dx)+" · ΔY "+fmt(info.dy):info.kind==="rotate"?fmt(info.degrees)+"°":"X "+fmt(info.xPercent)+"% · Y "+fmt(info.yPercent)+"%";}catch(err){status(err.message);}return true;
 }
 function finishTransformGesture(e,cancel=false){
  const g=transformDrag;if(!g||g.id!==e.pointerId)return false;
  // A pointerup may contain the newest coalesced/pen coordinate even when
  // no pointermove arrived there. Commit that actual release position.
  if(!cancel&&state.svg===g.base&&g.svg.isConnected)moveTransformGesture(e);
  transformDrag=null;
  if(cancel||state.svg!==g.base||!g.svg.isConnected||!g.moved){render();return true;}
  if(g.delta&&g.delta.every((v,i)=>Math.abs(v-IDENTITY[i])<1e-9)){render();return true;}
  $("transform-feedback").textContent="";
  try{if(g.kind==="object-area"){const hits=[];for(const el of selectionCandidates(g.svg)){try{const b=bounds(corners(el.getBBox()).map(p=>apply(artboardMatrix(g.svg,el),p)));if(objectAreaContains(g.method,g.points,b))hits.push(el.id);}catch{}}applyObjectSelection(hits,g.op,g.prior);return true;}if(g.kind==="marquee"){const ids=new Set(g.add?g.prior:[]);for(const el of regions(g.svg)){if(!el.id||el.closest('[display="none"],[visibility="hidden"],[data-vf-owner]'))continue;try{const b=bounds(corners(el.getBBox()).map(p=>apply(artboardMatrix(g.svg,el),p)));if(intersects(b,g.box))ids.add(el.id);}catch{}}layerSet=ids;select([...ids].at(-1)||null);return true;}
   const svg=parse(state.svg);for(const item of g.items){const el=lookup(svg,item.id);if(!el)throw Error("Selection changed");el.setAttribute("transform",svgMatrix(transformInParent(g.delta,item.parent,item.local)));}commitTransform(svg,g.items);status(g.items.length+" component(s) transformed. Undo restores the previous geometry.");
  }catch(e){render();status(e.message);}return true;
 }

 function localPoint(e,el){const svg=$("stage").querySelector("svg"),p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(el.getScreenCTM().inverse());}
 function drawNodes(){
  drawTransforms();drawSculptHandles();
  const svg=$("stage").querySelector("svg");if(!svg)return;svg.querySelectorAll("[data-vf-node-overlay]").forEach(el=>el.remove());if(mode!=="nodes")return;
  const el=lookup(svg,selected);if(!el||el.localName!=="path")return;const seg=editablePath(el.getAttribute("d"));if(!seg)return;
  const m=el.getScreenCTM();if(!m)return;const r=Math.min(30,Math.max(.8,6/(Math.hypot(m.a,m.b)||1)));
  const g=node("g",{"data-vf-node-overlay":"1",transform:el.getAttribute("transform")||"translate(0 0)"});let previous=null;
  for(let i=0;i<seg.length;i++){const s=seg[i],v=s.values;if(!v.length)continue;const end=v.slice(-2);
   if(previous&&s.cmd==="C")g.append(node("path",{d:"M"+previous.join(" ")+" L"+v.slice(0,2).join(" ")+" M"+end.join(" ")+" L"+v.slice(2,4).join(" "),fill:"none",stroke:"#e69a22","stroke-width":r*.22,"stroke-dasharray":r*.7+" "+r*.5,"pointer-events":"none"}));
   if(previous&&s.cmd==="Q")g.append(node("path",{d:"M"+previous.join(" ")+" L"+v.slice(0,2).join(" ")+" L"+end.join(" "),fill:"none",stroke:"#e69a22","stroke-width":r*.22,"pointer-events":"none"}));
   for(let j=0;j<v.length;j+=2){const h=node("g",{"data-vf-node":i+":"+j});h.append(node("circle",{cx:v[j],cy:v[j+1],r:r*3.7,fill:"transparent"}),node("circle",{cx:v[j],cy:v[j+1],r:r,fill:j===v.length-2?"#b4dfc0":"#ffe7a9",stroke:"#30251d","stroke-width":r*.3,"pointer-events":"none"}));g.append(h);}previous=end;
  }el.parentNode.append(g);
 }
 function moveNodeHandle(e,g,preview=true){
  // Preserve the original grip within the expanded handle hit area, in
  // the selected path's local coordinates (including nested transforms).
  const p=localPoint(e,g.el);
  g.segments[g.i].values[g.j]=g.anchor.x+p.x-g.start.x;
  g.segments[g.i].values[g.j+1]=g.anchor.y+p.y-g.start.y;
  const d=formatEditablePath(g.segments);
  if(preview){g.el.setAttribute("d",d);drawNodes();}
  return d;
 }
 function point(e,svg){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(svg.getScreenCTM().inverse());return {x:q.x,y:q.y,p:e.pointerType==="pen"&&e.pressure>0?e.pressure:.5,tiltX:e.tiltX||0,tiltY:e.tiltY||0,t:e.timeStamp};}

 function currentBrushAssets(){
  const t=$("asset-pen-tip").value,g=$("asset-pen-grain").value,tip=assetById(t),grain=assetById(g);
  if(t&&tip?.kind!=="brush"||g&&grain?.kind!=="grain")throw Error("This saved instrument uses a tip or grain that is unavailable on this device. Choose an available instrument or restore its asset before painting.");
  return {tip,grain};
 }
 function currentBrushSettings(){return brushSettings({smoothInk:$("brush-smooth-ink").checked,shapeAssist:$("brush-shape-assist").checked,pressureCurve:corePressure?.points||null,size:$("brush-size").value,spacing:Number($("brush-spacing").value)/100,flow:Number($("brush-flow").value)/100,opacity:Number($("brush-opacity").value)/100,rotation:$("brush-rotation").value,angle:$("brush-angle").value,grainStrength:Number($("brush-grain-strength").value)/100,stabilization:Number($("brush-stabilization").value)/100,taperStart:Number($("brush-taper-start").value)/100,taperEnd:Number($("brush-taper-end").value)/100,taperMin:Number($("brush-taper-min").value)/100,speedSize:Number($("brush-speed-size").value)/100,speedFlow:Number($("brush-speed-flow").value)/100,scatter:Number($("brush-scatter").value)/100,rotationJitter:Number($("brush-spin-jitter").value),pressureSize:$("brush-pressure-size").checked,pressureFlow:$("brush-pressure-flow").checked});}
 function applyBrushDynamics(s){
  for(const [id,value] of [["brush-size",s.size],["brush-spacing",s.spacing*100],["brush-flow",s.flow*100],["brush-opacity",s.opacity*100],["brush-rotation",s.rotation],["brush-angle",s.angle],["brush-grain-strength",s.grainStrength*100],["brush-scatter",s.scatter*100],["brush-spin-jitter",s.rotationJitter],["brush-stabilization",s.stabilization*100],["brush-taper-start",(s.taperStart??0)*100],["brush-taper-end",(s.taperEnd??0)*100],["brush-taper-min",(s.taperMin??.15)*100],["brush-speed-size",(s.speedSize??0)*100],["brush-speed-flow",(s.speedFlow??0)*100],["raster-hardness",s.hardness??85]])$(id).value=String(typeof value==="number"?Math.round(value):value);
  $("brush-smooth-ink").checked=s.smoothInk===true;$("brush-shape-assist").checked=s.shapeAssist===true;$("brush-pressure-size").checked=s.pressureSize;$("brush-pressure-flow").checked=s.pressureFlow;$("raster-tilt-shape").checked=s.tilt===true;corePressure=s.pressureCurve?{name:"Restored pressure curve",points:s.pressureCurve}:null;$("core-pressure-active").textContent=corePressure?.name||"Default pressure response";
  for(const id of ["brush-size","brush-opacity"])$(id).dispatchEvent(new Event("input",{bubbles:true}));
  syncBrushInstrumentRecall();showBrushSample();
 }
 function syncBrushInstrumentRecall(){
  const instrument=$("brush-instrument"),tip=$("asset-pen-tip"),grain=$("asset-pen-grain");
  const name=tip.selectedOptions[0]?.textContent,actual=currentBrushSettings();
  const match=!actual.smoothInk&&!grain.value&&Number($("raster-hardness").value)===85&&!$("raster-tilt-shape").checked&&TATTOO_BRUSH_PRESETS.find(p=>p.tip===name&&Object.keys(p.settings).every(k=>typeof p.settings[k]==="number"?Math.abs(p.settings[k]-actual[k])<.0051:JSON.stringify(p.settings[k])===JSON.stringify(actual[k])));
  instrument.value=match?match.id:"";document.dispatchEvent(new Event("inklith-brush-state"));
 }
 function brushStatus(s){$("brush-status").textContent=s;status(s);}
 function brushTarget(svg,id){
  const el=lookup(svg,id),label=el?.getAttribute("data-vf-label")||"",smooth=el?.localName==="path"&&el.getAttribute("data-vf-brush")==="smooth-ink";
  if(!el||!smooth&&(el.localName!=="rect"||!label.startsWith("Brush / ")))return null;
  const m=(el.getAttribute("mask")||"").match(/^url\(#([A-Za-z_][\w:.-]*)\)$/),mask=m?lookup(svg,m[1]):null;
  return mask?.localName==="mask"?{el,mask,smooth}:smooth&&!m?{el,mask:null,smooth}:null;
 }
 function brushPoint(e,svg,target){
  if(!target)return point(e,svg);
  const q=localPoint(e,target.el);return {x:q.x,y:q.y,p:e.pointerType==="pen"&&e.pressure>0?e.pressure:.5,tiltX:e.tiltX||0,tiltY:e.tiltY||0,t:e.timeStamp};
 }
 function cancelBrush(){
  if(brushFrame){cancelAnimationFrame(brushFrame);brushFrame=0;}
  if(brushActive){clearTimeout(brushActive.holdTimer);brushActive.preview.remove();if(brushActive.temporaryMask){brushActive.target.el.removeAttribute("mask");brushActive.temporaryMask.remove();}brushActive.session.dispose();brushActive=null;}
 }
 function updateBrushPreview(){
  if(brushFrame)return;brushFrame=requestAnimationFrame(()=>{brushFrame=0;if(!brushActive)return;
   try{if(brushActive.smooth)brushActive.preview.setAttribute("d",brushActive.snapped?.d||brushActive.session.previewPath());else brushActive.preview.setAttribute("href",brushActive.session.preview());}catch(e){cancelBrush();brushStatus("Brush preview failed: "+e.message);}
  });
 }
 function smoothMaskBounds(svg,box){const [x,y,w,h]=parseViewBox(svg.getAttribute("viewBox")),[bx,by,bw,bh]=box,left=Math.min(x,bx),top=Math.min(y,by),right=Math.max(x+w,bx+bw),bottom=Math.max(y+h,by+bh);return [left,top,right-left,bottom-top];}
 function startBrush(e,svg){
  cancelBrush();const erase=mode==="erase";
  let target=null,id=null,vb=parseViewBox(svg.getAttribute("viewBox"));
  if(erase){
   const hit=e.target.closest?.(shapes)?.id;id=brushTarget(svg,hit)?hit:selected;if(layerIsolation&&!lookup(svg,layerIsolation.id)?.contains(lookup(svg,id)))id=null;target=brushTarget(svg,id);
   if(!target){brushStatus("Select or tap an existing Brush Forge stroke to erase. Other vector artwork is unaffected.");return;}if(lockChain(target.el,svg).some(n=>isLayerLocked(n.id)||n.getAttribute("display")==="none"))throw Error("Unlock and show the stroke before erasing.");
   select(id);if(target.smooth){const box=target.el.getBBox();vb=[box.x,box.y,box.width,box.height];}else vb=["x","y","width","height"].map(k=>Number(target.el.getAttribute(k)));
   if(!vb.every(Number.isFinite)||vb[2]<=0||vb[3]<=0){brushStatus("Stroke bounds are invalid.");return;}
  }
  const layer=erase?null:activeDrawingId(svg),parent=erase?svg:drawingParent(svg,layer),compensation=erase?{}:newStrokeCompensation(svg,parent);
  const {tip,grain}=currentBrushAssets(),settings=currentBrushSettings(),color=$("brush-color").value;
  const smooth=!erase&&settings.smoothInk;
  if(smooth&&!smoothInkCompatible(settings,tip,grain))throw Error("Smooth vector ink needs Round ink, full flow, and no grain, scatter or flow dynamics. Choose Smooth vector ink again or switch to textured brush.");
  const session=smooth?createSmoothInkSession(settings):createBrushSession({vb,tip,grain,settings,color,erase});
  const preview=smooth?node("path",{...compensation,d:"",fill:color,"fill-rule":"nonzero",opacity:settings.opacity,"pointer-events":"none"}):node("image",{...compensation,x:vb[0],y:vb[1],width:vb[2],height:vb[3],opacity:settings.opacity,preserveAspectRatio:"none","pointer-events":"none"});
  let temporaryMask=null;
  if(target&&!target.mask){const [x,y,w,h]=smoothMaskBounds(svg,vb);temporaryMask=node("mask",{id:uid(),maskUnits:"userSpaceOnUse",maskContentUnits:"userSpaceOnUse",x,y,width:w,height:h});temporaryMask.append(node("rect",{x,y,width:w,height:h,fill:"#ffffff"}));defs(svg).append(temporaryMask);target.el.setAttribute("mask","url(#"+temporaryMask.id+")");target.mask=temporaryMask;}
  (target?target.mask:parent).append(preview);
  brushActive={session,preview,svg,target,id,erase,layer,compensation,base:state,pointer:e.pointerId,color,name:tip?.name||"Round ink",vb,last:null,smooth,temporaryMask,shapeAssist:smooth&&settings.shapeAssist,shapeSize:settings.size,shapeOpacity:settings.opacity,raw:[],snapped:null,holdTimer:0};
  try{const p=brushPoint(e,svg,target);brushActive.last=p;session.add(p);brushActive.raw.push(p);brushActive.holdLast=p;updateBrushPreview();$("stage").setPointerCapture(e.pointerId);}
  catch(error){cancelBrush();brushStatus(error.message);}
 }
 function scheduleBrushHold(b){
  clearTimeout(b.holdTimer);if(b.snapped)brushStatus("Freehand resumed.");b.snapped=null;if(!b.shapeAssist||b.raw.length<5)return;
  b.holdTimer=setTimeout(()=>{if(brushActive!==b||state!==b.base)return;try{const shape=recognizeHeldInkShape(b.raw,b.shapeSize);if(!shape)return;const d=smoothInkPath(shape.points);b.snapped={smooth:true,d,dabs:shape.points.length,opacity:b.shapeOpacity,shape:shape.kind};updateBrushPreview();brushStatus("Shape assist: "+shape.kind+" · release to apply, keep drawing to return to freehand.");}catch{}},550);
 }
 function moveBrush(e){
  const b=brushActive;if(!b||b.pointer!==e.pointerId)return;e.preventDefault();
  try{const events=e.getCoalescedEvents?.();for(const event of events?.length?events:[e]){const p=brushPoint(event,b.svg,b.target);b.last=p;b.session.add(p);if(b.shapeAssist&&Math.hypot(p.x-b.holdLast.x,p.y-b.holdLast.y)>.5){b.holdLast=p;if(b.raw.length<3000)b.raw.push(p);else b.shapeAssist=false;scheduleBrushHold(b);}}updateBrushPreview();}
  catch(error){cancelBrush();brushStatus(error.message);}
 }
 function brushMaskPaths(data,color){
  const [x,y,w,h]=data.vb,g=node("g",{transform:"translate("+x+" "+y+") scale("+(w/data.w)+" "+(h/data.h)+")","shape-rendering":"crispEdges"});
  for(const p of data.paths)g.append(node("path",{d:p.d,fill:color,opacity:p.opacity}));
  return g;
 }
 function finishBrush(e){
  const b=brushActive;if(!b||b.pointer!==e.pointerId)return;e.preventDefault();
  try{
   if(state!==b.base)throw Error("Artwork changed during the stroke; paint again.");
   const final=brushPoint(e,b.svg,b.target);if(b.last&&Math.hypot(final.x-b.last.x,final.y-b.last.y)>.01){if(e.pressure===0)final.p=b.last.p;b.session.add(final);}
   const remaining=Math.min(650000,MAX-state.svg.length-6000);
   if(remaining<1500)throw Error("Project geometry budget reached. Save a copy or simplify artwork.");
   clearTimeout(b.holdTimer);const data=b.snapped&&Math.hypot(final.x-b.holdLast.x,final.y-b.holdLast.y)<=.8?b.snapped:b.session.finish(remaining);if(data?.smooth&&data.d.length>remaining)throw Error("Stroke exceeds project geometry budget.");if(!data){brushStatus("No visible pigment in this stroke.");return;}
   const svg=parse(state.svg);let id=b.id;
   if(b.erase){
    const target=brushTarget(svg,id);if(!target||lockChain(target.el,svg).some(n=>isLayerLocked(n.id)||n.getAttribute("display")==="none"))throw Error("Brush stroke no longer available or editable.");
    // A black alpha field over the white luminance mask removes pigment from this stroke only.
    const [x,y,w,h]=target.mask?b.vb:smoothMaskBounds(svg,b.vb),mask=target.mask?target.mask.cloneNode(true):node("mask",{maskUnits:"userSpaceOnUse",maskContentUnits:"userSpaceOnUse",x,y,width:w,height:h}),mid=uid();mask.id=mid;if(!target.mask)mask.append(node("rect",{x,y,width:w,height:h,fill:"#ffffff"}));const paths=brushMaskPaths(data,"#000000");paths.setAttribute("opacity",data.opacity);mask.append(paths);defs(svg).append(mask);target.el.setAttribute("mask","url(#"+mid+")");if(target.mask&&!regions(svg).some(el=>el.getAttribute("mask")==="url(#"+target.mask.id+")"))target.mask.remove();
   }else if(data.smooth){
    id=uid();drawingParent(svg,b.layer).append(node("path",{...b.compensation,id,d:data.d,fill:b.color,"fill-rule":"nonzero",opacity:data.opacity,"data-vf-label":"Brush / Smooth vector ink","data-vf-brush":"smooth-ink"}));
   }else{
    const [x,y,w,h]=data.vb,[bx,by,bw,bh]=data.bounds,dx=w/data.w,dy=h/data.h,rect=[x+bx*dx,y+by*dy,bw*dx,bh*dy],mid=uid();id=uid();
    const mask=node("mask",{id:mid,maskUnits:"userSpaceOnUse",maskContentUnits:"userSpaceOnUse",x:rect[0],y:rect[1],width:rect[2],height:rect[3]});
    mask.append(brushMaskPaths(data,"#ffffff"));defs(svg).append(mask);
    drawingParent(svg,b.layer).append(node("rect",{...b.compensation,id,x:rect[0],y:rect[1],width:rect[2],height:rect[3],fill:b.color,opacity:data.opacity,mask:"url(#"+mid+")","data-vf-label":("Brush / "+b.name).slice(0,100)}));
   }
   const next={...state,svg:serial(parse(serial(svg)))};
   cancelBrush();commit(next,id);brushStatus(data.smooth?(data.shape?"Shape assist: "+data.shape+" added · editable vector geometry.":"Smooth vector ink added · editable Bézier geometry."):(b.erase?"Erased pigment from selected stroke.":"Textured stroke added.")+" "+data.dabs+" dabs · "+data.paths.length+" alpha levels"+(data.reduced?" · reduced sampling to fit geometry budget.":"."));
  }catch(error){brushStatus("Brush stroke not applied: "+error.message);}
  finally{cancelBrush();}
 }
 // Library previews are standardized, local vector-brush samples, not project edits.
 document.addEventListener("inklith-brush-card-preview",e=>{
  const c=e.target;if(!(c instanceof HTMLCanvasElement)||!c.closest("#experience-brush-cards,.experience-instrument-grid")||c.width!==192||c.height!==48)return;
  const preset=TATTOO_BRUSH_PRESETS.find(x=>x.id===c.dataset.instrumentId),option=preset?[...$("asset-pen-tip").options].find(o=>!o.disabled&&o.textContent===preset.tip):null;
  const id=preset?option?.value:c.dataset.tipId||"",tip=assetById(id);if(preset&&!option||id&&tip?.kind!=="brush")return;
  let session;try{
   const s=preset?brushSettings({...preset.settings,size:Math.min(42,Math.max(7,preset.settings.size))}):brushSettings({...tipDefaults(tip),size:26,opacity:tip?.coreBehavior?.opacity??1,pressureSize:true});
   session=createBrushSession({vb:[0,0,192,48],tip,grain:null,settings:s,color:"#f2f3f4"});
   for(let i=0;i<=30;i++){const t=i/30;session.add({x:17+158*t,y:24+7*Math.sin(t*2*Math.PI),p:.25+.75*Math.sin(t*Math.PI),tiltX:25,tiltY:10,t:i*30});}
   const img=new Image();img.onload=()=>{if(!c.isConnected)return;const ctx=c.getContext("2d");if(!ctx)return;ctx.clearRect(0,0,c.width,c.height);ctx.globalAlpha=s.opacity;ctx.drawImage(img,0,0,c.width,c.height);ctx.globalAlpha=1;c.dataset.preview="ready";};img.onerror=()=>{c.dataset.preview="unavailable";};session.settle();img.src=session.preview();
  }catch{c.dataset.preview="unavailable";}finally{session?.dispose();}
 });
 function showBrushSample(){
  if(!$("brush-sample"))return;const generation=++brushSampleGeneration,tip=assetById($("asset-pen-tip").value),grain=assetById($("asset-pen-grain").value),s=currentBrushSettings(),color=$("brush-color").value;
  const info=$("brush-tip-info");try{currentBrushAssets();}catch(e){$("brush-sample").getContext("2d").clearRect(0,0,240,72);info.textContent=e.message;return;}info.textContent=(tip?tip.name+" · "+tip.size+" × "+tip.size+" alpha mask":"Round ink · generated soft-edge tip")+(grain?" · grain: "+grain.name:"");
  let session;try{
   const smooth=s.smoothInk&&smoothInkCompatible(s,tip,grain),sampleSettings={...s,size:Math.min(43,Math.max(9,s.size)),pressureSize:s.pressureSize};session=smooth?createSmoothInkSession(sampleSettings):createBrushSession({vb:[0,0,240,72],tip,grain,settings:sampleSettings,color});
   for(let i=0;i<=36;i++){const t=i/36;session.add({x:24+192*t,y:36+12*Math.sin(t*2*Math.PI),p:.3+.7*Math.sin(t*Math.PI),tiltX:25,tiltY:10,t:i*30});}
   session.settle();if(smooth){const ctx=$("brush-sample").getContext("2d");ctx.clearRect(0,0,240,72);ctx.fillStyle=color;ctx.globalAlpha=s.opacity;ctx.fill(new Path2D(session.previewPath()));ctx.globalAlpha=1;info.textContent="Smooth vector ink · continuous editable round Bézier geometry";return;}if(s.smoothInk)info.textContent="Smooth ink settings incompatible; choose Smooth vector ink to reset the round instrument.";const url=session.preview(),img=new Image();img.onload=()=>{if(generation!==brushSampleGeneration)return;const ctx=$("brush-sample").getContext("2d");ctx.clearRect(0,0,240,72);ctx.globalAlpha=s.opacity;ctx.drawImage(img,0,0,240,72);ctx.globalAlpha=1;};img.src=url;
  }catch(error){info.textContent="Brush sample unavailable: "+error.message;}finally{session?.dispose();}
 }

 $("stage").addEventListener("pointerdown",e=>{
  if(mode==="pan"||!e.isPrimary||e.button>0)return;if(colorDropBusy){e.preventDefault();status("Finishing the color fill…");return;}if(layerIsolation&&(!["draw","brush","erase","raster-paint","raster-erase"].includes(mode)||(layerRasterFocus?rasterSelected:drawingFocus)!==layerIsolation.id)){e.preventDefault();status("Choose the isolated layer to paint, or exit isolation.");return;}const svg=$("stage").querySelector("svg");if(!svg)return;
  if(layerPickMode&&canvasFirstStudio()){e.preventDefault();layerPickGesture={id:e.pointerId,x:e.clientX,y:e.clientY};$("stage").setPointerCapture(e.pointerId);return;}
  if(mode==="raster-paint"||mode==="raster-erase"){e.preventDefault();if(rasterColorSelectionBusy||selectionRefinement){status("Wait for selection or press Escape to cancel.");return;}if(rasterSelectionArmed){startRasterSelection(e,svg);return;}if(rasterFillArmed){fillRasterAt(e,svg).catch(err=>status(err.message));return;}startRasterStroke(e,svg).catch(err=>{cancelRasterStroke();status(err.message);});return;}
  if(mode==="sculpt"){beginSculptDrag(e,svg);return;}
  if(mode==="brush"||mode==="erase"){e.preventDefault();try{startBrush(e,svg);}catch(error){cancelBrush();brushStatus(error.message);}return;}
  if(mode==="nodes"){const handle=e.target.closest?.("[data-vf-node]");if(handle){const el=lookup(svg,selected),segments=editablePath(el?.getAttribute("d"));if(!segments)return;const [i,j]=handle.getAttribute("data-vf-node").split(":").map(Number);const start=localPoint(e,el);drag={kind:"node",id:e.pointerId,el,segments,i,j,base:state,start:{x:start.x,y:start.y},anchor:{x:segments[i].values[j],y:segments[i].values[j+1]},original:formatEditablePath(segments)};e.preventDefault();$("stage").setPointerCapture(e.pointerId);return;}select(e.target.closest?.(shapes)?.id||null);return;}
  if(mode==="move"){beginTransform(e,svg);return;}
  if(mode==="select"){const owner=e.target.closest?.("[data-vf-owner]"),shape=e.target.closest?.(shapes),id=owner?.getAttribute("data-vf-owner")||shape?.id||null;if(document.body.classList.contains("experience")&&document.body.dataset.activeWorkspace==="studio"){if(!["object","semantic"].includes(selectionMethod)){const start=point(e,svg);transformDrag={kind:"object-area",method:selectionMethod,op:$("selection-operation").value,prior:currentObjectIds(),points:[start],start,id:e.pointerId,svg,base:state.svg,moved:false};e.preventDefault();$("stage").setPointerCapture(e.pointerId);}else{
   let hits=id?[id]:[];
   if(id&&selectionMethod==="semantic"){
    const source=parse(state.svg),refs=logicalReferenceIndex(logicalRegistry(source)),owner=refs.owner(id);
    if(owner){const members=new Set(refs.object(owner.object.id).descendantMembers);hits=selectionCandidates(source).map(el=>el.id).filter(candidate=>members.has(candidate)&&candidate!==id);if(selectionCandidates(source).some(el=>el.id===id))hits.push(id);}
   }
   applyObjectSelection(hits,e.shiftKey?"add":$("selection-operation").value);
  }return;}select(id);return;}
  e.preventDefault();try{const layer=activeDrawingId(svg),parent=drawingParent(svg,layer),p=point(e,svg),compensation=newStrokeCompensation(svg,parent),path=node("path",{...compensation,fill:$("pen-color").value,opacity:1});parent.append(path);draw={points:[p],path,id:e.pointerId,opacity:1,layer,compensation,base:state};$("stage").setPointerCapture(e.pointerId);}catch(err){status(err.message);}
 });
 $("stage").addEventListener("pointermove",e=>{if(moveRasterSelection(e)||moveRasterStroke(e)||moveSculptDrag(e)||moveTransformGesture(e))return;if(brushActive){moveBrush(e);return;}if(drag&&e.pointerId===drag.id){e.preventDefault();if(drag.kind==="node"){moveNodeHandle(e,drag);}else{const p=localPoint(e,drag.el.parentNode);drag.dx=p.x-drag.start.x;drag.dy=p.y-drag.start.y;drag.el.setAttribute("transform",moveTransform(drag.original,drag.dx,drag.dy));}return;}if(!draw||e.pointerId!==draw.id)return;e.preventDefault();const svg=$("stage").querySelector("svg"),events=e.getCoalescedEvents?.();for(const event of events?.length?events:[e]){const p=point(event,svg),last=draw.points.at(-1);if(Math.hypot(p.x-last.x,p.y-last.y)>.5&&draw.points.length<3000)draw.points.push(p);}draw.path.setAttribute("d",penOutline(draw.points,Number($("pen-width").value)));});
 $("stage").addEventListener("pointerup",e=>{if(finishLayerPick(e))return;if(finishRasterSelection(e)||finishRasterStroke(e)||finishSculptDrag(e)||finishTransformGesture(e))return;if(brushActive){finishBrush(e);return;}if(drag&&drag.id===e.pointerId){const done=drag;drag=null;if(done.kind==="node"){if(done.base!==state||selected!==done.el.id||!done.el.isConnected){render();return;}const d=moveNodeHandle(e,done,false);if(d===done.original){render();return;}edit(el=>el.setAttribute("d",d),"Bézier handle updated.");}else edit(el=>el.setAttribute("transform",moveTransform(done.original,done.dx,done.dy)),"Region moved.");return;}if(!draw||draw.id!==e.pointerId)return;const g=draw;draw=null;try{if(g.base!==state||!g.path.isConnected)throw Error("Artwork changed during drawing.");const last=g.points.at(-1),final=point(e,$("stage").querySelector("svg"));if(e.pointerType==="pen"&&!e.pressure)final.p=last.p;if(Math.hypot(final.x-last.x,final.y-last.y)>.01&&g.points.length<3000)g.points.push(final);const d=penOutline(g.points,Number($("pen-width").value)),opacity=g.opacity??1;g.path.remove();if(!d)return;const svg=parse(state.svg),id=uid();drawingParent(svg,g.layer).append(node("path",{...g.compensation,id,d,fill:$("pen-color").value,opacity,"data-vf-label":"Freehand contour"}));commit({...state,svg:serial(svg)},id);status("Editable contour added.");}catch(err){g.path.remove();render();status(err.message);}});
 $("stage").addEventListener("lostpointercapture",e=>{
  if(clonePick?.pointer===e.pointerId)clonePick=null;if(layerPickGesture?.id===e.pointerId)layerPickGesture=null;if(rasterSelectionDrag?.pointer===e.pointerId){cancelRasterSelectionGesture();drawRasterSelectionGuide();}
  if(rasterStroke&&!rasterStroke.ended&&rasterStroke.pointer===e.pointerId){cancelRasterStroke();render();}
  if(sculptDrag)finishSculptDrag(e,true);if(transformDrag)finishTransformGesture(e,true);
  // iPad/pen capture can disappear during OS interruption or a palm contact.
  // Only cancel the owned transient edit; ordinary pointerup has already committed.
  let interrupted=false;
  if(draw?.id===e.pointerId){draw.path.remove();draw=null;interrupted=true;}
  if(drag?.id===e.pointerId){drag=null;interrupted=true;}
  if(brushActive?.pointer===e.pointerId){cancelBrush();interrupted=true;}
  if(interrupted){render();status("Interrupted canvas edit cancelled. Artwork unchanged.");}
 });
 $("stage").addEventListener("pointercancel",e=>{if(clonePick?.pointer===e.pointerId)clonePick=null;layerPickGesture=null;if(rasterSelectionDrag){cancelRasterSelectionGesture();drawRasterSelectionGuide();return;}if(rasterStroke){cancelRasterStroke();render();return;}if(sculptDrag){finishSculptDrag(e,true);return;}if(finishTransformGesture(e,true))return;cancelBrush();draw?.path.remove();draw=null;if(drag){drag=null;render();}});
 $("select-mode").onclick=()=>setMode("select");$("draw-mode").onclick=()=>activatePaintTool("draw");$("move-mode").onclick=()=>{wholeTransformIds=null;if(document.body.classList.contains("experience")&&layerRasterFocus){rasterTransformActive=true;}else{rasterTransformActive=false;if(document.body.classList.contains("experience"))layerSet=new Set(currentObjectIds());}setMode("move");};$("nodes-mode").onclick=()=>setMode("nodes");$("zoom").oninput=()=>{fit();drawNodes();};$("fit").onclick=()=>{$("zoom").value=100;viewRotation=0;fit();$("viewport").scrollTo(0,0);drawNodes();};$("rotate-left").onclick=()=>turnView(-15);$("rotate-right").onclick=()=>turnView(15);$("rotate-reset").onclick=()=>turnView(-viewRotation);window.addEventListener("resize",()=>{fit();drawNodes();});
 $("background").onchange=()=>{$("paper").className="paper "+({white:"",transparent:"checker",skin:"skin",dark:"dark"}[$("background").value]);};
 $("gray").onchange=()=>$("stage").classList.toggle("gray",$("gray").checked);
 $("show-effects").onchange=render;
 let activeWorkspace="studio",activeTabs=initialTabs();try{activeTabs=restoreTabs(JSON.parse(localStorage.getItem("inklith.workspace-tabs.v1")||"null"));}catch{}
 const panelTitles={project:"Local projects",shared:"Shared library",layers:"Layers & objects",geometry:"Geometry",brush:"Brushes",linework:"Linework",trace:"Trace",color:"Color laboratory",styles:"Surface treatments",assets:"Asset browser",ai:"Creative brief",body3d:"Anatomical composition",placement:"Photo mockup",preflight:"Preflight",print:"Print setup",export:"Export"};
 const quickActions={studio:[["layers","Layers"],["geometry","Geometry"],["linework","Linework"]],color:[["layers","Layers"],["assets","Color assets"]],materials:[["assets","Browse assets"],["styles","Treatments"]],ai:[["layers","Inspect layers"],["color","Color direction"]],production:[["preflight","Analyze"],["print","Print"],["export","Export"]]};
 function workspaceChrome(w,tab){cancelLayerPick();if(w!=="studio")wholeTransformIds=null;const spec=WORKSPACES[w],stage=stageFor(tab),special=stage!=="artwork";document.body.dataset.activeWorkspace=w;document.body.dataset.activePanel=tab;document.body.classList.toggle("task-workspace",special&&stage!=="body3d");$("canvas-context-label").textContent=spec.name.toUpperCase()+" / "+panelTitles[tab].toUpperCase();$("canvas-context-description").textContent=spec.description;$("inspector-context").textContent=panelTitles[tab];for(const b of document.querySelectorAll(".tool-rail button"))b.hidden=!spec.tools.includes(b.id);for(const id of ["project","shared","assets","placement"])$(id+"-stage").hidden=stage!==id;
 const actions=$("workspace-quick-actions");actions.replaceChildren();for(const [target,label] of quickActions[w]||[]){const b=document.createElement("button");b.type="button";b.textContent=label;b.setAttribute("aria-pressed",String(target===tab));b.onclick=()=>document.querySelector('[data-tab="'+target+'"]').click();actions.append(b);}actions.hidden=!actions.childNodes.length;
 if(state&&w!=="studio"&&mode!=="select"&&mode!=="pan")setMode("select");
 }
 let resizeFrame=0;
 function resizeCanvas(){if(resizeFrame)return;resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;fit();drawNodes();});}
 function isPhone(){return typeof matchMedia==="function"&&matchMedia("(max-width: 600px)").matches;}
 // Mobile controls are independent of desktop inspector/focus state.
 function syncInspectorToggle(expanded){
  const toggle=$("inspector-toggle"),label=expanded?"Hide":"Show";
  toggle.setAttribute("aria-expanded",String(expanded));toggle.textContent=label;toggle.setAttribute("aria-label",label+" inspector");
 }
 function mobileChrome(w,tab,route=false){
  if(typeof matchMedia!=="function")return;
  const mobile=matchMedia("(max-width: 900px)").matches,body=document.body;
  if(route){body.classList.toggle("mobile-controls-closed",(w==="studio"&&tab==="layers")||(body.classList.contains("experience")&&tab==="project"));body.classList.toggle("mobile-tools-closed",w!=="studio");}
  phoneRoute(w,tab,route);
  const closed=body.classList.contains("mobile-controls-closed"),toolsClosed=body.classList.contains("mobile-tools-closed"),hasTools=WORKSPACES[w].tools.length>0&&stageFor(tab)==="artwork";
  $("mobile-controls").setAttribute("aria-expanded",String(!closed));syncInspectorToggle(mobile?!closed:!body.classList.contains("inspector-collapsed")&&!body.classList.contains("focus"));if(mobile){$("focus-mode").setAttribute("aria-pressed",String(closed&&toolsClosed));}$("mobile-controls").textContent=closed?"Controls":"Canvas";$("mobile-controls").setAttribute("aria-label",closed?"Show workspace controls":"Hide controls and expand canvas");
  $("mobile-tools").hidden=!hasTools;$("mobile-tools").setAttribute("aria-expanded",String(!toolsClosed));$("mobile-tools").textContent=toolsClosed?"Tools":"Hide tools";$("mobile-tools").setAttribute("aria-label",toolsClosed?"Show drawing tools":"Hide drawing tools");
  syncPhoneChrome();
  if(mobile&&route){const nav=document.querySelector(".workspaces"),active=nav?.querySelector('button[data-workspace="'+w+'"]');if(active&&nav){const n=nav.getBoundingClientRect(),b=active.getBoundingClientRect();if(b.left<n.left||b.right>n.right)nav.scrollLeft+=b.left-n.left;}}
 }

 function setPanel(tab){
  clearOpacityPreview();if(rasterStroke){cancelRasterStroke();render();}if(sculptDrag){sculptDrag=null;render();}if(transformDrag){transformDrag=null;render();}
  const w=routeFor(tab);if(!w)return;if(layerIsolation&&(w!=="studio"||!["layers","brush"].includes(tab)))exitLayerIsolation(false);
  document.body.hidden=false;
  const workspaceChanged=document.body.dataset.activeWorkspace!==w,panelChanged=document.body.dataset.activePanel!==tab;activeWorkspace=w;activeTabs[w]=tab;$("workspace-label").textContent=WORKSPACES[w].name;try{localStorage.setItem("inklith.workspace-tabs.v1",JSON.stringify(activeTabs));}catch{}
  for(const t of document.querySelectorAll(".tabs button[data-tab]")){t.hidden=!WORKSPACES[w].panels.includes(t.dataset.tab);t.setAttribute("aria-pressed",String(t.dataset.tab===tab));}
  for(const p of document.querySelectorAll(".inspector section[data-panel]"))p.hidden=p.dataset.panel!==tab;
  for(const b of document.querySelectorAll(".workspaces button[data-workspace]"))b.setAttribute("aria-pressed",String(b.dataset.workspace===w));
  $("ai-action-dock").hidden=tab!=="ai";$("panel-scroll").scrollTop=0;
  if(w!=="ai"||reviewKind==="local")closeReview();document.body.classList.remove("focus","inspector-collapsed");document.body.classList.toggle("anatomy-workspace",tab==="body3d");$("native-stage").hidden=tab!=="body3d";if(tab==="body3d"){compositionButtons();nativeLoad().catch(e=>nativeStatus(e.message));}else{$("undo").disabled=!history.length;$("redo").disabled=!future.length;}
  workspaceChrome(w,tab);if(tab==="print"){if(panelChanged)$("fitted-print-feedback").textContent="";syncFittedPrintDesk(panelChanged);}$("focus-mode").setAttribute("aria-pressed","false");$("focus-mode").disabled=["project","shared","assets","placement"].includes(tab);syncInspectorToggle(true);mobileChrome(w,tab,workspaceChanged||(isPhone()&&panelChanged));resizeCanvas();
 }
 for(const tab of document.querySelectorAll(".tabs button[data-tab]"))tab.onclick=()=>{setPanel(tab.dataset.tab);if(tab.dataset.tab==="brush"&&!["brush","erase","raster-paint","raster-erase"].includes(mode))activatePaintTool("brush");};
 for(const b of document.querySelectorAll(".workspaces button[data-workspace]"))b.onclick=()=>{const w=b.dataset.workspace;const tab=document.querySelector('[data-tab="'+activeTabs[w]+'"]');if(tab){const same=activeWorkspace===w;tab.click();if(same&&mobileMedia.matches&&document.body.classList.contains("mobile-controls-closed")){document.body.classList.remove("mobile-controls-closed");mobileChrome(activeWorkspace,activeTabs[activeWorkspace]);resizeCanvas();}}};
 for(const b of document.querySelectorAll("[data-jump]"))b.onclick=()=>document.querySelector('[data-tab="'+b.dataset.jump+'"]')?.click();
 for(const b of document.querySelectorAll("[data-action]"))b.onclick=()=>$(b.dataset.action)?.click();
 // Canvas-first tool activation is independent of inspector routing; legacy commands remain intact.
 function activatePaintTool(requested){
  rasterSmudge=false;rasterClone=false;cloneSource=null;syncSmudgeControls();
  if(!["draw","brush","erase","raster-paint","raster-erase"].includes(requested))return;
  const explicitRaster=requested.startsWith("raster-");
  if(explicitRaster){
   const el=rasterLayer(parse(state.svg));if(!el){status("Add a raster paint layer first, or select an existing raster layer.");return;}
   if(!layerRasterFocus)focusRasterLayer(el.id);
  }
  const next=explicitRaster?requested:layerEditingMode(requested,layerRasterFocus?"raster":"vector");setMode(next);
 }
 document.addEventListener("inklith-canvas-paint-tool",e=>{if(canvasFirstStudio())activatePaintTool(e.detail);});
 $("brush-mode").onclick=()=>{setPanel("brush");activatePaintTool("brush");};
 $("erase-mode").onclick=()=>{setPanel("brush");activatePaintTool("erase");};
 $("brush-start").onclick=()=>activatePaintTool("brush");$("brush-erase").onclick=()=>activatePaintTool("erase");
 $("active-layer-isolate").onclick=()=>{const id=layerRasterFocus?rasterSelected:drawingFocus;if(id)toggleLayerIsolation(id);};
 $("active-layer-paint").onclick=()=>{activatePaintTool(layerRasterFocus?"raster-paint":mode==="brush"?"brush":"draw");document.dispatchEvent(new Event("inklith-paint-return-to-canvas"));};
 function tipDefaults(tip){return tip?.coreBehavior?{spacing:tip.coreBehavior.spacing,flow:1,rotation:tip.coreBehavior.rotation==="stroke-direction"?"direction":"fixed",scatter:tip.coreBehavior.scatter,rotationJitter:0}:brushPreset(tip?.name||"");}
 function applyTipDefaults(){
  const tip=assetById($("asset-pen-tip").value),p=tipDefaults(tip);if(tip?.coreBehavior)$("brush-opacity").value=Math.round(tip.coreBehavior.opacity*100);
  $("brush-spacing").value=p.spacing*100;$("brush-flow").value=p.flow*100;$("brush-rotation").value=p.rotation;$("brush-scatter").value=p.scatter*100;$("brush-spin-jitter").value=p.rotationJitter;
  showBrushSample();brushStatus("Loaded recommended dynamics for "+(tip?.name||"Round ink")+". Adjust any parameter to customize.");
 }
 const instrument=$("brush-instrument");instrument.replaceChildren(new Option("Choose a curated preset…",""),...TATTOO_BRUSH_PRESETS.map(p=>new Option(p.name+" · "+p.description,p.id)));
 instrument.onchange=()=>{const p=TATTOO_BRUSH_PRESETS.find(x=>x.id===instrument.value);if(!p)return;const tip=$("asset-pen-tip"),option=[...tip.options].find(o=>o.textContent===p.tip&&!o.disabled);if(!option){brushStatus("Starter tip is not available yet. Wait for the brush library to load.");instrument.value="";return;}
  tip.value=option.value;$("asset-pen-grain").value="";applyBrushDynamics({...p.settings,hardness:85,tilt:false});settingsChanged({target:{id:"brush-instrument-state"}});brushStatus(p.name+" loaded. "+p.description+". Digital starter preset; artist review required.");
 };
 const personalBrushKey="inklith.personal-brushes.v1";let personalBrushes=[];try{personalBrushes=normalizePersonalBrushes(JSON.parse(localStorage.getItem(personalBrushKey)||"[]"));}catch{}
 function renderPersonalBrushes(selected=""){const pick=$("personal-brush-select");pick.replaceChildren(new Option("Choose saved instrument",""),...personalBrushes.map(p=>new Option(p.name,p.name)));pick.value=selected;$("personal-brush-delete").disabled=!selected;}
 function savePersonalBrushes(next){try{localStorage.setItem(personalBrushKey,JSON.stringify(next));personalBrushes=next;return true;}catch(e){brushStatus("Could not save personal brush: "+e.message);return false;}}
 $("personal-brush-save").onclick=()=>{const name=$("personal-brush-name").value.trim();if(!name)return brushStatus("Name this instrument first.");const record={name,tip:$("asset-pen-tip").value,grain:$("asset-pen-grain").value,settings:currentBrushSettings(),hardness:Number($("raster-hardness").value),tilt:$("raster-tilt-shape").checked};const next=normalizePersonalBrushes([...personalBrushes.filter(p=>p.name!==name),record]);if(!next.some(p=>p.name===name))return brushStatus("Personal brush library is full or the preset is invalid.");if(savePersonalBrushes(next)){renderPersonalBrushes(name);brushStatus("Saved personal instrument "+name+".");}};
 $("personal-brush-select").onchange=()=>{const preset=personalBrushes.find(p=>p.name===$("personal-brush-select").value);$("personal-brush-delete").disabled=!preset;if(!preset)return;const tip=$("asset-pen-tip"),grain=$("asset-pen-grain");if(![...tip.options].some(o=>o.value===preset.tip&&!o.disabled)||![...grain.options].some(o=>o.value===preset.grain&&!o.disabled))return brushStatus("An asset used by this saved instrument is unavailable; choose another tip.");tip.value=preset.tip;grain.value=preset.grain;applyBrushDynamics({...preset.settings,hardness:preset.hardness,tilt:preset.tilt});$("personal-brush-name").value=preset.name;settingsChanged({target:{id:"brush-instrument-state"}});brushStatus("Loaded personal instrument "+preset.name+".");};

 $("personal-brush-delete").onclick=()=>{const name=$("personal-brush-select").value;if(name&&savePersonalBrushes(personalBrushes.filter(p=>p.name!==name))){renderPersonalBrushes();brushStatus("Removed personal instrument "+name+".");}};renderPersonalBrushes();
 $("personal-brush-export").onclick=()=>{download(new Blob([JSON.stringify({format:"inklith.instrument-library",version:1,instruments:personalBrushes},null,2)],{type:"application/json"}),"inklith-instruments.json");$("personal-brush-transfer-status").textContent=personalBrushes.length+" instrument settings exported. Stamp masks are not included.";};
 $("personal-brush-import-open").onclick=()=>$("personal-brush-import").click();
 $("personal-brush-import").onchange=async()=>{const input=$("personal-brush-import"),file=input.files?.[0];input.value="";if(!file)return;const status=$("personal-brush-transfer-status");try{
  if(file.size>256000)throw Error("Instrument library exceeds 256 KB.");const raw=JSON.parse(await file.text()),available=(tip,grain)=>[["asset-pen-tip",tip],["asset-pen-grain",grain]].every(([id,value])=>[...$(id).options].some(o=>o.value===value&&!o.disabled&&!o.textContent.startsWith("Unavailable asset")));
  const result=mergePersonalBrushLibrary(personalBrushes,raw,available);if(result.added.length&&!savePersonalBrushes(result.next))throw Error("Library could not be saved. Existing instruments retained.");renderPersonalBrushes();
  status.textContent=result.added.length+" added · "+result.same.length+" already present · "+result.conflicts.length+" name conflicts · "+result.missing.length+" missing assets · "+result.full.length+" over capacity."+(result.conflicts.length?" Conflicts: "+result.conflicts.join(", ")+".":"")+(result.missing.length?" Missing assets: "+result.missing.join(", ")+".":"");
 }catch(e){status.textContent=e.message;}}; 
 $("asset-pen-tip").addEventListener("change",()=>{$("brush-smooth-ink").checked=false;applyTipDefaults();syncBrushInstrumentRecall();settingsChanged({target:{id:"brush-instrument-state"}});});
 $("brush-smooth-select").onclick=()=>{$("asset-pen-tip").value="";$("asset-pen-grain").value="";applyBrushDynamics({...currentBrushSettings(),smoothInk:true,flow:1,pressureFlow:false,speedFlow:0,scatter:0,spacing:.08,hardness:99,tilt:false});settingsChanged({target:{id:"brush-instrument-state"}});activatePaintTool("brush");brushStatus("Smooth vector ink selected. Vector strokes use editable Bézier geometry; paint layers use native round pigment.");};
 $("brush-reset-tip").onclick=()=>{applyTipDefaults();syncBrushInstrumentRecall();settingsChanged({target:{id:"brush-instrument-state"}});};
 for(const id of Object.keys(BRUSH_SETTING_KEYS).filter(k=>k!=="core-pressure-active"))$(id).addEventListener("change",e=>{syncBrushInstrumentRecall();settingsChanged(e);});
 $("asset-pen-grain").addEventListener("change",()=>{if($("asset-pen-grain").value){$("brush-smooth-ink").checked=false;settingsChanged({target:{id:"brush-instrument-state"}});}syncBrushInstrumentRecall();});
 for(const id of ["asset-pen-grain","brush-smooth-ink","brush-shape-assist","brush-size","brush-color","brush-flow","brush-opacity","brush-spacing","brush-rotation","brush-angle","brush-grain-strength","brush-stabilization","brush-taper-start","brush-taper-end","brush-taper-min","brush-speed-size","brush-speed-flow","brush-pressure-size","brush-pressure-flow","brush-scatter","brush-spin-jitter"])$(id).addEventListener("change",showBrushSample);
 $("quick-export").onclick=()=>setPanel("export");
 $("layer-geometry").onclick=()=>setPanel("geometry");
 function toggleMobileControls(){if(isPhone()&&$("phone-sheet")){setPhoneSheet(document.body.dataset.phoneSheet==="canvas"?"split":"canvas");return;}const body=document.body;body.classList.remove("focus","inspector-collapsed");$("focus-mode").setAttribute("aria-pressed","false");body.classList.toggle("mobile-controls-closed");mobileChrome(activeWorkspace,activeTabs[activeWorkspace]);resizeCanvas();}
 $("mobile-controls").onclick=toggleMobileControls;$("mobile-tools").onclick=()=>{document.body.classList.toggle("mobile-tools-closed");mobileChrome(activeWorkspace,activeTabs[activeWorkspace]);resizeCanvas();};
 const mobileMedia=matchMedia("(max-width: 900px)");mobileMedia.addEventListener?.("change",()=>{document.body.classList.remove("focus","inspector-collapsed");$("focus-mode").setAttribute("aria-pressed","false");mobileChrome(activeWorkspace,activeTabs[activeWorkspace],true);resizeCanvas();});
 $("inspector-toggle").onclick=()=>{if(mobileMedia.matches)return toggleMobileControls();const collapsed=document.body.classList.toggle("inspector-collapsed");syncInspectorToggle(!collapsed);resizeCanvas();};
 $("focus-mode").onclick=()=>{if(mobileMedia.matches){document.body.classList.toggle("mobile-controls-closed");document.body.classList.toggle("mobile-tools-closed",document.body.classList.contains("mobile-controls-closed"));mobileChrome(activeWorkspace,activeTabs[activeWorkspace]);resizeCanvas();return;}const focus=document.body.classList.toggle("focus");$("focus-mode").setAttribute("aria-pressed",String(focus));resizeCanvas();};
 const theme=$("theme");try{const saved=localStorage.getItem("vf-theme");if(["dark","light","neutral"].includes(saved))theme.value=saved;}catch{}
 document.documentElement.dataset.theme=theme.value;
 theme.onchange=()=>{document.documentElement.dataset.theme=theme.value;try{localStorage.setItem("vf-theme",theme.value);}catch{}};
 for(const b of document.querySelectorAll("[data-task]"))b.onclick=()=>{$("ai-mode").value=b.dataset.task;$("ai-mode").dispatchEvent(new Event("change"));};
 $("ai-mode").addEventListener("change",()=>{for(const b of document.querySelectorAll("[data-task]"))b.setAttribute("aria-pressed",String(b.dataset.task===$("ai-mode").value));$("ai-create-context").hidden=$("ai-mode").value!=="create";});

 $("regions").onchange=()=>select($("regions").value);
 // Project identity is metadata; renaming is not an artwork-history transaction.
 function renameCurrentProject(value){
  const name=String(value).trim().slice(0,100)||"Untitled study",id=state.id;
  state={...state,name};history=history.map(p=>p.id===id?{...p,name}:p);future=future.map(p=>p.id===id?{...p,name}:p);
  $("name").value=name;$("project-heading").textContent=name;
  // Reuse the unified, atomic named-project save, including anatomy and settings.
  $("save").click();
 }
 $("name").onchange=()=>renameCurrentProject($("name").value);
 let renameOwner=null;
 let projectNameAction="rename",projectNameBusy=false;
 function applyCanvasPreset(){const preset=$("project-canvas-preset").value,presets={letter:[8.5,11],a4:[210/25.4,297/25.4],square:[6,6],illustration:[6*400/540,6]};if(presets[preset]){$("project-canvas-width").value=Number(presets[preset][0].toFixed(5));$("project-canvas-height").value=Number(presets[preset][1].toFixed(5));}$("project-canvas-width").readOnly=$("project-canvas-height").readOnly=preset!=="custom";$("project-canvas-density").textContent=preset==="illustration"?"Standard-resolution paint; physical size can be changed later.":"300 PPI print layers follow these physical dimensions.";}
 $("project-canvas-preset").onchange=applyCanvasPreset;
 function newProjectCanvas(){const preset=$("project-canvas-preset").value;if(preset==="illustration")return {svg:blank,settings:DEFAULT_SETTINGS};const w=Number($("project-canvas-width").value),h=Number($("project-canvas-height").value);if(!Number.isFinite(w)||!Number.isFinite(h)||w<.4||h<.4||w>15||h>15)throw Error("Choose dimensions from 0.4 to 15 inches.");const scale=540/Math.max(w,h),vb=[0,0,w*scale,h*scale],sizeMM=Math.max(w,h)*25.4;printRasterSize(vb,sizeMM);return {svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(" ")}"><title>New print artwork</title></svg>`,settings:normalizeSettings({production:{...DEFAULT_SETTINGS.production,sizeMM,rasterQuality:"print",rasterStorage:"tiles",paper:preset==="a4"?"a4":"letter"}})};}
 function openProjectName(action){
  if(projectNameBusy)return;renameOwner=state.id;projectNameAction=action;
  $("project-rename-title").textContent=action==="new"?"Create named project":action==="copy"?"Save a project copy":"Rename project";
  $("project-rename-input").value=action==="new"?"":action==="copy"?state.name+" copy":state.name;
  $("project-rename-input").value=$("project-rename-input").value.slice(0,100);
  $("project-create-canvas").hidden=action!=="new";if(action==="new"){$("project-canvas-preset").value="letter";applyCanvasPreset();}$("project-rename-error").textContent="";$("project-rename-dialog").showModal();$("project-rename-input").focus();$("project-rename-input").select();
 }
 $("rename-project").onclick=()=>openProjectName("rename");
 $("new-named-project").onclick=()=>openProjectName("new");
 $("save-project-copy").onclick=()=>openProjectName("copy");
 $("project-rename-cancel").onclick=()=>$("project-rename-dialog").close();
 $("project-rename-form").onsubmit=async e=>{
  e.preventDefault();if(projectNameBusy)return;
  if(renameOwner!==state.id){$("project-rename-dialog").close();status("Project changed; reopen project action.");return;}
  const name=$("project-rename-input").value.trim();if(!name){$("project-rename-input").focus();return;}
  const action=projectNameAction,owner=state.id;
  if(action==="rename"){renameCurrentProject(name);$("project-rename-dialog").close();return;}
  projectNameBusy=true;const submit=$("project-rename-form").querySelector('[type="submit"]');submit.disabled=true;
  try{
   const preparedCanvas=action==="new"?newProjectCanvas():null;const source=structuredClone(state),session=documentSession,capture=documentCapture(source,session);capture.catch(()=>{});
   // Save the current project first; never discard an unnamed draft when creating another.
   const originalJob=draftQueue.catch(()=>{}).then(async()=>writeLocalDocument(await db(),await capture,{named:true,preview:await projectThumbnail(source)}));draftQueue=originalJob;
   const original=await originalJob;if(state.id!==owner||JSON.stringify(state)!==JSON.stringify(source))throw Error("Project changed while saving. Retry the action.");
   const canvas=preparedCanvas;
   const next=action==="new"?fresh(canvas.svg,name):{...original.artwork,id:uid(),name};
   const anatomy=action==="copy"&&original.anatomy&&globalThis.crypto?.subtle?rebindSurfaceArtworkSources(original.anatomy,await motionProjectIdentity(original.artwork),await motionProjectIdentity(next)):original.anatomy;const doc=makeDocument(next,action==="copy"?{anatomy,settings:original.settings}:{settings:canvas.settings});
   const newJob=draftQueue.catch(()=>{}).then(async()=>writeLocalDocument(await db(),doc,{named:true,draft:false,preview:await projectThumbnail(next)}));draftQueue=newJob;await newJob;
   if(action==="new"&&state.id===owner&&JSON.stringify(state)===JSON.stringify(source)){documentSeed=doc;replace(next);setPanel("layers");}
   await library();$("project-rename-dialog").close();status(action==="new"?"Named project created and saved.":"Independent project copy saved; original remains open.");
  }catch(err){status("Project action failed: "+err.message);$("project-rename-error").textContent=err.message;}
  finally{projectNameBusy=false;submit.disabled=false;}
 };
 $("component-name").onchange=()=>edit(el=>el.setAttribute("data-vf-label",$("component-name").value.slice(0,100)),"Component renamed.");
 function addBasicShape(kind){
  const svg=parse(state.svg),[x,y,w,h]=parseViewBox(svg.getAttribute("viewBox")),id=uid(),cx=x+w*.5,cy=y+h*.5,rx=w*.13,ry=h*.09,r=Math.min(w,h)*.09;
  const options={ellipse:["ellipse",{cx,cy,rx,ry},"Ellipse"],circle:["circle",{cx,cy,r},"Circle"],rectangle:["rect",{x:cx-rx,y:cy-ry,width:2*rx,height:2*ry},"Rectangle"],triangle:["polygon",{points:`${cx},${cy-ry} ${cx+rx},${cy+ry} ${cx-rx},${cy+ry}`},"Triangle"]};
  if(!Object.hasOwn(options,kind))throw Error("Choose a supported shape.");
  const [tag,geometry,name]=options[kind];svg.append(node(tag,{id,...geometry,fill:"#12a7b9",stroke:"#15151c","stroke-width":Math.min(w,h)*.015,"data-vf-label":"New "+name.toLowerCase()}));commit({...state,svg:serial(svg)},id);status(name+" added.");
 }
 const shapeDialog=$("shape-picker-dialog");let shapeOwner=null;
 $("add-shape").onclick=()=>{try{if(document.querySelector("dialog[open]"))return;if(!document.body.classList.contains("experience")){addBasicShape("ellipse");return;}shapeOwner=state;shapeDialog.showModal();}catch(e){status(e.message);}};
 $("shape-picker-cancel").onclick=()=>shapeDialog.close();
 shapeDialog.addEventListener("close",()=>{if(shapeDialog.open)return;shapeOwner=null;const active=document.activeElement;if(!active||active===document.body||!active.getClientRects().length){const fallback=document.querySelector("#experience-tools > summary");if(fallback?.getClientRects().length)fallback.focus();}});
 for(const button of shapeDialog.querySelectorAll("[data-basic-shape]"))button.onclick=()=>{if(!shapeDialog.open)return;try{if(shapeOwner!==state)throw Error("Project changed; reopen Add shape.");addBasicShape(button.dataset.basicShape);}catch(e){status(e.message);}finally{shapeDialog.close();}};
 $("duplicate").onclick=()=>{try{const svg=parse(state.svg),el=lookup(svg,selected);if(!el||!regions(svg).includes(el))throw Error("Select a component.");const {copy:c}=independentArtworkCopy(svg,el,uid),id=c.id;c.setAttribute("data-vf-label",label(el).slice(0,95)+" copy");c.setAttribute("transform",moveTransform(el.getAttribute("transform"),8,8));el.after(c);const effects={...state.effects};if(effects[selected])effects[id]=structuredClone(effects[selected]);commit({...state,svg:serial(parse(serial(svg))),effects},id);status("Component duplicated with independent definitions.");}catch(e){status(e.message);}};
 $("remove").onclick=()=>{try{const svg=parse(state.svg),el=lookup(svg,selected);if(!el)throw Error("Select a component.");el.remove();const effects={...state.effects};delete effects[selected];commit({...state,svg:serial(svg),effects},null);status("Region deleted. Undo to restore.");}catch(e){status(e.message);}};
 $("back").onclick=()=>stepComponent(selected,"below");
 $("front").onclick=()=>stepComponent(selected,"above");
 $("move").onclick=()=>edit(el=>el.setAttribute("transform",moveTransform(el.getAttribute("transform"),Number($("dx").value),Number($("dy").value))),"Region translated in parent coordinates.");
 $("apply-path").onclick=()=>edit(el=>{const d=$("path-data").value.trim();if(el.localName!=="path"||!/^M[0-9eE.,+\-\sMmLlHhVvCcSsQqTtAaZz]+$/i.test(d))throw Error("Enter a path beginning with M or m.");el.setAttribute("d",d);},"Path updated. Inspect the preview for geometry errors.");
 for(const k of ["fill","stroke"])$(k+"-color").oninput=()=>{$(k+"-value").value=$(k+"-color").value;};
 $("apply-color").onclick=()=>edit(el=>{const fill=$("fill-value").value.trim(),stroke=$("stroke-value").value.trim(),w=Number($("stroke-width").value);if(!validPaint(fill)||!validPaint(stroke)||!Number.isFinite(w)||w<0||w>200)throw Error("Use a valid paint and width 0–200.");el.setAttribute("fill",fill);el.setAttribute("stroke",stroke);el.setAttribute("stroke-width",w);el.setAttribute("opacity",Number($("opacity").value)/100);},"Color and contour updated.");
 $("gradient").onclick=()=>edit((el,svg)=>{const id=uid(),g=node("linearGradient",{id,x1:"0%",y1:"0%",x2:"90%",y2:"100%"});g.append(node("stop",{offset:"0%","stop-color":$("light-color").value}),node("stop",{offset:"100%","stop-color":$("shadow-color").value}));defs(svg).append(g);el.setAttribute("fill",`url(#${id})`);},"Sculptural gradient assigned.");
 function readSurfaceControls(){return surfaceSettings({recipe:$("surface-recipe").value,color:$("surface-color").value,roughness:Number($("surface-roughness").value)/100,metallic:Number($("surface-metallic").value)/100,relief:Number($("surface-relief").value)/100,translucency:Number($("surface-translucency").value)/100,orientation:Number($("surface-orientation").value),lightAngle:Number($("surface-light-angle").value),intensity:Number($("surface-light-intensity").value)/100,rig:$("surface-rig-enable").checked?{elevation:Number($("component-light-elevation").value),key:Number($("component-light-key").value)/100,fill:Number($("component-light-fill").value)/100,rim:Number($("component-light-rim").value)/100,temperature:Number($("component-light-temperature").value)}:null,texture:componentMapSnapshot?{...componentMapSnapshot,strength:Number($("component-map-strength").value)/100,repeat:Number($("component-map-repeat").value)}:null,formDetail:{mode:$("component-form-mode").value,engine:$("component-form-engine").value,quality:Number($("component-form-quality").value),width:Number($("component-form-width").value)/100,strength:Number($("component-form-strength").value)/100,seed:Number($("component-form-seed").value)},optics:{profile:$("component-optical-profile").value,environment:$("component-optical-environment").value,reflection:Number($("component-optical-reflection").value)/100,direction:Number($("component-optical-direction").value),phase:Number($("component-optical-phase").value),edge:Number($("component-optical-edge").value)/100,form:$("component-optical-form").value,ior:Number($("component-optical-ior").value),anisotropy:Number($("component-optical-anisotropy").value)/100}});}
 function writeSurfaceControls(raw){const s=surfaceSettings(raw);$("surface-recipe").value=s.recipe;$("surface-color").value=s.color;for(const [id,v] of [["surface-roughness",s.roughness*100],["surface-metallic",s.metallic*100],["surface-relief",s.relief*100],["surface-translucency",s.translucency*100],["surface-orientation",s.orientation],["surface-light-angle",s.lightAngle],["surface-light-intensity",s.intensity*100]])$(id).value=String(Math.round(v));const rig=surfaceRig(s.rig);$("surface-rig-enable").checked=!!s.rig;for(const [id,v] of [["component-light-elevation",rig.elevation],["component-light-key",rig.key*100],["component-light-fill",rig.fill*100],["component-light-rim",rig.rim*100],["component-light-temperature",rig.temperature]])$(id).value=String(Math.round(v));componentMapSnapshot=s.texture?structuredClone(s.texture):null;const procedural=s.texture?.procedural;$("component-procedural-family").value=procedural?.family||"brushed";$("component-procedural-seed").value=String(procedural?.seed??42);$("component-procedural-depth").value=String(Math.round((procedural?.depth??.65)*100));$("component-procedural-direction").value=String(procedural?.direction??0);$("component-map-strength").value=(s.texture?.strength??.2)*100;$("component-map-repeat").value=String(s.texture?.repeat??2);const form=s.formDetail;$("component-form-mode").value=form?.mode||"";$("component-form-engine").value=form?.engine||"sampled";$("component-form-quality").value=String(form?.quality??5);$("component-form-width").value=String(Math.round((form?.width??.12)*100));$("component-form-strength").value=String(Math.round((form?.strength??.4)*100));$("component-form-seed").value=String(form?.seed??42);const optics=s.optics;$("component-optical-profile").value=optics?.profile||"";$("component-optical-environment").value=optics?.environment||"softbox";$("component-optical-reflection").value=String(Math.round((optics?.reflection??.75)*100));$("component-optical-direction").value=String(optics?.direction??0);$("component-optical-phase").value=String(optics?.phase??0);$("component-optical-edge").value=String(Math.round((optics?.edge??.45)*100));$("component-optical-form").value=optics?.form||"legacy";$("component-optical-ior").value=String(optics?.ior??1.5);$("component-optical-anisotropy").value=String(Math.round((optics?.anisotropy??0)*100));surfaceValues();}
 function surfaceValues(){const s=readSurfaceControls();$("component-optical-controls").hidden=!s.optics;const formAllowed=["polished","brushed","ceramic","glass"].includes(s.optics?.profile);$("component-optical-form").disabled=!formAllowed;$("component-optical-form-settings").hidden=!formAllowed||s.optics?.form!=="rounded";$("component-optical-phase").disabled=!["iridescent","holographic"].includes(s.optics?.profile);$("component-optical-environment").disabled=s.optics?.profile==="iridescent";$("component-optical-edge").disabled=s.optics?.profile==="holographic"&&s.translucency===0;$("component-optical-status").textContent=s.optics?COMPONENT_OPTICS[s.optics.profile]+" · "+Math.round(s.optics.reflection*100)+"% reflection · direction "+s.optics.direction+"°"+(s.optics.form==="rounded"?" · rounded form · IOR "+s.optics.ior+" · anisotropy "+Math.round(s.optics.anisotropy*100)+"%":"")+(["iridescent","holographic"].includes(s.optics.profile)?" · phase "+s.optics.phase+"°":"")+(s.translucency>0?" · alpha-preserving fill":" · opaque fill"):"Original compatible surface shading.";$("surface-values").textContent= "Roughness "+Math.round(s.roughness*100)+"% · metallic "+Math.round(s.metallic*100)+"% · relief "+Math.round(s.relief*100)+"% · translucency "+Math.round(s.translucency*100)+"% · orientation "+s.orientation+"° · light "+s.lightAngle+"° / "+Math.round(s.intensity*100)+"%";const texture=s.texture;$("component-map-repeat").querySelector('option[value="3"]').disabled=texture?.size===8;$("component-map-repeat").querySelector('option[value="4"]').disabled=texture?.size===8;if(texture?.size===8&&Number($("component-map-repeat").value)>2)$("component-map-repeat").value="2";$("component-map-status").textContent=texture?(s.translucency>0?"Map captured; overlay skipped on translucent surfaces.":(texture.procedural?PROCEDURAL_SURFACES[texture.procedural.family]+" · seed "+texture.procedural.seed+" · ":"Portable ")+(texture.size||4)+" × "+(texture.size||4)+" normal"+(texture.roughness?" + roughness":"")+" · "+texture.repeat+" × "+texture.repeat+" repetitions."):"No captured surface map.";drawProceduralSwatch(texture);$("component-form-settings").hidden=!s.formDetail;$("component-form-quality").disabled=s.formDetail?.engine!=="continuous";$("component-form-status").textContent=s.formDetail?(s.translucency>0?"Contour treatment skipped for translucent surfaces.":FORM_DETAILS[s.formDetail.mode]+" · "+Math.round(s.formDetail.width*100)+"% edge band · "+Math.round(s.formDetail.strength*100)+"% strength · "+(s.formDetail.engine==="continuous"?"continuous source contour":"sampled shape field")+"."):"No shape-aware detail.";}
 function readFabricationControls(){return fabricationSettings({family:$("component-fabrication-family").value,metalFinish:$("component-fabrication-metal").value,width:Number($("component-fabrication-width").value),depth:Number($("component-fabrication-depth").value)/100,strength:Number($("component-fabrication-strength").value)/100,lightAngle:Number($("component-fabrication-light").value)});}
 function writeFabricationControls(raw){const e=fabricationSettings(raw);$("component-fabrication-family").value=e.family;$("component-fabrication-metal").value=e.metalFinish;$("component-fabrication-width").value=e.width;$("component-fabrication-depth").value=e.depth*100;$("component-fabrication-strength").value=e.strength*100;$("component-fabrication-light").value=e.lightAngle;fabricationValues();}
 function fabricationValues(){const e=readFabricationControls();$("component-fabrication-metal-wrap").hidden=e.family!=="enamel";$("component-fabrication-status").textContent=FABRICATION_FAMILIES[e.family]+" · "+e.width+"% relative edge · "+Math.round(e.depth*100)+"% depth · "+Math.round(e.strength*100)+"% intensity";}
 for(const id of ["component-fabrication-family","component-fabrication-metal","component-fabrication-width","component-fabrication-depth","component-fabrication-strength","component-fabrication-light"])$(id).addEventListener("input",fabricationValues);
 $("component-fabrication-family").addEventListener("change",fabricationValues);
 function syncComponentMaterial(){const type=$("material-type").value,surface=type==="surface",fabricated=type==="fabricated";$("component-surface-controls").hidden=!surface;$("component-fabrication-controls").hidden=!fabricated;$("legacy-component-controls").hidden=surface||fabricated;$("component-thread-controls").hidden=!["satin","tatami"].includes(type);fabricationValues();const count=state?Object.values(state.effects).filter(e=>e?.type==="surface").length:0;$("surface-relight").disabled=!count;$("surface-light-status").textContent=count+" assigned surface(s). Relight copies the angle, intensity and enabled lighting rig into all assigned surfaces in one undoable change; individual material settings, map samples and local orientations are retained.";surfaceValues();}
 $("material-type").onchange=syncComponentMaterial;
 $("surface-recipe").onchange=()=>{const old=readSurfaceControls();writeSurfaceControls({...SURFACE_RECIPES[$("surface-recipe").value],recipe:$("surface-recipe").value,orientation:old.orientation,lightAngle:old.lightAngle,intensity:old.intensity,rig:old.rig,texture:old.texture,optics:old.optics});};
 for(const id of ["surface-color","surface-roughness","surface-metallic","surface-relief","surface-translucency","surface-orientation","surface-light-angle","surface-light-intensity","surface-rig-enable","component-light-elevation","component-light-key","component-light-fill","component-light-rim","component-light-temperature","component-map-strength","component-map-repeat","component-optical-profile","component-optical-environment","component-optical-reflection","component-optical-direction","component-optical-phase","component-optical-edge","component-optical-form","component-optical-ior","component-optical-anisotropy","component-form-mode","component-form-engine","component-form-quality","component-form-width","component-form-strength","component-form-seed"])$(id).addEventListener("input",surfaceValues);
 $("component-optical-profile").addEventListener("change",surfaceValues);$("component-optical-form").addEventListener("change",surfaceValues);$("component-optical-environment").addEventListener("change",surfaceValues);
 $("component-optical-match").onclick=()=>{const old=readSurfaceControls();if(!old.optics)return;const values={polished:{roughness:.12,metallic:.95,relief:.75,translucency:0},brushed:{roughness:.35,metallic:.9,relief:.55,translucency:0},ceramic:{roughness:.18,metallic:0,relief:.65,translucency:0},glass:{roughness:.12,metallic:.08,relief:.55,translucency:.55},iridescent:{roughness:.24,metallic:.38,relief:.42,translucency:0},holographic:{roughness:.09,metallic:.65,relief:.38,translucency:0}};writeSurfaceControls({...old,...values[old.optics.profile]});status("Suggested optical properties loaded; base color retained. Apply effect to commit.");};
 $("component-copy-rig").onclick=()=>{const old=readSurfaceControls(),source=materialAssetSettings();writeSurfaceControls({...old,lightAngle:source.angle,rig:{elevation:source.elevation,key:source.key,fill:source.fill,rim:source.rim,temperature:source.temperature}});status("Whole-art lighting rig copied. Apply or Relight all to commit.");};
 function drawProceduralSwatch(texture){
  const c=$("component-procedural-preview"),ctx=c.getContext("2d");if(!ctx)return;ctx.clearRect(0,0,c.width,c.height);c.hidden=!texture?.procedural;if(c.hidden)return;
  const n=texture.size,panels=[texture.height,texture.roughness,texture.normal];for(let panel=0;panel<3;panel++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,p=panels[panel];ctx.fillStyle=panel===2?"rgb("+p.slice(i*3,i*3+3).join(",")+")":"rgb("+[p[i],p[i],p[i]].join(",")+")";ctx.fillRect(panel*64+x*8,y*8,8,8);}
 }
 $("component-procedural-generate").onclick=()=>{try{const seed=Number($("component-procedural-seed").value);if(!$("component-procedural-seed").value.trim())throw Error("Enter an integer seed.");componentMapSnapshot=generateProceduralSurface({family:$("component-procedural-family").value,seed,depth:Number($("component-procedural-depth").value)/100,direction:Number($("component-procedural-direction").value)});$("component-map-repeat").value="2";surfaceValues();status("Procedural surface generated locally. Apply effect to commit.");}catch(e){status(e.message);}};
 $("component-capture-maps").onclick=()=>{try{const {normal,roughness}=materialAssetSettings();componentMapSnapshot=snapshotSurfaceMaps(normal,roughness);surfaceValues();status("Portable map sample captured. Apply effect to commit.");}catch(e){status(e.message);}};
 $("component-clear-maps").onclick=()=>{componentMapSnapshot=null;surfaceValues();status("Map sample cleared from controls. Apply effect to commit.");};
 $("surface-source-color").onclick=()=>{const el=state&&selectedElement();const fill=el&&sourceSurfaceFill(el);if(!/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(fill||""))return status("Select a component with a solid hex fill, or choose a custom base color.");$("surface-color").value=fill.length===4?"#"+fill.slice(1).split("").map(c=>c+c).join(""):fill;surfaceValues();};
 $("surface-use-whole-light").onclick=()=>{$("surface-light-angle").value=$("asset-light-angle").value;surfaceValues();status("Whole-art lighting angle copied. Apply or Relight all to commit.");};
 $("surface-relight").onclick=()=>{try{if(!state)return;const before=state,light=readSurfaceControls(),effects=relightSurfaceEffects(before.effects,{...light,rig:light.rig||null});if(JSON.stringify(effects)===JSON.stringify(before.effects))return status("All assigned surfaces already use this light.");parse(serial(materialize(before.svg,effects)));commit({...before,effects});status("All component surfaces relit. Undo restores their previous lighting.");}catch(e){status("Relight rejected: "+e.message);}};
 function writeComponentEffectControls(raw){const e=materialSettings(raw);$("material-type").value=e.type;if(e.type==="surface")writeSurfaceControls(e);else if(e.type==="fabricated")writeFabricationControls(e);else{$("angle").value=e.angle;$("spacing").value=e.spacing;$("length").value=e.length;$("strength").value=e.strength*100;$("edge-width").value=e.width;$("component-thread-variant").value=e.textile||"";$("component-thread-auto").checked=false;$("component-thread-density").value=(e.density??1)*100;$("component-thread-curvature").value=(e.curvature??.65)*100;$("component-thread-sheen").value=(e.sheen??.65)*100;$("component-thread-light").value=e.lightAngle??315;}}
 function applyComponentEffect(raw){if(!state||!selected)throw Error("Select a region.");const effect=materialSettings(raw),el=selectedElement();
  if(!el||!regions(parse(state.svg)).some(q=>q.id===selected))throw Error("Select a current vector component.");
  if(effect.type==="surface"&&!surfaceEligible(el))throw Error("Select a filled vector component.");
  if(effect.type==="surface"&&effect.formDetail){if(effect.translucency>0)throw Error("Shape-aware detail requires an opaque surface; disable it for translucency.");contourGeometry(el,true);if(effect.formDetail.engine==="continuous")shapePath(el);if(Object.entries(state.effects).filter(([id,e])=>id!==selected&&e?.formDetail).length>=CONTOUR_LIMIT)throw Error("Maximum 16 shape-aware surfaces per illustration.");}
  if((effect.type==="fabricated"||effect.textile)&&(!fabricationEligible(el)||!sampledGeometry(el)))throw Error("Choose an opaque, solid-filled vector component without a local mask or clip.");
  const next={...state,effects:{...state.effects,[selected]:effect}};
  if(effect.type==="surface"||effect.type==="fabricated"||effect.textile)parse(serial(materialize(next.svg,next.effects)));
  $("show-effects").checked=true;setMode("select");commit(next);
 }
 const materialLibraryKey="inklith.component-material-recipes.v1";
 function readMaterialLibrary(){const raw=localStorage.getItem(materialLibraryKey);return raw?materialRecipeLibrary(JSON.parse(raw)):[];}
 function recipeSay(message){$("component-recipe-status").textContent=message;status(message);}
 function materialRecipeChoice(){const choice=$("component-recipe-list").value;if(choice.startsWith("builtin:"))return builtinMaterialRecipes()[Number(choice.slice(8))]||null;if(choice.startsWith("saved:"))return readMaterialLibrary().find(p=>p.name===choice.slice(6))||null;return null;}
 function refreshMaterialRecipes(preferred){const sel=$("component-recipe-list"),old=preferred??sel.value;let saved=[],error="";try{saved=readMaterialLibrary();}catch(e){error="Saved recipes unavailable: "+e.message;}
  const group=(name,items,key)=>{const g=document.createElement("optgroup");g.label=name;items.forEach((p,i)=>g.append(new Option(p.name,key==="builtin"?key+":"+i:key+":"+p.name)));return g;};
  sel.replaceChildren(new Option("Choose a recipe…",""),group("Built-in materials",builtinMaterialRecipes(),"builtin"),group("Saved on this device",saved,"saved"));
  if([...sel.options].some(o=>o.value===old))sel.value=old;
  syncMaterialRecipeButtons();if(error)$("component-recipe-status").textContent=error;
 }
 function syncMaterialRecipeButtons(){const choice=$("component-recipe-list").value;$("component-recipe-delete").disabled=!choice.startsWith("saved:");$("component-recipe-load").disabled=!choice;$("component-recipe-apply").disabled=!choice||!selected;$("component-recipe-export").disabled=!choice;$("component-recipe-save").disabled=!state||!selected||!state.effects[selected];}
 function saveMaterialRecipe(p){const old=readMaterialLibrary(),exists=old.some(x=>x.name.toLowerCase()===p.name.toLowerCase());if(exists&&!confirm("Replace saved recipe "+p.name+"?"))return false;const next=upsertMaterialRecipe(old,p,exists);localStorage.setItem(materialLibraryKey,JSON.stringify(next));refreshMaterialRecipes("saved:"+p.name);recipeSay("Saved "+p.name+" on this device. Export JSON for backup.");return true;}
 $("component-recipe-list").onchange=syncMaterialRecipeButtons;
 $("component-recipe-load").onclick=()=>{try{const p=materialRecipeChoice();if(!p)throw Error("Choose a recipe.");writeComponentEffectControls(p.effect);syncComponentMaterial();$("component-recipe-name").value=p.name;recipeSay("Loaded "+p.name+" into controls; artwork unchanged. Apply effect to use edited settings.");}catch(e){recipeSay(e.message);}};
 $("component-recipe-apply").onclick=()=>{try{const p=materialRecipeChoice();if(!p)throw Error("Choose a recipe.");applyComponentEffect(p.effect);$("component-recipe-name").value=p.name;recipeSay("Applied "+p.name+"; Undo restores the previous effect.");}catch(e){recipeSay("Recipe rejected: "+e.message);}};
 $("component-recipe-save").onclick=()=>{try{if(!selected||!state.effects[selected])throw Error("Apply a material effect before saving a recipe.");saveMaterialRecipe(materialRecipe($("component-recipe-name").value,state.effects[selected]));}catch(e){recipeSay(e.message);}};
 $("component-recipe-delete").onclick=()=>{try{const choice=$("component-recipe-list").value;if(!choice.startsWith("saved:"))throw Error("Choose a saved recipe.");const p=materialRecipeChoice();if(!p||!confirm("Delete saved recipe "+p.name+"?"))return;localStorage.setItem(materialLibraryKey,JSON.stringify(readMaterialLibrary().filter(x=>x.name!==p.name)));refreshMaterialRecipes("");recipeSay("Saved recipe removed; assigned artwork effects unchanged.");}catch(e){recipeSay(e.message);}};
 $("component-recipe-export").onclick=()=>{try{const p=materialRecipeChoice();if(!p)throw Error("Choose a recipe.");const name=(p.name.replace(/[^a-z0-9_-]+/gi,"-").replace(/^-+|-+$/g,"")||"material")+".inklith-material.json";download(new Blob([JSON.stringify(p,null,2)],{type:"application/json"}),name);recipeSay("Portable recipe exported; artwork is not included.");}catch(e){recipeSay(e.message);}};
 bindFile("component-recipe-import",async f=>{try{if(f.size>MATERIAL_RECIPE_BYTES)throw Error("Recipe file exceeds 16 KB.");saveMaterialRecipe(parseMaterialRecipe(JSON.parse(await f.text())));}catch(e){recipeSay("Recipe import rejected: "+e.message);}});
 $("apply-material").onclick=()=>{if(!selected)return status("Select a region.");try{const type=$("material-type").value,surface=type==="surface",fabricated=type==="fabricated",el=selectedElement(),legacy={type,angle:$("angle").value,spacing:$("spacing").value,length:$("length").value,strength:Number($("strength").value)/100,width:$("edge-width").value};let effect=surface?readSurfaceControls():fabricated?readFabricationControls():materialSettings(legacy);
 if(surface&&!surfaceEligible(el))throw Error("Select a filled vector component; line-only or generated decoration layers are not supported.");
 if(fabricated&&(!fabricationEligible(el)||!sampledGeometry(el)))throw Error("Choose an opaque, solid-filled vector component without a local mask or clip.");
 if(["satin","tatami"].includes(type)&&$("component-thread-variant").value){if(!fabricationEligible(el))throw Error("Advanced thread construction requires an opaque solid-filled component without a local clip or mask.");const geo=sampledGeometry(el),analysis=geo&&materialRegion(geo.points,geo.bounds,sourceSurfaceFill(el));if(!analysis)throw Error("Component geometry is unavailable for advanced thread construction.");effect=componentTextileSettings({...legacy,variant:$("component-thread-variant").value,autoDirection:$("component-thread-auto").checked,density:Number($("component-thread-density").value)/100,curvature:Number($("component-thread-curvature").value)/100,sheen:Number($("component-thread-sheen").value)/100,lightAngle:Number($("component-thread-light").value)},analysis);}
 applyComponentEffect(effect);status(surface?"Component surface assigned. Source fill, geometry and outlines retained in the master; Remove effect restores the original appearance.":"Material effect visible in Select mode; source geometry retained.");}catch(e){status("Material assignment rejected: "+e.message);}};
 refreshMaterialRecipes();
 $("clear-material").onclick=()=>{try{if(!selected)return status("Select a region.");const effects={...state.effects};delete effects[selected];commit({...state,effects});status("Material removed; original geometry unchanged.");}catch(e){status(e.message);}};
 $("undo").onclick=()=>{if(document.body.classList.contains("anatomy-workspace"))return compositionTravel("undo");if(history.length&&layerHistoryAllowed(history.at(-1))){transformSession=null;future.push(structuredClone(state));const prior=state.id;state=history.pop();if(prior!==state.id){beginDocumentSession();nativeProjectChanged();}selected=null;layerSet.clear();render();persistWorkingSelection();saveDraft();}};
 $("redo").onclick=()=>{if(document.body.classList.contains("anatomy-workspace"))return compositionTravel("redo");if(future.length&&layerHistoryAllowed(future.at(-1))){transformSession=null;history.push(structuredClone(state));const prior=state.id;state=future.pop();if(prior!==state.id){beginDocumentSession();nativeProjectChanged();}selected=null;layerSet.clear();render();persistWorkingSelection();saveDraft();}};
 function confirmReplace(){return (!hasEmbeddedRaster(state.svg)&&!regions(parse(state.svg)).length)||window.confirm("Replace the current canvas? Undo is available; save a copy first if needed.");}
 $("new").onclick=()=>{if(confirmReplace())replace(fresh());};$("sample").onclick=()=>{if(confirmReplace())replace(fresh(sample,"Three-signal construction sample"));};
 function bindFile(id,fn){$(id).addEventListener("change",async()=>{const file=$(id).files?.[0];$(id).value="";if(!file)return;try{await fn(file);}catch(e){status(e.message);}});}
 bindFile("import-svg",async f=>{if(f.size>HYBRID_SOURCE_LIMIT)throw Error("SVG exceeds the 12 MB hybrid import ceiling.");const svg=parse(await f.text(),true);if(confirmReplace()){replace(fresh(serial(svg),f.name.replace(/\.svg$/i,"")));status("SVG imported locally.");}});
 bindFile("import-project",async f=>{if(f.size>HYBRID_SOURCE_LIMIT+100000)throw Error("Project exceeds 12.1 MB.");const next=normalized(JSON.parse(await f.text()));if(confirmReplace()){replace({...next,id:uid()});status("Project restored locally.");}});
 let layeredPSDImportBusy=false;
 bindFile("import-psd",async file=>{
  if(layeredPSDImportBusy)throw Error("A PSD import is already in progress.");
  layeredPSDImportBusy=true;const prior=state,input=$("import-psd"),notice=$("psd-import-status"),say=m=>{notice.textContent=m;status(m);};input.disabled=true;
  const guard=()=>{if(state!==prior)throw Error("Artwork changed during PSD import. Original retained; retry import.");};
  try{
   if(file.size>PSD_IMPORT_MAX_BYTES)throw Error("PSD exceeds 128 MiB. No import or resampling was attempted.");
   say("Checking PSD structure and memory limits…");const bytes=new Uint8Array(await file.arrayBuffer()),header=inspectPSDHeader(bytes),lib=await loadPSDLibrary();guard();
   const meta=lib.readPsd(bytes,{skipLayerImageData:true,skipCompositeImageData:true,skipThumbnail:true,throwForMissingFeatures:true,totalMemoryLimit:128*1024*1024}),plan=planPSDImport(header,meta);guard();
   say("Decoding "+plan.layers.length+" editable paint layers at "+plan.w+" × "+plan.h+" native pixels…");
   const decoded=lib.readPsd(bytes,{useImageData:true,skipThumbnail:true,throwForMissingFeatures:true,totalMemoryLimit:128*1024*1024});const actual=planPSDImport(header,decoded);if(JSON.stringify(actual)!==JSON.stringify(plan))throw Error("PSD layer registration changed during decoding.");
   const rgba=decoded.imageData;if(!rgba||rgba.width!==plan.w||rgba.height!==plan.h||rgba.data.length!==plan.w*plan.h*4)throw Error("PSD merged appearance is unavailable for fidelity verification.");
   const flatten=nodes=>nodes.flatMap(n=>n.children?flatten(n.children):[n]),flat=flatten(decoded.children),ids=[],folders=plan.folders.map((f,i)=>({id:"folder-psd-"+i,name:f.name,members:[],...(f.parent!==undefined?{parentId:"folder-psd-"+f.parent}:{})}));
   // Use the native artboard grid, with the ordinary artist-scale viewBox.
   // Each cropped PSD layer is placed into only its intersecting existing
   // sparse 256px tiles. Unoccupied artboard pixels allocate no backing PNG.
   const scale=540/Math.max(plan.w,plan.h),vb=[0,0,plan.w*scale,plan.h*scale],svg=node("svg",{xmlns:NS,viewBox:vb.join(" ")}),grid=rasterTileGrid(plan.w,plan.h,true);
   let allocated=0,encoded=0;
   for(let i=0;i<plan.layers.length;i++){
    guard();const q=plan.layers[i],source=flat[i].imageData,id=uid(),el=tiledRasterLayer(id,vb,plan.w,plan.h,true);el.setAttribute("data-vf-label",q.name);if(q.opacity!==1)el.setAttribute("opacity",String(q.opacity));if(q.hidden)el.setAttribute("display","none");writeLayerBlend(el,q.blend);if(q.clipBase!==null)el.setAttribute(CLIP_BASE,ids[q.clipBase]);for(let f=q.folder;f!==null&&f!==undefined;f=plan.folders[f].parent??null)folders[f].members.push(id);ids.push(id);svg.append(el);
    if(q.width&&q.height){
     if(!source||source.width!==q.width||source.height!==q.height||source.data.length!==q.width*q.height*4)throw Error("PSD layer pixels missing: "+q.name);
     for(let row=Math.floor(q.top/RASTER_TILE_EDGE);row<=Math.floor((q.top+q.height-1)/RASTER_TILE_EDGE);row++)for(let col=Math.floor(q.left/RASTER_TILE_EDGE);col<=Math.floor((q.left+q.width-1)/RASTER_TILE_EDGE);col++){
      const rr=rasterTileRegistration(grid,vb,col,row),l=Math.max(rr.x,q.left),t=Math.max(rr.y,q.top),r=Math.min(rr.x+rr.w,q.left+q.width),b=Math.min(rr.y+rr.h,q.top+q.height),pixels=new Uint8ClampedArray(rr.w*rr.h*4);let visible=false;
      for(let y=t;y<b;y++){const line=source.data.subarray(((y-q.top)*q.width+l-q.left)*4,((y-q.top)*q.width+r-q.left)*4);pixels.set(line,((y-rr.y)*rr.w+l-rr.x)*4);if(!visible)for(let k=3;k<line.length;k+=4)if(line[k]){visible=true;break;}}
      if(!visible)continue;
      allocated+=rr.w*rr.h;if(allocated>DOCUMENT_RASTER_PIXELS)throw Error("Imported sparse tiles exceed the existing document pixel allowance. No partial project created.");
      const c=rasterCanvasNew(rr.w,rr.h);try{c.getContext("2d").putImageData(new ImageData(pixels,rr.w,rr.h),0,0);const uri=c.toDataURL("image/png");encoded+=uri.length;if(encoded>HYBRID_SOURCE_LIMIT-100000)throw Error("Imported PNG tiles exceed the existing editable document storage allowance. No partial project created.");const [x,y,width,height]=rr.box;el.append(node("image",{x,y,width,height,href:uri,preserveAspectRatio:"none","data-vf-raster":"tile","data-vf-tile":col+" "+row}));}finally{c.width=c.height=1;}
     }
    }
    say("Registered layer "+(i+1)+" / "+plan.layers.length+" · "+q.name);await new Promise(resolve=>setTimeout(resolve,0));
   }
   guard();writeLayerFolders(svg,folders);const next=fresh(serial(svg),file.name.replace(/\.psd$/i,"").slice(0,100)||"Imported PSD"),rendered=await rasterCanvas(materialize(next.svg,next.effects),plan.w,plan.h);let metrics;
   try{metrics=comparePSDComposite(rgba.data,rendered.getContext("2d").getImageData(0,0,plan.w,plan.h).data);}finally{rendered.width=rendered.height=1;}
   guard();if(!metrics.acceptable)throw Error("Layered import differs from the PSD merged appearance ("+(metrics.changedFraction*100).toFixed(2)+"% changed pixels above tolerance). Nothing imported; original project retained.");
   const settings=normalizeSettings({production:{...DEFAULT_SETTINGS.production,sizeMM:plan.sizeMM??Math.max(10,Math.max(plan.w,plan.h)/300*25.4),rasterQuality:"print",rasterStorage:"tiles"}});
   if(!confirmReplace())return say("PSD import cancelled; original project retained.");
   documentSeed=makeDocument(next,{settings});replace(next);await documentSession.load;
   say("PSD imported as a new editable local project · "+plan.layers.length+" layers · "+plan.w+" × "+plan.h+" px · "+(plan.sizeMM?plan.ppi+" PPI file metadata":"300 PPI sizing estimate")+" · source file unchanged.");
  }catch(e){say("PSD import refused: "+e.message);}finally{layeredPSDImportBusy=false;input.disabled=false;}
 });

 referenceDesk=installReferenceDesk({viewport:$("viewport"),reference:$("reference"),panel:$("reference-desk"),trigger:$("reference-desk-open"),projectTrigger:$("reference-desk-project"),getRevision:()=>state,artwork:()=>{if(!state)return null;const svg=materialize(state.svg,state.effects),vb=parseViewBox(svg.getAttribute("viewBox")),scale=Math.min(1,1024/Math.max(vb[2],vb[3]));svg.setAttribute("width",Math.max(1,Math.round(vb[2]*scale)));svg.setAttribute("height",Math.max(1,Math.round(vb[3]*scale)));return serial(svg);}});
 function referenceStatus(message){$("reference-project-status").textContent=message;}
 function restoreProjectReference(reference,{keepTemporary=false}={}){if(!reference&&keepTemporary&&refURL){keptReference=null;referenceStatus("Temporary reconstruction source retained for this workflow; not included in project backups.");return;}if(refURL)URL.revokeObjectURL(refURL);refURL=null;keptReference=reference??null;const img=$("reference");if(reference){refURL=reference.uri;referenceLabel=reference.name;img.src=refURL;img.hidden=false;$("reference-opacity").value=reference.opacity;img.style.opacity=reference.opacity/100;referenceStatus("Saved local reference restored · included in portable backups.");}else{img.removeAttribute("src");img.hidden=true;referenceStatus("No saved project reference.");}}
 bindFile("import-reference",async f=>{if(!["image/png","image/jpeg","image/webp"].includes(f.type)||f.size>20000000)throw Error("Choose PNG, JPEG or WebP under 20 MB.");if(refURL)URL.revokeObjectURL(refURL);refURL=URL.createObjectURL(f);referenceLabel=f.name;$("reference").src=refURL;$("reference").hidden=false;$("reference").style.opacity=Number($("reference-opacity").value)/100;referenceStatus(keptReference?"Temporary reference loaded; saved reference retained until replaced or cleared.":"Temporary reference loaded. Keep it explicitly to include it in local backups.");status("Reference loaded locally; excluded from artwork exports.");});
 $("reference-opacity").oninput=()=>{$("reference").style.opacity=Number($("reference-opacity").value)/100;};
 $("reference-opacity").onchange=()=>{if(keptReference&&refURL===keptReference.uri){keptReference={...keptReference,opacity:Number($("reference-opacity").value)};settingsChanged({target:{id:"reference-project-state"}});}};
 $("reference-keep").onclick=async()=>{const source=refURL,owner=state.id;if(!source)return referenceStatus("Load a reference image first.");try{const image=await imageFromURL(source);if(state.id!==owner||refURL!==source)throw Error("Project or reference changed.");const k=Math.min(1,1536/Math.max(image.width,image.height)),c=rasterCanvasNew(Math.max(1,Math.round(image.width*k)),Math.max(1,Math.round(image.height*k)));let uri;try{c.getContext("2d").drawImage(image,0,0,c.width,c.height);uri=c.toDataURL("image/png");}finally{c.width=c.height=1;}if(uri.length>4_500_000)throw Error("Reference exceeds the retained preview budget. Use a smaller image; temporary reference remains available.");const record={uri,name:referenceLabel.slice(0,100),opacity:Number($("reference-opacity").value)};restoreProjectReference(record);settingsChanged({target:{id:"reference-project-state"}});referenceStatus("Reference retained locally (up to 1536 px), including portable backups. Excluded from artwork exports.");}catch(e){referenceStatus(e.message);}};
 $("clear-reference").onclick=()=>{restoreProjectReference(null);settingsChanged({target:{id:"reference-project-state"}});};
 $("project-notes").addEventListener("change",settingsChanged);

 function db(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const req=indexedDB.open("greenKappaVectorForge-v1",3);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains("projects"))req.result.createObjectStore("projects",{keyPath:"id"});if(!req.result.objectStoreNames.contains("documents"))req.result.createObjectStore("documents",{keyPath:"id"});if(!req.result.objectStoreNames.contains("document-assets"))req.result.createObjectStore("document-assets",{keyPath:"id"});};req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();dbPromise=null;};resolve(req.result);};req.onerror=()=>reject(req.error);req.onblocked=()=>{dbPromise=null;reject(Error("Close older INKLITH tabs to upgrade local project storage."));};});return dbPromise;}
 async function store(mode,fn){const database=await db();return new Promise((resolve,reject)=>{const tx=database.transaction("projects",mode),request=fn(tx.objectStore("projects"));tx.oncomplete=()=>resolve(request.result);tx.onerror=()=>reject(tx.error||request.error);tx.onabort=()=>reject(tx.error||Error("Storage aborted."));});}
 async function projectThumbnail(project){let c;try{const svg=materialize(project.svg,project.effects),[w,h]=exportSize(parseViewBox(svg.getAttribute("viewBox")),160);c=await rasterCanvas(svg,w,h);const uri=c.toDataURL("image/png");return uri.length<=140000?uri:null;}catch{return null;}finally{if(c)c.width=c.height=1;}}
 function filterProjects(){const q=$("project-search").value.trim().toLowerCase();for(const row of $("library").querySelectorAll("[data-project-name]"))row.hidden=!row.dataset.projectName.includes(q);}
 $("project-search").oninput=filterProjects;
 async function library(){try{const records=await store("readonly",s=>s.getAll()),box=$("library");box.replaceChildren();let previewCount=0;for(const p of records.filter(p=>p.id!=="__draft").sort((a,b)=>b.updated-a.updated)){const row=document.createElement("div");row.className="entry project-card";row.dataset.projectName=String(p.name||"").toLowerCase();const b=document.createElement("button");b.className="project-open";const preview=document.createElement("div");preview.className="project-thumbnail";try{if(typeof p.preview==="string"&&p.preview.length<=140000&&previewCount++<24){const dim=pngDimensions(p.preview);if(Math.max(dim.width,dim.height)>160)throw Error("Invalid gallery preview");const img=document.createElement("img");img.alt="Saved artwork preview";img.src=p.preview;img.style.cssText="max-width:100%;max-height:100%;object-fit:contain";preview.append(img);}else if(typeof p.svg==="string"&&p.svg.length<=180000&&previewCount++<24){preview.append(reviewClone({svg:p.svg,effects:{}},"project-card-"+uid()+"-"));}else preview.textContent=p.assetBacked?"Saved layered artwork":"SVG artwork";}catch{preview.textContent="Artwork preview unavailable";}const title=document.createElement("strong");title.textContent=p.name;const date=document.createElement("small");date.textContent=Number.isFinite(p.updated)?"Last explicit save · "+new Date(p.updated).toLocaleString():"Saved project";b.append(preview,title,date);b.onclick=async()=>{if(!confirmReplace())return;const previous=state.id;if(previous===p.id){setPanel("layers");return;}try{await draftQueue.catch(()=>{});const saved=await readLocalDocument(await db(),p.id);if(state.id!==previous)throw Error("Project changed while opening.");const doc=saved?readDocument(saved,normalized):null;if(doc&&doc.id!==p.id)throw Error("Saved project identity mismatch");if(p.assetBacked&&!doc)throw Error("Saved raster document is missing; recovery protected.");if(doc)documentSeed=doc;replace(doc?doc.artwork:normalized(p));setPanel("layers");status("Saved project opened.");}catch(e){status(e.message);}};const del=document.createElement("button");del.textContent="Remove";del.onclick=async()=>{if(window.confirm("Remove this project from the local library? Its autosave recovery data will be retained.")){try{await store("readwrite",s=>s.delete(p.id));await library();}catch(e){status(e.message);}}};row.append(b,del);box.append(row);}filterProjects();if(!box.childNodes.length){const empty=document.createElement("div");empty.className="ik-empty";const art=document.createElement("img");art.src="brand/05-empty-states/new-project.svg";art.alt="";const caption=document.createElement("span");caption.textContent="No saved projects yet.";empty.append(art,caption);box.append(empty);}}catch(e){$("library").textContent="Browser storage unavailable. Use project export.";status(e.message);}}
 $("save").onclick=async()=>{try{const snapshot=structuredClone(state),editing=captureEditingHistory(snapshot,history,future),capture=documentCapture(snapshot,documentSession);capture.catch(()=>{});const job=draftQueue.catch(()=>{}).then(async()=>writeLocalDocument(await db(),await capture,{named:true,editing,preview:await projectThumbnail(snapshot)}));draftQueue=job;await job;await library();$("save-state").textContent="Unified project saved to this device";status("Artwork, composition and project settings saved together.");}catch(e){status("Save failed; export a complete backup. "+e.message);}};
 function fileName(ext){return (state.name.replace(/[^a-z0-9_-]+/gi,"-").replace(/^-+|-+$/g,"")||"vector-forge")+"."+ext;}
 function download(blob,name){lastExport={blob,name};$("share-last").disabled=false;const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
 $("share-last").onclick=async()=>{if(!lastExport)return;try{const file=new File([lastExport.blob],lastExport.name,{type:lastExport.blob.type});if(navigator.share&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});status("Share sheet completed.");}else{download(lastExport.blob,lastExport.name);status("File download prepared.");}}catch(e){if(e.name!=="AbortError"){download(lastExport.blob,lastExport.name);status("Native sharing unavailable; file downloaded instead.");}}};
 $("export-project").onclick=()=>download(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),fileName("json"));
 $("export-svg").onclick=()=>{try{download(new Blob([serial(materialize(state.svg,state.effects))],{type:"image/svg+xml;charset=utf-8"}),fileName("svg"));status("SVG export prepared; includes active materials.");}catch(e){status(e.message);}};
 async function png(white,print=false){let url,canvas;try{const svg=materialize(state.svg,state.effects),vb=parseViewBox(svg.getAttribute("viewBox")),[w,h]=print?printRasterSize(vb,readProductionSettings().sizeMM):exportSize(vb,Number($("resolution").value)),name=fileName(print?"print-300ppi.png":white?"white.png":"transparent.png");svg.setAttribute("width",w);svg.setAttribute("height",h);url=URL.createObjectURL(new Blob([serial(svg)],{type:"image/svg+xml;charset=utf-8"}));const im=new Image();await new Promise((resolve,reject)=>{im.onload=resolve;im.onerror=()=>reject(Error("Could not rasterize SVG."));im.src=url;});canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas allocation failed; choose smaller export.");if(white){ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);}ctx.drawImage(im,0,0,w,h);const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));if(!blob)throw Error("PNG export failed; try a smaller size.");download(print?new Blob([pngWithPhysicalResolution(new Uint8Array(await blob.arrayBuffer()))],{type:"image/png"}):blob,name);status(`PNG prepared: ${w} × ${h} px${print?" · 300 PPI physical metadata":""}.`);}catch(e){status(e.message);}finally{if(url)URL.revokeObjectURL(url);if(canvas)canvas.width=canvas.height=1;}}
 $("export-png").onclick=()=>png(true);$("export-transparent").onclick=()=>png(false);$("export-print-png").onclick=()=>png(false,true);

 let directorGallery=[],directorGalleryIndex=-1,directorBusy=false,aiConstructionStages=[],generatedPlanChoices=[];
 let aiRawImage=null,aiProviderImage=null,aiAudit=null,revisionRegionImage=null,revisionRegionSource=null,revisionRegionPoint=null;
 let aiCandidate=null,aiBase=null,aiScope=null,aiOriginalPrompt="",aiPortfolio=false,aiMaster=null,aiFinished=null,aiFinishRequest={finish:"none",finishRenderer:"ai"},aiFinishNote="",aiLocalAssets=null;
 let reviewView="compare",reviewKind="ai",localCandidate=null,localBase=null,localBusy=false,localSourcePanel="material";
 function closeReview(){$("review-board").classList.remove("linework-review");$("review-board").hidden=true;$("viewport").hidden=false;resizeCanvas();}
 function setReviewView(view){reviewView=view;for(const b of document.querySelectorAll("[data-review]"))b.setAttribute("aria-pressed",String(b.dataset.review===view));$("review-original").hidden=view==="candidate";$("review-candidate").hidden=view==="original";$("review-panes").classList.toggle("single",view!=="compare");}
 // Display-only SVG clones must use distinct local IDs to avoid reference collisions.
 function reviewClone(snapshot,prefix){
  const svg=parse(serial(materialize(snapshot.svg,snapshot.effects)),true),ids=new Map();
  for(const el of [svg,...svg.querySelectorAll("[id]")])if(el.id){const next=prefix+el.id;ids.set(el.id,next);el.id=next;}
  for(const el of [svg,...svg.querySelectorAll("*")])for(const a of [...el.attributes]){
   const value=a.value.replace(/url\(#([^)]+)\)/g,(m,id)=>ids.has(id)?"url(#"+ids.get(id)+")":m);
   if(value!==a.value)el.setAttribute(a.name,value);
   else if(a.value.startsWith("#")&&ids.has(a.value.slice(1))&&["href","xlink:href"].includes(a.name))el.setAttribute(a.name,"#"+ids.get(a.value.slice(1)));
  }
  return renderTiledPaintSeams(svg);
 }
 let galleryPreviewSource=null,galleryPreviewEffects=null;
 document.addEventListener("inklith-gallery-preview",()=>{
  const host=document.querySelector(".experience-current-thumbnail");if(!host||!state||galleryPreviewSource===state.svg&&galleryPreviewEffects===state.effects&&host.firstChild)return;
  galleryPreviewSource=state.svg;galleryPreviewEffects=state.effects;
  try{if(state.svg.length>180000){host.textContent="Artwork preview available in canvas";return;}const preview=reviewClone(state,"current-project-preview-");preview.setAttribute("aria-hidden","true");host.replaceChildren(preview);}catch{host.textContent="Preview unavailable";}
 });
 function openReview(){
  reviewKind="ai";syncCandidateGallery();$("review-board").classList.remove("linework-review");document.querySelector(".review-toolbar>strong").textContent="Review proposal";$("review-refine").hidden=hasEmbeddedRaster(aiMaster?.svg);$("review-trace").hidden=!hasEmbeddedRaster(aiMaster?.svg);$("review-trace").disabled=directorBusy;syncAuditExports();
  if(!aiCandidate||JSON.stringify(state)!==aiBase)return aiMessage("Proposal is stale. Request a fresh revision.");
  try{$("review-before").replaceChildren(reviewClone(state,"before-"));$("review-after").replaceChildren(reviewClone(aiCandidate,"after-"));$("viewport").hidden=true;$("review-board").hidden=false;setReviewView(isPhone()?"candidate":reviewView);if(document.body.classList.contains("experience")&&activeWorkspace==="ai"&&!mobileMedia.matches&&!document.body.classList.contains("inspector-collapsed"))$("inspector-toggle").click();}catch(e){closeReview();aiMessage("Comparison unavailable: "+e.message);}
 }
 for(const b of document.querySelectorAll("[data-review]"))b.onclick=()=>setReviewView(b.dataset.review);
 $("review-open").onclick=openReview;$("review-close").onclick=closeReview;
 $("review-apply").onclick=()=>reviewKind==="local"?applyLocalFinish():$("ai-apply").click();$("review-discard").onclick=()=>reviewKind==="local"?discardLocalFinish():$("ai-discard").click();
 $("review-refine").onclick=()=>{setPanel("ai");if(isPhone())setPhoneSheet("controls");else if(mobileMedia.matches){document.body.classList.remove("mobile-controls-closed");mobileChrome(activeWorkspace,activeTabs[activeWorkspace]);resizeCanvas();}$("ai-refine-prompt").scrollIntoView({block:"center",behavior:"smooth"});$("ai-refine-prompt").focus({preventScroll:true});};

 const aiMessage=s=>{$("ai-message").textContent=s;$("ai-live-message").textContent=s;status(s);};
 function clearAI(keepGallery=false){$("image-revision-consent").checked=false;resetRevisionRegion();aiRawImage=null;aiProviderImage=null;aiAudit=null;aiConstructionStages=[];if(!keepGallery){directorGallery=[];directorGalleryIndex=-1;}syncCandidateGallery();closeReview();$("review-open").hidden=true;$("review-before").replaceChildren();$("review-after").replaceChildren();aiCandidate=null;aiBase=null;aiScope=null;aiOriginalPrompt="";aiMaster=null;aiFinished=null;aiFinishRequest={finish:"none",finishRenderer:"ai"};aiFinishNote="";aiLocalAssets=null;if($("ai-finish-review")){$("ai-finish-review").hidden=true;$("ai-finish-note").textContent="";}$("ai-refine").disabled=true;$("ai-result").hidden=true;$("ai-preview").replaceChildren();$("ai-preview").hidden=true;$("ai-apply").disabled=true;syncConstructionReview();}
 function setBusy(b){directorBusy=b;syncCandidateGallery();if(b){$("ai-apply").disabled=true;$("ai-discard").disabled=true;$("ai-refine").disabled=true;}else{$("ai-discard").disabled=false;$("ai-apply").disabled=!aiCandidate;$("ai-refine").disabled=!aiCandidate||hasEmbeddedRaster(aiMaster?.svg);}if($("ai-workflow")){for(const id of ["ai-workflow","ai-engine","ai-design-intent","ai-image-aspect","ai-image-background","ai-image-quality","ai-image-allow-inputs","ai-plan-request","ai-plan-approve","ai-plan-text"])$(id).disabled=b;}if($("ai-finish")){$("ai-finish").disabled=b;$("ai-finish-renderer").disabled=b;$("ai-finish-view").disabled=b;if($("ai-master-export"))$("ai-master-export").disabled=b;} $("ai-submit").disabled=b;$("ai-status").disabled=b;$("ai-refine-mode").disabled=b;$("ai-construction-start").disabled=b;$("ai-plan-choice").disabled=b;$("ai-construction-pass").disabled=b;$("ai-submit").textContent=b?"Developing proposal…":"Generate proposal";$("review-apply").disabled=b;$("review-discard").disabled=b;$("review-refine").disabled=b||hasEmbeddedRaster(aiMaster?.svg);$("review-trace").disabled=b;if(!b){syncAIFinish();syncDirectorWorkflow();}}

 // Local material and pixel studies: no server request, no mutation until explicit approval.
 function finishStatus(message){$(localSourcePanel==="engraving"?"engraving-status":localSourcePanel==="graphic-wording"?"graphic-wording-status":localSourcePanel==="geometry"?"geometry-study-status":localSourcePanel==="linework"?"line-status":localSourcePanel==="pixel"?"pixel-status":"whole-status").textContent=message;status(message);}
 function syncLineExports(){const ok=!!localCandidate&&localSourcePanel==="linework"&&JSON.stringify(state)===localBase;$("line-export-svg").disabled=!ok;$("line-export-png").disabled=!ok;if($("line-export-role"))$("line-export-role").disabled=!ok;if($("line-export-role-png"))$("line-export-role-png").disabled=!ok;}
 function showLocalFinish(next,base,panel,message){
  if(JSON.stringify(state)!==base)throw Error("Canvas changed while preparing the study. Preview again.");
  localCandidate=next;localBase=base;localSourcePanel=panel;reviewKind="local";syncCandidateGallery();$("review-board").classList.toggle("linework-review",panel==="linework");syncLineExports();
  document.querySelector(".review-toolbar>strong").textContent=panel==="engraving"?"Contour engraving":panel==="graphic-wording"?"Card wording revision":panel==="geometry"?"Geometry study":panel==="linework"?"Linework study":panel==="pixel"?"Pixel study":"Material study";
  $("review-refine").hidden=true;$("review-trace").hidden=true;syncAuditExports();$("review-apply").disabled=false;$("review-discard").disabled=false;
  $("review-before").replaceChildren(reviewClone(state,"local-before-"));
  $("review-after").replaceChildren(reviewClone(next,"local-after-"));
  $("viewport").hidden=true;$("review-board").hidden=false;setReviewView(window.innerWidth<=760?"candidate":"compare");
  finishStatus(message+(panel==="engraving"?" · Apply editable detail in one undoable edit, or discard.":panel==="graphic-wording"?" · Apply to revise this block in the current document, or discard.":" · Apply to create an editable study, or discard."));
 }
 function discardLocalFinish(){
  localCandidate=null;localBase=null;syncLineExports();closeReview();$("review-before").replaceChildren();$("review-after").replaceChildren();
  finishStatus("Study discarded. Original artwork unchanged.");
 }
 function applyLocalFinish(){
  if(!localCandidate||JSON.stringify(state)!==localBase){discardLocalFinish();return finishStatus("Study is stale. Preview the current artwork again.");}
  const next=localCandidate;
  if(localSourcePanel==="engraving"){
   try{if(engravingLocks!==layerLocks())throw Error("Layer locks changed. Preview the current selection again.");assertLayerLocks(state,next);commit(next,selected);localCandidate=null;localBase=null;syncLineExports();closeReview();finishStatus("Editable contour detail applied. Undo restores the original artwork.");}
   catch(e){finishStatus(e.message);}return;
  }
  if(localSourcePanel==="graphic-wording"){
   try{assertLayerLocks(state,next);commit(next,null);localCandidate=null;localBase=null;syncLineExports();closeReview();finishStatus("Wording revised in the current project. Undo restores the original block. Load current card before another revision.");}
   catch(e){finishStatus("Wording not applied: "+e.message);}
   return;
  }
  localCandidate=null;localBase=null;syncLineExports();closeReview();
  // A different project ID protects an explicitly saved master from being overwritten.
  clearAI();$("show-effects").checked=true;setMode("select");commit({...next,id:uid()},null);if(localSourcePanel==="linework"){$("background").value="transparent";$("background").dispatchEvent(new Event("change"));}
  finishStatus("Study applied as a new local draft. Undo restores the prior master. Save explicitly to keep this version.");
 }
 const treatmentName=(base,suffix)=>(base.name+" · "+suffix).slice(0,100);
 async function sampleAuthoredVolumeParts({granularity="role-aware",refineIds=[]}={}){
  const base=structuredClone(state),source=parse(base.svg),registry=logicalRegistry(source),groupParts=registry.groups.filter(g=>g.members.length),hasClips=!!source.querySelector("["+CLIP_BASE+"]"),named=[...source.children].filter(el=>isDrawingLayer(el,source)||isRasterPaint(el));if(granularity!=="visible-parts"&&(groupParts.length<2||hasClips)&&named.length<2)return null;const rendered=materialize(base.svg,base.effects),full=await sampleArtwork(base,320),parts=[];
  if(granularity==="visible-parts"){
   // Use exact visible rendered layer atoms, even for ungrouped imports.
   // Composite effects and clipping dependencies retain their actual isolation.
   const atoms=layerAtoms(rendered,"components");if(atoms.length<2)return null;
   for(let i=0;i<Math.min(24,atoms.length);i++){const atom=atoms[i],isolated=isolatePSDLayer(rendered,"components",i,i+1),c=await rasterCanvas(isolated,full.w,full.h);try{parts.push({id:"visible-"+(i+1),label:atom.name.slice(0,100),parentId:null,w:full.w,h:full.h,rgba:c.getContext("2d").getImageData(0,0,full.w,full.h).data});}finally{c.width=c.height=1;}}
   if(JSON.stringify(base)!==JSON.stringify(state))throw Error("Artwork changed during visible component sampling.");return {parts,full,omittedGroups:Math.max(0,atoms.length-24),mode:"visible artwork components"};
  }
  if(groupParts.length>=2&&!hasClips){
   const paintOrder=new Map(regions(source).map((el,i)=>[el.id,i])),roles=new Map(regions(source).map(el=>[el.id,el.getAttribute("data-vf-art-role")])),byId=new Map(registry.groups.map(g=>[g.id,g])),declaredRoles=groupParts.some(g=>g.members.some(id=>roles.get(id))),structural=new Set(groupParts.filter(g=>!declaredRoles||g.members.some(id=>roles.get(id)==="base")).map(g=>g.id));
   // Local authored compositions can contain dozens of scales, veining and
   // highlights. Attach these detail members to their declared structural
   // ancestor rather than inflate each detail into a separate mesh. Reviewed
   // manual groups without role annotations remain separate.
   function nearestStructural(id){const seen=new Set();for(let current=id;current&&!seen.has(current);current=byId.get(current)?.parentId??null){seen.add(current);if(structural.has(current))return current;}return null;}
   let definitions;
   if(granularity==="major"||granularity==="nested"){definitions=new Map(authoredStructuralBranches(registry.groups,granularity==="major"?1:2,{refineIds}).map(g=>[g.id,g]));}
   else{for(const g of groupParts)if(!nearestStructural(g.id))structural.add(g.id);
    definitions=new Map(groupParts.filter(g=>structural.has(g.id)).map(g=>[g.id,{...g,members:[],parentId:nearestStructural(g.parentId)}]));
    for(const g of groupParts){const id=nearestStructural(g.id);if(id)definitions.get(id).members.push(...g.members);}}
   const ordered=[...definitions.values()].sort((a,b)=>Math.min(...a.members.map(id=>paintOrder.get(id)??Infinity))-Math.min(...b.members.map(id=>paintOrder.get(id)??Infinity)));
   for(const g of ordered.slice(0,24)){const selectedIds=new Set(g.members),clone=rendered.cloneNode(true);for(const el of regions(clone)){const owner=el.closest("[data-vf-owner]")?.getAttribute("data-vf-owner");if(!selectedIds.has(el.id)&&!selectedIds.has(owner))el.remove();}for(const el of rasterLayers(clone))el.remove();for(const el of clone.querySelectorAll("use"))if(!el.closest("defs,mask,clipPath"))el.remove();
    const c=await rasterCanvas(clone,full.w,full.h);try{parts.push({id:g.id,label:g.name,parentId:g.parentId??null,w:full.w,h:full.h,rgba:c.getContext("2d").getImageData(0,0,full.w,full.h).data});}finally{c.width=c.height=1;}}
   if(JSON.stringify(base)!==JSON.stringify(state))throw Error("Artwork changed during semantic part sampling.");return {parts,full,omittedGroups:Math.max(0,ordered.length-24),mode:granularity==="major"?(refineIds.length?"selectively refined authored branches":"artist-selected major structural branches"):granularity==="nested"?"artist-selected nested structural branches":declaredRoles?"authored semantic structures (detail colors preserved)":"authored semantic objects"};
  }
  if(named.length<2)return null;
  const atoms=layerAtoms(rendered,"groups");for(const el of named.slice(0,24)){const i=atoms.findIndex(a=>a.layerId===el.id);if(i<0)continue;const isolated=isolatePSDLayer(rendered,"groups",i,i+1),c=await rasterCanvas(isolated,full.w,full.h);try{parts.push({id:el.id,label:label(el),parentId:el.getAttribute(CLIP_BASE)||null,w:full.w,h:full.h,rgba:c.getContext("2d").getImageData(0,0,full.w,full.h).data});}finally{c.width=c.height=1;}}
  if(JSON.stringify(base)!==JSON.stringify(state))throw Error("Artwork changed during layer sampling.");return parts.length>=2?{parts,full,omittedGroups:Math.max(0,named.length-24),mode:"authored drawing and paint layers"}:null;
 }
 // Whole-subject geometry planning inventory: analyze exact visible layer atoms.
 // Local contextual contour evidence can support grouping; uncertain objects
 // remain independent. No mutation of the original logical registry or paint.
 async function geometryProductionSource({provider=false,includePreview=false,reimagine=false,guideOnly=false}={}){
  if(guideOnly&&(provider||!reimagine))throw Error("Structural guidance is local only.");
  const base=structuredClone(state),source=parse(base.svg),rendered=materialize(base.svg,base.effects),atoms=layerAtoms(rendered,"components"),originalRegions=regions(source),registry=logicalRegistry(source);
  if(!atoms.length||atoms.length>GEOMETRY_PLAN_LIMITS.layers)throw Error("Whole-subject planning supports 1–256 visible layer atoms. Divide larger compositions into intentional subjects; no layers were discarded.");
  const host=node("svg",{width:1,height:1});host.style.cssText="position:fixed;left:-10000px;top:-10000px;visibility:hidden;pointer-events:none";host.append(source);document.body.append(host);
  let layers=[],proposals=[],hiddenRegions=0;const nestedByAtom=new Map();
  try{
   const hierarchy=authoredStructuralBranches(registry.groups,1),nested=authoredStructuralBranches(registry.groups,2),nestedByMember=new Map(nested.flatMap(g=>g.members.map(id=>[id,g]))),ownerBy=new Map(hierarchy.flatMap(g=>g.members.map(id=>[id,g]))),owners=new Map(registry.groups.flatMap(g=>g.members.map(id=>[id,g.id]))),measured=measureSemanticSources(source,originalRegions,owners,base.effects),records=measured.records,byId=new Map(records.map(r=>[r.id,r])),view=parseViewBox(source.getAttribute("viewBox")),atomByRegion=new Map();
   hiddenRegions=measured.excluded.filter(x=>x.reason==="hidden").length;
   // SVG authors often encode true object names in named group containers
   // without a separate SOI registry. Reimagination may recover that explicit
   // membership when the registry has not assigned an owner; never overwrite
   // existing authority or merge an ambiguous atom across group boundaries.
   const importedOwners=new Map(),declaredGroups=reimagine?[...source.querySelectorAll("g[data-vf-label][data-vf-object-kind]")].filter(g=>!g.closest("defs,clipPath,mask")):[];
   declaredGroups.forEach((g,i)=>{const name=String(g.getAttribute("data-vf-label")||"").replace(/[\x00-\x1f\x7f]/g," ").trim().slice(0,100);if(name)importedOwners.set(g,{id:"svg-declared-"+(i+1),name,parentId:null});});
   const explicitGroup=el=>{for(let g=el?.parentElement;g&&g!==source;g=g.parentElement)if(importedOwners.has(g))return importedOwners.get(g);return null;};
   for(const [g,value] of importedOwners)value.parentId=explicitGroup(g)?.id??null;
   for(const [i,atom] of atoms.entries()){
    const exactId=atom.layerId,el=lookup(source,exactId),ownedIds=originalRegions.filter(r=>r.id===exactId||el?.contains(r)).map(r=>r.id),measuredRows=ownedIds.map(id=>byId.get(id)).filter(Boolean),ownerSet=new Set(ownedIds.map(id=>ownerBy.get(id)?.id||null)),registeredOwner=ownerSet.size===1&&ownerSet.has(null)===false?hierarchy.find(g=>g.id===[...ownerSet][0]):null;
    const declared=ownerSet.size===1&&ownerSet.has(null)&&reimagine?new Set(ownedIds.map(id=>explicitGroup(lookup(source,id))?.id??null)):new Set(),declaredOwner=declared.size===1&&!declared.has(null)?[...importedOwners.values()].find(g=>g.id===[...declared][0]):null,owner=registeredOwner||declaredOwner;
    for(const id of ownedIds)atomByRegion.set(id,"atom-"+(i+1));const nestedSet=new Set(ownedIds.map(id=>nestedByMember.get(id)?.id||null)),nestedOwner=nestedSet.size===1&&!nestedSet.has(null)?nestedByMember.get(ownedIds[0]):null;if(nestedOwner)nestedByAtom.set("atom-"+(i+1),{id:nestedOwner.id,name:nestedOwner.name});
    let b=null;if(measuredRows.length){const bb=measuredRows.map(r=>r.bounds),x=Math.min(...bb.map(q=>q.x)),y=Math.min(...bb.map(q=>q.y)),right=Math.max(...bb.map(q=>q.x+q.width)),bottom=Math.max(...bb.map(q=>q.y+q.height));const norm=[(x-view[0])/view[2],(y-view[1])/view[3],(right-x)/view[2],(bottom-y)/view[3]];if(norm.every(v=>Number.isFinite(v)&&Math.abs(v)<=8))b=norm.map(v=>Number(v.toFixed(5)));}
    const rawRole=el?.getAttribute("data-vf-art-role"),roles=["base","plane","shadow","occlusion","highlight","contour","detail","texture","other"],safeName=String(atom.name||exactId||"Visible component "+(i+1)).replace(/[\x00-\x1f\x7f]/g," ").trim().slice(0,120)||"Visible component "+(i+1),kind=el&&isRasterPaint(el)?"raster":el?.localName==="g"?"group":el?"vector":"other";
    layers.push({id:"atom-"+(i+1),name:safeName,kind,bounds:b,role:roles.includes(rawRole)?rawRole:"other",owner:owner?.id??null,ownerName:owner?String(owner.name||owner.id).replace(/[\x00-\x1f\x7f]/g," ").trim().slice(0,100):null,parentOwner:owner?.parentId??null,locked:!!el&&lockChain(el,source).some(n=>isLayerLocked(n.id))});
   }
   // The local grouping uses both conservative relationship affinity and
   // independent sampled contour evidence. Ambiguous or unmeasurable layers
   // are accounted for separately, never guessed into the same object.
   if(records.length&&records.length<=512){try{
    const conservative=proposeSemanticGroups(records,{threshold:.76,method:"complete-link"}),context=prepareContextReview(records,source,originalRegions,{revision:"geometry-production-local"}).inspect(),uncertain=new Set(context.unresolved||[]),contourSets=new Set(context.proposals.map(p=>[...p.members].sort().join("|")));
    const byAtom=new Map(layers.map(l=>[l.id,l]));
    for(const p of conservative.proposals){if(p.ambiguous||p.members.some(id=>uncertain.has(id))||!contourSets.has([...p.members].sort().join("|")))continue;const mapped=[...new Set(p.members.map(id=>atomByRegion.get(id)).filter(Boolean))];if(mapped.length>=2&&mapped.every(id=>!byAtom.get(id)?.owner&&!byAtom.get(id)?.locked))proposals.push(mapped);}
   }catch{/* Keep uncertain layers independent. */}}
  }finally{host.remove();}
  let image=null;
  if(provider&&atoms.length>GEOMETRY_PLAN_LIMITS.providerLayers)throw Error("Provider planning supports up to 128 visible layers; local planning covers all 256 without truncation.");
  if(provider&&includePreview){
   // Only the artist's explicit visual consent permits this small composite
   // plus indexed contact sheet. Every visible atom is independently rendered,
   // cropped to visible alpha, and associated with its exact plan input ID.
   // Hidden layers and private references are not included.
   const cols=10,cell=68,header=244,sheet=document.createElement("canvas");sheet.width=cols*cell;sheet.height=header+Math.ceil(atoms.length/cols)*cell;
   const ctx=sheet.getContext("2d",{willReadFrequently:true});ctx.fillStyle="#efede8";ctx.fillRect(0,0,sheet.width,sheet.height);ctx.fillStyle="#263238";ctx.font="14px sans-serif";ctx.fillText("Whole visible artwork · indexed layer evidence below",12,20);
   const v=parseViewBox(rendered.getAttribute("viewBox")),scale=200/Math.max(v[2],v[3]),master=await rasterCanvas(rendered,Math.max(1,Math.round(v[2]*scale)),Math.max(1,Math.round(v[3]*scale)));try{ctx.drawImage(master,(sheet.width-master.width)/2,30);}finally{master.width=master.height=1;}
   for(const [i] of atoms.entries()){
    const isolated=isolateArtworkAtoms(rendered,"components",[i]),ratio=96/Math.max(v[2],v[3]),c=await rasterCanvas(isolated,Math.max(1,Math.round(v[2]*ratio)),Math.max(1,Math.round(v[3]*ratio)));
    try{const raw=c.getContext("2d",{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data,cropped=cropPSDLayer("atom",raw,c.width,c.height),x=(i%cols)*cell,y=header+Math.floor(i/cols)*cell,fit=Math.min(58/Math.max(cropped.width,1),47/Math.max(cropped.height,1));ctx.strokeStyle="#c7ceca";ctx.strokeRect(x+.5,y+.5,cell-1,cell-1);if(cropped.width>0&&cropped.height>0)ctx.drawImage(c,cropped.left,cropped.top,cropped.width,cropped.height,x+(cell-cropped.width*fit)/2,y+3+(47-cropped.height*fit)/2,cropped.width*fit,cropped.height*fit);ctx.fillStyle="#263238";ctx.font="11px sans-serif";ctx.fillText("atom-"+(i+1),x+5,y+62);}finally{c.width=c.height=1;}
   }
   image=sheet.toDataURL("image/jpeg",.60);sheet.width=sheet.height=1;if(image.length>GEOMETRY_PLAN_LIMITS.image)throw Error("Contact sheet exceeds the private preview size limit; use metadata-only planning.");
  }

  const input={layers,proposals,metadataConsent:provider,includePreview:provider&&includePreview,image};
  let plan=localGeometryProductionPlan(input),origin="local semantic evidence",scene=null;if(provider&&input.layers.length>GEOMETRY_PLAN_LIMITS.providerLayers)throw Error("Provider planning supports up to 128 visible layers; local planning can cover all 256 without truncation.");
  if(provider){const control=aiSignal(GEOMETRY_PLAN_LIMITS.timeoutMs+5000);try{const response=await api(reimagine?"/api/ai/geometry-reimagine":"/api/ai/geometry-plan",{method:"POST",signal:control.signal,headers:{"Content-Type":"application/json"},body:JSON.stringify(input)});if(reimagine){plan=validateGeometryProductionPlan(response.proposal.plan,input);scene=validateReimaginationScene(response.proposal.scene,plan);origin="provider-assisted semantic reimagination";}else{plan=validateGeometryProductionPlan(response.proposal,input);origin="provider-assisted validated semantic plan";}}finally{control.dispose?.();}}
  if(JSON.stringify(base)!==JSON.stringify(state))throw Error("Source changed while planning. Analyze the current design again.");
  const full=await sampleArtwork(base,320);
  async function readContours(eligible){
   if(eligible.length>32)throw Error("Too many independent structures for the bounded local contour interpreter. Refine the approved grouping or use the existing assisted workflow.");
   const index=new Map(layers.map((l,i)=>[l.id,i]));full.contourMasks=new Map();
   for(const id of eligible){if(JSON.stringify(base)!==JSON.stringify(state))throw Error("Artwork changed while measuring structural contours.");const group=plan.parts.find(g=>g.id===id),indices=group.members.map(m=>index.get(m)),canvas=await rasterCanvas(isolateArtworkAtoms(rendered,"components",indices),full.w,full.h);try{full.contourMasks.set(id,{w:full.w,h:full.h,rgba:canvas.getContext("2d",{willReadFrequently:true}).getImageData(0,0,full.w,full.h).data});}finally{canvas.width=canvas.height=1;}}
  }
  function reimaginationData(scene,origin){
   if(JSON.stringify(base)!==JSON.stringify(state))throw Error("Artwork changed during semantic planning. Analyze the current design again.");
   return {plan,scene,origin,surfaceColors:provider?null:localReimaginationMaterial(scene,plan,input,full),visibleLayers:layers.length,hiddenRegions,sourcePreview:{w:full.w,h:full.h,rgba:full.rgba},sourceReview:full.contourMasks?new Map([...full.contourMasks].map(([id,mask])=>{const alpha=new Uint8Array(mask.w*mask.h);for(let i=0;i<alpha.length;i++)alpha[i]=mask.rgba[i*4+3];return [id,{w:mask.w,h:mask.h,alpha}];})):null};
  }
  if(guideOnly){
   plan=localGeometryProductionPlan({...input,proposals:[]});
   await readContours(plan.parts.map(p=>p.id));
   if(JSON.stringify(base)!==JSON.stringify(state))throw Error("Artwork changed while measuring structural contours.");
   return {plan,contours:full.contourMasks,build(assignments){
    if(JSON.stringify(base)!==JSON.stringify(state))throw Error("Artwork changed; analyze structural roles again.");
    return reimaginationData(localReimaginationPlan(plan,input,full,assignments),"local semantic reimagination");
   }};
  }
  if(reimagine){if(!scene){const bodyIndex=layers.findIndex(l=>/^(Koi body|Serpentine body silhouette)$/i.test(l.name));if(bodyIndex>=0){const bodyCanvas=await rasterCanvas(isolateArtworkAtoms(rendered,"components",[bodyIndex]),full.w,full.h);try{full.bodyMask={w:full.w,h:full.h,rgba:bodyCanvas.getContext("2d",{willReadFrequently:true}).getImageData(0,0,full.w,full.h).data};}finally{bodyCanvas.width=bodyCanvas.height=1;}}try{scene=localReimaginationPlan(plan,input,full);}catch(error){
    if(error?.code!=="CONTOUR_EVIDENCE_REQUIRED")throw error;
    // For unnamed structural inference, provisional contextual groups are
    // not approved identity. Revisit independent atoms while retaining every
    // established authored/locked group exactly. Nothing modifies artwork.
    if(localNamedContourCount(plan)<5){const independent=localGeometryProductionPlan({...input,proposals:[]});if(independent.parts.length<=32)plan=independent;}

    await readContours(localContourCandidates(plan));
    scene=localReimaginationPlan(plan,input,full);
   }origin="local semantic reimagination";}return reimaginationData(scene,origin);}

  const byID=new Map(layers.map((x,i)=>[x.id,{...x,i}])),priority=p=>p.members.reduce((a,id)=>{const b=byID.get(id)?.bounds;return a+(b?b[2]*b[3]:0);},0);
  async function renderExecution(refineIds=[]){
   // Preserve the original validated plan. A failed native group may be
   // subdivided by actual authored nested ownership, or by exact independent
   // atoms when no child ownership exists; this is a local execution change,
   // not another provider request, guessed object or source mutation.
   const wanted=new Set(refineIds),execution=[];
   for(const p of plan.parts){
    if(!wanted.has(p.id)||p.members.length<2){execution.push({...p,plannedOwner:p.id});continue;}
    const groups=new Map();
    for(const id of p.members){const nested=nestedByAtom.get(id),key=nested?.id||id;if(!groups.has(key))groups.set(key,{name:nested?.name||byID.get(id).name,members:[]});groups.get(key).members.push(id);}
    if(groups.size<2){execution.push({...p,plannedOwner:p.id});continue;}
    const items=[...groups.values()].sort((a,b)=>Number(b.members.some(id=>byID.get(id).role==="base"))-Number(a.members.some(id=>byID.get(id).role==="base"))||priority(b)-priority(a));
    items.forEach((g,i)=>execution.push({...p,id:i===0?p.id:p.id+"-ref-"+i,name:i===0?p.name:String(g.name||p.name+" subpart "+i).slice(0,100),members:g.members,parent:i===0?p.parent:p.id,depthScale:i===0?p.depthScale:Math.max(.25,p.depthScale*.75),plannedOwner:p.id}));
   }
   const root=execution.find(p=>p.parent===null),chosen=new Set([root.id,...execution.filter(p=>p!==root).sort((a,b)=>priority(b)-priority(a)).slice(0,23).map(p=>p.id)]),byPart=new Map(execution.map(p=>[p.id,p])),parts=[];
   const ordered=execution.filter(p=>chosen.has(p.id)).sort((a,b)=>Math.min(...a.members.map(id=>byID.get(id).i))-Math.min(...b.members.map(id=>byID.get(id).i)));
   for(const p of ordered){let parent=p.parent;while(parent&&!chosen.has(parent))parent=byPart.get(parent)?.parent??null;const isolated=isolateArtworkAtoms(rendered,"components",p.members.map(id=>byID.get(id).i)),c=await rasterCanvas(isolated,full.w,full.h);
    try{parts.push({id:p.id,label:p.name,parentId:parent,w:full.w,h:full.h,rgba:c.getContext("2d").getImageData(0,0,full.w,full.h).data,procedure:p.procedure,depthScale:p.depthScale,frontShare:p.frontShare,plannedOwner:p.plannedOwner});}finally{c.width=c.height=1;}}
   if(JSON.stringify(base)!==JSON.stringify(state))throw Error("Artwork changed during planned production.");
   return {parts,full,plan,origin,visibleLayers:layers.length,hiddenRegions,omittedGroups:execution.length-parts.length,mode:origin+" · named production groups",refine:renderExecution,refined:refineIds};
  }
  return renderExecution();

 }
 async function sampleArtwork(base,edge){
  const svg=materialize(base.svg,base.effects),vb=parseViewBox(svg.getAttribute("viewBox")),ratio=edge/Math.max(vb[2],vb[3]),w=Math.max(1,Math.round(vb[2]*ratio)),h=Math.max(1,Math.round(vb[3]*ratio));
  const canvas=await rasterCanvas(svg,w,h),ctx=canvas.getContext("2d",{willReadFrequently:true}),rgba=ctx.getImageData(0,0,w,h).data;canvas.width=1;canvas.height=1;return {rgba,vb,w,h};
 }
 const gridTransform=({vb,w,h})=>"translate("+vb[0]+" "+vb[1]+") scale("+(vb[2]/w)+" "+(vb[3]/h)+")";
 const groupLabel=(label,attrs={})=>node("g",{id:uid(),"data-vf-label":label,...attrs});
 const conceptualModes=new Set(["disintegration","glitch","voxel"]);
 function setPixelControls(preset=false){
  const type=$("pixel-mode").value,conceptual=conceptualModes.has(type);
  $("pixel-coverage").max=conceptual?"65":"85";
  $("pixel-hybrid-controls").hidden=type!=="hybrid"&&!conceptual;$("pixel-tile-controls").hidden=type!=="tiles";
  // Guards keep the previous shell functional during an incremental deployment.
  if($("pixel-concept-controls")){
   $("pixel-concept-controls").hidden=!conceptual;$("pixel-disintegration-controls").hidden=type!=="disintegration";$("pixel-glitch-controls").hidden=type!=="glitch";$("pixel-voxel-controls").hidden=type!=="voxel";
   $("pixel-full-scope-wrap").hidden=$("pixel-scope").value!=="selected";$("pixel-coverage").disabled=conceptual&&$("pixel-scope").value==="selected"&&$("pixel-full-scope").checked;$("pixel-scope-hint").textContent=$("pixel-scope").value==="selected"?"Choose a component or use the Layers multi-selection. Conversion and displaced geometry stay inside the selected sampled region. Explicitly protect any overlapping features.":"Choose the side to transform. The remaining source paths stay intact.";
  }
  if(preset){const choices={sprite:["32","12"],detailed:["64","24"],hybrid:["48","24"],tiles:["32","16"],disintegration:["48","24"],glitch:["64","24"],voxel:["32","16"]};[$("pixel-grid").value,$("pixel-colors").value]=choices[type];
   $("pixel-coverage").value=conceptual?type==="glitch"?45:27:50;
   if(conceptual&&$("pixel-protect"))$("pixel-protect").value=35;
  }
 }
 $("pixel-mode").onchange=()=>setPixelControls(true);if($("pixel-scope"))$("pixel-scope").onchange=()=>setPixelControls();$("pixel-full-scope").onchange=()=>setPixelControls();setPixelControls();
 function pixelSelectionIds(){return layerSet.size?[...layerSet]:selected?[selected]:[];}
 function syncPixelProtection(svg){
  if(!state)return;if(pixelProtectionProject!==state.id){pixelProtectionProject=state.id;pixelProtectedIds.clear();}
  const valid=new Map(regions(svg).filter(el=>!el.closest("[data-vf-owner]")).map(el=>[el.id,el]));
  for(const id of pixelProtectedIds)if(!valid.has(id))pixelProtectedIds.delete(id);
  const list=$("pixel-protected-list"),old=list.value;list.replaceChildren(new Option(pixelProtectedIds.size?"Choose a protected component…":"No protected components",""),...[...pixelProtectedIds].map(id=>new Option(label(valid.get(id)),id)));if(pixelProtectedIds.has(old))list.value=old;
  $("pixel-protect-remove").disabled=!list.value;$("pixel-protect-clear").disabled=!pixelProtectedIds.size;
  $("pixel-protection-status").textContent=pixelProtectedIds.size?pixelProtectedIds.size+" protected component(s) · "+$("pixel-protection-padding").value+" cell margin. Protection affects this project's local digital previews only.":"No explicit protection. Central protection still applies.";
 }
 $("pixel-protected-list").onchange=()=>{$("pixel-protect-remove").disabled=!$("pixel-protected-list").value;};
 $("pixel-protect-add").onclick=()=>{if(!state)return;const svg=parse(state.svg);syncPixelProtection(svg);const ids=pixelSelectionIds().filter(id=>{const el=lookup(svg,id);return el&&regions(svg).includes(el)&&!el.closest('[display="none"],[visibility="hidden"],[data-vf-owner]');});if(!ids.length)return status("Select a visible vector component to protect.");const next=new Set([...pixelProtectedIds,...ids]);if(next.size>12)return status("Protection is limited to 12 components per preview.");pixelProtectedIds=next;syncPixelProtection(svg);status("Selection added to digital keep-out regions.");};
 $("pixel-protect-remove").onclick=()=>{if(!state)return;pixelProtectedIds.delete($("pixel-protected-list").value);syncPixelProtection(parse(state.svg));};
 $("pixel-protect-clear").onclick=()=>{if(!state)return;pixelProtectedIds.clear();syncPixelProtection(parse(state.svg));};
 $("pixel-protection-padding").oninput=()=>{if(state)syncPixelProtection(parse(state.svg));};
 async function selectedPixelMask(base,ids,sample,protect=false){
  const svg=parse(base.svg),wanted=new Set(Array.isArray(ids)?ids:ids?[ids]:[]),all=regions(svg);
  if(!wanted.size||wanted.size>12||[...wanted].some(id=>!all.some(el=>el.id===id&&!el.closest('[display="none"],[visibility="hidden"],[data-vf-owner]'))))throw Error("Select up to 12 visible vector components for this mask.");
  for(const part of all)if(!wanted.has(part.id))part.setAttribute("display","none");
  for(const part of svg.querySelectorAll("image,[data-vf-owner]"))if(!part.closest("defs,clipPath,mask,pattern"))part.setAttribute("display","none");
  const canvas=await rasterCanvas(svg,sample.w,sample.h);
  try{const data=canvas.getContext("2d",{willReadFrequently:true}).getImageData(0,0,sample.w,sample.h).data,mask=Uint8Array.from({length:sample.w*sample.h},(_,i)=>data[4*i+3]>=(protect?1:96)?1:0);if(!mask.some(Boolean))throw Error("Selected component mask is empty at this resolution. Increase grid resolution.");return mask;}
  finally{canvas.width=1;canvas.height=1;}
 }
 $("material-whole-tab").onclick=()=>{$("whole-material-controls").hidden=false;$("region-material-controls").hidden=true;$("material-whole-tab").setAttribute("aria-pressed","true");$("material-region-tab").setAttribute("aria-pressed","false");};
 $("material-region-tab").onclick=()=>{$("whole-material-controls").hidden=true;$("region-material-controls").hidden=false;$("material-whole-tab").setAttribute("aria-pressed","false");$("material-region-tab").setAttribute("aria-pressed","true");};
 let currentStudioStyle="";
 function syncStudioStyle(preset=true){
  const style=$("studio-style").value,entry=finishPreset(style),component=style==="component";
  if(!component&&(!entry||!["material","pixel"].includes(entry.family)))return;
  const pixel=entry?.family==="pixel";
  if(localBusy&&currentStudioStyle){$("studio-style").value=currentStudioStyle;return status("Finish preview is running. Choose another style after it completes.");}
  if(currentStudioStyle!==style&&localCandidate)discardLocalFinish();
  const changed=currentStudioStyle!==style;currentStudioStyle=style;
  $("style-material").hidden=!!pixel;$("style-pixel").hidden=!pixel;
  if(pixel){$("pixel-mode").value=style;setPixelControls(preset&&changed);}
  else if(component){$("material-region-tab").click();}
  else{
   $("whole-material-type").value=style;$("material-whole-tab").click();
   if(preset&&changed){$("whole-border").value=entry.settings.border*100;$("whole-relief").value=entry.settings.strength*100;}
  }
  $("studio-style-description").textContent=component?"Assign an adjustable surface recipe, or apply form-directed stitches, edge binding, sticker borders and metal partitions to an individual component. Whole-art finishes remain separate.":entry.guidance;
 }
 if($("studio-style")){$("studio-style").onchange=()=>syncStudioStyle(true);syncStudioStyle(true);}

 async function buildPixelFinish(base,type,settings,edge,scope="directional",selection=null){
  const conceptual=conceptualModes.has(type),preserve=type==="hybrid"||conceptual;
   const sample=await sampleArtwork(base,edge);
   if(conceptual&&scope==="selected")settings.scopeMask=await selectedPixelMask(base,selection,sample);if(conceptual&&settings.protectedIds?.length)settings.protectionMask=await selectedPixelMask(base,settings.protectedIds,sample,true);
   const p=conceptual?conceptualPixelStudy(sample.rgba,sample.w,sample.h,settings):pixelStudy(sample.rgba,sample.w,sample.h,settings);
   const svg=parse(base.svg),originalEffects=preserve?base.effects:{};
   if(preserve){
    const original=groupLabel("Preserved original New School artwork"),clipId=uid(),clip=node("clipPath",{id:clipId,clipPathUnits:"userSpaceOnUse"});
    clip.append(node("path",{d:p.smoothClip,transform:gridTransform(sample),fill:"#fff"}));defs(svg).append(clip);
    for(const ch of [...svg.children])if(!["defs","title","desc"].includes(ch.localName))original.append(ch);
    original.setAttribute("clip-path","url(#"+clipId+")");svg.append(original);
   }else{for(const ch of [...svg.children])ch.remove();for(const a of [...svg.attributes])if(!["xmlns","viewBox","width","height"].includes(a.name))svg.removeAttribute(a.name);}
   const names={sprite:"Retro sprite",detailed:"Detailed pixels",hybrid:"Pixel transition",tiles:"Raised tiles",disintegration:"New School digital disintegration",glitch:"Signal malfunction",voxel:"Organic-to-voxel transformation"};
   const grid=groupLabel(conceptual?names[type]:type==="tiles"?"Raised pixel tiles":"Grid-aligned pixel color clusters",{transform:gridTransform(sample),...(type!=="voxel"?{"shape-rendering":"crispEdges"}:{})});
   if(conceptual){
    // This clip is in the grid group's local coordinates, not the original artwork's units.
    const clipId=uid(),clip=node("clipPath",{id:clipId,clipPathUnits:"userSpaceOnUse"});clip.append(node("path",{d:p.overlayClip,fill:"#fff"}));defs(svg).append(clip);grid.setAttribute("clip-path","url(#"+clipId+")");
   }
   for(const pth of p.paths)grid.append(node("path",{id:uid(),"data-vf-label":pth.label,d:pth.d,fill:pth.fill,stroke:"none",...(pth.opacity===undefined?{}:{opacity:pth.opacity})}));svg.append(grid);
   if(conceptual){
    const [x,y,w,h]=sample.vb,pad=(p.maxMove+2)*Math.max(w/sample.w,h/sample.h);
    svg.setAttribute("viewBox",[x-pad,y-pad,w+2*pad,h+2*pad].join(" "));
   }
   const next={...base,name:treatmentName(base,names[type]),svg:serial(parse(serial(svg))),effects:originalEffects};
   const stats=type==="disintegration"?" · "+p.fragments+" displaced blocks":type==="glitch"?" · "+p.bands+" signal bands":type==="voxel"?" · "+p.facets+" projected facets":"";

   return {next,message:p.width+" × "+p.height+" grid · "+p.cells+" converted cells · "+p.colors+" base colors"+stats+(p.protectedCells?" · "+p.protectedCells+" protected grid cells":"")+(next.svg.length>180000?" · local export only at this density":"")};
 }
 async function previewPixel(){
  if(localBusy)return;localBusy=true;$("pixel-preview").disabled=true;$("whole-preview").disabled=true;$("line-preview").disabled=true;localSourcePanel="pixel";
  localCandidate=null;localBase=null;syncLineExports();
  const base=structuredClone(state),key=JSON.stringify(state),type=$("pixel-mode").value,conceptual=conceptualModes.has(type),preserve=type==="hybrid"||conceptual,selection=pixelSelectionIds();
  const val=(id,fallback)=>$(id)?Number($(id).value):fallback;
  const settings={mode:type,colors:val("pixel-colors",24),direction:$("pixel-direction").value,coverage:val("pixel-coverage",27)/100,relief:val("pixel-relief",22)/100,intensity:val("pixel-intensity",50)/100,protect:val("pixel-protect",35)/100,seed:val("pixel-seed",17),cluster:val("pixel-cluster",2),travel:val("pixel-travel",5),bands:val("pixel-bands",4),shift:val("pixel-shift",4),chroma:val("pixel-chroma",50)/100,depth:val("pixel-depth",85)/100,angle:val("pixel-angle",38)};
  const scope=$("pixel-scope")?.value||"directional",edge=val("pixel-grid",48);syncPixelProtection(parse(base.svg));if(conceptual){settings.fullScope=scope==="selected"&&$("pixel-full-scope").checked;settings.protectedIds=[...pixelProtectedIds];settings.protectionPadding=val("pixel-protection-padding",1);}Object.assign(settings,pixelAssetSettings());
  try{
   finishStatus(conceptual?"Constructing localized editable digital geometry…":"Reconstructing the artwork on an editable pixel grid…");
   const {next,message}=await buildPixelFinish(base,type,settings,edge,scope,selection);showLocalFinish(next,key,"pixel",message);
  }catch(e){localCandidate=null;localBase=null;closeReview();finishStatus("Pixel preview unavailable: "+e.message);}finally{localBusy=false;$("pixel-preview").disabled=false;$("whole-preview").disabled=false;$("line-preview").disabled=false;}
 }
 $("pixel-preview").onclick=previewPixel;
 function silhouettePath(sample){
  const a=alphaStudy(sample.rgba,sample.w,sample.h),traced=traceRaster(a.mask,sample.w,sample.h,{colors:2,minArea:1,smoothing:true});
  const shape=parse(traced.svg);return {...a,d:regions(shape).map(el=>el.getAttribute("d")).join(" ")};
 }
 function addShape(group,label,d,attrs={}){
  const el=node("path",{id:uid(),"data-vf-label":label,d,"fill-rule":"evenodd","stroke-linejoin":"round","stroke-linecap":"round",...attrs});group.append(el);return el;
 }
 function buildOpticalFinish(base,type,strength,surface={}){
  if(hasBakedTreatment(base))throw Error("Use the uncoated master to avoid stacking whole-art material treatments.");
  const svg=parse(base.svg),vb=parseViewBox(svg.getAttribute("viewBox")),long=Math.max(vb[2],vb[3]),candidates=[];
  for(const el of regions(svg).slice(0,240)){
   if(!el.id||el.closest('[display="none"],[visibility="hidden"],[data-vf-owner]')||["line","polyline"].includes(el.localName))continue;
   const color=el.getAttribute("fill");if(!/^#[0-9a-f]{6}$/i.test(color||""))continue;
   const geo=sampledGeometry(el);if(!geo||geo.bounds.width*geo.bounds.height<long*long*.0008)continue;
   const analysis=materialRegion(geo.points,geo.bounds,color);if(!analysis||analysis.structuralBlack)continue;
   candidates.push({el,geo,analysis,color,area:geo.bounds.width*geo.bounds.height});
  }
  candidates.sort((a,b)=>b.area-a.area);let changed=0;
  const gradient=(axis,stops)=>{const id=uid(),[x1,y1,x2,y2]=axis,g=node("linearGradient",{id,x1,y1,x2,y2});for(const s of stops)g.append(node("stop",{offset:s.at,"stop-color":s.color,"stop-opacity":s.alpha}));defs(svg).append(g);return "url(#"+id+")";};
  for(const {el,geo,analysis,color} of candidates.slice(0,40)){
   const p=opticalProfile(type,{color,angle:surface?.angle,orientation:analysis.angle,environment:surface?.opticalEnvironment,roughness:surface?.opticalRoughness,tint:surface?.opticalTint,phase:surface?.opticalPhase,intensity:strength*(surface?.opticalIntensity??1)});
   const g=groupLabel("Optical material / "+type,{"data-vf-owner":el.id}),paint=cloneRegion(el),edge=cloneRegion(el),opacity=Number(el.getAttribute("opacity")??1),fillOpacity=Number(el.getAttribute("fill-opacity")??1);
   paint.setAttribute("fill",gradient(p.axis,p.stops));paint.setAttribute("stroke","none");g.append(paint);
   const width=Math.max(.15,Math.min(long*.009,Math.min(geo.bounds.width,geo.bounds.height)*.065))*p.edgeWidth;
   edge.setAttribute("fill","none");edge.setAttribute("stroke",gradient(p.axis,p.edge));edge.setAttribute("stroke-width",width);edge.setAttribute("stroke-opacity",Number.isFinite(fillOpacity)?fillOpacity:1);edge.removeAttribute("stroke-dasharray");edge.removeAttribute("stroke-dashoffset");
   const id=uid(),clip=node("clipPath",{id,clipPathUnits:"userSpaceOnUse"}),shape=cloneRegion(el);
   for(const k of ["transform","mask","clip-path","opacity","fill-opacity","stroke-opacity"])shape.removeAttribute(k);shape.setAttribute("fill","#fff");shape.setAttribute("stroke","none");if(shape.hasAttribute("fill-rule"))shape.setAttribute("clip-rule",shape.getAttribute("fill-rule"));clip.append(shape);defs(svg).append(clip);
   // Clip edge accents to the filled region in local coordinates, preserving the original outer stroke.
   const wrapped=node("g",{"clip-path":"url(#"+id+")"}),local=node("g",el.hasAttribute("transform")?{transform:el.getAttribute("transform")}:{});
   edge.removeAttribute("transform");edge.removeAttribute("clip-path");edge.removeAttribute("mask");wrapped.append(edge);local.append(wrapped);
   if(el.hasAttribute("clip-path")||el.hasAttribute("mask")){ /* Paint clone already retains original mask/clip; avoid edge spill. */ }
   else g.append(local);
   if(el.hasAttribute("stroke")&&el.getAttribute("stroke")!=="none"){const outline=cloneRegion(el);outline.setAttribute("fill","none");g.append(outline);}
   el.parentNode.insertBefore(g,el.nextSibling);changed++;
  }
  if(!changed)throw Error("No suitable colored vector regions. Use an uncoated artwork with explicit hex fills.");
  const name={chrome:"Polished chrome",glass:"Colored glass / resin",iridescent:"Iridescent film"}[type];
  return {next:{...base,name:treatmentName(base,name),svg:serial(parse(serial(svg))),effects:{...base.effects}},message:name+" · "+changed+" treated regions · editable optical layers; original contours retained"};
 }
 async function buildMaterialFinish(base,type,strength,borderPct,surface=null){
   if(isOptical(type))return buildOpticalFinish(base,type,strength,surface);
   if(hasBakedTreatment(base))throw Error("Use the uncoated master to avoid stacking whole-art material treatments.");
   // Build the silhouette from the base vector artwork, excluding previous material decorations.
   const sample=await sampleArtwork({...base,effects:{}},320),s=silhouettePath(sample),svg=parse(base.svg),vb=sample.vb;
   const originalRegions=regions(svg),long=Math.max(vb[2],vb[3]),cell=Math.max(vb[2]/sample.w,vb[3]/sample.h),border=borderPct*Math.max(sample.w,sample.h),profile=materialGeometry(type,surface?.angle??315,surface?.depth??1),pad=border*cell*Math.max(3.2,profile.depth+2.5,profile.shadows[0].distance+2);
   const transform=gridTransform(sample),behind=groupLabel("Material perimeter and directional shadow",{transform}),front=groupLabel("Material surface detail",{transform});
   const textile=type==="embroidered",metal=type==="enamel",rubber=type==="rubber",sticker=!textile&&!metal&&!rubber;
   const {fill,side}=profile,broad=type==="layered"?1.18:1;
   for(const sh of profile.shadows){
    addShape(behind,"Directional contact shadow",s.d,{transform:"translate("+(border*profile.dx*sh.distance)+" "+(border*profile.dy*sh.distance)+")",fill:"#29232c",stroke:"#29232c","stroke-width":border*sh.extra*broad,opacity:strength*sh.opacity});
   }
   const steps=type==="layered"?5:3;
   for(let i=steps;i>=1;i--)addShape(behind,"Material sidewall "+i,s.d,{transform:"translate("+(border*profile.dx*profile.depth*i/steps)+" "+(border*profile.dy*profile.depth*i/steps)+")",fill:side,stroke:side,"stroke-width":border*2*broad,opacity:1});
   addShape(behind,sticker?"Pale die-cut vinyl perimeter":"Bound material perimeter",s.d,{fill,stroke:fill,"stroke-width":border*2*broad});
   const outerLine=profile.rim;
   addShape(behind,"Perimeter edge relief",s.d,{fill:"none",stroke:outerLine,"stroke-width":border*1.85,opacity:strength*profile.edge});
   addShape(behind,"Perimeter surface",s.d,{fill,stroke:fill,"stroke-width":border*1.62});
   if(textile){
    // Stitch marks along the isolated perimeter, outside the original silhouette.
    const density=Math.max(.5,Math.min(2,Number(surface?.threadDensity)||1));
    addShape(behind,"Stitched binding underlay",s.d,{fill:"none",stroke:"#302b35","stroke-width":border*1.7,opacity:strength});
    const outline=addShape(behind,"Raised stitched binding",s.d,{fill:"none",stroke:"#655b69","stroke-width":border*1.55,"stroke-dasharray":(border*.30/density)+" "+(border*.24/density),opacity:strength*.85});
    addShape(behind,"Binding thread sheen",s.d,{fill:"none",stroke:"#a49aaa","stroke-width":border*1.34,"stroke-dasharray":(border*.10/density)+" "+(border*.44/density),opacity:strength*.48});
    outline.setAttribute("stroke-linecap","butt");
    addShape(behind,"Dark inner binding",s.d,{fill,stroke:fill,"stroke-width":border*.78});
   }
   if(type==="peel"){
    const {point:[x,y],sx,sy}=vinylCorner(s.mask,sample.w,sample.h,surface?.peelCorner),b=s.bounds,peelScale=Math.max(.5,Math.min(1.8,Number(surface?.peelScale)||1)),depth=Math.min(Math.max(border*3.6*peelScale,5),Math.max(5,Math.min(b.maxX-b.minX+1,b.maxY-b.minY+1)*.32)),clipId=uid();
    const clip=node("clipPath",{id:clipId,clipPathUnits:"userSpaceOnUse"});clip.append(node("path",{d:s.d,fill:"#fff","clip-rule":"evenodd"}));defs(svg).append(clip);
    const clipped=groupLabel("Vinyl silhouette clip",{"clip-path":"url(#"+clipId+")"});front.append(clipped);const local=groupLabel("Localized curled vinyl corner",{transform:"translate("+x+" "+y+") scale("+sx+" "+sy+") translate("+(-x)+" "+(-y)+")"});clipped.append(local);
    const a=[x-depth*1.2,y+depth*.12],z=[x+depth*.12,y-depth*1.2],tip=[x-depth*.56,y-depth*.48],gradId=uid();
    const grad=node("linearGradient",{id:gradId,x1:"0%",y1:"0%",x2:"100%",y2:"100%"});for(const [offset,color] of [["0%","#9d9693"],["43%","#eee8df"],["74%","#fffdf7"],["100%","#d3c9be"]])grad.append(node("stop",{offset,"stop-color":color}));defs(svg).append(grad);
    const q=p=>p.map(v=>Number(v.toFixed(3))).join(" ");
    addShape(local,"Lifted corner contact shadow","M"+q(a)+"Q"+q([tip[0]-depth*.2,tip[1]-depth*.15])+" "+q(z)+"L"+q([x+depth*.7,y+depth*.7])+"Z",{fill:"#30232e",opacity:strength*.48});
    addShape(local,"Curled vinyl underside","M"+q(a)+"Q"+q(tip)+" "+q(z)+"Q"+q([x-depth*.13,y-depth*.08])+" "+q([x+depth*.2,y+depth*.2])+"Q"+q([x-depth*.38,y+depth*.05])+" "+q(a)+"Z",{fill:"url(#"+gradId+")",stroke:"#c6bdb5","stroke-width":Math.max(.5,border*.09)});
    addShape(local,"Fold edge highlight","M"+q(a)+"Q"+q(tip)+" "+q(z),{fill:"none",stroke:"#fffdf4","stroke-width":Math.max(.7,border*.15),opacity:.8});
   }
   // Preserve all source shapes; finish geometry is independent. Region effects stay editable in project JSON.
   const effects={...base.effects};let changed=0;
   if(textile||metal||rubber){
    const candidates=[];
    for(const el of originalRegions.slice(0,180)){
     if(el.getAttribute("fill")==="none"||["line","polyline"].includes(el.localName)||el.getAttribute("display")==="none")continue;
     const geo=sampledGeometry(el);if(!geo)continue;const area=geo.bounds.width*geo.bounds.height;
     if(area<long*long*(metal?.0035:.0012))continue;
     const analysis=materialRegion(geo.points,geo.bounds,el.getAttribute("fill"));if(!analysis||analysis.structuralBlack)continue;
     if(surface?.editableCompartments&&(metal||rubber)&&(!fabricationEligible(el)||effects[el.id]))continue;
     candidates.push({el,geo,area,analysis});
    }
    candidates.sort((a,b)=>b.area-a.area);
    for(const {el,geo,analysis} of candidates.slice(0,textile?24:metal?32:26)){
     if(textile){const orientation=analysis.angle,chosen=surface?.textile==="auto"||!surface?.textile?analysis.stitch:surface.textile,variant=["satin","tatami","chenille","woven"].includes(chosen)?chosen:analysis.stitch;effects[el.id]=materialSettings({type:variant==="satin"?"satin":"tatami",textile:variant,angle:orientation,spacing:Math.max(.5,long*.007),length:Math.max(1,long*.014),strength:Math.min(1,strength*.98),width:border*cell*.18,density:surface?.threadDensity,curvature:surface?.threadCurvature,sheen:surface?.threadSheen,lightAngle:surface?.angle});changed++;}
     else if(surface?.editableCompartments){effects[el.id]=fabricationSettings({family:type,metalFinish:surface?.metalFinish,width:Math.min(12,Math.max(.5,border*cell*.25*(surface?.bevel??1)/Math.min(geo.bounds.width,geo.bounds.height)*100)),depth:Math.min(1,(surface?.depth??1)*.6),strength,lightAngle:surface?.angle});changed++;}
     else{
      const recipe=materialBevel(type,surface?.angle??315,surface?.bevel??1,surface?.metalFinish),[x1,y1,x2,y2]=recipe.axis,gradId=uid(),grad=node("linearGradient",{id:gradId,x1,y1,x2,y2});
      for(const [offset,color] of recipe.stops)grad.append(node("stop",{offset,"stop-color":color}));defs(svg).append(grad);
      const width=Math.max(.35,Math.min(Math.min(geo.bounds.width,geo.bounds.height)*.12,border*cell*.25*recipe.width)),rim=groupLabel(metal?"Recessed enamel compartment bevel":"Rounded matte rubber compartment bevel",{"data-vf-owner":el.id});
      const clipId=uid(),clip=node("clipPath",{id:clipId,clipPathUnits:"userSpaceOnUse"}),shape=cloneRegion(el);
      for(const k of ["transform","mask","clip-path","opacity","fill-opacity","stroke-opacity"])shape.removeAttribute(k);
      shape.setAttribute("fill","#fff");shape.setAttribute("stroke","none");if(shape.hasAttribute("fill-rule"))shape.setAttribute("clip-rule",shape.getAttribute("fill-rule"));clip.append(shape);defs(svg).append(clip);
      const inside=node("g",{"clip-path":"url(#"+clipId+")",...(el.hasAttribute("transform")?{transform:el.getAttribute("transform")}:{})}),inner=cloneRegion(el);inner.removeAttribute("transform");
      inside.append(coat(inner,"none","#17131c",width*2.5,strength*recipe.inner));rim.append(inside);
      rim.append(coat(cloneRegion(el),"none",recipe.edge,width*recipe.edgeWidth,strength*.95),coat(cloneRegion(el),"none","url(#"+gradId+")",width*.72,strength*recipe.shine));
      el.parentNode.insertBefore(rim,el.nextSibling);changed++;
     }
    }
   }
   const first=[...svg.children].find(ch=>!["defs","title","desc"].includes(ch.localName));svg.insertBefore(behind,first||null);
   if(surface?.normal){
    const tiles=surfaceLighting(surface),n=surface.normal.size;
    if(tiles.length){
     const pid=uid(),period=Math.max(2,Math.max(sample.w,sample.h)*.075),pat=node("pattern",{id:pid,patternUnits:"userSpaceOnUse",width:period,height:period,viewBox:"0 0 "+n+" "+n});
     for(const t of tiles)pat.append(node("path",{d:t.d,fill:t.fill,opacity:t.opacity}));
     defs(svg).append(pat);
     const reliefGroup=groupLabel("Sampled material lighting and vector relief",{transform});
     addShape(reliefGroup,"Directional surface sample",s.d,{fill:"url(#"+pid+")",stroke:"none"});
     svg.append(reliefGroup);
    }
   }
   if(front.childNodes.length)svg.append(front);
   svg.setAttribute("viewBox",[vb[0]-pad,vb[1]-pad,vb[2]+2*pad,vb[3]+2*pad].join(" "));
   const next={...base,name:treatmentName(base,{diecut:"Vinyl sticker",peel:"Peeled sticker",layered:"Layered sticker",embroidered:"Embroidery patch",enamel:"Enamel pin",rubber:"Rubber patch"}[type]),svg:serial(parse(serial(svg))),effects};

   return {next,message:"Whole-art perimeter"+(changed?" · "+changed+" treated regions":"")+" · independent vector geometry"+(surface?.normal?" · sampled multi-map lighting requested":"")};
 }
 async function previewWholeMaterial(){
  if(localBusy)return;localBusy=true;$("pixel-preview").disabled=true;$("whole-preview").disabled=true;localSourcePanel="material";
  const base=structuredClone(state),key=JSON.stringify(state),type=$("whole-material-type").value,strength=Number($("whole-relief").value)/100,borderPct=Number($("whole-border").value)/100;
  try{finishStatus("Constructing perimeter and material geometry…");const {next,message}=await buildMaterialFinish(base,type,strength,borderPct,materialAssetSettings());showLocalFinish(next,key,"material",message);}
  catch(e){finishStatus("Material preview unavailable: "+e.message);}finally{localBusy=false;$("pixel-preview").disabled=false;$("whole-preview").disabled=false;}
 }
 $("whole-preview").onclick=previewWholeMaterial;


 let lineUpload=null;
 $("line-source").onchange=()=>{$("line-upload-controls").hidden=$("line-source").value!=="upload";};
 bindFile("line-upload",async f=>{if(!["image/png","image/jpeg","image/webp"].includes(f.type)||f.size>20000000)throw Error("Choose PNG, JPEG or WebP under 20 MB.");lineUpload=f;$("line-file-name").textContent=f.name;$("line-source").value="upload";$("line-upload-controls").hidden=false;});
 function sampleLineImage(image,edge){
  if(!image.complete||!image.naturalWidth||!image.naturalHeight)throw Error("Image has not loaded. Choose a valid reference.");
  const ratio=edge/Math.max(image.naturalWidth,image.naturalHeight),w=Math.max(1,Math.round(image.naturalWidth*ratio)),h=Math.max(1,Math.round(image.naturalHeight*ratio)),canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  try{const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)throw Error("Image sampling unavailable.");ctx.drawImage(image,0,0,w,h);return {rgba:ctx.getImageData(0,0,w,h).data,w,h};}finally{canvas.width=1;canvas.height=1;}
 }
 async function lineInput(base,source,edge,file,reference){
  if(source==="artwork")return sampleArtwork(base,edge);
  if(source==="reference"){if(!reference)throw Error("Load a reference from Library → Project first.");return sampleLineImage($("reference"),edge);}
  if(!file)throw Error("Choose a local image first.");
  const url=URL.createObjectURL(file);
  try{const im=new Image();await new Promise((resolve,reject)=>{im.onload=resolve;im.onerror=()=>reject(Error("Uploaded image could not be decoded."));im.src=url;});return sampleLineImage(im,edge);}finally{URL.revokeObjectURL(url);}
 }


 function readWeightSettings(){return {profilePoints:$("line-style").value==="adaptive"?coreContour?.points||null:null,variance:Number($("line-weight-variance").value)/100,outerVariance:Number($("line-weight-outer").value)/100,structuralVariance:Number($("line-weight-struct").value)/100,detailVariance:Number($("line-weight-detail").value)/100,taperLength:Number($("line-weight-taper").value)/100,tipRatio:Number($("line-weight-tip").value)/100,shadowDirection:Number($("line-weight-direction").value),directional:Number($("line-weight-directional").value)/100};}
 const weightPresets={
  subtle:{strokeStyle:"adaptive",outer:.9,inner:.55,detailRatio:.65,variance:.25,outerVariance:1,structuralVariance:.8,detailVariance:.5,taperLength:.16,tipRatio:.55,directional:.6},
  expressive:{strokeStyle:"adaptive",outer:1.5,inner:.7,detailRatio:.38,variance:.65,outerVariance:1,structuralVariance:1,detailVariance:.65,taperLength:.25,tipRatio:.2,directional:.7},
  extreme:{strokeStyle:"adaptive",outer:2,inner:.8,detailRatio:.25,variance:.85,outerVariance:1,structuralVariance:1,detailVariance:.75,taperLength:.32,tipRatio:.12,directional:.8},
  uniform:{strokeStyle:"uniform",outer:.65,inner:.65,detailRatio:1,variance:0,outerVariance:0,structuralVariance:0,detailVariance:0,taperLength:0,tipRatio:1,directional:0}
 };
 function weightDirectionText(p){
  if(p==="preserve")return "Preserve existing contour widths, silhouettes and intentional black shapes; do not normalize or globally thicken existing lines.";
  const s=p==="studio"?readLineSettings():{...readLineSettings(),...weightPresets[p]};
  const ratio=s.outer/s.inner,detail=s.detailRatio,deg=s.shadowDirection;
  const adaptive=s.strokeStyle==="adaptive",uniform=s.strokeStyle==="uniform";
  return "Lineweight construction: nominal outer "+s.outer.toFixed(2)+"%, structural "+s.inner.toFixed(2)+"%, detail "+(s.inner*(uniform?1:detail)).toFixed(2)+"% of artwork long edge (relative visual targets, not absolute tattoo widths). Outer-to-structural ratio "+ratio.toFixed(2)+":1; detail-to-structural "+(uniform?1:detail).toFixed(2)+":1. "+(adaptive?"Continuous width modulation: up to "+Math.round(s.variance*100)+"% around each nominal tier; exterior/structural/detail variance multipliers "+[s.outerVariance,s.structuralVariance,s.detailVariance].map(x=>Math.round(x*100)+"%").join("/")+". Shadow-facing direction "+deg+" degrees in screen coordinates (+x right, +y down); thicken underside, contact and overlap boundaries, lighten exposed/light-facing edges. Directional emphasis "+Math.round(s.directional*100)+"%. Open strokes taper over approximately "+Math.round(s.taperLength*100)+"% of each end, to "+Math.round(s.tipRatio*100)+"% of local width. Closed contours swell and compress without a seam or pointed start/end. Construct continuous editable filled outline paths, preferably smooth cubic Beziers, with genuine width variation along individual contours. Do not fake variable weight with identical centerlines, repeated doubled outlines or arbitrary black borders.":uniform?"Use restrained uniform centerline widths within each tier; do not add artificial taper.":s.strokeStyle==="tapered"?"Taper open interior contours along their arc length; preserve coherent closed exterior contours. Use editable filled outlines for tapered strokes.":"Use distinct outer, structural and detail weights; keep individual contours clean. ")+" Structural black masses are independent silhouettes, not thick strokes. Preserve intentional negative space, facial details and focal hierarchy. Do not add outlines to every color boundary or erase deliberate lineless regions. In critique, assess contour hierarchy, continuous modulation, taper placement and readability; distinguish observed issues from suggestions. In revisions, preserve approved geometry and obey protected-region limits.";
 }
 function readLineSettings(){return {mode:$("line-mode").value,background:$("line-background").value,outer:Number($("line-outer").value),inner:Number($("line-inner").value),sensitivity:Number($("line-sensitivity").value),detail:Number($("line-detail").value),corners:$("line-corners").value,strokeStyle:$("line-style").value,blackMasses:$("line-black").checked,inkThreshold:Number($("line-threshold").value),backgroundTolerance:Number($("line-bg-tolerance").value),minIsland:Number($("line-island").value),edgeMode:$("line-edge-mode").value,inkMode:$("line-ink-mode").value,detailRatio:Number($("line-detail-ratio").value)/100,simplification:Number($("line-simplify").value)/100,denoise:$("line-denoise").checked,...readWeightSettings(),joinGap:Number($("line-join-gap").value),roles:[["line-role-outer","Outer contour"],["line-role-struct","Structural lines"],["line-role-detail","Detail lines"],["line-role-ink","Existing black ink"]].filter(([id])=>$(id).checked).map(([,name])=>name),color:$("line-color").value};}
 function buildLineworkFinish(base,sample,opts){
   const result=extractLinework(sample.rgba,sample.w,sample.h,opts),pad=Math.max(3,Math.max(sample.w,sample.h)*.035),vb=sample.vb||[-pad,-pad,sample.w+2*pad,sample.h+2*pad],svg=node("svg",{viewBox:vb.join(" ")}),transform=sample.vb?gridTransform(sample):null;
   const title=node("title");title.textContent="Transparent linework study";svg.append(title);
   // Group by semantic line role, outer contour last so it remains visually dominant.
   for(const name of ["Existing black ink","Detail lines","Structural lines","Outer contour"]){
    const entries=result.paths.filter(p=>p.group===name);if(!entries.length)continue;const g=groupLabel("Linework / "+name,transform?{transform}:{});
    for(let i=0;i<entries.length;i++){const p=entries[i];g.append(node("path",{id:uid(),"data-vf-label":name+" "+(i+1),d:p.d,fill:p.fill==="none"?"none":opts.color||"#000000",stroke:p.stroke==="none"?"none":opts.color||"#000000","stroke-width":p.width,"stroke-linecap":"round","stroke-linejoin":opts.corners==="angular"?"miter":"round","fill-rule":"evenodd"}));}
    svg.append(g);
   }
   const next={...base,name:treatmentName(base,"Linework"),svg:serial(parse(serial(svg))),effects:{}};

   return {next,message:result.paths.length+" editable paths · "+result.groups.length+" line groups · transparent background · "+budgetMessage(documentBudget(next))};
 }
 async function previewLinework(){
  if(localBusy)return;localBusy=true;$("line-preview").disabled=true;$("pixel-preview").disabled=true;$("whole-preview").disabled=true;
  localCandidate=null;localBase=null;localSourcePanel="linework";syncLineExports();
  const base=structuredClone(state),key=JSON.stringify(state),source=$("line-source").value,file=lineUpload,reference=refURL,edge=Number($("line-grid").value);
  const opts=readLineSettings();
  try{
   finishStatus("Extracting silhouette and selected visible boundaries locally…");
   if(opts.mode==="native"){if(source!=="artwork")throw Error("Native stroke isolation requires current SVG artwork.");const {next,message}=existingStrokeStudy(base,opts);showLocalFinish(next,key,"linework",message);return;}
   const sample=await lineInput(base,source,edge,file,reference);
   if(source==="reference"&&refURL!==reference||source==="upload"&&lineUpload!==file)throw Error("Image changed during extraction. Preview again.");
   if(JSON.stringify(readLineSettings())!==JSON.stringify(opts)||$("line-source").value!==source||Number($("line-grid").value)!==edge)throw Error("Settings changed during extraction. Preview again.");
   const {next,message}=buildLineworkFinish(base,sample,opts);
   showLocalFinish(next,key,"linework",message);
   // When tracing an uploaded reference, comparison uses the actual sampled source, not the unrelated editor canvas.
   if(source!=="artwork"){
    const srcCanvas=document.createElement("canvas");srcCanvas.width=sample.w;srcCanvas.height=sample.h;const ctx=srcCanvas.getContext("2d");const im=ctx.createImageData(sample.w,sample.h);im.data.set(sample.rgba);ctx.putImageData(im,0,0);srcCanvas.className="line-source-preview";$("review-before").replaceChildren(srcCanvas);
   }
  }catch(e){localCandidate=null;localBase=null;syncLineExports();closeReview();finishStatus("Linework unavailable: "+e.message);}finally{localBusy=false;$("line-preview").disabled=false;$("pixel-preview").disabled=false;$("whole-preview").disabled=false;}
 }
 $("line-preview").onclick=previewLinework;
 const linePresets={bold:{mode:"tattoo",outer:1.5,inner:.75,detail:9,sensitivity:42,style:"adaptive",ratio:38,join:2,black:true},fine:{mode:"full",outer:.45,inner:.25,detail:3,sensitivity:60,style:"uniform",ratio:70,join:1,black:false},structural:{mode:"structural",outer:1,inner:.55,detail:8,sensitivity:48,style:"adaptive",ratio:50,join:2,black:false},stencil:{mode:"tattoo",outer:.65,inner:.35,detail:9,sensitivity:45,style:"hierarchy",ratio:50,join:2,black:false},ink:{mode:"ink",outer:1,inner:.5,detail:4,sensitivity:45,style:"hierarchy",ratio:55,join:0,black:true}};
 $("line-preset-apply").onclick=()=>{const p=linePresets[$("line-preset").value];if(!p)return;for(const [id,value] of [["line-mode",p.mode],["line-outer",p.outer],["line-inner",p.inner],["line-detail",p.detail],["line-sensitivity",p.sensitivity],["line-style",p.style],["line-detail-ratio",p.ratio],["line-join-gap",p.join]])$(id).value=value;$("line-black").checked=p.black;const expressive=$("line-preset").value==="bold",structural=$("line-preset").value==="structural";const wp=expressive?weightPresets.expressive:structural?weightPresets.subtle:weightPresets.uniform;for(const [id,key] of [["line-weight-variance","variance"],["line-weight-outer","outerVariance"],["line-weight-struct","structuralVariance"],["line-weight-detail","detailVariance"],["line-weight-taper","taperLength"],["line-weight-tip","tipRatio"],["line-weight-directional","directional"]])$(id).value=wp[key]*100;updateWeightPreview();for(const id of ["line-role-outer","line-role-struct","line-role-detail","line-role-ink"])$(id).checked=true;invalidateLineStudy();$("line-status").textContent="Preset loaded. Review and preview before applying.";};
 function invalidateLineStudy(){if(localSourcePanel==="linework"&&localCandidate){localCandidate=null;localBase=null;syncLineExports();closeReview();$("line-status").textContent="Settings changed. Preview linework again.";}}
 for(const el of document.querySelectorAll('[data-panel="linework"] input,[data-panel="linework"] select'))if(!["line-preset","line-export-role-select"].includes(el.id))el.addEventListener("change",invalidateLineStudy);



 function updateWeightPreview(){
  const s=readLineSettings(),target=$("line-weight-preview");target.replaceChildren();
  const samples=Array.from({length:51},(_,i)=>{const t=i/50;return [12+276*t,18+4*Math.sin(t*Math.PI*2)];});
  const weight=[s.outer,s.inner,s.inner*(s.strokeStyle==="uniform"?1:s.detailRatio)],factors=[s.outerVariance,s.structuralVariance,s.detailVariance];
  for(let j=0;j<3;j++){
   const p=samples.map(([x,y])=>[x,y+31*j]),adaptive=s.strokeStyle==="adaptive",taper=s.strokeStyle==="tapered"&&j!==0;
   const w=Math.max(.2,weight[j]*5),profile=lineWeightProfile(p,w,{...s,variance:adaptive?s.variance*factors[j]:0,taperLength:adaptive||taper?s.taperLength:0},(p,n)=>({contrast:Math.sin((p[0]-12)/276*2*Math.PI-Math.PI/2),facing:-(n[0]*Math.cos(s.shadowDirection*Math.PI/180)+n[1]*Math.sin(s.shadowDirection*Math.PI/180))}));
   target.append(node("path",{d:variableOutline(profile),fill:"#141417","fill-rule":"evenodd"}));
  }
  $("line-weight-readout").textContent="Nominal outer / structural / detail: "+weight.map(v=>v.toFixed(2)+"%").join(" / ")+" of long edge. Example open profiles use the same algorithm on synthetic geometry; closed adaptive contours do not taper at a seam.";
 }

 for(const el of document.querySelectorAll('[data-panel="linework"] input,[data-panel="linework"] select'))el.addEventListener("input",updateWeightPreview);
 updateWeightPreview();
 function currentLineCandidate(){if(!localCandidate||localSourcePanel!=="linework"||JSON.stringify(state)!==localBase)throw Error("Preview the current linework again.");return structuredClone(localCandidate);}
 function lineExportName(candidate,ext){return (candidate.name.replace(/[^a-z0-9_-]+/gi,"-").replace(/^-+|-+$/g,"")||"linework")+"."+ext;}
 $("line-export-svg").onclick=()=>{try{const next=currentLineCandidate();download(new Blob([next.svg],{type:"image/svg+xml;charset=utf-8"}),lineExportName(next,"svg"));finishStatus("Transparent linework SVG exported; original unchanged.");}catch(e){finishStatus(e.message);}};
 $("line-export-png").onclick=async()=>{let canvas;try{const next=currentLineCandidate(),svg=parse(next.svg),[w,h]=exportSize(parseViewBox(svg.getAttribute("viewBox")),Number($("resolution").value));canvas=await rasterCanvas(svg,w,h);const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));if(!blob)throw Error("PNG allocation failed.");download(blob,lineExportName(next,"png"));finishStatus("Transparent PNG exported: "+w+" × "+h+" px; original unchanged.");}catch(e){finishStatus(e.message);}finally{if(canvas){canvas.width=1;canvas.height=1;}}};


 function isolatedLineRole(){const next=currentLineCandidate(),svg=parse(next.svg),role=$("line-export-role-select").value;let found=false;for(const g of svg.querySelectorAll("g[data-vf-label]")){const n=g.getAttribute("data-vf-label");if(n.startsWith("Linework / ")){if(n==="Linework / "+role)found=true;else g.remove();}}if(!found)throw Error("The candidate does not contain this role.");return {svg:serial(parse(serial(svg))),name:next.name+" "+role};}
 $("line-export-role").onclick=()=>{try{const next=isolatedLineRole();download(new Blob([next.svg],{type:"image/svg+xml;charset=utf-8"}),lineExportName(next,"svg"));finishStatus("Registered transparent role exported.");}catch(e){finishStatus(e.message);}};
 $("line-export-role-png").onclick=async()=>{let canvas;try{const next=isolatedLineRole(),svg=parse(next.svg),[w,h]=exportSize(parseViewBox(svg.getAttribute("viewBox")),Number($("resolution").value));canvas=await rasterCanvas(svg,w,h);const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));if(!blob)throw Error("PNG encoding failed.");download(blob,lineExportName(next,"png"));finishStatus("Registered transparent role PNG exported.");}catch(e){finishStatus(e.message);}finally{if(canvas){canvas.width=1;canvas.height=1;}}};
 function existingStrokeStudy(base,opts){
  const svg=parse(base.svg);let count=0;
  const inherited=(el,k,fallback)=>{for(let p=el;p;p=p.parentElement){if(p.hasAttribute(k))return p.getAttribute(k);}return fallback;};
  for(const el of regions(svg)){const stroke=inherited(el,"stroke","none"),width=inherited(el,"stroke-width","1");
   if(stroke==="none"||Number(width)===0||el.closest('[display="none"],[visibility="hidden"]')){el.setAttribute("display","none");continue;}
   el.setAttribute("fill","none");el.setAttribute("stroke",opts.color||"#000000");el.setAttribute("data-vf-label","Existing stroke / "+label(el));count++;
  }
  if(!count)throw Error("No visible SVG stroke geometry. Use a sampled extraction mode for filled artwork.");
  return {next:{...base,name:treatmentName(base,"Native stroke isolation"),svg:serial(parse(serial(svg))),effects:{}},message:count+" native stroke components · original transforms, masks and stroke widths retained"};
 }
 // A schema-valid SVG may still render completely transparent. Check only
 // new vector constructions, not revisions or imported/local artwork.
 async function assertVisibleVectorCandidate(candidate,task){
  if(!candidate||!["create","reconstruct"].includes(task))return;
  const svg=parse(candidate.svg),vb=parseViewBox(svg.getAttribute("viewBox")),[w,h]=exportSize(vb,384);
  let canvas;try{
   canvas=await rasterCanvas(svg,w,h);
   const rgba=canvas.getContext("2d",{willReadFrequently:true}).getImageData(0,0,w,h).data;
   for(let i=3;i<rgba.length;i+=4)if(rgba[i]>0)return;
   throw Error("AI returned an invisible design: the validated SVG renders fully transparent at preview resolution.");
  }finally{if(canvas)canvas.width=canvas.height=1;}
 }
 // The context describes actual source regions, not generated material overlays.
 function directorRegionContext(base,priority=""){
  const svg=parse(base.svg),host=node("svg",{width:1,height:1});host.style.cssText="position:fixed;left:-10000px;top:-10000px;visibility:hidden;pointer-events:none";
  host.append(svg);document.body.append(host);
  try{
   const all=regions(svg),ordered=[...all].sort((a,b)=>Number(b.id===priority)-Number(a.id===priority));
   const registry={registryVersion:1,complete:true,regions:[],materialEffects:{}};
   for(const el of ordered){
    const rec={id:el.id,label:label(el).slice(0,100),type:el.localName,fill:(el.getAttribute("fill")||"inherited").slice(0,100)};
    const parent=el.parentElement;if(parent?.localName==="g")rec.group={id:parent.id||"",label:(parent.getAttribute("data-vf-label")||"").slice(0,100)};
    try{const b=transformedBounds(el.getBBox(),artboardMatrix(svg,el));rec.bounds=[b.x,b.y,b.width,b.height].map(v=>Math.round(v*100)/100);}catch{}
    registry.regions.push(rec);if(base.effects[el.id])registry.materialEffects[el.id]=base.effects[el.id];
    if(JSON.stringify(registry).length>15980){registry.regions.pop();delete registry.materialEffects[el.id];registry.complete=false;break;}
   }
   return JSON.stringify(registry);
  }finally{host.remove();}
 }
 function replaceOutlinedText(svg,effects,operations,only){
  const replacements=operations.filter(o=>o.action==="replace_text");
  if(replacements.length!==1||operations.some(o=>!["replace_text","delete"].includes(o.action)))throw Error("Text replacement must be one isolated operation plus deletions of its old glyphs.");
  const op=replacements[0],ids=operations.map(o=>o.target);
  if(new Set(ids).size!==ids.length||ids.length>120||only&&(ids.length!==1||ids[0]!==only))throw Error("Text replacement exceeds its authorized target scope.");
  if(typeof op.text!=="string"||!op.text.trim()||op.text.length>100||!/^[\x20-\x7e]+$/.test(op.text)||op.colors.length!==1||!/^#[0-9a-f]{6}$/i.test(op.colors[0])||op.numbers.length)throw Error("Text replacement supports one line of 1–100 printable ASCII characters and a solid color.");
  const targets=ids.map(id=>lookup(svg,id)),anchor=lookup(svg,op.target),parent=anchor?.parentElement;
  if(!parent||targets.some(el=>!el||!regions(svg).includes(el)||el.parentElement!==parent||!["path","rect","circle","ellipse","polygon"].includes(el.localName)||el.hasAttribute("transform")||el.closest('[display="none"],[visibility="hidden"],[clip-path],[mask],[data-vf-owner]')||effects[el.id]||[...svg.querySelectorAll("[data-vf-owner]")].some(g=>g.getAttribute("data-vf-owner")===el.id)||el.hasAttribute("stroke")&&el.getAttribute("stroke")!=="none"))throw Error("Text outlines must be editable, untransformed, unmasked sibling shapes without strokes or active materials. Select or isolate the lettering first.");
  const firstFill=anchor.getAttribute("fill");if(targets.some(el=>el.getAttribute("fill")!==firstFill))throw Error("Text outline colors differ. Isolate the intended single-color lettering first.");
  for(let p=parent;p;p=p.parentElement){if(p.hasAttribute("stroke")&&p.getAttribute("stroke")!=="none")throw Error("Inherited strokes are not supported for outlined text replacement.");if(p===svg)break;}
  const siblings=[...parent.children],indices=targets.map(el=>siblings.indexOf(el)).sort((a,b)=>a-b);
  if(indices.at(-1)-indices[0]+1!==indices.length)throw Error("Text outlines are interleaved with other artwork. Group the lettering before replacing it.");
  const geometry=targets.map(el=>sampledGeometry(el)?.bounds);if(geometry.some(b=>!b))throw Error("Could not measure the original lettering.");
  const x=Math.min(...geometry.map(b=>b.x)),y=Math.min(...geometry.map(b=>b.y)),w=Math.max(...geometry.map(b=>b.x+b.width))-x,h=Math.max(...geometry.map(b=>b.y+b.height))-y;
  if(!(w>0&&h>0&&Number.isFinite(w+h)))throw Error("Text region has no usable bounds.");
  const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");if(!ctx)throw Error("Local text rendering unavailable.");
  const font="bold 100px sans-serif";ctx.font=font;const m=ctx.measureText(op.text),left=m.actualBoundingBoxLeft,right=m.actualBoundingBoxRight,ascent=m.actualBoundingBoxAscent,descent=m.actualBoundingBoxDescent,tw=left+right,th=ascent+descent;
  if(![left,right,ascent,descent,tw,th].every(Number.isFinite)||tw<=0||th<=0)throw Error("Could not measure replacement text.");
  const pad=2,scale=Math.min(508/tw,508/th);canvas.width=Math.ceil(tw*scale)+2*pad;canvas.height=Math.ceil(th*scale)+2*pad;
  try{
   ctx.font=font;ctx.fillStyle=op.colors[0];ctx.setTransform(scale,0,0,scale,pad+left*scale,pad+ascent*scale);ctx.fillText(op.text,0,0);
   const traced=traceRaster(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height,{extended:true,colors:2,minArea:1,smoothing:false}),d=regions(parse(traced.svg)).map(el=>el.getAttribute("d")).join(" ");
   if(!d||!isValidPathData(d))throw Error("Could not construct editable lettering outlines.");
   const fit=Math.min(w/tw,h/th),s=fit/scale,tx=x+(w-tw*fit)/2-pad*s,ty=y+(h-th*fit)/2-pad*s;
   const replacement=node("path",{id:anchor.id,"data-vf-label":"Replacement lettering (outlined sans-serif)",d,fill:op.colors[0],"fill-rule":"evenodd",stroke:"none",transform:"translate("+tx+" "+ty+") scale("+s+")"});
   // Insert at the first original glyph's stacking position; preserve unrelated DOM nodes.
   parent.insertBefore(replacement,siblings[indices[0]]);for(const el of targets){el.remove();delete effects[el.id];}
  }finally{canvas.width=canvas.height=1;}
 }
 function candidateFromProposal(proposal,base,task,only){
  if(!proposal||typeof proposal.summary!=="string"||!Array.isArray(proposal.operations)||proposal.operations.length>160)throw Error("Invalid AI proposal.");
  if(task==="critique"){if(proposal.svg||proposal.operations.length)throw Error("Unexpected critique changes.");return null;}
  if(task==="create"||task==="reconstruct"){if(task==="reconstruct"&&only)throw Error("Whole-art reconstruction cannot change protected regions.");if(typeof proposal.svg!=="string"||!proposal.svg||proposal.operations.length)throw Error("Invalid new-design proposal.");const svg=parse(proposal.svg,true,true);if(!regions(svg).length)throw Error("AI returned an empty design: no editable drawing shapes outside SVG definitions, masks, clips or patterns.");return {...base,svg:serial(svg),effects:{}};}
  if(proposal.svg)throw Error("A revision may not replace the entire SVG.");
  if(!proposal.operations.length)return null;
  const svg=parse(base.svg),effects=structuredClone(base.effects),initial=new Set(regions(svg).map(el=>el.id));
  // Validate targets against the immutable source before constructing a candidate.
  preflightCreativeTargets(proposal.operations,initial,only);
  if(proposal.operations.some(o=>o.action==="replace_text")){
   for(const o of proposal.operations)if(!Array.isArray(o.colors)||!Array.isArray(o.numbers)||typeof o.text!=="string"||typeof o.label!=="string"||o.action==="delete"&&(o.colors.length||o.numbers.length))throw Error("Invalid text replacement operation.");
   replaceOutlinedText(svg,effects,proposal.operations,only);return {...base,svg:serial(parse(serial(svg))),effects};
  }
  const hex=v=>typeof v==="string"&&/^(#[0-9a-f]{6}|none)$/i.test(v);
  for(const o of proposal.operations){
   if(!o||!Array.isArray(o.colors)||!o.colors.every(hex)||!Array.isArray(o.numbers)||!o.numbers.every(n=>Number.isFinite(n)&&Math.abs(n)<=100000)||typeof o.text!=="string"||typeof o.label!=="string")throw Error("Invalid AI operation.");
   if(only&&(o.target!==only||o.action==="add_path"))throw Error("Proposal attempts to change a protected region.");
   const n=o.numbers,k=o.colors,need=(a,b)=>k.length===a&&n.length===b;
   const pathOK=d=>typeof d==="string"&&d.length<=24000&&isValidPathData(d);
   if(o.action==="add_path"){
    if(o.target!==""||!need(2,1)||n[0]<0||n[0]>200||!pathOK(o.text))throw Error("Invalid new path.");
    svg.append(node("path",{id:uid(),d:normalizePathData(o.text),fill:k[0],stroke:k[1],"stroke-width":n[0],"data-vf-label":o.label.slice(0,100)}));continue;
   }
   const el=lookup(svg,o.target);if(!el||!initial.has(o.target)||!regions(svg).includes(el))throw Error("Proposal targets an unknown or noneditable region.");
   switch(o.action){
    case "fill":if(!need(1,0))throw Error("Invalid fill.");el.setAttribute("fill",k[0]);break;
    case "stroke":if(!need(1,1)||n[0]<0||n[0]>200)throw Error("Invalid stroke.");el.setAttribute("stroke",k[0]);el.setAttribute("stroke-width",n[0]);break;
    case "gradient":{if(!need(2,0)||k.includes("none"))throw Error("Invalid gradient.");const id=uid(),g=node("linearGradient",{id,x1:"0%",y1:"0%",x2:"90%",y2:"100%"});g.append(node("stop",{offset:"0%","stop-color":k[0]}),node("stop",{offset:"100%","stop-color":k[1]}));defs(svg).append(g);el.setAttribute("fill","url(#"+id+")");break;}
    case "ramp":{if(!need(1,2)||k.includes("none")||n[0]<-90||n[0]>90||n[1]<.2||n[1]>1.5)throw Error("Invalid perceptual ramp.");const id=uid(),g=node("linearGradient",{id,x1:"8%",y1:"0%",x2:"88%",y2:"100%"});colorRamp(k[0],n[0],n[1],vendor?.colorAdapter||null).forEach((color,i)=>g.append(node("stop",{offset:[0,.22,.46,.72,1][i],"stop-color":color})));defs(svg).append(g);el.setAttribute("fill","url(#"+id+")");break;}
    case "deform":{if(!need(0,1)||el.localName!=="path"||!["bulge","stretch","lean"].includes(o.text)||n[0]<-.65||n[0]>.65)throw Error("Invalid deformation.");const s=editablePath(el.getAttribute("d"));if(!s||s.length>5000)throw Error("Unsupported deformation path.");el.setAttribute("d",formatEditablePath(deformSegments(s,n[0],o.text)));break;}
    case "path":if(!need(0,0)||el.localName!=="path"||!pathOK(o.text))throw Error("Invalid replacement path.");el.setAttribute("d",normalizePathData(o.text));break;
    case "move":if(!need(0,2))throw Error("Invalid translation.");el.setAttribute("transform",moveTransform(el.getAttribute("transform"),n[0],n[1]));break;
    case "material":if(!need(0,5)||!["satin","tatami","binding","sticker","enamel"].includes(o.text)||n[0]<0||n[0]>180||n[1]<.5||n[1]>50||n[2]<1||n[2]>100||n[3]<0||n[3]>1||n[4]<.5||n[4]>100)throw Error("Invalid material settings.");effects[o.target]=materialSettings({type:o.text,angle:n[0],spacing:n[1],length:n[2],strength:n[3],width:n[4]});break;
    case "clear_material":if(!need(0,0))throw Error("Invalid clear operation.");delete effects[o.target];break;
    case "delete":if(!need(0,0))throw Error("Invalid deletion.");el.remove();delete effects[o.target];break;
    default:throw Error("Unsupported AI operation.");
   }
  }
  return {...base,svg:serial(parse(serial(svg))),effects};
 }
 function jpegPreview(img){
  const w=img.naturalWidth,h=img.naturalHeight;if(!w||!h)throw Error("Preview image not ready.");
  const scale=Math.min(1,960/Math.max(w,h)),canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
  const ctx=canvas.getContext("2d");if(!ctx)throw Error("Preview canvas unavailable.");
  ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const data=canvas.toDataURL("image/jpeg",.8);canvas.width=1;canvas.height=1;if(data.length>1100000)throw Error("Preview exceeds upload limit.");return data;
 }
 async function scenePreview(base){
  const svg=materialize(base.svg,base.effects),[w,h]=exportSize(parseViewBox(svg.getAttribute("viewBox")),960);
  svg.setAttribute("width",w);svg.setAttribute("height",h);
  const url=URL.createObjectURL(new Blob([serial(svg)],{type:"image/svg+xml;charset=utf-8"}));
  try{const img=new Image();await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("Canvas preview timed out.")),12000);img.onload=()=>{clearTimeout(timer);resolve();};img.onerror=()=>{clearTimeout(timer);reject(Error("Canvas preview could not render."));};img.src=url;});return jpegPreview(img);}finally{URL.revokeObjectURL(url);}
 }
 async function api(path,options={}){
  let res;try{res=await fetch(path,{credentials:"same-origin",redirect:"error",cache:"no-store",...options});}catch(e){throw Error(e.name==="AbortError"||e.name==="TimeoutError"?"Request timed out. Check your connection; a paid attempt may already have been counted.":"Network or session connection failed. Reopen the private studio and sign in if prompted.");}
  if(res.status===401||res.status===403)throw Error("Studio session or permission rejected ("+res.status+"). Reopen the private studio and sign in if prompted.");
  if(!String(res.headers.get("content-type")||"").includes("application/json"))throw Error("Private AI server is not configured on this address.");
  const data=await res.json();if(!res.ok)throw Error(data.error||(data.conflict?"Revision conflict: latest shared version is "+data.latest:data.full?"Shared library capacity reached.":"Server returned an error."));return data;
 }
 function aiSignal(ms){const c=new AbortController(),timer=setTimeout(()=>c.abort(),ms);return {signal:c.signal,dispose:()=>clearTimeout(timer)};}
 $("ai-status").onclick=async()=>{setBusy(true);const control=aiSignal(12000);try{const s=await api("/api/ai/status",{signal:control.signal});aiMessage(s.configured?"Worker configured · "+s.model+" · provider billing and rate limits not verified; no studio daily limit.":"AI service exists but the owner must configure the API key and authentication.");}catch(e){aiMessage("Connection unavailable: "+e.message);}finally{control.dispose();setBusy(false);}};
 $("ai-discard").onclick=()=>{clearAI();aiMessage("Proposal discarded; original unchanged.");};

 function syncAIFinish(){
  if(!$("ai-finish"))return;
  const p=finishPreset($("ai-finish").value)||FINISH_PRESETS.none,task=$("ai-mode").value,restricted=task==="edit"&&$("ai-selected").checked;
  const imageNative=task==="create"&&$("ai-engine").value==="image";
  const available=p.family!=="none"&&task!=="critique"&&!restricted&&!imageNative;
  $("ai-finish-renderer").disabled=!available;
  if(!available)$("ai-finish-renderer").value="ai";
  $("ai-finish-description").textContent=p.family==="none"?"No automatic treatment. Your creative brief directs the artwork.":p.guidance+(available?" Choose AI + local finish to construct the procedural treatment after the design.":imageNative?" Image-native finish is rendered by the image model.":" AI direction only for critique or selected-region revisions.");
 }
 if($("ai-finish")){
  for(const id of ["ai-finish","ai-mode","ai-selected"])$(id).addEventListener("change",()=>{if(id==="ai-finish"&&$("ai-finish").value!=="none")$("ai-finish-renderer").value="procedural";syncAIFinish();});
  $("ai-finish-renderer").onchange=syncAIFinish;syncAIFinish();
 }
 function readAIFinish(task,only){
  const request=validateFinish($("ai-finish")?.value||"none",$("ai-finish-renderer")?.value||"ai",task,!!only);
  const mode=$("ai-color-direction").value,lines=$("ai-line-direction").value;let palette=[],curve=[];
  if(mode==="palette"||mode==="locked")palette=paletteText($("palette-custom").value);
  if(mode==="curve")curve=currentRamp();
  if(mode==="harmony")palette=harmony($("ramp-base").value,$("palette-harmony").value);
  const intent=$("ai-design-intent").value,weightChoice=intent==="tattoo"?$("ai-weight-profile").value:"none";
  const lineSettings=lines!=="none"||request.finish==="linework"?readLineSettings():null;
  if(lineSettings&&weightPresets[weightChoice])Object.assign(lineSettings,weightPresets[weightChoice],{profilePoints:null});
  if(lineSettings&&lines!=="none"&&lines!=="studio")lineSettings.mode=lines;
  const notes=intent==="tattoo"?[creativeDirection($("ai-construction-profile").value,$("ai-exaggeration").value,$("ai-black-emphasis").value,$("ai-detail-density").value)]:["Follow the requested medium and visual reference. Preserve exact supplied wording and layout when requested; do not impose tattoo styling."];
  if(weightChoice!=="none")notes.push(weightDirectionText(weightChoice));if(coreContour&&weightChoice==="studio"&&$("line-style").value==="adaptive")notes.push("Open contour width profile "+coreContour.name+": "+JSON.stringify(coreContour.points)+". Interpolate along arc length; these multipliers replace the standard endpoint taper. Do not use on closed contours.");
  if(mode!=="none")notes.push("Color direction: "+mode+"; palette "+(palette.length?palette.join(", "):curve.join(", "))+". Preserve deliberate value hierarchy, substantial structural black and hue relationships; use specified colors as artistic constraints.");
  if(lines!=="none"||request.finish==="linework")notes.push("Linework direction: "+lines+". Use confident differentiated outer, structural and detail contours, transparent negative space, avoid doubling existing black. "+(lineSettings?"Studio settings: "+JSON.stringify(lineSettings):""));
  return {...request,designIntent:intent,weightChoice,colorMode:mode,colorPalette:palette,colorCurve:curve,lineSettings,lineEdge:Number($("line-grid").value),materialGeometry:{angle:Number($("asset-light-angle").value),depth:Number($("whole-depth").value)/100,bevel:Number($("material-bevel").value)/100,metalFinish:$("material-metal-finish").value,peelCorner:$("material-peel-corner").value,peelScale:Number($("material-peel-scale").value)/100,textile:$("textile-variant").value,threadDensity:Number($("textile-density").value)/100,threadCurvature:Number($("textile-curvature").value)/100,threadSheen:Number($("textile-sheen").value)/100,opticalEnvironment:$("optical-environment").value,opticalRoughness:Number($("optical-roughness").value)/100,opticalTint:Number($("optical-tint").value)/100,opticalIntensity:Number($("optical-intensity").value)/100,opticalPhase:Number($("optical-phase").value)},artDirection:notes.join("\n"),localColor:mode==="locked"&&task!=="critique"&&!only};
 }
 function hasBakedTreatment(base){
  const svg=parse(base.svg);
  return [...svg.querySelectorAll("g[data-vf-label]")].some(el=>/^(Material perimeter and directional shadow|Material surface detail|Optical material \/ |Grid-aligned pixel color clusters|Raised pixel tiles|New School digital disintegration|Signal malfunction|Organic-to-voxel transformation|Linework \/ )/.test(el.getAttribute("data-vf-label")||""));
 }
 async function renderAIFinish(master,request,assets=null){
  const p=finishPreset(request.finish);
  if(!master||!p)return {finished:null,note:""};
  let mapped=null;if(request.localColor){try{const svg=parse(master.svg);remapPaint(svg,request.colorPalette,true);mapped={...master,svg:serial(parse(serial(svg)))};}catch(e){return {finished:null,note:"Palette remap failed; original AI master retained. "+e.message};}}
  if(request.finishRenderer!=="procedural")return {finished:mapped,note:mapped?"Local value-preserving palette constraint applied; original AI master retained.":""};
  try{
   if(hasBakedTreatment(master))throw Error("This master already contains a baked treatment. Start from an uncoated design to avoid stacking finishes.");
   const s=p.settings;
   const clean={...(mapped||master),effects:{}};
   let result;
   if(p.family==="material")result=await buildMaterialFinish(clean,p.id,s.strength,s.border,assets?.material||request.materialGeometry);
   else if(p.family==="pixel")result=await buildPixelFinish(clean,p.id,{mode:p.id,colors:s.colors,direction:"right",coverage:.27,protect:.35,intensity:.50,seed:17,...s,...assets?.pixel},s.edge);
   else if(p.family==="linework")result=request.lineSettings?.mode==="native"?existingStrokeStudy(clean,request.lineSettings):buildLineworkFinish(clean,await sampleArtwork(clean,request.lineEdge||s.edge),{mode:"tattoo",background:"alpha",detail:6,sensitivity:50,outer:1.1,inner:.55,corners:"smooth",strokeStyle:"hierarchy",...request.lineSettings,background:"alpha"});
   else return {finished:null,note:""};
   // Validate both materialized render and ordinary editable source before accepting it.
   parse(serial(materialize(result.next.svg,result.next.effects)),true);
   return {finished:result.next,note:p.label+" · Local finish constructed. "+result.message};
  }catch(e){return {finished:null,note:"Local finish could not be constructed: "+e.message+" The uncoated AI master remains available. No additional paid request was made."};}
 }
 function showAICandidateView(preferFinished=true){
  aiCandidate=preferFinished&&aiFinished?aiFinished:aiMaster;
  if(!aiCandidate)return;
  if($("ai-finish-review")){$("ai-finish-review").hidden=!aiFinishNote;$("ai-finish-note").textContent=aiFinishNote;$("ai-finish-view").value=aiCandidate===aiFinished?"finished":"master";$("ai-finish-view").querySelector('[value="finished"]').disabled=!aiFinished;}
  const preview=reviewClone(aiCandidate,"ai-inline-");$("ai-preview").replaceChildren(preview);$("ai-preview").hidden=false;
  $("ai-apply").disabled=false;$("ai-refine").disabled=hasEmbeddedRaster(aiMaster?.svg);$("review-open").hidden=false;
  if(activeWorkspace==="ai"){openReview();if(mobileMedia.matches){document.body.classList.add("mobile-controls-closed");mobileChrome(activeWorkspace,activeTabs[activeWorkspace]);resizeCanvas();}}
 }
 if($("ai-master-export"))$("ai-master-export").onclick=()=>{
  if(!aiMaster||JSON.stringify(state)!==aiBase)return aiMessage("Proposal is stale. Request a fresh revision.");
  const master={...structuredClone(aiMaster),id:uid(),name:treatmentName(aiMaster,"Uncoated master")};
  download(new Blob([JSON.stringify(master,null,2)],{type:"application/json"}),lineExportName(master,"json"));
  aiMessage("Uncoated master project exported. The finished candidate remains available.");
 };
 if($("ai-finish-view"))$("ai-finish-view").onchange=()=>{
  if(!aiMaster||JSON.stringify(state)!==aiBase)return aiMessage("Proposal is stale. Request a fresh revision.");
  showAICandidateView($("ai-finish-view").value==="finished");
 };

 // The original workflow stays default. Advanced planning is opt-in, text-only and never auto-submits.
 function syncAuditExports(){
  const active=reviewKind==="ai"&&!!aiCandidate&&JSON.stringify(state)===aiBase;
  const imageRevision=active&&!!aiRawImage&&aiAudit?.engine==="image"&&directorGalleryIndex>=0&&directorGallery[directorGalleryIndex]?.base===aiBase;
  $("review-image-refine").hidden=!imageRevision;
  $("image-revision-panel").hidden=!imageRevision;
  $("review-image-refine").disabled=directorBusy||directorGallery.length>=3;
  $("image-revision-submit").disabled=directorBusy||directorGallery.length>=3;
  for(const id of ["image-revision-direction","image-revision-quality","image-revision-consent","image-revision-scope","image-revision-x","image-revision-y","image-revision-w","image-revision-h","image-revision-feather"])$(id).disabled=directorBusy;
  $("image-revision-limit").textContent=directorGallery.length>=3?"Gallery is full. Export the candidates before applying or discarding.":"One paid request adds a new candidate. The original candidate remains in the gallery.";
  $("review-export-original").hidden=!active||!aiRawImage;$("review-export-protected").hidden=!active||!aiProviderImage;
  $("review-export-audit").hidden=!active||!aiAudit;
  $("review-export-vector").hidden=!active||hasEmbeddedRaster(aiCandidate?.svg);
  for(const id of ["review-export-original","review-export-protected","review-export-audit","review-export-vector"])$(id).disabled=directorBusy;
 }
 function auditFilename(ext){return "inklith-candidate-"+(directorGalleryIndex>=0?directorGalleryIndex+1:1)+"-"+Date.now()+"."+ext;}
 function requireAuditCandidate(){if(directorBusy||reviewKind!=="ai"||!aiCandidate||JSON.stringify(state)!==aiBase)throw Error("Candidate is unavailable or stale.");}
 $("review-export-original").onclick=()=>{try{requireAuditCandidate();if(!aiRawImage)throw Error("Original provider image unavailable.");download(aiProviderImage||aiRawImage,auditFilename("png"));}catch(e){status(e.message);}};
 $("review-export-protected").onclick=()=>{try{requireAuditCandidate();if(!aiProviderImage)throw Error("No protected composite available.");download(aiRawImage,auditFilename("protected.png"));}catch(e){status(e.message);}};
 $("review-export-vector").onclick=()=>{try{requireAuditCandidate();if(hasEmbeddedRaster(aiCandidate.svg))throw Error("Candidate is raster artwork.");download(new Blob([serial(materialize(aiCandidate.svg,aiCandidate.effects))],{type:"image/svg+xml;charset=utf-8"}),auditFilename("svg"));}catch(e){status(e.message);}};
 $("review-export-audit").onclick=()=>{try{requireAuditCandidate();if(!aiAudit)throw Error("Generation record unavailable.");const report={format:"inklith-artistic-audit",version:1,record:aiAudit,review:{candidate:directorGalleryIndex>=0?directorGalleryIndex+1:1,displayed:aiCandidate===aiFinished?"finished":"master",summary:$("ai-summary").textContent,criteria:["silhouette","perspective","contour hierarchy","black occlusion","dimensional color planes","material specificity","preservation","editability"],ratings:null,notes:""}};download(new Blob([JSON.stringify(report,null,2)],{type:"application/json"}),auditFilename("json"));}catch(e){status(e.message);}};


 function resetRevisionRegion(){revisionRegionImage=null;revisionRegionSource=null;revisionRegionPoint=null;$("image-revision-scope").value="whole";$("image-revision-region").hidden=true;const c=$("image-revision-region-canvas");c.width=c.height=1;}
 function readRevisionRegion(){return ["x","y","w","h"].map(k=>{const v=$("image-revision-"+k).value;if(v==="")throw Error("Enter all four region coordinates.");return Number(v);});}
 function paintRevisionRegion(){
  if(!revisionRegionImage)return;
  const c=$("image-revision-region-canvas"),im=revisionRegionImage,ctx=c.getContext("2d");ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);
  try{const q=revisionRect(readRevisionRegion(),im.naturalWidth,im.naturalHeight),x=q.left*c.width/im.naturalWidth,y=q.top*c.height/im.naturalHeight,w=(q.right-q.left)*c.width/im.naturalWidth,h=(q.bottom-q.top)*c.height/im.naturalHeight;ctx.fillStyle="rgba(0,0,0,.36)";ctx.fillRect(0,0,c.width,y);ctx.fillRect(0,y+h,c.width,c.height-y-h);ctx.fillRect(0,y,x,h);ctx.fillRect(x+w,y,c.width-x-w,h);ctx.strokeStyle="#48d9c3";ctx.lineWidth=2;ctx.strokeRect(x,y,w,h);$("image-revision-region-status").textContent="Editable region: "+(q.right-q.left)+" × "+(q.bottom-q.top)+" source pixels. Darkened exterior is protected.";}catch(e){$("image-revision-region-status").textContent=e.message;}
  if(revisionRegionPoint){ctx.fillStyle="#48d9c3";ctx.beginPath();ctx.arc(revisionRegionPoint[0]*c.width/100,revisionRegionPoint[1]*c.height/100,4,0,2*Math.PI);ctx.fill();}
 }
 $("image-revision-scope").onchange=async()=>{
  const regional=$("image-revision-scope").value==="region";$("image-revision-region").hidden=!regional;revisionRegionPoint=null;if(!regional)return;
  const raw=aiRawImage;if(!raw)return;let url;
  try{url=URL.createObjectURL(raw);const im=await imageFromURL(url);if(aiRawImage!==raw||$("image-revision-scope").value!=="region")return;revisionRegionImage=im;revisionRegionSource=raw;const c=$("image-revision-region-canvas"),ratio=320/Math.max(im.naturalWidth,im.naturalHeight);c.width=Math.max(1,Math.round(im.naturalWidth*ratio));c.height=Math.max(1,Math.round(im.naturalHeight*ratio));paintRevisionRegion();}catch(e){$("image-revision-region-status").textContent=e.message;}finally{if(url)URL.revokeObjectURL(url);}
 };
 for(const k of ["x","y","w","h","feather"])$("image-revision-"+k).oninput=()=>{revisionRegionPoint=null;paintRevisionRegion();};
 $("image-revision-region-canvas").onclick=e=>{
  if(directorBusy||!revisionRegionImage||revisionRegionSource!==aiRawImage)return;
  const b=e.currentTarget.getBoundingClientRect(),p=[Math.max(0,Math.min(100,100*(e.clientX-b.left)/b.width)),Math.max(0,Math.min(100,100*(e.clientY-b.top)/b.height))].map(x=>Math.round(x*10)/10);
  if(!revisionRegionPoint){revisionRegionPoint=p;paintRevisionRegion();return;}
  const q=revisionRegionPoint;revisionRegionPoint=null;const coords=[Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.abs(p[0]-q[0]),Math.abs(p[1]-q[1])];["x","y","w","h"].forEach((k,i)=>{$("image-revision-"+k).value=Number(coords[i].toFixed(1));});paintRevisionRegion();
 };
 async function protectedImageRevision(parentImage,data,region,feather){
  const w=parentImage.naturalWidth,h=parentImage.naturalHeight;
  if(data.width!==w||data.height!==h)throw Error("Provider changed image dimensions; protected merge refused.");
  const proposed=await imageFromURL(data.image);
  if(proposed.naturalWidth!==w||proposed.naturalHeight!==h)throw Error("Provider image dimensions mismatch.");
  const canvas=rasterCanvasNew(w,h),ctx=canvas.getContext("2d",{willReadFrequently:true});
  try{ctx.drawImage(parentImage,0,0);const before=ctx.getImageData(0,0,w,h);ctx.clearRect(0,0,w,h);ctx.drawImage(proposed,0,0);const after=ctx.getImageData(0,0,w,h),merged=compositeRevision(before.data,after.data,w,h,region,feather);if(!merged.changedPixels)throw Error("No changed pixels within the selected region.");
   ctx.putImageData(new ImageData(merged.rgba,w,h),0,0);
   const image=canvas.toDataURL("image/png"),decoded=await imageFromURL(image);ctx.clearRect(0,0,w,h);ctx.drawImage(decoded,0,0);const check=verifyProtectedPixels(before.data,ctx.getImageData(0,0,w,h).data,w,h,region);
   if(check.changedPixels)throw Error("Protected pixels changed after PNG encoding; candidate rejected.");
   return {data:{...data,image},audit:{region:[...region],pixelBounds:merged.box,feather,protectedPixels:check.protectedPixels,protectedPixelsChanged:0,regionChangedPixels:merged.changedPixels}};
  }finally{canvas.width=canvas.height=1;}
 }

 // Refine an unaccepted image candidate without changing the original project or overwriting its parent.
 $("review-image-refine").onclick=()=>{
  if(directorBusy||!aiRawImage||directorGallery.length>=3)return;
  setPanel("ai");
  if(isPhone())setPhoneSheet("controls");
  else if(mobileMedia.matches){document.body.classList.remove("mobile-controls-closed");mobileChrome(activeWorkspace,activeTabs[activeWorkspace]);resizeCanvas();}
  $("image-revision-consent").checked=false;
  $("image-revision-quality").value=aiAudit?.quality==="high"?"high":"medium";
  $("image-revision-direction").scrollIntoView({block:"center"});
  $("image-revision-direction").focus({preventScroll:true});
 };
 $("image-revision-submit").onclick=async()=>{
  if(directorBusy)return;
  const message=s=>{$("image-revision-status").textContent=s;aiMessage(s);};
  const sourceIndex=directorGalleryIndex,entry=directorGallery[sourceIndex],key=aiBase,raw=aiRawImage,record=aiAudit;
  if(!entry||entry.base!==key||entry.rawImage!==raw||!raw||record?.engine!=="image"||JSON.stringify(state)!==key)return message("Candidate is unavailable or stale. No paid request sent.");
  if(directorGallery.length>=3)return message("Gallery is full. No paid request sent.");
  const direction=$("image-revision-direction").value.trim(),quality=$("image-revision-quality").value;
  if(!direction||direction.length>4000)return message("Enter a specific revision direction (up to 4,000 characters). No paid request sent.");
  if(!$("image-revision-consent").checked)return message("Approve sending the selected candidate preview first. No paid request sent.");
  let region=null,feather=0;
  try{if($("image-revision-scope").value==="region"){if(revisionRegionSource!==raw||!revisionRegionImage)throw Error("Load the editable region preview first.");region=readRevisionRegion();const box=revisionRect(region,revisionRegionImage.naturalWidth,revisionRegionImage.naturalHeight);feather=Number($("image-revision-feather").value);if(!Number.isInteger(feather)||feather<0||feather>64||feather>Math.floor(Math.min(box.right-box.left,box.bottom-box.top)/2))throw Error("Invalid inward feather.");if(region[2]*region[3]>=10000)throw Error("Use whole-candidate scope for the entire image.");}}catch(e){return message(e.message+" No paid request sent.");}
  const prompt="Refine the supplied unaccepted candidate. Preserve its subject, pose, silhouette, perspective, composition and unrelated details except where the requested change requires otherwise. Do not add unrelated objects. Prioritize the requested localized artistic change. Exact protected-pixel preservation is not guaranteed by the provider."+(region?"\nEditable rectangle, percentages from top left: x="+region[0]+", y="+region[1]+", width="+region[2]+", height="+region[3]+". Keep the image registered to the input; change only this rectangle. Its exterior will be restored locally.":"")+"\nArtist revision:\n"+direction;
  let control=null,url=null,sent=false;
  setBusy(true);
  try{
   url=URL.createObjectURL(raw);
   const im=await imageFromURL(url),image=jpegPreview(im);
   if(JSON.stringify(state)!==key||directorGalleryIndex!==sourceIndex||aiRawImage!==raw||!$("image-revision-consent").checked)throw Error("Candidate or consent changed before submission.");
   const requestedAt=performance.now();control=aiSignal(175000);sent=true;message("Refining selected candidate · one paid request submitted.");
   const data=await api("/api/ai/image",{method:"POST",signal:control.signal,headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt,finish:"none",designIntent:record.designIntent||"tattoo",aspect:record.aspect,background:record.background,quality,inputs:[{role:"canvas",image}]})});
   const originalProvider=providerPNG(data.image),protectedResult=region?await protectedImageRevision(im,data,region,feather):null,output=protectedResult?.data||data;
   const imported=await imageNativeCandidate(output,entry.master);
   if(JSON.stringify(state)!==key||directorGalleryIndex!==sourceIndex||aiRawImage!==raw)throw Error("Candidate or original artwork changed during generation.");
   const nextRaw=protectedResult?providerPNG(output.image):originalProvider;
   const nextRecord={engine:"image",designIntent:record.designIntent||"tattoo",mode:"candidate-refinement",parentCandidate:sourceIndex+1,parentModel:record.model||null,...(protectedResult?{localProtection:protectedResult.audit}:{}),model:data.model||null,quality,aspect:record.aspect,background:record.background,inputs:["canvas"],brief:prompt,plan:record.plan||"",providerDimensions:[data.width,data.height],storedDimensions:imported.dimensions,elapsedMs:Math.round(performance.now()-requestedAt),successfulRequests:1};
   // Snapshot the new candidate separately; the original candidate's PNG and audit remain untouched.
   aiRawImage=nextRaw;aiProviderImage=protectedResult?originalProvider:null;aiAudit=nextRecord;aiMaster=imported.master;aiFinished=null;aiFinishNote="";aiFinishRequest={finish:"none",finishRenderer:"ai",designIntent:nextRecord.designIntent};aiLocalAssets=null;aiScope=null;aiOriginalPrompt=direction;aiPortfolio=false;aiConstructionStages=[];
   $("ai-summary").textContent="Image revision of candidate "+(sourceIndex+1)+" · "+imported.dimensions+" stored pixels. Original candidate retained."+(protectedResult?" Protected composite: "+protectedResult.audit.protectedPixels+" exterior pixels verified unchanged in decoded full-resolution PNG.":"");
   $("ai-usage").textContent=(data.model||"Image model")+" · "+quality+" quality · one additional image request.";
   directorGallery.push(captureDirectorCandidate());directorGalleryIndex=directorGallery.length-1;
   $("image-revision-consent").checked=false;$("image-revision-direction").value="";resetRevisionRegion();
   showAICandidateView(true);syncCandidateGallery();
   message("Refined candidate ready. Compare with its parent in the gallery. Original artwork unchanged.");
  }catch(e){message("Image refinement failed: "+e.message+(sent?"":" No paid request sent.")+" Previous candidate retained if still current.");}
  finally{if(url)URL.revokeObjectURL(url);control?.dispose();$("image-revision-consent").checked=false;setBusy(false);}
 };
 function providerPNG(uri){const raw=atob(uri.slice("data:image/png;base64,".length)),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);return new Blob([bytes],{type:"image/png"});}
 function syncCandidateGallery(){
  syncAuditExports();const bar=$("review-gallery");if(!bar)return;
  bar.hidden=reviewKind!=="ai"||!directorGallery.length;
  const list=$("review-gallery-list");list.replaceChildren(...directorGallery.map((entry,i)=>new Option("Candidate "+(i+1)+(hasEmbeddedRaster(entry.master?.svg)?" · image":" · vector"),String(i))));
  if(directorGalleryIndex>=0)list.value=String(directorGalleryIndex);
  list.disabled=directorBusy;$("review-gallery-add").disabled=directorBusy||directorGallery.length>=3;
  $("review-gallery-count").textContent=directorGallery.length+" / 3 alternatives · each generation uses 1 paid request";
 }
 function captureDirectorCandidate(){
  return {rawImage:aiRawImage,providerImage:aiProviderImage,audit:aiAudit,master:aiMaster,finished:aiFinished,note:aiFinishNote,request:aiFinishRequest,assets:aiLocalAssets,base:aiBase,scope:aiScope,prompt:aiOriginalPrompt,portfolio:aiPortfolio,construction:[...aiConstructionStages],summary:$("ai-summary").textContent,usage:$("ai-usage").textContent,plan:$("ai-plan-text").value.trim()};
 }
 function restoreDirectorCandidate(index){
  const item=directorGallery[index];if(!item||JSON.stringify(state)!==item.base){clearAI();return aiMessage("Candidate gallery is stale; the original artwork changed.");}
  $("image-revision-consent").checked=false;resetRevisionRegion();directorGalleryIndex=index;aiRawImage=item.rawImage||null;aiProviderImage=item.providerImage||null;aiAudit=item.audit||null;aiMaster=item.master;aiFinished=item.finished;aiFinishNote=item.note;aiFinishRequest=item.request;aiLocalAssets=item.assets;aiBase=item.base;aiScope=item.scope;aiOriginalPrompt=item.prompt;aiPortfolio=item.portfolio;aiConstructionStages=[...(item.construction||[])];syncConstructionReview();
  $("ai-summary").textContent=item.summary;$("ai-usage").textContent=item.usage;$("ai-result").hidden=false;
  showAICandidateView(true);syncCandidateGallery();
  aiMessage("Candidate "+(index+1)+" selected. Original artwork unchanged.");
 }
 $("review-gallery-list").onchange=()=>{if(!directorBusy)restoreDirectorCandidate(Number($("review-gallery-list").value));};
 $("review-gallery-add").onclick=()=>{
  if(directorBusy||directorGallery.length>=3)return;
  closeReview();setPanel("ai");$("ai-workflow").value="advanced";$("ai-mode").value="create";$("ai-mode").dispatchEvent(new Event("change"));
  if(mobileMedia.matches){document.body.classList.remove("mobile-controls-closed");mobileChrome(activeWorkspace,activeTabs[activeWorkspace]);resizeCanvas();}
  $("ai-plan-text").focus();aiMessage("Edit and approve a different composition plan, then Generate proposal. One paid request; existing candidates stay available.");
 };
 function syncConstructionReview(){const panel=$("ai-construction-review");if(!panel)return;const active=!!aiMaster&&!hasEmbeddedRaster(aiMaster.svg)&&!aiScope;panel.hidden=!active;$("ai-construction-pass").value="";$("ai-construction-progress").textContent=aiConstructionStages.length?"Completed passes: "+aiConstructionStages.map(k=>CONSTRUCTION_STAGES[k]?.label||k).join(" · ")+". Review artwork quality independently.":"Optional targeted passes are available for this vector candidate.";$("ai-refine").textContent="Review & refine candidate (1 paid request)";}
 $("ai-construction-pass").onchange=()=>{if($("ai-construction-pass").value)$("ai-refine-mode").value="edit";$("ai-refine").textContent=$("ai-construction-pass").value?"Run selected pass (1 paid request)":"Review & refine candidate (1 paid request)";};
 $("ai-refine-mode").onchange=()=>{if($("ai-refine-mode").value==="reconstruct"){$("ai-construction-pass").value="";$("ai-refine").textContent="Rebuild candidate (1 paid request)";}else $("ai-refine").textContent=$("ai-construction-pass").value?"Run selected pass (1 paid request)":"Review & refine candidate (1 paid request)";};
 let approvedDirectorPlan=null;
 function directorPlanKey(){return JSON.stringify({designIntent:$("ai-design-intent").value,engine:$("ai-engine").value,prompt:$("ai-prompt").value.trim(),finish:$("ai-finish").value,profile:$("ai-construction-profile").value,exaggeration:$("ai-exaggeration").value,black:$("ai-black-emphasis").value,detail:$("ai-detail-density").value});}
 function syncDirectorWorkflow(){
  const advanced=$("ai-workflow").value==="advanced",create=$("ai-mode").value==="create";
  $("ai-plan-panel").hidden=!advanced||!create;$("ai-engine-controls").hidden=!create;$("ai-image-options").hidden=!create||$("ai-engine").value!=="image";$("ai-tattoo-controls").hidden=$("ai-design-intent").value!=="tattoo";const staged=advanced&&create&&$("ai-engine").value!=="image";$("ai-construction-start-wrap").hidden=!staged;$("ai-construction-start-hint").hidden=!staged;syncAIFinish();$("ai-workflow-hint").textContent=advanced?(create?"Plan and approve a composition before generating. Optional AI planning consumes one additional request; manual planning is free.":"Advanced planning is currently for Create. Revise, Rebuild and Critique use a single proposal request."):"Single-request generation, revision, reconstruction or critique. Create offers vector or raster output; for reference-heavy graphic layouts, image-native is a useful visual starting point, not editable typography.";
  $("ai-plan-approve").disabled=!$("ai-plan-text").value.trim()||$("ai-plan-text").value.trim().length>3000;
 }
 function invalidateDirectorPlan(){approvedDirectorPlan=null;$("ai-plan-status").textContent="Plan not approved. Review or edit the plan before approval.";syncDirectorWorkflow();}
 $("ai-workflow").onchange=syncDirectorWorkflow;$("ai-engine").onchange=invalidateDirectorPlan;$("ai-design-intent").onchange=invalidateDirectorPlan;$("ai-mode").addEventListener("change",syncDirectorWorkflow);
 for(const id of ["ai-prompt","ai-finish","ai-construction-profile","ai-exaggeration","ai-black-emphasis","ai-detail-density","ai-plan-text"])$(id).addEventListener("input",invalidateDirectorPlan);
 $("ai-plan-choice").onchange=()=>{const choice=generatedPlanChoices[Number($("ai-plan-choice").value)];if($("ai-plan-choice").value!==""&&choice){$("ai-plan-text").value=choice.text;invalidateDirectorPlan();$("ai-plan-status").textContent="Alternative selected. Review and approve this single approach.";}};
 $("ai-plan-approve").onclick=()=>{try{const brief=$("ai-prompt").value.trim(),plan=$("ai-plan-text").value.trim();approvedPlanPrompt(brief,plan);approvedDirectorPlan={key:directorPlanKey(),text:plan};$("ai-plan-status").textContent="Plan approved for this brief. Generate proposal when ready.";}catch(e){$("ai-plan-status").textContent=e.message;}};
 $("ai-plan-request").onclick=async()=>{if(document.body.classList.contains("experience")&&document.body.dataset.directorUnavailable==="true")return aiMessage("Private generation unavailable. No paid request sent.");
  if($("ai-workflow").value!=="advanced"||$("ai-mode").value!=="create")return;
  const brief=$("ai-prompt").value.trim();if(!brief)return aiMessage("Describe the requested design first.");
  const key=directorPlanKey();let prompt;
  try{const f=readAIFinish("create",null);prompt=composeBrief(brief,f.artDirection);}catch(e){return aiMessage(e.message);}
  let control=null,sent=false;setBusy(true);$("ai-plan-status").textContent="Developing three composition alternatives…";
  try{
   control=aiSignal(175000);sent=true;
   const r=await api("/api/ai/propose",{method:"POST",signal:control.signal,headers:{"Content-Type":"application/json"},body:JSON.stringify({mode:"plan",prompt,svg:"",context:"",selected:"",selectedOnly:false,images:[],portfolio:false,finish:$("ai-finish").value,finishRenderer:"ai",designIntent:$("ai-design-intent").value})});
   if(directorPlanKey()!==key||$("ai-mode").value!=="create")throw Error("Brief changed during planning. Request a fresh plan or write one manually.");
   const p=r.proposal;if(!p||typeof p.summary!=="string"||!p.summary.trim()||p.summary.length>3000||p.svg||!Array.isArray(p.operations)||p.operations.length)throw Error("Planning response invalid or too long. Write a manual plan or request another.");
   approvedDirectorPlan=null;generatedPlanChoices=compositionAlternatives(p.summary);$("ai-plan-choice").replaceChildren(new Option("Select an alternative…",""),...generatedPlanChoices.map((v,i)=>new Option(v.label,String(i))));$("ai-plan-choice-wrap").hidden=generatedPlanChoices.length!==3;$("ai-plan-text").value=generatedPlanChoices.length===3?"":p.summary;
   $("ai-plan-status").textContent=generatedPlanChoices.length===3?"Alternatives ready. Select one approach, then approve. No artwork changed.":"Alternatives ready. Edit to select one approach, then approve. No artwork changed.";
  }catch(e){$("ai-plan-status").textContent="Planning failed: "+e.message+(sent?"":" · No paid request sent.");}finally{control?.dispose();setBusy(false);}
 };
 syncDirectorWorkflow();
 async function imageNativeCandidate(data,base){
  const src=data?.image;
  if(typeof src!=="string"||src.length>12000022||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(src))throw Error("Invalid generated image.");
  const image=await imageFromURL(src),w=image.naturalWidth,h=image.naturalHeight;
  if(![w,h].every(v=>Number.isInteger(v)&&v>0&&v<=1536)||w!==data.width||h!==data.height)throw Error("Generated image dimensions differ from the response.");
  const vb=[0,0,w,h];let href=null,actual=null;
  for(const edge of [1024,896,768,640,512,384,256]){
   const [rw,rh]=rasterSize(vb,edge),c=rasterCanvasNew(rw,rh);
   try{c.getContext("2d").drawImage(image,0,0,rw,rh);const uri=c.toDataURL("image/png");try{actual=pngDimensions(uri);href=uri;break;}catch{}}finally{c.width=c.height=1;}
  }
  if(!href)throw Error("Generated image exceeds the embedded raster budget.");
  const svg=parse('<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+vb.join(" ")+'"/>'),layer=rasterImage(uid(),vb,href);layer.setAttribute("data-vf-label","AI image-native artwork");svg.append(layer);
  return {master:{...base,name:treatmentName(base,"Image-native"),svg:serial(parse(serial(svg))),effects:{}},dimensions:actual.width+" × "+actual.height};
 }
 $("ai-submit").onclick=async()=>{if(document.body.classList.contains("experience")&&document.body.dataset.directorUnavailable==="true")return aiMessage("Private generation unavailable. No paid request sent; use local artwork tools or check service status.");
  if(directorBusy)return;
  const task=$("ai-mode").value,prompt=$("ai-prompt").value.trim();if(!prompt)return aiMessage("Describe the requested design or revision.");
  if(!state)return aiMessage("Project is still loading. Try again once the artwork appears.");
  const imageNative=task==="create"&&$("ai-engine").value==="image";
  const stage=task==="create"&&$("ai-workflow").value==="advanced"&&!imageNative&&$("ai-construction-start").checked?"structure":"";
  if(imageNative&&$("ai-portfolio").checked)return aiMessage("Private portfolio is not supported by image-native generation. Disable it or use the vector engine. No paid request sent.");
  if(imageNative&&($("ai-include-canvas").checked||($("ai-reference").checked&&!$("reference").hidden))&&!$("ai-image-allow-inputs").checked)return aiMessage("Explicitly allow sending enabled artwork/reference previews, or disable those inputs. No paid request sent.");
  const base=structuredClone(state),baseKey=JSON.stringify(state),includeCanvas=task!=="create"||$("ai-include-canvas").checked,source=includeCanvas?base:{...base,svg:blank,effects:{}},requestSelected=["create","reconstruct"].includes(task)?"":selected||"",portfolioApproved=$("ai-portfolio").checked,only=task==="edit"&&$("ai-selected").checked?requestSelected:null;
  if(task==="reconstruct"&&$("ai-selected").checked)return aiMessage("Disable selected-region restriction before rebuilding. No paid request sent.");
  if(task==="edit"&&$("ai-selected").checked&&!only)return aiMessage("Select a component first or disable selected-region restriction.");
  if(!imageNative&&includeCanvas&&hasEmbeddedRaster(base.svg))return aiMessage("Hybrid projects are local-only for now. Turn off Include current artwork for independent Create, or use a vector-only copy for revision; no paid request sent.");
  if(!imageNative&&!documentBudget(source).ai)return aiMessage(budgetMessage(documentBudget(source))+(task==="create"?". Turn off Include current artwork to create independently.":"")+". No paid request sent.");
  let finishRequest,directedPrompt,brief=prompt,submittedPlan="";try{finishRequest=readAIFinish(task,only);if(task==="create"&&$("ai-workflow").value==="advanced"){if(!approvedDirectorPlan||approvedDirectorPlan.key!==directorPlanKey()||approvedDirectorPlan.text!==$("ai-plan-text").value.trim())throw Error("Approve a current composition plan first, or switch to Simple mode. No paid request sent.");submittedPlan=approvedDirectorPlan.text;brief=approvedPlanPrompt(prompt,submittedPlan);}directedPrompt=composeBrief(brief,finishRequest.artDirection);if(task==="edit"&&finishRequest.finishRenderer==="procedural"&&hasBakedTreatment(base))throw Error("Use the uncoated master for a new automatic finish, or choose AI direction only.");}catch(e){return aiMessage(e.message);}
  let localAssets;try{localAssets=$("ai-use-assets")?.checked?{material:materialAssetSettings(),pixel:pixelAssetSettings()}:null;}catch(e){return aiMessage("Local finish preparation failed: "+e.message+". No paid request sent.");}
  const keepAlternatives=task==="create"&&$("ai-workflow").value==="advanced";
  if(keepAlternatives&&directorGallery.length&&directorGallery[0].base!==baseKey){directorGallery=[];directorGalleryIndex=-1;}
  if(keepAlternatives&&directorGallery.length>=3)return aiMessage("Three candidates already available. Apply or discard the gallery before starting another. No paid request sent.");
  const previousIndex=keepAlternatives?directorGalleryIndex:-1;clearAI(keepAlternatives);setBusy(true);aiMessage("Preparing creative brief…");let control=null,sent=false,phase="input preparation";
  try{
   if(imageNative){
    const inputs=[],quality=$("ai-image-quality").value,aspect=$("ai-image-aspect").value,background=$("ai-image-background").value,refEnabled=$("ai-reference").checked&&!$("reference").hidden,referenceSrc=$("reference").src;
    if(includeCanvas)inputs.push({role:"canvas",image:await scenePreview(base)});
    if(refEnabled){if(!$("reference").complete||$("reference").src!==referenceSrc)throw Error("Reference changed or is still loading.");inputs.push({role:"reference",image:jpegPreview($("reference"))});}
    if(JSON.stringify(state)!==baseKey)throw Error("Canvas changed before submission.");
    if(inputs.length&&(!$("ai-image-allow-inputs").checked||$("ai-include-canvas").checked!==includeCanvas||($("ai-reference").checked&&!$("reference").hidden)!==refEnabled||refEnabled&&$("reference").src!==referenceSrc))throw Error("Image input permission or reference changed before submission.");
    aiMessage((inputs.length?"Revising from "+inputs.length+" approved image preview(s)":"Generating independent image-native candidate")+" · one paid request submitted.");control=aiSignal(175000);sent=true;phase="image service";
    const requestedAt=performance.now();const data=await api("/api/ai/image",{method:"POST",signal:control.signal,headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt:directedPrompt,finish:finishRequest.finish,designIntent:finishRequest.designIntent,aspect,background,quality,inputs})});
    phase="image decoding and candidate import";const imported=await imageNativeCandidate(data,base);if(JSON.stringify(state)!==baseKey)throw Error("Canvas changed while generating.");
    aiRawImage=providerPNG(data.image);aiAudit={engine:"image",designIntent:finishRequest.designIntent,model:data.model||null,quality,aspect,background,inputs:inputs.map(x=>x.role),brief:directedPrompt,plan:submittedPlan,providerDimensions:[data.width,data.height],storedDimensions:imported.dimensions,elapsedMs:Math.round(performance.now()-requestedAt),successfulRequests:1};aiMaster=imported.master;aiFinished=null;aiFinishNote="";aiFinishRequest=finishRequest;aiLocalAssets=null;aiBase=baseKey;aiScope=null;aiOriginalPrompt=prompt;aiPortfolio=false;
    $("ai-summary").textContent="Image-native "+(inputs.length?"reference-guided":"independent")+" candidate · "+imported.dimensions+" stored pixels. Paint, mask and transform locally. Vector refinement and region-based material construction require reconstruction.";$("ai-usage").textContent=(data.model||"Image model")+" · "+quality+" quality · "+inputs.length+" approved image inputs · one image request. Price varies by quality and model.";$("ai-result").hidden=false;
    reviewView=window.innerWidth<=760?"candidate":"compare";showAICandidateView(true);directorGallery.push(captureDirectorCandidate());directorGalleryIndex=directorGallery.length-1;syncCandidateGallery();aiMessage("Image candidate ready. Inspect before applying. Original artwork unchanged.");return;
   }
   const refEnabled=$("ai-reference").checked&&!$("reference").hidden,referenceSrc=$("reference").src;
   const images=includeCanvas?[await scenePreview(source)]:[];
   if(($("ai-reference").checked&&!$("reference").hidden)!==refEnabled||refEnabled&&$("reference").src!==referenceSrc)throw Error("Reference or permission changed before submission.");
   if(refEnabled){if(!$("reference").complete)throw Error("Reference is still loading.");images.push(jpegPreview($("reference")));}
   const context=includeCanvas?directorRegionContext(source,requestSelected):"";
   if(JSON.stringify(state)!==baseKey)throw Error("Canvas changed before submission. Try again.");
   aiMessage(["create","reconstruct"].includes(task)?"Constructing editable SVG artwork · complex designs may take several minutes. Paid request submitted. Keep this page open.":"Developing "+(task==="edit"?"artwork revision":"critique")+" · paid request submitted. Keep this page open.");control=aiSignal(["create","reconstruct"].includes(task)?630000:task==="edit"?450000:175000);sent=true;phase="vector service";
   const requestedAt=performance.now();const data=await api("/api/ai/propose",{method:"POST",signal:control.signal,headers:{"Content-Type":"application/json"},body:JSON.stringify({mode:task,prompt:directedPrompt,svg:source.svg,context,selected:requestSelected,selectedOnly:!!only,images,portfolio:portfolioApproved,...finishRequest,...(stage?{stage}:{})})});
   if(JSON.stringify(state)!==baseKey)throw Error("Canvas changed while AI was working. Request a fresh proposal.");
   phase="vector validation and preview";const proposed=candidateFromProposal(data.proposal,base,task,only);await assertVisibleVectorCandidate(proposed,task);const master=proposed||(task==="edit"&&(finishRequest.finishRenderer==="procedural"||finishRequest.localColor)?base:null);
   phase="local finish and rendering";const rendered=await renderAIFinish(master,finishRequest,localAssets);if(JSON.stringify(state)!==baseKey)throw Error("Canvas changed during local rendering. Request a fresh proposal.");
   aiAudit=master?{engine:"vector",designIntent:finishRequest.designIntent,mode:task,model:data.model||null,brief:directedPrompt,plan:submittedPlan,inputs:{canvas:includeCanvas,reference:images.length>Number(includeCanvas),portfolio:portfolioApproved},elapsedMs:Math.round(performance.now()-requestedAt),successfulRequests:1,usage:data.usage||null}:null;aiMaster=master;aiFinished=rendered.finished;aiFinishNote=rendered.note;aiFinishRequest=finishRequest;aiLocalAssets=localAssets;aiBase=baseKey;aiScope=only;aiOriginalPrompt=brief;aiPortfolio=portfolioApproved;aiConstructionStages=constructionProgress([],stage,!!master);syncConstructionReview();
   $("ai-summary").textContent=data.proposal.summary;
   $("ai-result").hidden=false;
   if(aiMaster){reviewView=window.innerWidth<=760?"candidate":"compare";showAICandidateView(true);}
   const usage=data.usage||{};
   $("ai-usage").textContent=String(data.model||"AI")+" · "+(usage.input_tokens??"unknown")+" input / "+(usage.output_tokens??"unknown")+" output tokens."+(data.referenceIds?.length?" · References: "+data.referenceIds.map(r=>r.name).join(", "):"");
   if(keepAlternatives&&aiMaster){directorGallery.push(captureDirectorCandidate());directorGalleryIndex=directorGallery.length-1;syncCandidateGallery();}
   aiMessage(aiCandidate?(aiFinishNote&&!aiFinished?aiFinishNote:"Proposal ready. Inspect the preview before applying."):"Review complete; no artwork changes proposed.");
  }catch(e){clearAI(keepAlternatives);if(keepAlternatives&&previousIndex>=0&&directorGallery[previousIndex]?.base===JSON.stringify(state))restoreDirectorCandidate(previousIndex);aiMessage("AI proposal failed: "+e.message+" · Stage: "+phase+" · "+(imageNative?"Image-native":"Vector-native")+". "+(sent&&/AI returned an (?:empty|invisible) design|Model returned no proposal text/i.test(e.message)?" · No usable artwork was produced. Your original artwork is unchanged; the provider may have billed this attempt. No automatic retry. Check enabled references or request the main silhouette first. Generate proposal sends a new request.":sent&&/Invalid SVG path|Invalid (?:new|replacement) path/i.test(e.message)?" · The model returned malformed vector geometry. Your artwork is unchanged. No automatic paid retry; Generate proposal starts a new request.":sent?" · Request attempted; original artwork unchanged. Provider billing is unverified. No automatic retry.":" · No paid request sent.")+(aiCandidate?" · Previous candidate retained.":""));}finally{control?.dispose();setBusy(false);}
 };
 $("ai-apply").onclick=()=>{try{if(!aiCandidate||JSON.stringify(state)!==aiBase)throw Error("Proposal is stale. Request a fresh revision.");const next=aiCandidate,finished=!!aiFinished&&aiCandidate===aiFinished;clearAI();if(finished||hasEmbeddedRaster(next.svg))next.id=uid();if(Object.keys(next.effects).length){$("show-effects").checked=true;setMode("select");}commit(next,null);aiMessage(finished?"Finished design applied as a separate local draft; original saved master unchanged.":"Proposal applied as one undoable revision.");}catch(e){clearAI();aiMessage(e.message);}};


 let traceJob=null,traceCandidate=null,traceBase=null,traceReference=null,traceGeneration=0,traceAIImage=null;
 const traceStatus=s=>{$("trace-status").textContent=s;};
 const traceSource=()=> $("trace-source").value==="candidate"?traceAIImage?.src:refURL;
 let regionDiscovery=null;
 let guideRegions=[],guideSource=null,guideImage=null,guideDrag=null,guidePixels=null,guidePoints=[],guideSeeds=[],guideMask=null,editMask=null,maskHistory=[],editingGuide=-1,maskImportEpoch=0,compositeSession=null,traceAbort=null,committedComposite=null,pendingComposite=null;
 function traceBusy(b){$("trace-start").disabled=b;$("trace-cancel").disabled=!b;$("trace-source").disabled=b;$("trace-engine").disabled=b;$("trace-guide-fields").disabled=b;}
 function discardTrace(){pendingComposite=null;traceCandidate=null;traceBase=null;traceReference=null;$("trace-result").hidden=true;$("trace-composite-report").hidden=true;$("trace-composite-report").textContent="";$("trace-preview").replaceChildren();}
 function stopTrace(){traceGeneration++;if(traceJob){traceJob.terminate();traceJob=null;}if(traceAbort){const abort=traceAbort;traceAbort=null;abort();}traceBusy(false);}
 $("trace-cancel").onclick=()=>{stopTrace();discardTrace();traceStatus("Reconstruction canceled.");};
 $("trace-discard").onclick=()=>{discardTrace();syncCompositeControls();traceStatus("Reconstruction discarded. Canvas unchanged.");};
 $("trace-source").onchange=()=>{stopTrace();discardTrace();resetGuide();traceStatus($("trace-source").value==="candidate"?"AI image candidate ready for local reconstruction.":"Reference source selected.");};
 $("review-trace").onclick=()=>{
  try{
   if(directorBusy||reviewKind!=="ai"||!aiMaster||JSON.stringify(state)!==aiBase)throw Error("Image candidate is stale or unavailable.");
   const image=parse(aiMaster.svg).querySelector('image[data-vf-raster="paint"]'),src=image?.getAttribute("href");if(!src)throw Error("No image-native candidate to reconstruct.");pngDimensions(src);
   stopTrace();discardTrace();resetGuide();traceAIImage={src,name:aiMaster.name};$("trace-source").querySelector('[value="candidate"]').disabled=false;$("trace-source").value="candidate";$("trace-engine").value="hybrid";syncGuide();
   setPanel("trace");if(isPhone())setPhoneSheet("controls");traceStatus("AI image copied to this local trace session. Original artwork and imported reference unchanged. Press Trace to preview.");
  }catch(e){aiMessage(e.message);}
 };
 function syncGuide(){$("trace-guide").hidden=$("trace-engine").value!=="guided";syncGuideMode();syncCompositeControls();}
 function resetGuide(){clearRegionDiscovery("Load source preview first.");committedComposite=null;compositeSession=null;guideRegions=[];guideSource=null;guideImage=null;guideDrag=null;guidePixels=null;guidePoints=[];guideSeeds=[];guideMask=null;resetMaskDraft();$("trace-guide-canvas").hidden=true;drawGuide();}
 function drawGuide(){
  const list=$("trace-guide-list"),selected=list.value;list.replaceChildren(...guideRegions.map((r,i)=>new Option((i+1)+". "+r.name+(r.kind==="polygon"?" · polygon":r.kind==="mask"?" · mask":"")+(r.protect?" · protected":""),String(i))));
  if([...list.options].some(o=>o.value===selected))list.value=selected;
  $("trace-guide-remove").disabled=!guideRegions.length;$("trace-guide-edit-mask").disabled=!guideRegions.length;$("trace-guide-export-mask").disabled=!guideRegions.length;$("trace-guide-export-region").disabled=!guideRegions.length;$("trace-guide-save-plan").disabled=!guideRegions.length;$("trace-guide-save-profile").disabled=!guideRegions.length;$("trace-guide-clear-profile").disabled=!guideRegions.length;syncGuideProfile();
  syncCompositeControls();$("trace-guide-count").textContent=guideRegions.length+" / 12 named regions · first listed wins overlaps; outside remains Unassigned.";
  const canvas=$("trace-guide-canvas");if(!guideImage)return;
  const ctx=canvas.getContext("2d");ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(guideImage,0,0,canvas.width,canvas.height);
  const box=(r,color,text)=>{const x=r.x*canvas.width,y=r.y*canvas.height,w=r.w*canvas.width,h=r.h*canvas.height;ctx.fillStyle=color+"22";ctx.fillRect(x,y,w,h);ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.strokeRect(x,y,w,h);if(text){ctx.font="12px sans-serif";ctx.fillStyle="#15151d";ctx.fillRect(x,y,Math.min(w,ctx.measureText(text).width+6),15);ctx.fillStyle="#ffffff";ctx.fillText(text,x+3,y+11,Math.max(1,w-6));}};
  const overlay=ctx.createImageData(canvas.width,canvas.height),labels=partitionSemanticRegions(canvas.width,canvas.height,guideRegions).labels;for(let i=0;i<labels.length;i++){const n=labels[i];if(n)overlay.data.set(guideRegions[n-1].protect?[255,177,79,72]:[70,216,210,72],i*4);}
  const layer=document.createElement("canvas");layer.width=canvas.width;layer.height=canvas.height;layer.getContext("2d").putImageData(overlay,0,0);ctx.drawImage(layer,0,0);layer.width=layer.height=1;
  guideRegions.forEach((r,i)=>{if(!r.kind||r.kind==="rectangle")box(r,r.protect?"#ffb14f":"#46d8d2",String(i+1));});
  const kind=$("trace-guide-mode").value;if(kind==="polygon"&&guidePoints.length){ctx.beginPath();guidePoints.forEach(([x,y],i)=>i?ctx.lineTo(x*canvas.width,y*canvas.height):ctx.moveTo(x*canvas.width,y*canvas.height));if(guidePoints.length>=3){ctx.closePath();ctx.fillStyle="#ffffff33";ctx.fill("evenodd");}ctx.strokeStyle="#ffffff";ctx.lineWidth=1.5;ctx.stroke();for(const [x,y] of guidePoints){ctx.fillStyle="#ffffff";ctx.fillRect(x*canvas.width-2,y*canvas.height-2,4,4);}}
  if(kind==="connected"&&guideMask){ctx.fillStyle="#a4ff8480";for(let y=0;y<canvas.height;y++){let x=0;while(x<canvas.width){if(!guideMask[y*canvas.width+x]){x++;continue;}const start=x;while(x<canvas.width&&guideMask[y*canvas.width+x])x++;ctx.fillRect(start,y,x-start,1);}}for(const s of guideSeeds){ctx.beginPath();ctx.arc(s.point[0]*canvas.width,s.point[1]*canvas.height,4,0,Math.PI*2);ctx.fillStyle=s.negative?"#ff5252":"#7fff83";ctx.fill();ctx.strokeStyle="#111";ctx.stroke();}}
  if(kind==="mask"&&editMask){if($("trace-guide-isolate").checked){const isolated=ctx.createImageData(canvas.width,canvas.height);isolated.data.set(guidePixels);for(let i=0;i<editMask.length;i++)if(!editMask[i])isolated.data[i*4+3]=0;ctx.putImageData(isolated,0,0);}else{ctx.fillStyle="#a4ff8480";for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;){if(!editMask[y*canvas.width+x]){x++;continue;}const start=x;while(x<canvas.width&&editMask[y*canvas.width+x])x++;ctx.fillRect(start,y,x-start,1);}}}
  $("trace-guide-mask-status").textContent=(editingGuide>=0?"Editing "+guideRegions[editingGuide]?.name+" · ":"New mask · ")+(editMask?editMask.reduce((n,v)=>n+v,0):0)+" selected samples";$("trace-guide-mask-undo").disabled=!maskHistory.length;
  if(guideDrag?.rect)box(guideDrag.rect,"#ffffff","");
  $("trace-guide-draft").textContent=kind==="polygon"?guidePoints.length+" / 64 vertices":kind==="connected"?guideSeeds.length+" / 16 seeds · "+(guideMask?guideMask.reduce((n,v)=>n+v,0):0)+" selected samples":"Draw or enter rectangle bounds.";
 }
 $("trace-engine").onchange=()=>{stopTrace();discardTrace();syncGuide();};
 $("trace-guide-load").onclick=async()=>{
  const source=traceSource();if(!source)return traceStatus("Choose or load a source image first.");
  try{const img=await imageFromURL(source);if(traceSource()!==source||$("trace-start").disabled)return;if(guideSource!==source)resetGuide();guideImage=img;guideSource=source;const canvas=$("trace-guide-canvas"),ratio=Math.min(1,320/Math.max(img.naturalWidth,img.naturalHeight));canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));canvas.hidden=false;const ctx=canvas.getContext("2d",{willReadFrequently:true});ctx.drawImage(img,0,0,canvas.width,canvas.height);guidePixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;recomputeConnected();drawGuide();traceStatus("Choose rectangle, polygon or connected color selection, then add the named region.");}catch(e){traceStatus(e.message);}
 };
 const guideCanvas=$("trace-guide-canvas"),guidePoint=e=>{const b=guideCanvas.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),y:Math.max(0,Math.min(1,(e.clientY-b.top)/b.height))};};
 function recomputeConnected(){guideMask=guidePixels&&guideSeeds.length?connectedSelection(guidePixels,guideCanvas.width,guideCanvas.height,guideSeeds,Number($("trace-guide-tolerance").value),Number($("trace-guide-edge").value)):null;}
 function syncGuideMode(){const kind=$("trace-guide-mode").value;$("trace-guide-rectangle").hidden=kind!=="rectangle";$("trace-guide-connected").hidden=kind!=="connected";$("trace-guide-mask-tools").hidden=kind==="rectangle"||kind==="mask";$("trace-guide-refine").hidden=kind!=="mask";$("trace-guide-add").textContent=editingGuide>=0&&kind==="mask"?"Update named region":"Add named region";}
 $("trace-guide-mode").onchange=()=>{guideDrag=null;maskImportEpoch++;if($("trace-guide-mode").value!=="mask")resetMaskDraft();syncGuideMode();drawGuide();};
 $("trace-guide-tolerance").oninput=$("trace-guide-edge").oninput=()=>{recomputeConnected();drawGuide();};
 $("trace-guide-undo-point").onclick=()=>{if($("trace-start").disabled)return;if($("trace-guide-mode").value==="polygon")guidePoints.pop();else{guideSeeds.pop();recomputeConnected();}drawGuide();};
 $("trace-guide-reset-points").onclick=()=>{if($("trace-start").disabled)return;guidePoints=[];guideSeeds=[];guideMask=null;drawGuide();};

 function resetMaskDraft(){maskImportEpoch++;editMask=null;maskHistory=[];editingGuide=-1;$("trace-guide-isolate").checked=false;$("trace-guide-add").textContent="Add named region";}
 function maskReady(){if(!guidePixels||guideSource!==traceSource()||$("trace-start").disabled)throw Error("Load the current source preview first.");}
 function clearRegionDiscovery(message){regionDiscovery=null;$("trace-discovery-results").replaceChildren();$("trace-discovery-apply").disabled=true;$("trace-discovery-discard").disabled=true;$("trace-discovery-status").textContent=message;}
 function discoveryCurrent(d){return d&&d.pixels===guidePixels&&d.source===guideSource&&d.source===traceSource()&&d.refs.length===guideRegions.length&&d.refs.every((r,i)=>r===guideRegions[i])&&!$("trace-start").disabled;}
 function discoveryPreview(c){
  if(!discoveryCurrent(regionDiscovery)){clearRegionDiscovery("Source or guide changed. Find candidates again.");drawGuide();return;}
  drawGuide();const canvas=$("trace-guide-canvas"),ctx=canvas.getContext("2d");ctx.fillStyle="#e6cf6d99";
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;){if(!c.mask[y*canvas.width+x]){x++;continue;}const start=x;while(x<canvas.width&&c.mask[y*canvas.width+x])x++;ctx.fillRect(start,y,x-start,1);}
 }
 $("trace-discovery-run").onclick=()=>{
  try{maskReady();clearRegionDiscovery("Finding connected source paint…");const canvas=$("trace-guide-canvas"),w=canvas.width,h=canvas.height,limit=12-guideRegions.length;if(!limit)throw Error("Twelve named regions already retained.");
   const result=discoverConnectedRegions(guidePixels,w,h,{mode:$("trace-discovery-mode").value,tolerance:Number($("trace-guide-tolerance").value),edgeTolerance:Number($("trace-guide-edge").value),minArea:Number($("trace-discovery-min").value),limit,occupied:partitionSemanticRegions(w,h,guideRegions).labels});
   const host=$("trace-discovery-results"),rows=[];regionDiscovery={pixels:guidePixels,source:guideSource,refs:[...guideRegions],w,h,rows};
   for(const [i,c] of result.candidates.entries()){const row=document.createElement("fieldset"),legend=document.createElement("legend"),pick=document.createElement("input"),label=document.createElement("label"),name=document.createElement("input"),button=document.createElement("button");
    legend.textContent="Candidate "+(i+1)+" · "+c.samples+" samples";pick.type="checkbox";label.append(pick,document.createTextNode(" Include mask"));name.value="Discovered region "+(guideRegions.length+i+1);name.maxLength=64;name.setAttribute("aria-label","Discovered region "+(i+1)+" name");button.type="button";button.textContent="Preview mask "+(i+1);button.onclick=()=>discoveryPreview(c);
    pick.onchange=()=>{$("trace-discovery-apply").disabled=!rows.some(r=>r.pick.checked);};row.append(legend,label,name,button);host.append(row);rows.push({c,pick,name});
   }
   $("trace-discovery-discard").disabled=false;$("trace-discovery-status").textContent=result.candidates.length+" candidate masks · "+result.covered+" samples proposed · "+result.remaining+" unassigned · "+result.excluded+" existing owned samples untouched. Check only appropriate masks.";
  }catch(e){clearRegionDiscovery(e.message);}
 };
 $("trace-discovery-discard").onclick=()=>{clearRegionDiscovery("Proposals discarded; source and named regions unchanged.");drawGuide();};
 $("trace-discovery-apply").onclick=()=>{
  try{const d=regionDiscovery;if(!discoveryCurrent(d))throw Error("Source or named regions changed; find candidates again.");
   const approved=d.rows.filter(r=>r.pick.checked).map(r=>({kind:"mask",name:r.name.value,width:d.w,height:d.h,mask:r.c.mask,protect:false}));
   if(!approved.length)throw Error("Check at least one proposed region.");
   guideRegions=normalizeSemanticRegions([...guideRegions,...approved]);guidePoints=[];guideSeeds=[];guideMask=null;resetMaskDraft();syncGuideMode();discardTrace();clearRegionDiscovery(approved.length+" reviewed masks retained. Trace to reconstruct editable components.");drawGuide();
  }catch(e){clearRegionDiscovery(e.message);drawGuide();}
 };

 function rememberMask(){maskHistory.push(editMask?editMask.slice():new Uint8Array(guideCanvas.width*guideCanvas.height));if(maskHistory.length>12)maskHistory.shift();}
 function updateMask(fn){try{maskReady();rememberMask();editMask=fn(editMask||new Uint8Array(guideCanvas.width*guideCanvas.height));drawGuide();}catch(e){traceStatus(e.message);}}
 $("trace-guide-edit-mask").onclick=()=>{try{maskReady();const i=Number($("trace-guide-list").value),region=guideRegions[i];if(!region)throw Error("Select a named region first.");resetMaskDraft();editingGuide=i;editMask=partitionSemanticRegions(guideCanvas.width,guideCanvas.height,[region]).labels;$("trace-guide-mode").value="mask";$("trace-guide-name").value=region.name;$("trace-guide-protect").checked=region.protect;syncGuideMode();drawGuide();traceStatus("Edit the mask, then Update named region to commit. Existing region remains unchanged until update.");}catch(e){traceStatus(e.message);}};
 function currentTraceProfile(){return normalizeComponentProfile({detail:Number($("trace-detail").value),colors:Number($("trace-colors").value),minArea:Number($("trace-min").value),removeWhite:$("trace-white").checked,smoothing:$("trace-smooth").checked});}
 function setTraceProfile(p){$("trace-preset").value="custom";$("trace-detail").value=p.detail;$("trace-colors").value=p.colors;$("trace-min").value=p.minArea;$("trace-white").checked=p.removeWhite;$("trace-smooth").checked=p.smoothing;}
 const tracePresets=Object.freeze({simple:{detail:128,colors:8,minArea:8,smoothing:false},clean:{detail:192,colors:16,minArea:4,smoothing:true},detail:{detail:320,colors:32,minArea:3,smoothing:true},precision:{detail:448,colors:48,minArea:2,smoothing:true},maximum:{detail:512,colors:64,minArea:1,smoothing:true}});
 const extendedTrace=p=>p.detail>320||p.colors>32;
 $("trace-preset").onchange=()=>{if($("trace-start").disabled){$("trace-preset").value="custom";return;}const p=tracePresets[$("trace-preset").value];if(!p)return;const preset=$("trace-preset").value;setTraceProfile({...p,removeWhite:$("trace-white").checked});$("trace-preset").value=preset;discardTrace();syncCompositeControls();traceStatus("Reconstruction level set. For a named component, save these settings as its profile before rebuilding.");};
 for(const id of ["trace-detail","trace-colors","trace-min","trace-smooth","trace-white"])$(id).addEventListener("change",()=>{$("trace-preset").value="custom";discardTrace();syncCompositeControls();});
 function syncGuideProfile(){
  const r=guideRegions[Number($("trace-guide-list").value)],p=r?.profile;
  $("trace-guide-profile-status").textContent=!r?"No selected component.":p?r.name+" · "+p.detail+" px crop · "+p.colors+" colors · min "+p.minArea+" samples"+(r.protect?" · protection overrides merging/smoothing":""):r.name+" · uses current trace settings.";
 }
 $("trace-guide-list").onchange=()=>{syncGuideProfile();discardTrace();};
 $("trace-guide-scope").onchange=()=>{syncCompositeControls();discardTrace();};
 $("trace-composite-palette").onchange=$("trace-composite-seams").onchange=()=>discardTrace();
 function syncCompositeControls(){$("trace-composite-controls").hidden=$("trace-guide-scope").value!=="composite";$("trace-composite-rebuild").disabled=!compositeSession;const committed=!!committedComposite&&committedComposite.id===state?.id&&committedComposite.session.source===traceSource();$("trace-composite-replace").disabled=!committed;$("trace-finish-preview").disabled=!pendingComposite&&!committed;}
 syncCompositeControls();
 $("trace-guide-save-profile").onclick=()=>{try{maskReady();const i=Number($("trace-guide-list").value);if(!guideRegions[i])throw Error("Select a component.");guideRegions=normalizeSemanticRegions(guideRegions.map((r,j)=>j===i?{...r,profile:currentTraceProfile()}:r));discardTrace();drawGuide();traceStatus("Current detail, palette, minimum size and trace options saved for the selected component crop.");}catch(e){traceStatus(e.message);}};
 $("trace-guide-clear-profile").onclick=()=>{try{maskReady();const i=Number($("trace-guide-list").value);guideRegions=normalizeSemanticRegions(guideRegions.map((r,j)=>j===i?{...r,profile:null}:r));discardTrace();drawGuide();traceStatus("Component uses current trace settings.");}catch(e){traceStatus(e.message);}};
 async function guideFingerprint(){
  maskReady();if(!globalThis.crypto?.subtle)throw Error("Source verification requires a secure browser context.");
  const pixels=guidePixels,source=guideSource,width=guideImage.naturalWidth,height=guideImage.naturalHeight,bytes=await crypto.subtle.digest("SHA-256",pixels);
  if(source!==guideSource||source!==traceSource()||pixels!==guidePixels||$("trace-start").disabled)throw Error("Source changed. Load its preview again.");
  return {width,height,previewSHA256:Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,"0")).join("")};
 }
 $("trace-guide-save-plan").onclick=async()=>{try{const regions=structuredClone(guideRegions),settings=currentTraceProfile(),source=await guideFingerprint(),json=serializeSegmentationPlan(source,regions,settings);download(new Blob([json],{type:"application/json"}),"inklith-segmentation-plan.json");traceStatus("Segmentation plan saved locally. Source image is not embedded.");}catch(e){traceStatus(e.message);}};
 $("trace-guide-load-plan").onchange=async()=>{const input=$("trace-guide-load-plan"),file=input.files?.[0];input.value="";if(!file)return;try{if(file.size>524288)throw Error("Segmentation plan exceeds 512 KiB.");const source=await guideFingerprint(),oldSource=guideSource,oldPixels=guidePixels,plan=parseSegmentationPlan(await file.text(),source);if(oldSource!==traceSource()||oldPixels!==guidePixels||$("trace-start").disabled)throw Error("Source changed. Load its preview again.");if(guideRegions.length&&!confirm("Replace current named regions with the saved plan?"))return;guideRegions=plan.regions;guidePoints=[];guideSeeds=[];guideMask=null;resetMaskDraft();setTraceProfile(plan.settings);$("trace-guide-mode").value="rectangle";syncGuideMode();discardTrace();drawGuide();traceStatus("Segmentation plan restored for the matching source.");}catch(e){traceStatus(e.message);}};
 async function exportGuideRegion(mode){
  let canvas;try{maskReady();const i=Number($("trace-guide-list").value),region=guideRegions[i];if(!region)throw Error("Select a committed named region first.");
   const {width,height}=extractionSize(guideImage.naturalWidth,guideImage.naturalHeight,$("trace-guide-export-size").value),regions=structuredClone(guideRegions),source=guideSource;
   stopTrace();discardTrace();traceBusy(true);const token=traceGeneration;traceStatus("Extracting registered component locally…");
   canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)throw Error("PNG canvas unavailable.");
   ctx.drawImage(guideImage,0,0,width,height);const rgba=ctx.getImageData(0,0,width,height).data;canvas.width=canvas.height=1;
   const worker=new Worker(new URL("./trace-worker.mjs",import.meta.url),{type:"module"});traceJob=worker;
   worker.onmessage=async({data})=>{if(traceJob!==worker||token!==traceGeneration)return;worker.terminate();traceJob=null;let output;try{
    if(data.error)throw Error(data.error);if(source!==traceSource())throw Error("Source changed.");
    const result=data.result;output=document.createElement("canvas");output.width=result.width;output.height=result.height;const g=output.getContext("2d");if(!g)throw Error("PNG canvas unavailable.");g.putImageData(new ImageData(new Uint8ClampedArray(result.rgba),result.width,result.height),0,0);
    const blob=await new Promise(resolve=>output.toBlob(resolve,"image/png"));if(token!==traceGeneration||source!==traceSource())return;if(!blob)throw Error("Component PNG encoding failed.");
    const safe=region.name.replace(/[^a-z0-9_-]+/gi,"-").replace(/^-+|-+$/g,"").slice(0,64)||"component";
    download(blob,safe+"-"+(mode==="mask"?"mask":"source")+"-"+result.width+"x"+result.height+".png");
    traceStatus("Registered "+(mode==="mask"?"binary mask":"transparent component")+" exported · "+result.width+" × "+result.height+" px · "+result.samples+" owned samples. Original artwork unchanged.");
   }catch(e){if(token===traceGeneration)traceStatus(e.message);}finally{if(output)output.width=output.height=1;if(token===traceGeneration)stopTrace();}};
   worker.onerror=()=>{if(traceJob===worker){stopTrace();traceStatus("Component extraction failed. Choose a smaller export.");}};
   worker.postMessage({operation:"extract",rgba:rgba.buffer,width,height,regions,index:i,mode},[rgba.buffer]);
  }catch(e){stopTrace();traceStatus(e.message);}finally{if(canvas)canvas.width=canvas.height=1;}
 }
 $("trace-guide-export-mask").onclick=()=>exportGuideRegion("mask");
 $("trace-guide-export-region").onclick=()=>exportGuideRegion("source");
 $("trace-guide-mask-undo").onclick=()=>{if($("trace-start").disabled||!maskHistory.length)return;editMask=maskHistory.pop();drawGuide();};
 $("trace-guide-mask-reset").onclick=()=>updateMask(()=>new Uint8Array(guideCanvas.width*guideCanvas.height));
 $("trace-guide-expand").onclick=()=>updateMask(m=>offsetBinaryMask(m,guideCanvas.width,guideCanvas.height,Number($("trace-guide-offset-size").value)));
 $("trace-guide-contract").onclick=()=>updateMask(m=>offsetBinaryMask(m,guideCanvas.width,guideCanvas.height,-Number($("trace-guide-offset-size").value)));
 $("trace-guide-isolate").onchange=drawGuide;
 $("trace-guide-import").onchange=async()=>{
  const input=$("trace-guide-import"),file=input.files?.[0];input.value="";if(!file)return;
  let url=null;
  try{maskReady();const source=guideSource,epoch=++maskImportEpoch,mode=$("trace-guide-import-mode").value,threshold=Number($("trace-guide-import-threshold").value),invert=$("trace-guide-import-invert").checked;
   if(file.size>10*1024*1024)throw Error("Mask PNG must be 10 MiB or smaller.");
   const dims=maskPNGDimensions(new Uint8Array(await file.slice(0,33).arrayBuffer()));
   if(Math.abs(dims.width/dims.height/(guideImage.naturalWidth/guideImage.naturalHeight)-1)>.01)throw Error("Mask aspect ratio must match the full source image within 1% (no crop or padding).");
   url=URL.createObjectURL(file);const image=await imageFromURL(url);
   if(epoch!==maskImportEpoch||source!==traceSource()||source!==guideSource||$("trace-guide-mode").value!=="mask"||$("trace-start").disabled)return;
   if(image.naturalWidth!==dims.width||image.naturalHeight!==dims.height)throw Error("Decoded mask dimensions differ.");
   const c=document.createElement("canvas");c.width=guideCanvas.width;c.height=guideCanvas.height;const ctx=c.getContext("2d",{willReadFrequently:true});ctx.imageSmoothingEnabled=false;ctx.drawImage(image,0,0,c.width,c.height);
   const mask=decodeMaskPixels(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height,mode,threshold,invert);c.width=c.height=1;
   if(!mask.some(Boolean))throw Error("Imported mask is empty at the chosen threshold.");rememberMask();editMask=mask;drawGuide();traceStatus("PNG mask imported locally. Inspect and correct it before adding or updating the region.");
  }catch(e){traceStatus(e.message);}finally{if(url)URL.revokeObjectURL(url);}
 };
 guideCanvas.addEventListener("pointerdown",e=>{if(!guideImage||guideSource!==traceSource()||$("trace-start").disabled||e.button>0)return;e.preventDefault();const start=guidePoint(e),kind=$("trace-guide-mode").value;
  if(guideDrag)return;
  if(kind==="mask"){maskImportEpoch++;rememberMask();editMask??=new Uint8Array(guideCanvas.width*guideCanvas.height);const p=[start.x,start.y],radius=Number($("trace-guide-brush-size").value),add=$("trace-guide-brush-action").value==="add";paintMask(editMask,guideCanvas.width,guideCanvas.height,p,p,radius,add);guideDrag={id:e.pointerId,brush:true,last:p,radius,add};guideCanvas.setPointerCapture(e.pointerId);drawGuide();return;}
  if(kind==="polygon"){if(guidePoints.length>=64)return traceStatus("Polygon vertex limit reached.");guidePoints.push([start.x,start.y]);drawGuide();return;}
  if(kind==="connected"){if(guideSeeds.length>=16)return traceStatus("Selection seed limit reached.");guideSeeds.push({point:[start.x,start.y],negative:$("trace-guide-sign").value==="negative"});recomputeConnected();drawGuide();return;}
 guideDrag={id:e.pointerId,start,rect:null};guideCanvas.setPointerCapture(e.pointerId);});
 guideCanvas.addEventListener("pointermove",e=>{if(guideDrag?.id!==e.pointerId)return;e.preventDefault();const q=guidePoint(e);if(guideDrag.brush){const p=[q.x,q.y];paintMask(editMask,guideCanvas.width,guideCanvas.height,guideDrag.last,p,guideDrag.radius,guideDrag.add);guideDrag.last=p;drawGuide();return;}const p=guideDrag.start;guideDrag.rect={x:Math.min(p.x,q.x),y:Math.min(p.y,q.y),w:Math.abs(q.x-p.x),h:Math.abs(q.y-p.y)};drawGuide();});
 guideCanvas.addEventListener("pointerup",e=>{if(guideDrag?.id!==e.pointerId)return;if(guideDrag.brush){guideDrag=null;drawGuide();return;}const r=guideDrag.rect;guideDrag=null;if(r&&r.w>=.005&&r.h>=.005){const x=Math.floor(r.x*1000)/10,y=Math.floor(r.y*1000)/10,right=Math.min(100,Math.ceil((r.x+r.w)*1000)/10),bottom=Math.min(100,Math.ceil((r.y+r.h)*1000)/10);for(const [k,v] of Object.entries({x,y,w:Number((right-x).toFixed(1)),h:Number((bottom-y).toFixed(1))}))$("trace-guide-"+k).value=v;}drawGuide();});
 guideCanvas.addEventListener("pointercancel",()=>{if(guideDrag?.brush&&maskHistory.length)editMask=maskHistory.pop();guideDrag=null;drawGuide();});
 $("trace-guide-add").onclick=()=>{
  try{if($("trace-start").disabled)return;if(!traceSource()||guideSource!==traceSource())throw Error("Load the current source preview first.");
   const v=k=>{const raw=$("trace-guide-"+k).value;return raw.trim()?Number(raw)/100:NaN;};
   const kind=$("trace-guide-mode").value,shape=kind==="polygon"?{kind,points:guidePoints}:["connected","mask"].includes(kind)?{kind:"mask",width:guideCanvas.width,height:guideCanvas.height,mask:kind==="mask"?editMask:guideMask}:{x:v("x"),y:v("y"),w:v("w"),h:v("h")};
   const candidate={...shape,name:$("trace-guide-name").value,protect:$("trace-guide-protect").checked,...(kind==="mask"&&editingGuide>=0&&guideRegions[editingGuide]?.profile?{profile:guideRegions[editingGuide].profile}:{})},next=[...guideRegions];if(kind==="mask"&&editingGuide>=0)next[editingGuide]=candidate;else next.push(candidate);guideRegions=normalizeSemanticRegions(next);guidePoints=[];guideSeeds=[];guideMask=null;resetMaskDraft();syncGuideMode();discardTrace();$("trace-guide-name").value="";drawGuide();traceStatus("Region added. Trace to reconstruct named groups.");
  }catch(e){traceStatus(e.message);}
 };
 $("trace-guide-remove").onclick=()=>{if($("trace-start").disabled)return;const i=Number($("trace-guide-list").value);if(!guideRegions.length||!Number.isInteger(i)||i<0||i>=guideRegions.length)return;guideRegions.splice(i,1);resetMaskDraft();syncGuideMode();discardTrace();drawGuide();};
 $("trace-guide-clear").onclick=()=>{if($("trace-start").disabled)return;guideRegions=[];resetMaskDraft();syncGuideMode();discardTrace();drawGuide();};
 syncGuide();
 // Serial local workers: no partially assembled candidate is published.
 function compositeWorker(rgba,w,h,options,stale){
  if(stale())return Promise.reject(Error("Reconstruction canceled or source changed."));
  return new Promise((resolve,reject)=>{
   const worker=new Worker(new URL("./trace-worker.mjs",import.meta.url),{type:"module"});traceJob=worker;
   const done=()=>{worker.terminate();if(traceJob===worker)traceJob=null;if(traceAbort===abort)traceAbort=null;};
   const abort=()=>{done();reject(Error("Reconstruction canceled."));};traceAbort=abort;
   worker.onmessage=({data})=>{done();if(stale())reject(Error("Reconstruction canceled or source changed."));else if(data.error)reject(Error(data.error));else resolve(data.result);};
   worker.onerror=()=>{done();reject(Error("Component trace worker failed."));};
   try{worker.postMessage({rgba:rgba.buffer,width:w,height:h,options},[rgba.buffer]);}catch(e){done();reject(e);}
  });
 }
 function traceSample(img,crop,regions,index){
  const c=document.createElement("canvas");c.width=crop.width;c.height=crop.height;
  try{const g=c.getContext("2d",{willReadFrequently:true});if(!g)throw Error("Component sampling canvas unavailable.");g.drawImage(img,crop.sx,crop.sy,crop.sw,crop.sh,0,0,c.width,c.height);
   const rgba=g.getImageData(0,0,c.width,c.height).data;return index===null?rgba:extractComponentRGBA(rgba,c.width,c.height,regions,index,"source",crop.frame).rgba;
  }finally{c.width=c.height=1;}
 }
 function rasterCompositeRecords(records,w,h,registration={x:0,y:0,sx:1,sy:1}){
  const c=document.createElement("canvas");c.width=w;c.height=h;
  try{const g=c.getContext("2d",{willReadFrequently:true});if(!g)throw Error("Composite verification canvas unavailable.");g.setTransform(registration.sx,0,0,registration.sy,registration.x,registration.y);for(const p of records){g.fillStyle=p.fill;g.fill(new Path2D(p.d),p.rule);}return g.getImageData(0,0,w,h).data;}
  finally{c.width=c.height=1;}
 }
 async function buildComposite(img,regions,global,base,source,stale,rebuild,index,prior=null){
  const options={palette:$("trace-composite-palette").checked,seams:$("trace-composite-seams").checked},key=compositeGeometryKey(regions,global,options),profiles=effectiveProfiles(regions,global),W=img.naturalWidth,H=img.naturalHeight;
  const previous=prior||compositeSession;
  if(rebuild&&(!previous||previous.key!==key||previous.base!==base||previous.source!==source||!canRebuildSelected(previous.profiles,profiles,index)))throw Error("Composite cache is stale. Rebuild all components after changing guides, source, global settings or other component profiles.");
  const scale=Math.min(1,320/Math.max(W,H)),w=Math.max(1,Math.round(W*scale)),h=Math.max(1,Math.round(H*scale));
  const reference=previous&&rebuild?previous.reference:await (async()=>{
   traceStatus("Building shared boundary reference…");
   const rgba=traceSample(img,{sx:0,sy:0,sw:W,sh:H,width:w,height:h},regions,null);
   const result=await compositeWorker(rgba,w,h,{colors:global.colors,minArea:global.minArea,removeWhite:global.removeWhite,smoothing:false,extended:global.colors>32,semanticRegions:regions},stale);
   const records=tracePathRecords(result),groups=referenceGroups(result,records,regions.length),labels=partitionSemanticRegions(w,h,regions).labels;
   return {groups,labels,palette:[...new Set(records.map(p=>p.fill))]};
  })();
  const full={sx:0,sy:0,sw:W,sh:H,width:w,height:h};
  const groups=rebuild?previous.groups.slice():[{index:0,name:"Unassigned",protect:false,crop:full,records:reference.groups[0],kind:"reference",paletteChanges:0,seam:null}];
  const indices=rebuild?[index]:regions.map((_,i)=>i);
  for(const i of indices){
   if(stale())throw Error("Reconstruction canceled or source changed.");
   const region=regions[i],profile=profiles[i],baseline=reference.groups[i+1],crop=componentFrame(regions,i,W,H,profile.detail);
   traceStatus("Reconstructing "+region.name+" · "+(indices.indexOf(i)+1)+" / "+indices.length+" component passes…");
   let part={index:i+1,name:region.name,protect:region.protect,crop,records:[],kind:"empty",paletteChanges:0,seam:null};
   const fallback=reason=>({...part,crop:full,records:baseline,kind:baseline.length?"boundary fallback":"empty",reason});
   try{
    let rgba;
    try{rgba=traceSample(img,crop,regions,i);}catch(e){if(!/Region has no owned samples/.test(e.message))throw e;}
    if(rgba&&rgba.some((v,j)=>j%4===3&&v>=96)){
     const comparison=rgba.slice(),trace=await compositeWorker(rgba,crop.width,crop.height,{colors:profile.colors,minArea:region.protect?1:profile.minArea,removeWhite:profile.removeWhite,smoothing:region.protect?false:profile.smoothing,extended:extendedTrace(profile)},stale);
     let result=trace;
     if(!region.protect){try{result=await refineNativeTrace(trace,comparison,{cancelled:stale});}catch(e){if(stale())throw e;}}
     if(stale())throw Error("Reconstruction canceled or source changed.");
     let records=tracePathRecords(result),paletteChanges=0;
     if(options.palette&&!region.protect){
      const proposed=records.map(p=>({...p,fill:nearestSharedPaint(p.fill,reference.palette)})),changes=proposed.filter((p,j)=>p.fill!==records[j].fill).length;
      if(changes){const before=measureTrace(comparison,rasterCompositeRecords(records,crop.width,crop.height)),after=measureTrace(comparison,rasterCompositeRecords(proposed,crop.width,crop.height));if(after.error<=before.error+.15&&after.alphaError<=before.alphaError&&after.falseOpaque<=before.falseOpaque){records=proposed;paletteChanges=changes;}}
     }
     part={...part,records,kind:"independent",paletteChanges};
     const baselinePixels=rasterCompositeRecords(baseline,w,h),registered=rasterCompositeRecords(records,w,h,{x:crop.sx*w/W,y:crop.sy*h/H,sx:crop.sw*w/(W*crop.width),sy:crop.sh*h/(H*crop.height)});
     const seam=compareSeam(baselinePixels,registered,reference.labels,boundaryBand(reference.labels,w,h,i+1),i+1);part.seam=seam;
     if(options.seams&&!seam.accepted&&baseline.length)part={...fallback("Independent boundary exceeded seam tolerance."),seam};
    }else if(baseline.length)part=fallback("No visible component samples at selected resolution.");
   }catch(e){
    if(stale())throw e;
    if(/No visible pixels to trace/.test(e.message)){if(baseline.length)part=fallback("Component settings removed all visible pixels.");}
    else throw Error(region.name+": "+e.message);
   }
   groups[i+1]=part;await new Promise(resolve=>setTimeout(resolve,0));
  }
  if(stale())throw Error("Reconstruction canceled or source changed.");
  const budget=validateCompositeBudget(groups),svg=node("svg",{viewBox:"0 0 "+W+" "+H});
  // Unassigned first, then later-priority named regions, then earlier owners on top.
  for(const group of [groups[0],...groups.slice(1).reverse()]){
   if(!group.records.length)continue;
   const c=group.crop,g=node("g",{id:"vf-composite-group-"+group.index,"data-vf-label":group.name+(group.protect?" · protected trace":""),transform:"translate("+c.sx+" "+c.sy+") scale("+c.sw/c.width+" "+c.sh/c.height+")"});
   group.records.forEach((p,j)=>g.append(node("path",{id:"vf-composite-"+group.index+"-path-"+j,"data-vf-label":group.name+" / region "+(j+1),d:p.d,fill:p.fill,"fill-rule":p.rule})));
   svg.append(g);
  }
  const text=serial(parse(serial(svg),false,true));if(text.length>650000)throw Error("Composite document exceeds local size budget.");
  const draft={...state,name:treatmentName(state,"Composite reconstruction"),svg:text,effects:{}};
  const independent=groups.filter(g=>g.kind==="independent").length,fallback=groups.filter(g=>g.kind==="boundary fallback").length,empty=groups.slice(1).filter(g=>!g.records.length).length,matched=groups.reduce((n,g)=>n+g.paletteChanges,0);
  const stats=(rebuild?"Selective rebuild · "+regions[index].name+" · other groups retained · ":"Composite · ")+independent+" independent / "+regions.length+" named · "+fallback+" reference fallback · "+empty+" empty · "+budget.paths+" paths · "+matched+" palette matches.";
  const report=groups.map(g=>g.name+": "+g.kind+(g.reason?" ("+g.reason+")":"")+(g.seam?" · seam "+(g.seam.missing+g.seam.added)+" / "+g.seam.samples+" changed samples, tolerance "+g.seam.limit+(g.seam.accepted?"":" · flagged"):"")).join("\n");
  return {session:{source,base,key,profiles,reference,groups},draft,stats,report};
 }
 async function startCompositeTrace(rebuild=false,replaceCommitted=false){
  const source=traceSource();if(!source)return traceStatus("Choose a source image.");
  if($("trace-start").disabled)return;stopTrace();discardTrace();traceBusy(true);
  const token=traceGeneration,base=JSON.stringify(state),index=Number($("trace-guide-list").value),stale=()=>token!==traceGeneration||JSON.stringify(state)!==base||traceSource()!==source;
  try{
   const regions=structuredClone(guideRegions),global=currentTraceProfile();
   if(guideSource!==source||!regions.length)throw Error("Load source preview and add named regions.");
   const img=await imageFromURL(source);
   if(stale()||!img.complete||!img.naturalWidth)throw Error("Source changed or is still loading.");
   let previous=null,original=null,current=null;
   if(replaceCommitted){if(!committedComposite||committedComposite.id!==state.id||committedComposite.session.source!==source)throw Error("No matching committed composite in this session.");original=parse(committedComposite.baselineSVG);current=parse(state.svg);assertReplaceableGroup(current,original,index+1,state.effects);previous={...committedComposite.session,base};}
   const built=await buildComposite(img,regions,global,base,source,stale,rebuild,index,previous);
   if(stale())throw Error("Source or canvas changed.");
   if(replaceCommitted){const proposed=parse(built.draft.svg);replaceRegisteredGroup(current,original,proposed,index+1,state.effects);replaceRegisteredGroup(original,parse(committedComposite.baselineSVG),proposed,index+1,{});traceCandidate={...state,svg:serial(parse(serial(current),false,true)),effects:{...state.effects}};pendingComposite={kind:"replace",session:built.session,baselineSVG:serial(original)};built.stats="Committed component replacement · "+regions[index].name+" · other geometry and effects retained.";}
   else{compositeSession=built.session;traceCandidate=built.draft;pendingComposite={kind:"composite",session:built.session,baselineSVG:built.draft.svg};}
   traceBase=base;traceReference=source;
   $("trace-preview").replaceChildren(materialize(traceCandidate.svg,traceCandidate.effects));$("trace-stats").textContent=built.stats;$("trace-composite-report").textContent=built.report;$("trace-composite-report").hidden=false;$("trace-result").hidden=false;
   traceStatus("Inspect assembled editable components. Apply creates a new draft. Boundary fallback preserves shared reference geometry, not hidden pixels.");
  }catch(e){if(token===traceGeneration){discardTrace();traceStatus(e.message);}}
  finally{if(token===traceGeneration)stopTrace();syncCompositeControls();}
 }
 $("trace-composite-rebuild").onclick=()=>startCompositeTrace(true);
 $("trace-composite-replace").onclick=()=>startCompositeTrace(true,true);
 $("trace-finish-preview").onclick=()=>{
  try{
   if($("trace-start").disabled)throw Error("Wait for the current reconstruction or cancel it.");
   const base=JSON.stringify(state),source=traceSource(),hasPreview=!!pendingComposite&&!!traceCandidate&&traceBase===base&&traceReference===source;
   if(!hasPreview&&(!committedComposite||committedComposite.id!==state.id||committedComposite.session.source!==source))throw Error("Build or apply a matching composite first.");
   const before=hasPreview?traceCandidate:state,context=hasPreview?pendingComposite:{kind:"finish",session:committedComposite.session,baselineSVG:committedComposite.baselineSVG},svg=parse(before.svg);
   const raw={scope:$("trace-finish-scope").value,palette:$("trace-finish-palette").checked,outline:$("trace-finish-outline").checked,includeProtected:$("trace-finish-protected").checked,recipe:$("trace-finish-recipe").value,ink:$("trace-finish-ink").value,weight:Number($("trace-finish-weight").value),lightAngle:Number($("trace-finish-angle").value),intensity:Number($("trace-finish-intensity").value)/100,relight:$("trace-finish-relight").checked};
   const result=applyCompositeFinish(svg,before.effects,raw,Number($("trace-guide-list").value)+1);
   if(!(result.colors||result.lines||result.surfaces||result.relit))throw Error("No eligible finishing changes. Choose a different group or option.");
   const next={...before,svg:serial(parse(serial(svg),false,true)),effects:result.effects};const preview=materialize(next.svg,next.effects);parse(serial(preview));
   traceCandidate=next;pendingComposite=context;traceBase=base;traceReference=source;
   $("trace-preview").replaceChildren(preview);$("trace-stats").textContent="Finish preview · "+result.colors+" palette matches · "+result.lines+" contours · "+result.surfaces+" surfaces · "+result.relit+" relit · "+result.protectedSkipped+" protected groups skipped.";
   $("trace-composite-report").hidden=true;$("trace-result").hidden=false;traceStatus("Inspect the stylized finish. Apply creates a new editable draft; discard leaves the committed artwork unchanged.");syncCompositeControls();
  }catch(e){traceStatus(e.message);}
 };
 $("trace-start").onclick=async()=>{
  if($("trace-engine").value==="guided"&&$("trace-guide-scope").value==="composite")return startCompositeTrace(false);
  const source=traceSource();if(!source)return traceStatus("Load a PNG, JPEG or WebP reference, or choose an AI image candidate first.");
  stopTrace();discardTrace();traceBusy(true);traceStatus("Reconstructing color regions on this device…");
  const token=traceGeneration,base=JSON.stringify(state),reference=source,guided=$("trace-engine").value==="guided",hybrid=$("trace-engine").value!=="native",sourceType=$("trace-source").value;
  const semanticRegions=guided?structuredClone(guideRegions):[],componentOnly=guided&&$("trace-guide-scope").value==="component",componentIndex=Number($("trace-guide-list").value);
  const stale=()=>traceGeneration!==token||JSON.stringify(state)!==base||traceSource()!==reference;
  try{
   if(guided&&(!semanticRegions.length||guideSource!==source))throw Error("Load the current source preview and add at least one named region.");
   const img=sourceType==="candidate"?await imageFromURL(source):$("reference");
   if(stale())throw Error("Canvas or source changed. Trace again.");
   if(!img.complete||!img.naturalWidth)throw Error("Reference is still loading.");
   const component=componentOnly?semanticRegions[componentIndex]:null;if(componentOnly&&!component)throw Error("Select a named component first.");const profile=component?.profile||currentTraceProfile(),crop=component?componentFrame(semanticRegions,componentIndex,img.naturalWidth,img.naturalHeight,profile.detail):null;
   if(guided&&!crop&&profile.detail>320)throw Error("For Precision or Maximum with named regions, choose independent component or composite scope; full-frame guided partition uses a 320 px grid.");
   const long=profile.detail,scale=Math.min(1,long/Math.max(img.naturalWidth,img.naturalHeight)),width=crop?crop.width:Math.max(1,Math.round(img.naturalWidth*scale)),height=crop?crop.height:Math.max(1,Math.round(img.naturalHeight*scale));
   const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)throw Error("Image processing unavailable.");
   if(crop)ctx.drawImage(img,crop.sx,crop.sy,crop.sw,crop.sh,0,0,width,height);else ctx.drawImage(img,0,0,width,height);let rgba=ctx.getImageData(0,0,width,height).data;canvas.width=canvas.height=1;if(crop)rgba=extractComponentRGBA(rgba,width,height,semanticRegions,componentIndex,"source",crop.frame).rgba;const comparison=hybrid?rgba.slice():null;
   const worker=new Worker(new URL("./trace-worker.mjs",import.meta.url),{type:"module"});traceJob=worker;
   worker.onmessage=async({data})=>{
    if(traceJob!==worker||traceGeneration!==token)return;worker.terminate();traceJob=null;
    try{
     if(data.error)throw Error(data.error);if(stale())throw Error("Canvas or source changed. Trace again.");
     let result=data.result;
     if(hybrid&&!component?.protect){
      traceStatus("Checking compact Bézier alternatives against the original pixels…");
      try{const protectedIds=result.semantic?result.semantic.regionGroups.flatMap((n,i)=>result.semantic.groups[n].protect?["vf-trace-"+i]:[]):[],protectedMask=guided&&!crop?partitionSemanticRegions(width,height,semanticRegions).protectedMask:null;result=await refineNativeTrace(result,comparison,{cancelled:stale,protectedIds,protectedMask});}catch(e){if(stale())throw e;result={...result,hybrid:{reason:"Precision refinement unavailable; native trace retained.",attempted:0,accepted:0}};}
     }
     if(stale())throw Error("Canvas or source changed. Trace again.");
     const svg=parse(result.svg,true,true);let semanticCount=result.semantic?groupSemanticTrace(svg,result.semantic):0;if(crop){const group=groupLabel(component.name+(component.protect?" · protected trace":""),{transform:"translate("+crop.sx+" "+crop.sy+") scale("+crop.sw/width+" "+crop.sh/height+")"});for(const path of [...svg.querySelectorAll("path")])group.append(path);svg.append(group);svg.setAttribute("viewBox","0 0 "+crop.sourceWidth+" "+crop.sourceHeight);semanticCount=1;}traceCandidate={...state,name:crop?treatmentName(state,component.name+" component"):sourceType==="candidate"?treatmentName(state,"Reconstructed image"):state.name,svg:serial(parse(serial(svg))),effects:{}};traceBase=base;traceReference=reference;
     $("trace-preview").replaceChildren(parse(traceCandidate.svg,true));const m=result.hybrid;
     $("trace-stats").textContent=(crop?"Independent component crop · "+crop.sw+" × "+crop.sh+" source pixels · ":semanticCount?semanticCount+" named groups · ":"")+result.regions+" regions · "+result.colors+" palette colors · "+result.width+" × "+result.height+" sampling grid · "+(m?m.accepted+" / "+m.attempted+" refined contours · "+m.reason+(m.bytesBefore?" "+Math.round(100*(1-m.bytesAfter/m.bytesBefore))+"% smaller trace.":""):result.commands+" boundary points.");
     $("trace-result").hidden=false;traceStatus(crop?"Inspect the independent, registered component draft. Apply replaces the current artwork as an undoable new draft; it does not merge other groups.":"Inspect the editable reconstruction before applying. Fine detail and partial opacity may differ from the raster source.");
    }catch(e){if(traceGeneration===token){discardTrace();traceStatus(e.message);}}
    finally{if(traceGeneration===token)stopTrace();}
   };
   worker.onerror=()=>{if(traceJob===worker){stopTrace();discardTrace();traceStatus("Browser reconstruction failed. Try lower detail.");}};
   worker.postMessage({rgba:rgba.buffer,width,height,options:{colors:profile.colors,minArea:component?.protect?1:profile.minArea,removeWhite:profile.removeWhite,smoothing:component?.protect?false:profile.smoothing,extended:extendedTrace(profile),...(guided&&!crop?{semanticRegions}:{})}},[rgba.buffer]);
  }catch(e){if(traceGeneration===token){stopTrace();discardTrace();traceStatus(e.message);}}
 };
 $("trace-apply").onclick=()=>{if(!traceCandidate||JSON.stringify(state)!==traceBase||traceSource()!==traceReference){discardTrace();return traceStatus("Candidate is stale. Trace the current source again.");}const next=traceCandidate,ai=$("trace-source").value==="candidate",guided=$("trace-engine").value==="guided",context=pendingComposite;compositeSession=null;discardTrace();if(guided||context)next.id=uid();if(!ai){$("reference-opacity").value=0;$("reference").style.opacity=0;}else{if(!context||context.kind==="composite")clearAI();next.id=uid();}try{commit(next,null);}catch(e){traceStatus(e.message);return;}committedComposite=context?{id:state.id,session:context.session,baselineSVG:context.baselineSVG}:null;syncCompositeControls();traceStatus(context?"Composite draft applied. Undo restores prior artwork; untouched registered groups can be selectively replaced in this session.":ai?"Editable reconstruction applied as a new local draft. Undo restores prior artwork.":"Editable reconstruction applied. Original reference retained for optional AI review.");};
 // Dedicated navigation mode avoids conflicting with Pencil drawing or node drags.
 const navPoints=new Map();let navStart=null;
 const vp=$("viewport");
 function viewAnchor(x,y){const svg=$("stage").querySelector("svg"),m=svg?.getScreenCTM();if(!m)return null;const p=svg.createSVGPoint();p.x=x;p.y=y;return p.matrixTransform(m.inverse());}
 function keepViewAnchor(p,x,y){const svg=$("stage").querySelector("svg"),m=svg?.getScreenCTM();if(!p||!m)return;const q=p.matrixTransform(m);vp.scrollLeft+=q.x-x;vp.scrollTop+=q.y-y;}
 function turnView(delta){const r=vp.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,p=viewAnchor(x,y);viewRotation=normalizeViewAngle(viewRotation+delta);fit();keepViewAnchor(p,x,y);drawNodes();}
 function navSnapshot(){
  const p=[...navPoints.values()];if(!p.length){navStart=null;return;}
  const v=p.length===1?{...p[0],d:0,angle:0}:viewPair(p[0],p[1]);navStart={...v,zoom:Number($("zoom").value),rotation:viewRotation,left:vp.scrollLeft,top:vp.scrollTop,anchor:viewAnchor(v.x,v.y)};
 }
 vp.addEventListener("pointerdown",e=>{if(document.body.classList.contains("experience")&&e.pointerType==="touch")return;const touchSelect=isPhone()&&mode==="select"&&e.pointerType==="touch";if((mode!=="pan"&&!touchSelect)||navPoints.size>=2||e.button>0)return;if(!touchSelect||navPoints.size){e.preventDefault();}vp.setPointerCapture(e.pointerId);navPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});navSnapshot();});
 vp.addEventListener("pointermove",e=>{if(document.body.classList.contains("experience")&&e.pointerType==="touch")return;if((mode!=="pan"&&!(isPhone()&&mode==="select"&&e.pointerType==="touch"))||!navPoints.has(e.pointerId)||!navStart)return;e.preventDefault();navPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});const p=[...navPoints.values()];if(p.length===1){if(mode!=="pan")return;vp.scrollLeft=navStart.left+navStart.x-p[0].x;vp.scrollTop=navStart.top+navStart.y-p[0].y;return;}const v=viewPair(p[0],p[1]);if(navStart.d<4)return;const next=viewGesture(navStart,v,{rotate:$("gesture-rotate").checked,zoom:$("gesture-zoom").checked});$("zoom").value=next.zoom;viewRotation=next.angle;fit();keepViewAnchor(navStart.anchor,v.x,v.y);drawNodes();});
 function endNav(e){if(navPoints.delete(e.pointerId))navSnapshot();}
 vp.addEventListener("pointerup",endNav);vp.addEventListener("pointercancel",endNav);vp.addEventListener("lostpointercapture",endNav);
 $("pan-mode").onclick=()=>{navPoints.clear();navStart=null;setMode("pan");};

 // Experience touch ownership: use the existing viewport transform, never mutate artwork for navigation.
 // A first finger can edit; a second finger cancels its uncommitted preview before navigation.
 // Pen strokes take precedence over touch. Palm contacts never produce history commands.
 const experienceTouches=new Map(),experiencePens=new Set(),ignoredTouches=new Set();
 let touchSession=null,touchHistoryTimer=null,inkHoldTimer=null,inkPickArmed=false,inkPickPointer=null,inkPickEpoch=0;
 const inkGuide=document.createElement("div");inkGuide.id="canvas-ink-guide";inkGuide.hidden=true;inkGuide.setAttribute("aria-hidden","true");inkGuide.textContent="Pick ink";document.body.append(inkGuide);
 function showInkGuide(p){inkGuide.style.left=p.x+"px";inkGuide.style.top=p.y+"px";inkGuide.hidden=false;}
 function hideInkGuide(){inkGuide.hidden=true;}
 // Color sampling uses the canonical artwork composite and ink control; it never edits source geometry or history.
 function stopInkHold(){if(inkHoldTimer!==null){clearTimeout(inkHoldTimer);inkHoldTimer=null;}}
 function canHoldInk(){return canvasFirstStudio()&&!colorDropBusy&&document.body.dataset.experienceInkHold!=="off"&&["draw","brush","raster-paint"].includes(mode)&&!rasterSelectionArmed&&!rasterFillArmed&&!rasterClone&&!rasterSmudge&&!layerPickMode&&!selectionRefinement&&!rasterColorSelectionBusy&&!(mode==="raster-paint"&&$("raster-mask-target").value==="mask");}
 function clearInkPick(){stopInkHold();inkPickArmed=false;inkPickPointer=null;++inkPickEpoch;vp.classList.remove("ink-sampling");hideInkGuide();}
 async function sampleCanvasInk(e){
  const live=$("stage").querySelector("svg"),base=state,epoch=++inkPickEpoch,tool=mode,scope=layerIsolation?.id??null;
  const inkBefore=[$("pen-color").value,$("brush-color").value],rawLayer=layerRasterFocus&&document.body.dataset.experienceInkSource==="layer"?rasterSelected:null;let canvas;
  const valid=()=>epoch===inkPickEpoch&&state===base&&mode===tool&&canvasFirstStudio()&&(layerIsolation?.id??null)===scope&&inkBefore[0]===$("pen-color").value&&inkBefore[1]===$("brush-color").value&&rawLayer===(layerRasterFocus&&document.body.dataset.experienceInkSource==="layer"?rasterSelected:null);
  try{
   if(!live||!canvasFirstStudio())return;
   if(rawLayer){
    const el=lookup(parse(base.svg),rawLayer),mounted=lookup(live,rawLayer);if(!el||!mounted||el.closest('[display="none"],[visibility="hidden"]'))throw Error("Choose a visible raster layer.");
    const q=localPoint(e,mounted),box=rasterBox(el),{width:w,height:h}=rasterDimensions(el),x=Math.floor((q.x-box[0])*w/box[2]),y=Math.floor((q.y-box[1])*h/box[3]);
    if(x<0||y<0||x>=w||y>=h)throw Error("Choose a color inside the active paint layer.");
    const tiled=isTiledRaster(el),tile=tiled?[...el.children].find(t=>t.getAttribute("data-vf-tile")===Math.floor(x/RASTER_TILE_EDGE)+" "+Math.floor(y/RASTER_TILE_EDGE)):el;
    if(!tile)throw Error("No pigment at this point on the active layer.");
    const image=await imageFromURL(tile.getAttribute("href"));if(!valid())return;
    canvas=rasterCanvasNew(1,1);const ctx=canvas.getContext("2d",{willReadFrequently:true});ctx.drawImage(image,tiled?x%RASTER_TILE_EDGE:x,tiled?y%RASTER_TILE_EDGE:y,1,1,0,0,1,1);const rgba=ctx.getImageData(0,0,1,1).data;if(!rgba[3])throw Error("No pigment at this point on the active layer.");
    const color="#"+Array.from(rgba.slice(0,3),v=>v.toString(16).padStart(2,"0")).join("");document.dispatchEvent(new CustomEvent("inklith-canvas-ink-picked",{detail:{color}}));status("Sampled active-layer ink "+color.toUpperCase()+" · before compositing.");return;
   }
   const p=point(e,live),svg=$("show-effects").checked&&!["move","nodes"].includes(mode)?materialize(base.svg,base.effects):renderLayerClips(parse(base.svg)),vb=parseViewBox(svg.getAttribute("viewBox"));
   if(p.x<vb[0]||p.y<vb[1]||p.x>=vb[0]+vb[2]||p.y>=vb[1]+vb[3])throw Error("Choose a color inside the artwork.");
   if(scope){const source=parse(base.svg),g=lookup(source,scope);for(const child of svg.children){const owner=lookup(source,child.getAttribute("data-vf-owner"));if(!["defs","title","desc"].includes(child.localName)&&child.id!==scope&&!(owner&&g?.contains(owner)))child.setAttribute("display","none");}}
   // Bounded display-composite raster; sample with the same viewBox/transform as the visible paper.
   const ratio=Math.min(4096/Math.max(vb[2],vb[3]),Math.sqrt(8000000/(vb[2]*vb[3]))),w=Math.max(1,Math.round(vb[2]*ratio)),h=Math.max(1,Math.round(vb[3]*ratio));
   canvas=await rasterCanvas(svg,w,h);
   if(!valid())return;
   const rgba=canvas.getContext("2d").getImageData(Math.min(w-1,Math.floor((p.x-vb[0])*w/vb[2])),Math.min(h-1,Math.floor((p.y-vb[1])*h/vb[3])),1,1).data;
   if(rgba[3]===0)throw Error("No pigment at this point. Choose a visible mark.");
   // The paper is white; match its visible composite, not a transparent hidden color.
   const paper=getComputedStyle($("paper")).backgroundColor.match(/[\d.]+/g)?.map(Number)||[255,255,255];
   const color="#"+Array.from(rgba.slice(0,3),(v,i)=>Math.round(v*rgba[3]/255+(paper[i]??255)*(1-rgba[3]/255)).toString(16).padStart(2,"0")).join("");
   document.dispatchEvent(new CustomEvent("inklith-canvas-ink-picked",{detail:{color}}));status("Sampled ink "+color.toUpperCase()+" · ready to draw.");
  }catch(error){if(epoch===inkPickEpoch)status("Color sample: "+error.message);}finally{if(canvas)canvas.width=canvas.height=1;}
 }
 // A color drop is a deliberate single transaction, not a paint stroke. Keep the selected layer/creation tool.
 let colorDrop=null,colorDropTap=null,colorDropBusy=false;
 function clearColorDrop(message=""){colorDrop=colorDropTap=null;vp.classList.remove("ink-dropping");if(message)status(message);}
 function colorDropContext(color){if(!canvasFirstStudio()||vp.hidden||!/^#[0-9a-f]{6}$/i.test(color||"")||colorDropBusy||rasterStroke||brushActive||draw||drag||transformDrag||sculptDrag||rasterColorSelectionBusy||selectionRefinement)return null;
  return {color,base:state,tool:mode,raster:layerRasterFocus?rasterSelected:null,drawing:drawingFocus,isolated:layerIsolation?.id??null};
 }
 function armColorDrop(color,tap=false){
  clearInkPick();clearColorDrop();const q=colorDropContext(color);if(!q){status("Finish the current artwork edit before filling.");return false;}
  colorDrop=q;colorDropTap=tap?q:null;vp.classList.add("ink-dropping");status(q.raster?"Drop ink inside the active paint layer · reference and fill tolerance apply.":"Drop ink onto one visible solid-filled vector shape.");return true;
 }
 async function finishColorDrop(event){
  const q=colorDrop;clearColorDrop();if(!q||colorDropBusy)return;
  if(q.base!==state||q.tool!==mode||q.raster!==(layerRasterFocus?rasterSelected:null)||q.drawing!==drawingFocus||q.isolated!==(layerIsolation?.id??null)||!canvasFirstStudio())return status("Artwork or target changed. Ink drop cancelled.");
  const live=$("stage").querySelector("svg"),hit=document.elementFromPoint(event.clientX,event.clientY);
  if(!live||!hit||!live.contains(hit))return status("Drop ink inside the artwork.");
  const p=point(event,live),vb=parseViewBox(live.getAttribute("viewBox"));if(p.x<vb[0]||p.y<vb[1]||p.x>=vb[0]+vb[2]||p.y>=vb[1]+vb[3])return status("Drop ink inside the artwork.");
  colorDropBusy=true;
  try{
   if(q.raster){
    if($("raster-mask-target").value==="mask")throw Error("Select the paint content, not its mask, before dropping color.");
    if(await fillRasterAt(event,live,{ink:q.color,direct:true}))document.dispatchEvent(new CustomEvent("inklith-canvas-ink-picked",{detail:{color:q.color}}));
   }else{
    const id=hit.closest?.(shapes)?.id,svg=parse(q.base.svg),el=lookup(svg,id);
    if(!el||!regions(svg).includes(el)||el.closest('[data-vf-owner],[display="none"],[visibility="hidden"]')||q.isolated&&!lookup(svg,q.isolated)?.contains(el))throw Error("Choose a visible, editable, solid-filled vector shape.");
    if(lockChain(el,svg).some(n=>isLayerLocked(n.id)))throw Error("The target component or layer is locked.");
    const fill=el.getAttribute("fill");
    if(!["rect","circle","ellipse","polygon","path"].includes(el.localName)||el.localName==="path"&&!/[zZ]\s*$/.test(el.getAttribute("d")||"")||!fill||fill==="none"||fill==="transparent"||/^url\(/i.test(fill)||el.hasAttribute("data-vf-family")||q.base.effects[id])throw Error("Color drop preserves linked colors, gradients, open contours and material effects. Use the component color tools to change those.");
    if(fill.toLowerCase()===q.color.toLowerCase())return status("That shape already uses this ink.");
    el.setAttribute("fill",q.color);commit({...state,svg:serial(parse(serial(svg)))},selected);
    document.dispatchEvent(new CustomEvent("inklith-canvas-ink-picked",{detail:{color:q.color}}));status("Filled "+label(el)+" · editable shape retained. Undo restores its prior ink.");
   }
  }catch(error){status("Ink drop: "+error.message);}finally{colorDropBusy=false;}
 }
 document.addEventListener("inklith-color-drop-start",e=>{if(!armColorDrop(e.detail?.color))e.preventDefault();});
 document.addEventListener("inklith-color-drop-end",e=>finishColorDrop(e.detail));
 document.addEventListener("inklith-color-drop-cancel",()=>clearColorDrop("Ink drop cancelled."));
 document.addEventListener("inklith-arm-color-fill",e=>armColorDrop(e.detail?.color,true));
 // Explicit tap-to-fill uses the same operation and consumes the pointer without creating a stroke.
 let colorDropTapPointer=null;
 vp.addEventListener("pointerdown",e=>{if(!colorDropTap||e.button!==0||!e.target.closest?.("#stage svg"))return;if(colorDropTapPointer!==null){clearColorDrop();colorDropTapPointer=null;swallow(e);return;}colorDropTapPointer=e.pointerId;swallow(e);try{vp.setPointerCapture(e.pointerId);}catch{}},{capture:true});
 for(const type of ["pointerup","pointercancel","lostpointercapture"])vp.addEventListener(type,e=>{if(colorDropTapPointer!==e.pointerId)return;colorDropTapPointer=null;swallow(e);if(type==="pointerup")finishColorDrop(e);else clearColorDrop("Ink drop cancelled.");},{capture:true});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&(colorDrop||colorDropTapPointer!==null)){colorDropTapPointer=null;clearColorDrop("Ink drop cancelled.");e.preventDefault();e.stopImmediatePropagation();}},true);
 document.addEventListener("inklith-arm-canvas-ink",()=>{if(!canvasFirstStudio())return;clearInkPick();inkPickArmed=true;vp.classList.add("ink-sampling");status("Pick a color from the artwork · tap or click the canvas. Escape cancels.");});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&(inkPickArmed||inkPickPointer!==null)){clearInkPick();e.preventDefault();e.stopImmediatePropagation();status("Color sampling cancelled.");}},true);
 function scheduleInkHold(s,e){
  stopInkHold();if(!canHoldInk()||!e.target.closest?.("#stage svg")||s.peak!==1)return;
  inkHoldTimer=setTimeout(()=>{inkHoldTimer=null;if(touchSession!==s||s.cancelled||s.released||s.peak!==1||s.travel>TOUCH_TAP_TRAVEL||experiencePens.size||s.mode!==mode||!canHoldInk())return;
   cancelTouchEdit();s.inkHeld=true;vp.classList.add("ink-sampling");showInkGuide([...experienceTouches.values()][0].current);status("Color picker · slide to a color, release to sample.");
  },Math.max(300,Math.min(1000,Number(document.body.dataset.experienceInkDelay)||500)));
 }
 function stopTouchHistory(){if(touchHistoryTimer!==null){clearTimeout(touchHistoryTimer);touchHistoryTimer=null;}}
 function historyHoldAction(s){
  return touchHistoryHoldAction({peak:s.peak,contacts:experienceTouches.size,travel:s.travel,cancelled:s.cancelled||s.mode!==mode||experiencePens.size>0||!experienceActive()||document.body.dataset.activeWorkspace!=="studio",released:s.released,enabled:document.body.dataset.experienceHistoryHold!=="off",quickHold:document.body.dataset.experienceQuickGesture==="hold"});
 }
 function scheduleTouchHistory(s,delay=TOUCH_HOLD_MS){
  stopTouchHistory();if(!historyHoldAction(s))return;
  touchHistoryTimer=setTimeout(()=>{
   touchHistoryTimer=null;if(touchSession!==s)return;
   const action=historyHoldAction(s);if(!action)return;
   // Consume the hold even when history is exhausted or a lock blocks the next step.
   s.historyHeld=true;
   const btn=$(action),before=state;
   if(btn.disabled)return;
   btn.click();if(state===before)return;
   status(action==="undo"?"Undo · two-finger hold":"Redo · three-finger hold");
   if(touchSession===s&&historyHoldAction(s)===action)scheduleTouchHistory(s,TOUCH_REPEAT_MS);
  },delay);
 }
 const experienceActive=()=>document.body.classList.contains("experience");
 const touchNavigationOnly=()=>document.body.dataset.experienceFingerInput==="navigate"||mode==="pan";
 const swallow=e=>{if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();};
 function touchPoint(e){return {x:e.clientX,y:e.clientY};}
 function touchSnapshot(){
  const points=[...experienceTouches.values()].map(p=>p.current);
  if(!points.length||!touchSession)return;
  const v=points.length===1?{...points[0],d:0,angle:0}:viewPair(points[0],points[1]);
  touchSession.base={...v,zoom:Number($("zoom").value),rotation:viewRotation,left:vp.scrollLeft,top:vp.scrollTop,anchor:viewAnchor(v.x,v.y)};
 }
 function cancelTouchEdit(restoreSelection=true){cancelRasterSelectionGesture();
  if(!touchSession?.editing)return;
  const prior=touchSession;prior.editing=false;layerPickGesture=null;
  cancelRasterStroke();cancelBrush();
  if(sculptDrag)finishSculptDrag({pointerId:sculptDrag.id},true);
  if(draw){draw.path.remove();draw=null;}
  drag=null;transformDrag=null;
  if(restoreSelection){selected=prior.selected;layerSet=new Set(prior.layers);}render();
 }
 function updateTouch(e){
  const p=experienceTouches.get(e.pointerId);if(!p||!touchSession)return;
  p.current=touchPoint(e);touchSession.travel=Math.max(touchSession.travel,Math.hypot(p.current.x-p.start.x,p.current.y-p.start.y));
 }
 vp.addEventListener("pointerdown",e=>{
  if(!experienceActive()||e.button>0||e.target.closest?.("#clone-desk"))return;
  ++inkPickEpoch;
  if(inkPickArmed&&e.target.closest?.("#stage svg")){
   if(inkPickPointer!==null){clearInkPick();swallow(e);return;}
   inkPickPointer=e.pointerId;showInkGuide(touchPoint(e));swallow(e);try{vp.setPointerCapture(e.pointerId);}catch{}return;
  }
  if(e.pointerType==="pen"){
   stopInkHold();
   if(touchSession){stopTouchHistory();cancelTouchEdit();touchSession.cancelled=true;hideInkGuide();vp.classList.remove("ink-sampling");}
   experiencePens.add(e.pointerId);return;
  }
  if(e.pointerType!=="touch")return;
  if(experiencePens.size){ignoredTouches.add(e.pointerId);swallow(e);try{vp.setPointerCapture(e.pointerId);}catch{}return;}
  if(!touchSession)touchSession={started:performance.now(),peak:0,travel:0,cancelled:false,released:false,editing:!touchNavigationOnly(),selected,layers:[...layerSet],mode,base:null};
  const s=touchSession;
  if(s.released||s.mode!==mode||s.historyHeld)s.cancelled=true;
  const point=touchPoint(e);experienceTouches.set(e.pointerId,{start:point,current:point});s.peak=Math.max(s.peak,experienceTouches.size);
  if(s.peak>=2){stopInkHold();if(s.inkHeld){s.cancelled=true;vp.classList.remove("ink-sampling");hideInkGuide();}cancelTouchEdit();}
  if(s.peak>4)s.cancelled=true;
  if(s.peak>1||!s.editing||s.cancelled){
   swallow(e);try{vp.setPointerCapture(e.pointerId);}catch{}
  }
  if(!s.cancelled&&s.peak<=2)touchSnapshot();
  scheduleTouchHistory(s);if(s.peak===1)scheduleInkHold(s,e);
 },{capture:true});
 vp.addEventListener("pointermove",e=>{
  if(inkPickPointer===e.pointerId){showInkGuide(touchPoint(e));swallow(e);return;}
  if(!experienceActive()||e.pointerType!=="touch")return;
  if(experiencePens.size||ignoredTouches.has(e.pointerId)){swallow(e);return;}
  if(!experienceTouches.has(e.pointerId)||!touchSession)return;
  const s=touchSession;updateTouch(e);if(s.inkHeld&&!s.cancelled)showInkGuide(touchPoint(e));if(s.travel>TOUCH_TAP_TRAVEL){stopTouchHistory();stopInkHold();}
  if(s.editing&&s.peak===1&&!s.cancelled&&s.mode===mode)return;
  swallow(e);
  if(s.inkHeld||s.historyHeld||s.cancelled||s.released||s.mode!==mode||s.peak>2||s.travel<=TOUCH_TAP_TRAVEL||!s.base)return;
  const points=[...experienceTouches.values()].map(p=>p.current),a=s.base;
  if(points.length===1){vp.scrollLeft=a.left+a.x-points[0].x;vp.scrollTop=a.top+a.y-points[0].y;return;}
  if(points.length!==2||a.d<4)return;
  const v=viewPair(points[0],points[1]),next=viewGesture(a,v,{rotate:$("gesture-rotate").checked,zoom:$("gesture-zoom").checked});
  $("zoom").value=next.zoom;viewRotation=next.angle;fit();keepViewAnchor(a.anchor,v.x,v.y);drawNodes();
 },{capture:true});
 function finishExperienceTouch(e,cancel=false){
  if(inkPickPointer===e.pointerId){inkPickArmed=false;inkPickPointer=null;vp.classList.remove("ink-sampling");hideInkGuide();swallow(e);if(!cancel)sampleCanvasInk(e);return;}
  if(e.pointerType!=="touch"||!experienceActive())return;
  if(ignoredTouches.delete(e.pointerId)){swallow(e);return;}
  if(!experienceTouches.has(e.pointerId)){if(experiencePens.size)swallow(e);return;}
  const s=touchSession;if(!s)return;stopTouchHistory();stopInkHold();updateTouch(e);if(cancel||s.mode!==mode)s.cancelled=true;
  const forward=s.editing&&s.peak===1&&!s.cancelled;
  if(!forward){if(s.editing)cancelTouchEdit();swallow(e);}
  experienceTouches.delete(e.pointerId);s.released=true;
  if(experienceTouches.size)return;
  touchSession=null;if(s.inkHeld){vp.classList.remove("ink-sampling");hideInkGuide();if(!s.cancelled&&!experiencePens.size)sampleCanvasInk(e);return;}if(s.historyHeld)return;
  const action=touchGestureAction({peak:s.peak,travel:s.travel,elapsed:performance.now()-s.started,cancelled:s.cancelled||experiencePens.size>0,quickHold:document.body.dataset.experienceQuickGesture==="hold"});
  if(action==="undo"||action==="redo"){const btn=$(action),before=state;if(!btn.disabled){btn.click();if(before!==state)status(action==="undo"?"Undo · two-finger tap":"Redo · three-finger tap");}}
  else if(action==="quick")document.dispatchEvent(new Event("inklith-experience-quick"));
  else if(action==="focus"&&document.body.dataset.activeWorkspace==="studio")document.dispatchEvent(new Event("inklith-experience-focus"));
 }
 vp.addEventListener("pointerup",e=>finishExperienceTouch(e),{capture:true});
 vp.addEventListener("pointercancel",e=>finishExperienceTouch(e,true),{capture:true});
 vp.addEventListener("lostpointercapture",e=>{if(inkPickPointer===e.pointerId||experienceTouches.has(e.pointerId)||ignoredTouches.has(e.pointerId))finishExperienceTouch(e,true);},{capture:true});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])window.addEventListener(event,e=>{if(e.pointerType==="pen")experiencePens.delete(e.pointerId);});
 window.addEventListener("blur",()=>{clearInkPick();stopTouchHistory();if(touchSession){cancelTouchEdit();touchSession=null;}experienceTouches.clear();experiencePens.clear();ignoredTouches.clear();});
 // Reset transient contacts on workspace/mode changes and on classic fallback.
 let experienceRoute="";
 const touchRouteObserver=new MutationObserver(()=>{
  const b=document.body,key=[b.classList.contains("experience"),b.dataset.activeWorkspace,b.dataset.activePanel,b.dataset.experienceFingerInput,b.dataset.experienceQuickGesture,b.dataset.experienceHistoryHold,b.dataset.experienceInkHold,b.dataset.experienceInkDelay].join("/");
  if(key===experienceRoute)return;experienceRoute=key;clearInkPick();if(colorDrop)clearColorDrop();
  if(touchSession){stopTouchHistory();cancelTouchEdit(false);touchSession.cancelled=true;}
  if(!experienceActive()){experienceTouches.clear();ignoredTouches.clear();touchSession=null;experiencePens.clear();}
 });
 touchRouteObserver.observe(document.body,{attributes:true,attributeFilter:["class","data-activeWorkspace","data-activePanel","data-active-workspace","data-active-panel","data-experience-finger-input","data-experience-quick-gesture","data-experience-history-hold","data-experience-ink-hold","data-experience-ink-delay"]});



 $("ai-refine").onclick=async()=>{if(document.body.classList.contains("experience")&&document.body.dataset.directorUnavailable==="true")return aiMessage("Private generation unavailable. No paid request sent.");
  if(!aiCandidate||JSON.stringify(state)!==aiBase){clearAI();return aiMessage("Candidate is stale. Request a fresh proposal.");}
  const originalKey=aiBase,base=structuredClone(aiMaster||aiCandidate),oldSummary=$("ai-summary").textContent,scope=aiScope,requestSelected=scope||"";
  const stage=$("ai-construction-pass").value;const task=$("ai-refine-mode").value;if(stage&&(task!=="edit"||scope||!Object.hasOwn(CONSTRUCTION_STAGES,stage)||stage==="structure"))return aiMessage("Choose an unrestricted vector refinement before running a construction pass. No paid request sent.");if(task==="reconstruct"&&scope)return aiMessage("Protected-region candidates cannot be rebuilt. Request an unrestricted proposal first. No paid request sent.");
  const direction=$("ai-refine-prompt").value.trim()||(stage?"Perform the selected construction pass while preserving the approved brief.":"Improve the proposed artwork while preserving the requested composition and protected regions. Correct visible construction defects and retain deliberate color architecture.");
  if(hasEmbeddedRaster(base.svg)||base.svg.length>180000)return aiMessage("Candidate exceeds refinement limits or contains local-only raster layers.");
  setBusy(true);$("ai-refine").disabled=true;$("ai-apply").disabled=true;$("ai-discard").disabled=true;aiMessage(stage?"Running "+CONSTRUCTION_STAGES[stage].label+" · one paid request…":task==="reconstruct"?"Requesting one paid whole-art reconstruction…":"Requesting one paid render-informed refinement…");let control=null;
  try{
   const images=[await scenePreview(base)];
   if($("ai-reference").checked&&!$("reference").hidden&&$("reference").complete&&$("reference").naturalWidth)images.push(jpegPreview($("reference")));
   const context=directorRegionContext(base,requestSelected);
   const guide=aiFinishRequest?.artDirection||"";const prompt=composeBrief("Review this unaccepted candidate against the original direction: "+aiOriginalPrompt+"\nRefinement direction: "+direction,guide);
   control=aiSignal(task==="reconstruct"?630000:450000);const data=await api("/api/ai/propose",{method:"POST",signal:control.signal,headers:{"Content-Type":"application/json"},body:JSON.stringify({mode:task,prompt,svg:base.svg,context,selected:requestSelected,selectedOnly:!!scope,images,portfolio:aiPortfolio,...aiFinishRequest,...(stage?{stage}:{})})});
   if(JSON.stringify(state)!==originalKey)throw Error("Original canvas changed; discard the stale proposal.");
   const next=candidateFromProposal(data.proposal,base,task,scope);await assertVisibleVectorCandidate(next,task);
   if(next){const rendered=await renderAIFinish(next,aiFinishRequest,aiLocalAssets);if(JSON.stringify(state)!==originalKey)throw Error("Original canvas changed during local rendering.");const changed=next.svg!==base.svg||JSON.stringify(next.effects)!==JSON.stringify(base.effects);aiAudit=null;aiMaster=next;aiFinished=rendered.finished;aiFinishNote=rendered.note;aiConstructionStages=task==="reconstruct"?[]:constructionProgress(aiConstructionStages,stage,changed);syncConstructionReview();showAICandidateView(true);}
   $("ai-summary").textContent=data.proposal.summary;const u=data.usage||{};$("ai-usage").textContent=(data.model||"AI")+" · "+(u.input_tokens??"unknown")+" input / "+(u.output_tokens??"unknown")+" output tokens (latest request)."+(data.referenceIds?.length?" · References: "+data.referenceIds.map(r=>r.name).join(", "):"");
   if(next&&directorGalleryIndex>=0&&directorGallery[directorGalleryIndex]?.base===aiBase){directorGallery[directorGalleryIndex]=captureDirectorCandidate();syncCandidateGallery();}
   aiMessage(next?(aiFinishNote&&!aiFinished?aiFinishNote:"Refined candidate ready. Original remains unchanged."):"Review returned no changes; previous candidate retained.");
  }catch(e){aiMessage("Refinement failed: "+e.message+" Previous candidate retained if still current.");}
  finally{control?.dispose();setBusy(false);$("ai-discard").disabled=false;if(aiCandidate&&JSON.stringify(state)===aiBase){$("ai-apply").disabled=false;$("ai-refine").disabled=false;}else clearAI();}
 };


 // Optional audited, self-hosted browser bundle. The editor remains functional without it.
 let vendor=null,vendorAttempt=null;
 function loadVendor(){if(!vendorAttempt)vendorAttempt=import(new URL("./vendor/graphics.mjs",import.meta.url).href).then(m=>{vendor=m;showRamp();return m;}).catch(()=>null);return vendorAttempt;}
 function penOutline(points,width){if(vendor?.pressureOutline){try{return vendor.pressureOutline(points,width)||strokeOutline(points,width);}catch{}}return strokeOutline(points,width);}
 $("deform-apply").onclick=()=>edit(el=>{if(el.localName!=="path")throw Error("Choose a path to deform.");const s=editablePath(el.getAttribute("d"));if(!s||s.length>5000)throw Error("Use a bounded absolute M/L/C/Q/Z path.");el.setAttribute("d",formatEditablePath(deformSegments(s,Number($("deform-amount").value)/100,$("deform-kind").value)));},"Organic deformation applied.");
 function curveSettings(){return {stops:Number($("curve-stops").value),shadow:Number($("curve-shadow").value)/100,light:Number($("curve-light").value)/100,shift:Number($("ramp-shift").value),highlightShift:Number($("curve-highlight-shift").value),chroma:Number($("ramp-chroma").value)/100,shape:Number($("curve-shape").value)/100,shadowChroma:Number($("curve-shadow-chroma").value)/100,lightChroma:Number($("curve-light-chroma").value)/100};}
 function currentRamp(){return chromaCurve($("ramp-base").value,curveSettings()).map(x=>x.hex);}
 function showRamp(){const points=chromaCurve($("ramp-base").value,curveSettings()),values=points.map(p=>p.hex);$("ramp-swatches").replaceChildren(...values.map(color=>{const s=document.createElement("span");s.style.background=color;s.title=color;return s;}));$("ramp-swatches").setAttribute("aria-label",values.join(", ")+" (gamut-mapped OKLCH)");
  const chart=$("curve-chart");if(chart){chart.replaceChildren();for(let i=0;i<=4;i++)chart.append(node("line",{x1:12,x2:288,y1:12+i*26,y2:12+i*26,stroke:"#626269","stroke-width":.5}));
   for(const [key,color,scale] of [["l","#F3EFE8",1],["c","#F26C48",.4]]){const coords=points.map(p=>[12+276*p.offset,116-104*Math.max(0,Math.min(1,p[key]/scale))]);chart.append(node("polyline",{points:coords.map(p=>p.join(",")).join(" "),fill:"none",stroke:color,"stroke-width":2}));for(const [x,y] of coords)chart.append(node("circle",{cx:x,cy:y,r:2.5,fill:color}));}
   $("curve-values").textContent=values.join(" · ");}}
 for(const id of ["ramp-base","ramp-shift","ramp-chroma","curve-stops","curve-shadow","curve-light","curve-highlight-shift","curve-shape","curve-shadow-chroma","curve-light-chroma","curve-angle"])$(id).oninput=()=>{showRamp();loadVendor();};
 $("ramp-apply").onclick=()=>edit((el,svg)=>{const colors=currentRamp(),id=uid(),angle=Number($("curve-angle").value)*Math.PI/180,g=$("curve-type").value==="radial"?node("radialGradient",{id,cx:"45%",cy:"35%",r:"70%"}):node("linearGradient",{id,x1:(50-50*Math.cos(angle))+"%",y1:(50-50*Math.sin(angle))+"%",x2:(50+50*Math.cos(angle))+"%",y2:(50+50*Math.sin(angle))+"%"});colors.forEach((color,i)=>g.append(node("stop",{offset:i/(colors.length-1),"stop-color":color})));defs(svg).append(g);el.setAttribute("fill","url(#"+id+")");},"Perceptual sculptural ramp assigned.");
 document.querySelector('[data-tab="color"]').addEventListener("click",()=>{showRamp();loadVendor();});
 $("draw-mode").addEventListener("click",()=>{loadVendor();});
 async function rasterCanvas(svg,w,h){
  renderTiledPaintSeams(svg);svg.setAttribute("width",w);svg.setAttribute("height",h);
  const url=URL.createObjectURL(new Blob([serial(svg)],{type:"image/svg+xml;charset=utf-8"}));
  try{const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error("Layer rasterization failed."));img.src=url;});const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)throw Error("Canvas allocation failed.");ctx.drawImage(img,0,0,w,h);return canvas;}finally{URL.revokeObjectURL(url);}
 }
 // Prepare a candidate stack with its own true merged preview. Never use the master
 // as a misleading thumbnail for a materially different separated layer stack.
 async function renderPSDStack(svg,mode,w,h,master,say,{nativePrint=false}={}){
  const atoms=layerAtoms(svg,mode==="components"?"components":"groups");
  if(!atoms.length)throw Error("Canvas is empty.");
  if(mode==="compact"&&atoms.some(a=>a.blend!=="normal"||a.clipBase||a.folder))throw Error("Artwork with blending, clipping or folders requires separated Groups or Components PSD; compact export would alter appearance.");
  const per=mode==="compact"?Math.ceil(atoms.length/8):1,count=Math.ceil(atoms.length/per);
  if(count>(mode==="components"?PSD_COMPONENT_LIMIT:PSD_MAX_LAYERS))throw Error("Too many visible layers for the selected export mode.");
  let storedPixels=w*h*2,baseCanvas=null,baseId=null;
  const layers=[],composite=document.createElement("canvas");composite.width=w;composite.height=h;
  const cc=composite.getContext("2d",{willReadFrequently:true});if(!cc)throw Error("Unable to allocate compositing canvas.");
  try{
   for(let i=0;i<atoms.length;i+=per){
    say("Rasterizing "+mode+" · layer "+(layers.length+1)+" / "+count+"…");
    const atom=atoms[i],nativeClip=!!atom.clipBase&&baseId===atom.clipBase&&!!baseCanvas;const clone=isolatePSDLayer(svg,mode==="components"?"components":"groups",i,Math.min(i+per,atoms.length),{rawClipping:nativeClip});
    const canvas=await rasterCanvas(clone,w,h);
    try{
     const n=Math.min(per,atoms.length-i),name=n>1?atoms[i].name+" + "+(n-1)+" grouped":atoms[i].name,rgba=canvas.getContext("2d").getImageData(0,0,w,h).data;
     const layer=mode==="components"||nativePrint?cropPSDLayer(name,rgba,w,h):{name,rgba};
     layer.blend=atom.blend;layer.folder=atom.folder;layer.folderPath=atom.folderPath;layer.clipping=nativeClip;layer.clippedReference=!!atom.clipBase;
     if(nativeClip){const lc=canvas.getContext("2d");lc.globalCompositeOperation="destination-in";lc.drawImage(baseCanvas,0,0);lc.globalCompositeOperation="source-over";}
     else {if(baseCanvas)baseCanvas.width=baseCanvas.height=1;baseCanvas=null;baseId=null;if(atoms.some(a=>a.clipBase===atom.layerId)){baseCanvas=document.createElement("canvas");baseCanvas.width=w;baseCanvas.height=h;baseCanvas.getContext("2d").drawImage(canvas,0,0);baseId=atom.layerId;}}
     cc.globalCompositeOperation=canvasBlend(atom.blend);cc.drawImage(canvas,0,0);
     storedPixels+=layer.rgba.length/4;
     if(nativePrint&&storedPixels>PSD_PRINT_STACK_PIXEL_BUDGET)throw Error("Print-size PSD exceeds the native cropped-layer memory budget. Choose a smaller physical canvas or reduce layer bounds; no resolution reduction or flattening was applied.");
     if(!nativePrint&&mode==="components"&&storedPixels>PSD_STACK_PIXEL_BUDGET){
      const e=Error("Component layers exceed the mobile pixel budget at this resolution.");e.code="PSD_PIXEL_BUDGET";e.estimatedPixels=w*h*2+(storedPixels-w*h*2)*count/(layers.length+1);throw e;
     }
     layers.push(layer);
    }
    finally{canvas.width=canvas.height=1;}
   }
   const rebuilt=cc.getImageData(0,0,w,h).data;
   return {mode,layers,rebuilt,comparison:comparePSDComposite(master,rebuilt)};
  }finally{composite.width=composite.height=1;if(baseCanvas)baseCanvas.width=baseCanvas.height=1;}
 }
 // Registered animation package: same artboard origin, cropped texture plus offsets, optional editable SVG.
 async function exportMotionPackage(direct=false){
  const btn=$("export-motion"),notice=$("motion-status"),launch=$("open-motion-assist");
  if(btn.disabled)return;btn.disabled=launch.disabled=true;
  const trace=startGroupingDiagnostic("motion.export");
  let handoff=null;
  if(direct){try{handoff=beginMotionHandoff();}catch(e){finishGroupingDiagnostic(trace,"failed","INTERNAL");notice.textContent=e.message;btn.disabled=launch.disabled=false;return;}}

  const say=m=>{notice.textContent=m;status(m);};
  let composite=null,full=null,layer=null,crop=null,clipCanvas=null;
  try{
   const source=structuredClone(state);
   let projectContext=null,storedMotion=null;
   if(handoff&&globalThis.crypto?.subtle){
    try{
     const identity=await motionProjectIdentity(source);
     storedMotion=await readProjectMotion(identity);projectContext={identity,scene:null,token:null};
    }catch(e){
     // Local storage errors never replace or discard a previous scene.
     say("Local Motion recovery unavailable. Preparing a fresh package without replacing saved Motion.");
    }
    if(storedMotion){
     say("Resuming saved Motion for this exact artwork revision…");
     await handoff.deliver(storedMotion.package,storedMotion.name,{identity:projectContext.identity,scene:storedMotion.scene,token:storedMotion.token,sourceProjectId:storedMotion.sourceProjectId??projectContext.identity.projectId});
     finishGroupingDiagnostic(trace,"success","OK",{byteCount:storedMotion.package.size});
     say("Saved Motion reopened. Original artwork unchanged.");return;
    }
   }
   const svg=materialize(source.svg,source.effects),vb=parseViewBox(svg.getAttribute("viewBox"));
   const mode=$("motion-mode").value==="groups"?"groups":"components",atoms=layerAtoms(svg,mode);
   const sourceRefs=logicalReferenceIndex(logicalRegistry(parse(source.svg)));
   const [w,h]=componentExportSize(vb,Number($("motion-edge").value),direct?1000:1500);
   const start=direct?1:Number($("motion-start").value||1),end=direct?atoms.length:Number($("motion-end").value||atoms.length);
   const range=motionRange(atoms.length,start,end,w,h),includeSVG=!direct&&$("motion-svg").checked,zip=createMotionZip();
   const prefix=(source.name.replace(/[^a-z0-9_-]+/gi,"-").replace(/^-+|-+$/g,"")||"inklith")+"-motion";
   const encode=async c=>{const b=await new Promise(resolve=>c.toBlob(resolve,"image/png"));if(!b)throw Error("PNG encoding failed.");return new Uint8Array(await b.arrayBuffer());};
   const clear=c=>{if(c)c.width=c.height=1;};
   const pixels=c=>c.getContext("2d",{willReadFrequently:true}).getImageData(0,0,w,h).data;
   const chosen=range.count===atoms.length?svg.cloneNode(true):isolatePSDLayer(svg,mode,range.first,range.last);
   say("Rendering registered artwork master…");
   full=await rasterCanvas(svg.cloneNode(true),w,h);zip.add("master.png",await encode(full));clear(full);full=null;
   zip.add("master.svg",serial(svg));zip.add("artwork.json",JSON.stringify(source));
   composite=document.createElement("canvas");composite.width=w;composite.height=h;const ctx=composite.getContext("2d",{willReadFrequently:true});if(!ctx)throw Error("Compositing canvas unavailable.");
   const records=[];let clipBaseId=null;
   for(let i=range.first;i<range.last;i++){
    say("Preparing motion layer "+(i+1)+" / "+atoms.length+"…");
    const atom=atoms[i],name=atom.name,clipIndex=atom.clipBase?atoms.findIndex(a=>a.layerId===atom.clipBase):-1,nativeClip=clipIndex>=range.first&&clipBaseId===atom.clipBase&&!!clipCanvas,isolated=isolatePSDLayer(svg,mode,i,i+1,{rawClipping:nativeClip});
    if(includeSVG)zip.add(motionLayerPath(i,name,"svg"),serial(isolated));
    layer=await rasterCanvas(isolated,w,h);
    const rgba=pixels(layer),box=cropPSDLayer(name,rgba,w,h),path=motionLayerPath(i,name);
    crop=document.createElement("canvas");crop.width=box.width;crop.height=box.height;
    const cropCtx=crop.getContext("2d");if(!cropCtx)throw Error("Layer canvas unavailable.");
    cropCtx.putImageData(new ImageData(new Uint8ClampedArray(box.rgba),box.width,box.height),0,0);
    zip.add(path,await encode(crop));
    records.push({index:i,name,blend:atom.blend,...(atom.folder?{layerFolder:atom.folder}:{}),...(atom.folderPath?{layerFolderPath:atom.folderPath}:{}),...(nativeClip?{clipBaseIndex:clipIndex}:atom.clipBase?{clipBaked:true}:{}),png:path,svg:includeSVG?motionLayerPath(i,name,"svg"):null,x:box.left,y:box.top,width:box.width,height:box.height,pivot:[box.left+box.width/2,box.top+box.height/2],empty:!rgba.some((v,j)=>j%4===3&&v!==0)});
    // Only a single native region may carry a direct owner. No subtree guesses.
    const regionAtom=atoms[i].el,ref=regionAtom.localName==="g"||regionAtom.closest("[data-vf-owner]")?null:sourceRefs.owner(regionAtom.id);
    if(ref){
     const descriptor=sourceRefs.object(ref.object.id),count=descriptor.directMembers.length;
     if(count>=1&&count<=256)records.at(-1).logicalSource={objectId:ref.object.id,name:ref.object.name,region:regionAtom.id,count,...(descriptor.parent?{parentObjectId:descriptor.parent}:{})};
    }
    if(nativeClip){const lc=layer.getContext("2d");lc.globalCompositeOperation="destination-in";lc.drawImage(clipCanvas,0,0);lc.globalCompositeOperation="source-over";}
    else{clear(clipCanvas);clipCanvas=null;clipBaseId=null;if(atoms.some(a=>a.clipBase===atom.layerId)){clipCanvas=document.createElement("canvas");clipCanvas.width=w;clipCanvas.height=h;clipCanvas.getContext("2d").drawImage(layer,0,0);clipBaseId=atom.layerId;}}
    ctx.globalCompositeOperation=canvasBlend(atom.blend);ctx.drawImage(layer,0,0);
    clear(crop);crop=null;clear(layer);layer=null;
   }
   clear(clipCanvas);clipCanvas=null;full=await rasterCanvas(chosen,w,h);const comparison=comparePSDComposite(pixels(full),pixels(composite));
   zip.add("selected-reference.png",await encode(full));zip.add("reassembled.png",await encode(composite));
   zip.add("manifest.json",JSON.stringify({format:"inklith.motion-package",version:1,sourceName:source.name,artboard:{width:w,height:h,viewBox:vb,origin:"top-left",units:"pixels"},layerOrder:"back-to-front",mode,totalComponents:atoms.length,range:{start,end},comparison,provenance:{method:"INKLITH materialized document layer isolation",sourceImageOrigin:"not inferred",occludedGeometry:"not reconstructed by export",aiDetector:"not evaluated"},layers:records},null,2));
   zip.add("README.txt","INKLITH Motion Package v1\nmaster.png is the full registered transparent artwork; master.svg and artwork.json are editable source representations. Layers are cropped transparent PNGs. Place at manifest x/y on the artboard, in back-to-front index order, using each manifest blend mode (normal if omitted) and clipBaseIndex alpha (absolute back-to-front source index, when present). Pivots are suggested centers in artboard pixels. Optional layer SVGs retain full SVG artboard registration. selected-reference.png is the exact render of this range; reassembled.png is the actual layer composite. Inspect manifest comparison before animating. When clipBaked is true, source base lies outside the selected range and appearance is baked for that exported atom. Hidden geometry is not reconstructed. AI origin is not inferred; this is not an AI detector.\n");
   const blob=zip.finish(),packageName=prefix+"-"+start+"-"+end+".zip";
   finishGroupingDiagnostic(trace,"success",comparison.acceptable?"OK":"AMBIGUOUS",{sourceCount:records.length,byteCount:blob.size});
   if(handoff){say("Sending registered artwork locally to Motion Assist…");try{await handoff.deliver(blob,packageName,projectContext);say("Artwork opened in Motion Assist. Original artwork unchanged.");return;}catch(e){download(blob,packageName);say(e.message+" A ZIP download was requested instead.");return;}}
   download(blob,packageName);
   say(records.length+" motion layers exported at "+w+" × "+h+" px. "+(comparison.acceptable?"Recomposition passed existing pixel tolerance.":"Appearance warning: inspect selected-reference and reassembled before use.")+" "+(blob.size/1048576).toFixed(2)+" MB.");
  }catch(e){finishGroupingDiagnostic(trace,"failed","VALIDATION_FAILED");say("Motion package failed: "+e.message);}
  finally{handoff?.close();for(const c of [full,layer,crop,composite,clipCanvas])if(c)c.width=c.height=1;btn.disabled=launch.disabled=false;}
 }
 $("export-motion").onclick=()=>exportMotionPackage(false);
 $("open-motion-assist").onclick=()=>exportMotionPackage(true);
 let preparedPSDReference=null,preparedPSDLayers=null;
 function selectedPSDLayerCanvas(){
  if(!preparedPSDLayers)return null;
  const {w,h,layers}=preparedPSDLayers,l=layers[Number($("psd-layer-preview-select").value)];
  if(!l)return null;
  const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(l.rgba),l.width??w,l.height??h),l.left??0,l.top??0);return c;
 }
 function previewPSDLayer(){
  if(!preparedPSDLayers)return;const {w,h,layers}=preparedPSDLayers,l=layers[Number($("psd-layer-preview-select").value)];if(!l)return;
  const c=document.createElement("canvas");c.width=l.width??w;c.height=l.height??h;c.getContext("2d").putImageData(new ImageData(l.rgba,c.width,c.height),0,0);
  const preview=$("psd-layer-preview"),scale=Math.min(1,256/Math.max(w,h));preview.width=Math.max(1,Math.round(w*scale));preview.height=Math.max(1,Math.round(h*scale));preview.getContext("2d").drawImage(c,(l.left??0)*preview.width/w,(l.top??0)*preview.height/h,c.width*preview.width/w,c.height*preview.height/h);c.width=c.height=1;
 }
 $("psd-layer-preview-select").onchange=previewPSDLayer;
 $("psd-layer-png").onclick=()=>{
  const c=selectedPSDLayerCanvas();if(!c)return;const l=preparedPSDLayers.layers[Number($("psd-layer-preview-select").value)],safe=l.name.replace(/[^a-zA-Z0-9_-]+/g,"-").slice(0,65)||"layer";
  c.toBlob(blob=>{if(blob)download(blob,fileName("png").replace(/\.png$/i,"-"+safe+".png"));c.width=c.height=1;},"image/png");
 };
 function exposePSDLayers(w,h,layers){
  preparedPSDLayers={w,h,layers};$("psd-layer-preview-select").replaceChildren(...layers.map((l,i)=>new Option((i+1)+" · "+l.name,String(i))));$("psd-layer-preview-box").hidden=false;previewPSDLayer();
 }
 function syncPSDPrintInfo(){const native=$("psd-layer-mode").value==="native";$("psd-component-range").hidden=$("psd-layer-mode").value!=="components";$("psd-native-info").hidden=!native;if(native&&state){try{const vb=parseViewBox(parse(state.svg).getAttribute("viewBox")),[w,h]=nativePSDSize(vb,readProductionSettings().sizeMM,layerAtoms(parse(state.svg),"groups").length);$("psd-native-dimensions").textContent=w+" × "+h+" px · 300 PPI · fixed print size";}catch(e){$("psd-native-dimensions").textContent=e.message;}}}
 $("psd-layer-mode").onchange=syncPSDPrintInfo;
 for(const id of ["print-size","production-units"])$(id).addEventListener("change",syncPSDPrintInfo);
 function resetPSDLink(link){if(link.href.startsWith("blob:"))URL.revokeObjectURL(link.href);link.removeAttribute("href");link.hidden=true;}
 $("psd-exact-reference").onclick=async()=>{
  if(!preparedPSDReference)return;
  const {w,h,rgba,name}=preparedPSDReference;
  try{const bytes=await writeVerifiedPSD(w,h,[{name:"Exact appearance (flattened)",rgba}],rgba);download(new Blob([bytes],{type:"image/vnd.adobe.photoshop"}),name);$("psd-export-status").textContent="Exact appearance PSD prepared as one transparent raster layer. The separated PSD remains available via its download link.";}
  catch(e){$("psd-export-status").textContent="Exact appearance export failed: "+e.message;}
 };
 $("export-psd").onclick=async()=>{
  const btn=$("export-psd"),notice=$("psd-export-status"),link=$("psd-save-link"),exact=$("psd-exact-reference");
  btn.disabled=true;resetPSDLink(link);exact.hidden=true;preparedPSDReference=null;preparedPSDLayers=null;$("psd-layer-preview-box").hidden=true;
  const say=m=>{notice.textContent=m;status(m);};say("Preparing transparent registered PSD layers…");
  try{
   const source=structuredClone(state),original=materialize(source.svg,source.effects),vb=parseViewBox(original.getAttribute("viewBox")),requested=$("psd-layer-mode").value;
   const nativePrint=requested==="native";let svg=original,mode=nativePrint?"groups":requested==="auto"?"components":requested,rangeLabel="";
   const totalComponents=layerAtoms(original,"components").length,totalGroups=layerAtoms(original,"groups").length;
   let componentCount=totalComponents,groupCount=totalGroups;
   if(requested==="components"){
    const range=componentRange(totalComponents,Number($("psd-component-start").value||1),Number($("psd-component-end").value||totalComponents));
    if(range.count!==totalComponents){svg=isolatePSDLayer(original,"components",range.first,range.last);rangeLabel="Components "+(range.first+1)+"–"+range.last+" of "+totalComponents+". ";componentCount=range.count;groupCount=layerAtoms(svg,"groups").length;}
   }
   if(mode==="components"&&componentCount>PSD_MAX_LAYERS&&requested==="auto")mode="groups";
   if(mode==="groups"&&groupCount>PSD_MAX_LAYERS&&requested==="auto")mode="compact";
   const count=mode==="components"?componentCount:mode==="compact"?Math.min(8,groupCount):groupCount;
   if(!count)throw Error("Canvas is empty.");
   if(count>(mode==="components"?PSD_COMPONENT_LIMIT:PSD_MAX_LAYERS))throw Error("Found "+count+" visible layers; choose Automatic or Compact export.");
   const resolution=requested==="components"?Number($("psd-component-edge").value):Number($("resolution").value);let [w,h]=nativePrint?nativePSDSize(vb,readProductionSettings().sizeMM,count):mode==="components"?componentExportSize(vb,resolution):psdExportSize(vb,resolution,count);
   let result,master;
   for(let attempt=0;attempt<5;attempt++){
    say(rangeLabel+"Preparing "+count+" "+mode+" at "+w+" × "+h+" px…");
    const full=await rasterCanvas(svg.cloneNode(true),w,h);
    try{master=full.getContext("2d").getImageData(0,0,w,h).data;}finally{full.width=full.height=1;}
    try{result=await renderPSDStack(svg,mode,w,h,master,say,{nativePrint});break;}
    catch(e){
     if(nativePrint||e.code!=="PSD_PIXEL_BUDGET"||attempt===4)throw e;
     if(requested==="components")throw Error("Fixed component batch exceeds the mobile memory budget. Choose fewer components or the same lower batch resolution for every PSD; no batch was silently resized.");
     const edge=Math.max(w,h),ratio=vb[2]/vb[3],areaFactor=Math.min(ratio,1/ratio);
     const safeEdge=Math.floor(Math.sqrt(PSD_STACK_PIXEL_BUDGET/((count+2)*areaFactor)));
     const next=attempt===3?Math.min(edge-1,safeEdge):Math.min(edge-1,Math.floor(edge*Math.min(.8,Math.sqrt(PSD_STACK_PIXEL_BUDGET/e.estimatedPixels)*.90)));
     [w,h]=componentExportSize(vb,resolution,Math.max(1,next));
    }
   }
   if(!result)throw Error("Component export could not complete within the mobile pixel budget.");
   // Retry meaningful group boundaries only in Automatic. Keep explicit component
   // separation intact, and do not silently replace multiple layers by one.
   if(requested==="auto"&&!result.comparison.acceptable&&mode==="components"&&groupCount>1&&groupCount<componentCount&&w*h*(groupCount+2)<=PSD_STACK_PIXEL_BUDGET){
    const retry=await renderPSDStack(svg,"groups",w,h,master,say);
    if(retry.comparison.acceptable||retry.comparison.mean<result.comparison.mean)result=retry;
   }
   if(nativePrint&&!result.comparison.acceptable)throw Error("Print-size separated layers do not reproduce the rendered artwork within the existing fidelity tolerance. Source intact; use the reviewed standard PSD options instead.");
   const bakedClipping=result.layers.some(l=>l.clippedReference&&!l.clipping)?" Clipping is rendered into layer pixels because the selected base is absent.":"",c=result.comparison,approximate=!c.acceptable,name=rangeLabel?fileName("psd").replace(/\.psd$/i,"-components-"+$("psd-component-start").value+"-"+($("psd-component-end").value||totalComponents)+".psd"):fileName("psd");
   exposePSDLayers(w,h,result.layers);
   if(repeatedCompositeCount(result.layers,master,w,h)>1)throw Error("More than one isolated source layer matches the complete artwork. Inspect the layer previews and save individual PNGs; refusing a duplicate-composite PSD.");
   say("Encoding and verifying every named PSD layer and its alpha channel…");
   const blob=new Blob([await writeVerifiedPSD(w,h,result.layers,result.rebuilt,{ppi:nativePrint?300:null})],{type:"image/vnd.adobe.photoshop"});
   lastExport={blob,name};$("share-last").disabled=false;link.href=URL.createObjectURL(blob);link.download=name;link.hidden=false;
   link.textContent=approximate?"Download separated PSD (appearance may differ)":"Download prepared PSD";
   // Initial sizing and retry sizing both enforce the budget; disclose either reduction.
   const [requestedW,requestedH]=exportSize(vb,resolution);
   const reduction=!nativePrint&&Math.max(w,h)<resolution?"Requested "+requestedW+" × "+requestedH+" px; rendered "+w+" × "+h+" px to fit the PSD pixel budget. ":"";
   const metrics=rangeLabel+reduction+bakedClipping+(c.changedFraction*100).toFixed(2)+"% pixels differ by >5/255; "+(c.severeFraction*100).toFixed(2)+"% differ by >24/255.";
   if(approximate){
    preparedPSDReference={w,h,rgba:master,name:name.replace(/\.psd$/i,"-exact-appearance.psd")};exact.hidden=false;
    say("Layered PSD prepared with "+result.layers.length+" layers ("+result.mode+"), "+w+" × "+h+" px. Appearance warning: "+metrics+" Download the separated file to retain editing, or the exact appearance PSD for a single transparent layer.");
   }else say("PSD ready: "+result.layers.length+" transparent named layers ("+result.mode+"), "+w+" × "+h+" px"+(nativePrint?" at 300 PPI (fixed print size, no reduction)":"")+", "+(blob.size/1048576).toFixed(2)+" MB. "+metrics+" Tap Download prepared PSD or Share last export.");
  }catch(e){say("PSD export failed: "+e.message);}finally{btn.disabled=false;}
 };



 // Authenticated shared library. Local drafts remain available without network.
 let sharedVersions=new Map(),privateImageFile=null,libraryBusy=false;
 const sharedStatus=s=>{$("shared-status").textContent=s;};
 const libraryAPI=body=>api("/api/library",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
 function button(text,handler){const b=document.createElement("button");b.textContent=text;b.onclick=handler;return b;}
 function sharedBusy(b){libraryBusy=b;for(const id of ["shared-refresh","shared-save","private-ref-save","reference-pack"])$(id).disabled=b;}
 async function loadShared(){
  const result=await libraryAPI({action:"list"}),projects=$("shared-projects"),references=$("shared-references");projects.replaceChildren();references.replaceChildren();
  for(const p of result.projects.sort((a,b)=>b.updated.localeCompare(a.updated))){
   const row=document.createElement("div");row.className="entry";const block=document.createElement("div");block.style.flex="1";
   const b=button(p.name+" · v"+p.revision,async()=>{try{if(!confirmReplace())return;const data=await libraryAPI({action:"get",id:p.id});const next=normalized(data.project);replace(next);sharedVersions.set(next.id,data.revision);setPanel("layers");sharedStatus("Opened shared revision "+data.revision+".");}catch(e){sharedStatus(e.message);}});
   block.append(b);const versions=document.createElement("select");versions.setAttribute("aria-label","Saved revisions for "+p.name);versions.replaceChildren(...p.versions.slice().reverse().map(v=>new Option("Revision "+v,v)));block.append(versions,button("Open as copy",async()=>{try{if(!confirmReplace())return;const data=await libraryAPI({action:"get",id:p.id,revision:Number(versions.value)});replace({...normalized(data.project),id:uid(),name:data.project.name+" — copy"});setPanel("layers");sharedStatus("Opened historical revision as a new local copy.");}catch(e){sharedStatus(e.message);}}));row.append(block);projects.append(row);
  }if(!projects.childNodes.length)projects.textContent="No shared projects yet.";
  for(const ref of result.references){
   const row=document.createElement("div");row.className="entry";
   const open=button(ref.name,async()=>{try{const data=await libraryAPI({action:"getReference",id:ref.id});const r=data.reference;
    $("private-ref-name").value=r.name;$("private-ref-tags").value=r.tags;$("private-ref-notes").value=r.notes;
    if(r.image){const raw=atob(r.image.split(",")[1]),bytes=Uint8Array.from(raw,x=>x.charCodeAt(0));if(refURL)URL.revokeObjectURL(refURL);refURL=URL.createObjectURL(new Blob([bytes],{type:"image/jpeg"}));$("reference").src=refURL;$("reference").hidden=false;$("reference-opacity").value=40;$("reference").style.opacity=.4;}
    sharedStatus("Reference loaded for review; saving creates a new reference.");
   }catch(e){sharedStatus(e.message);}});
   row.append(open,button("Remove",async()=>{if(!window.confirm("Remove this approved reference for both artists?"))return;try{await libraryAPI({action:"deleteReference",id:ref.id});await loadShared();}catch(e){sharedStatus(e.message);}}));references.append(row);
  }if(!references.childNodes.length)references.textContent="No approved references yet.";
  sharedStatus(result.projects.length+" shared projects · "+result.references.length+" approved references.");
 }
 $("shared-refresh").onclick=async()=>{if(libraryBusy)return;sharedBusy(true);try{await loadShared();}catch(e){sharedStatus(e.message);}finally{sharedBusy(false);}};
 $("shared-save").onclick=async()=>{if(libraryBusy)return;const snapshot=structuredClone(state);if(hasEmbeddedRaster(snapshot.svg))return sharedStatus("Hybrid projects are local-only. Export a unified project file to transfer raster layers.");if(!documentBudget(snapshot).shared)return sharedStatus(budgetMessage(documentBudget(snapshot))+". Save locally or export a project backup; no shared request sent.");if(!window.confirm("Share this artwork and its material effects with both authenticated studio artists? Anatomy and local project settings will not be shared."))return;sharedBusy(true);try{
  const data=await libraryAPI({action:"save",project:snapshot,expectedRevision:sharedVersions.get(snapshot.id)||0});sharedVersions.set(snapshot.id,data.meta.revision);await loadShared();sharedStatus("Shared revision "+data.meta.revision+" saved.");
 }catch(e){sharedStatus("Save failed: "+e.message+" If another revision exists, open the latest shared project or save a local copy under a new project ID.");}finally{sharedBusy(false);}};
 bindFile("private-ref-image",async f=>{if(f.size>20000000||!["image/png","image/jpeg","image/webp"].includes(f.type))throw Error("Choose a supported image under 20 MB.");privateImageFile=f;sharedStatus("Approved image selected: "+f.name);});
 async function privateJPEG(file){
  const url=URL.createObjectURL(file);
  try{const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error("Image decode failed."));img.src=url;});const s=Math.min(1,640/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(img.naturalWidth*s));canvas.height=Math.max(1,Math.round(img.naturalHeight*s));const ctx=canvas.getContext("2d");if(!ctx)throw Error("Image canvas unavailable.");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);const jpeg=canvas.toDataURL("image/jpeg",.72);canvas.width=1;canvas.height=1;if(jpeg.length>400000)throw Error("Image too large after compression.");return jpeg;}finally{URL.revokeObjectURL(url);}
 }
 $("private-ref-save").onclick=async()=>{if(libraryBusy)return;const name=$("private-ref-name").value.trim(),tags=$("private-ref-tags").value.trim(),notes=$("private-ref-notes").value.trim(),f=privateImageFile;if(!name||!notes&&!f)return sharedStatus("Supply a name and either notes or an approved image.");
  if(!window.confirm("Authorize this material for both artists and opt-in AI reference retrieval?"))return;sharedBusy(true);
  try{await libraryAPI({action:"saveReference",reference:{id:uid(),name,tags,notes,kind:f?"image":"guidance",image:f?await privateJPEG(f):""}});privateImageFile=null;$("private-ref-name").value="";$("private-ref-tags").value="";$("private-ref-notes").value="";await loadShared();}catch(e){sharedStatus(e.message);}finally{sharedBusy(false);}
 };
 bindFile("reference-pack",async f=>{
  if(libraryBusy)return;if(f.size>12000000)throw Error("Reference pack exceeds 12 MB.");const data=JSON.parse(await f.text());
  if(data.version!==1||!Array.isArray(data.references)||data.references.length>120)throw Error("Invalid reference pack.");
  if(!window.confirm("Upload "+data.references.length+" approved references to the private shared studio? Both artists may access them. Opt-in AI requests may transmit selected references to OpenAI."))return;
  sharedBusy(true);let n=0;try{for(const ref of data.references){await libraryAPI({action:"saveReference",reference:ref});sharedStatus("Imported "+(++n)+" / "+data.references.length+" approved references.");}await loadShared();}catch(e){sharedStatus("Import stopped after "+n+" references: "+e.message+". Reimport the same pack to resume by stable ID.");}finally{sharedBusy(false);}
 });


 // On the private Worker, keep account controls synchronized without storing credentials.
 let authenticatedStudio=false,sessionCheckPending=false;
 async function syncSession(){
  if(sessionCheckPending)return;sessionCheckPending=true;
  try{
   const res=await fetch("/api/session",{credentials:"same-origin",cache:"no-store",redirect:"error"});
   if(res.status===401&&authenticatedStudio){location.replace("/login");return;}
   if(!res.ok||!String(res.headers.get("content-type")||"").includes("application/json"))return;
   const data=await res.json();if(!["owner","artist"].includes(data.role))return;
   authenticatedStudio=true;$("sign-out").hidden=false;$("sign-out").textContent="Sign out ("+data.role+")";if($("asset-owner-controls"))$("asset-owner-controls").hidden=data.role!=="owner";
  }catch{}finally{sessionCheckPending=false;}
 }
 $("sign-out").onclick=async()=>{try{const res=await fetch("/auth/logout",{method:"POST",credentials:"same-origin",cache:"no-store",redirect:"error"});if(!res.ok)throw Error("Sign-out failed. Try again.");location.replace("/login");}catch(e){status(e.message);}};
 window.addEventListener("pageshow",syncSession);document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")syncSession();});syncSession();



 // Device-local, license-gated asset library. Runtime payloads are deliberately compact
 // derivatives; original archives, HDRIs and unverified research stay on the PC.
 let runtimeAssets=[],localAssets=[],privateTips=[],sharedAssets=[],builtInAssets=[],sharedAssetRevision=0,assetDBPromise=null,assetPreviewURL=null,assetSyncBusy=false;
 function assetById(id){return runtimeAssets.find(a=>a.id===id)||null;}
 const assetStatus=s=>{if($("asset-status"))$("asset-status").textContent=s;status(s);};
 function assetDB(){if(!assetDBPromise)assetDBPromise=new Promise((resolve,reject)=>{const req=indexedDB.open("greenKappaVectorForge-assets-v1",1);req.onupgradeneeded=()=>req.result.createObjectStore("packs");req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});return assetDBPromise;}
 async function assetStore(write,value,key="active"){const database=await assetDB();return new Promise((resolve,reject)=>{const tx=database.transaction("packs",write?"readwrite":"readonly"),store=tx.objectStore("packs"),req=write?store.put(value,key):store.get(key);tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error||req.error);tx.onabort=()=>reject(tx.error||Error("Asset storage aborted."));});}
 function fillAssetSelect(id,kind,none){
  const el=$(id);if(!el)return;const old=el.value;el.replaceChildren(new Option(none,""),...runtimeAssets.filter(a=>a.kind===kind).map(a=>new Option(a.name,a.id)));selectAssetReference(id,old);
 }
 function refreshAssetControls(){
  if(!$("asset-library"))return;
  const filter=$("asset-kind").value,old=$("asset-library").value,query=$("asset-search").value.trim().toLowerCase(),items=runtimeAssets.filter(a=>(filter==="all"||a.kind===filter)&&(!query||(a.kind+" "+a.name+" "+a.id).toLowerCase().includes(query)));
  $("asset-library").replaceChildren(new Option("Choose asset…",""),...items.map(a=>new Option(a.kind+" · "+a.name,a.id)));
  if(items.some(a=>a.id===old))$("asset-library").value=old;
  for(const [id,kind,none] of [["asset-color-palette","palette","No palette"],["asset-pixel-palette","palette","Automatic palette"],["asset-pixel-dither","dither","No dithering"],["asset-pen-tip","brush","Round ink"],["asset-pen-grain","grain","No grain"],["asset-material-normal","normal","No surface sample"],["asset-material-roughness","roughness","Default roughness"]])fillAssetSelect(id,kind,none);
  const counts={};for(const a of runtimeAssets)counts[a.kind]=(counts[a.kind]||0)+1;
  $("asset-counts").textContent=runtimeAssets.length+" available assets · "+builtInAssets.length+" built-in · "+sharedAssets.length+" shared"+(runtimeAssets.length?" · "+Object.entries(counts).map(([k,v])=>v+" "+k).join(" · "):" · import a prepared pack");
  showAssetPreview();showAssetPalette();syncBrushInstrumentRecall();showBrushSample();
 }
 function samplePreview(a){
  const canvas=document.createElement("canvas");canvas.width=canvas.height=a.size;canvas.className="asset-sample";const ctx=canvas.getContext("2d"),im=ctx.createImageData(a.size,a.size),rgb=a.kind==="normal"||a.kind==="arm";
  for(let i=0;i<a.size*a.size;i++){const k=i*4;if(rgb){im.data[k]=a.values[i*3];im.data[k+1]=a.values[i*3+1];im.data[k+2]=a.values[i*3+2];im.data[k+3]=255;}else if(a.kind==="brush"||a.kind==="dither"){im.data[k+3]=a.values[i];}else{im.data[k]=im.data[k+1]=im.data[k+2]=a.values[i];im.data[k+3]=255;}}
  ctx.putImageData(im,0,0);return canvas;
 }
 function spriteBlob(a){return new Blob([Uint8Array.from(atob(a.png),v=>v.charCodeAt(0))],{type:"image/png"});}
 function showAssetPreview(){
  if(assetPreviewURL){URL.revokeObjectURL(assetPreviewURL);assetPreviewURL=null;}
  const a=assetById($("asset-library").value),box=$("asset-preview");box.replaceChildren();$("asset-open").disabled=!a||!["fixture","sprite"].includes(a.kind);$("asset-info").textContent=a?[a.license,a.source,"Source SHA-256: "+a.sha256].join(" · "):"Shared assets are available to both studio accounts; local imports remain on this device.";
  if(!a)return;
  try{
   if(a.kind==="fixture"){box.append(reviewClone({svg:a.svg,effects:{}},"fixture-"));}
   else if(a.kind==="palette"){for(const color of a.colors){const sw=document.createElement("span");sw.className="asset-swatch";sw.style.background=color;sw.title=color;box.append(sw);}}
   else if(a.kind==="sprite"){const img=new Image();assetPreviewURL=URL.createObjectURL(spriteBlob(a));img.src=assetPreviewURL;img.alt=a.name;box.append(img);}
   else box.append(samplePreview(a));
  }catch(e){$("asset-info").textContent="Preview unavailable: "+e.message+" · "+a.license;}
 }
 function showAssetPalette(){
  const a=assetById($("asset-color-palette")?.value),box=$("asset-palette-swatches");if(!box)return;box.replaceChildren();
  if(!a)return;for(const color of a.colors){const b=document.createElement("button");b.type="button";b.className="asset-swatch";b.style.background=color;b.title="Use "+color;b.setAttribute("aria-label","Use "+color);b.onclick=()=>{$("fill-color").value=color;$("fill-value").value=color;$("pen-color").value=color;$("brush-color").value=color;$("ramp-base").value=color;showRamp();showBrushSample();status("Palette color selected. Apply color to update the selected region.");};box.append(b);}
 }
 function pixelAssetSettings(){
  const palette=assetById($("asset-pixel-palette")?.value),dither=assetById($("asset-pixel-dither")?.value);
  return {...(palette?{palette:palette.colors}:{}),...(dither?{dither,ditherStrength:Number($("asset-dither-strength").value)}:{})};
 }
 function materialAssetSettings(){
  const normal=assetById($("asset-material-normal")?.value),roughness=assetById($("asset-material-roughness")?.value),matched=activeCoreSurface&&normal?.id===activeCoreSurface.normalId&&roughness?.id===activeCoreSurface.roughnessId;
  return {normal,roughness,...(matched?{height:activeCoreSurface.height,metallic:activeCoreSurface.metallic}:{}),strength:Number($("asset-material-strength").value)/100,angle:Number($("asset-light-angle").value),depth:Number($("whole-depth").value)/100,bevel:Number($("material-bevel").value)/100,editableCompartments:$("whole-fabrication-components").checked,metalFinish:$("material-metal-finish").value,peelCorner:$("material-peel-corner").value,peelScale:Number($("material-peel-scale").value)/100,textile:$("textile-variant").value,threadDensity:Number($("textile-density").value)/100,threadCurvature:Number($("textile-curvature").value)/100,threadSheen:Number($("textile-sheen").value)/100,opticalEnvironment:$("optical-environment").value,opticalRoughness:Number($("optical-roughness").value)/100,opticalTint:Number($("optical-tint").value)/100,opticalIntensity:Number($("optical-intensity").value)/100,opticalPhase:Number($("optical-phase").value),elevation:Number($("surface-elevation").value),key:Number($("surface-key").value)/100,fill:Number($("surface-fill").value)/100,rim:Number($("surface-rim").value)/100,temperature:Number($("surface-temperature").value)};
 }
 if($("asset-import")){
  bindFile("asset-import",async file=>{
   const assets=await readAssetFile(file,ASSET_LIMIT);
   const next=makeAssetPack(mergeAssets(localAssets,assets));
   validateAssetPack(next);if(JSON.stringify(next).length>ASSET_LIMIT)throw Error("Merged local asset library exceeds 16 MB.");
   await assetStore(true,next);localAssets=next.assets;combineAssetLibraries();assetStatus("Imported "+assets.length+" local records. "+runtimeAssets.length+" total available.");
  });
  if($("asset-publish")){
   bindFile("asset-publish",async file=>{
    const assets=await readAssetFile(file,2000000);
    if(!assets.length)throw Error("Choose a nonempty pack.");
    // Refresh revision before confirmation, so publication cannot silently overwrite concurrent changes.
    await syncSharedAssets(true);
    const pack=makeAssetPack(mergeAssets(sharedAssets,assets));validateAssetPack(pack);
    if(new TextEncoder().encode(JSON.stringify(pack)).length>2000000)throw Error("Merged shared pack exceeds 2 MB.");
    if(!window.confirm("Publish "+pack.assets.length+" approved assets to the private shared studio? Both accounts will be able to access them."))return;
    $("asset-publish").disabled=true;
    try{
     const data=await api("/api/assets",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pack,expectedRevision:sharedAssetRevision})});
     await syncSharedAssets(true);
     assetStatus("Published revision "+data.revision+" · "+data.count+" shared assets available to both accounts.");
    }finally{$("asset-publish").disabled=false;}
   });
   $("asset-sync").onclick=()=>syncSharedAssets(false);
  }
  $("asset-search").oninput=refreshAssetControls;$("asset-kind").onchange=refreshAssetControls;$("asset-library").onchange=showAssetPreview;$("asset-color-palette").onchange=showAssetPalette;
  $("asset-open").onclick=()=>{const a=assetById($("asset-library").value);if(!a)return;try{if(a.kind==="fixture"){if(confirmReplace()){replace(fresh(serial(parse(a.svg,true)),a.name));setPanel("layers");assetStatus("Fixture opened as an independent editable project.");}}else if(a.kind==="sprite"){if(refURL)URL.revokeObjectURL(refURL);refURL=URL.createObjectURL(spriteBlob(a));$("reference").src=refURL;$("reference").hidden=false;$("reference-opacity").value=50;$("reference").style.opacity=.5;assetStatus("Sprite reference loaded locally; excluded from exports.");}}catch(e){assetStatus(e.message);}};
  $("asset-export").onclick=()=>download(new Blob([JSON.stringify({format:"vector-forge-assets",version:1,assets:mergeAssets(localAssets,sharedAssets,builtInAssets)})],{type:"application/json"}),"VectorForge-local-assets.json");
 }
 function makeAssetPack(assets){return {format:"vector-forge-assets",version:1,assets};}
 function mergeAssets(...lists){const merged=new Map();for(const list of lists)for(const a of list)merged.set(a.kind+":"+a.sha256,a);const ids=new Set();return [...merged.values()].map(a=>{let id=a.id;if(ids.has(id))id=a.kind+"-"+a.sha256;if(ids.has(id))throw Error("Asset identity collision.");ids.add(id);return id===a.id?a:{...a,id};});}
 function combineAssetLibraries(){runtimeAssets=mergeAssets(localAssets,sharedAssets,builtInAssets,coreRuntimeAssets,privateTips);refreshAssetControls();}
 async function readAssetFile(file,limit){if(file.size>limit)throw Error("Asset pack exceeds the selected library size limit.");const assets=validateAssetPack(JSON.parse((await file.text()).replace(/^\uFEFF/,"")));for(const a of assets)if(a.kind==="fixture")parse(a.svg,true);return assets;}
 async function syncSharedAssets(strict=false){
  if(assetSyncBusy){if(strict)throw Error("Shared assets are already refreshing. Try again.");return;}
  assetSyncBusy=true;
  try{
   const data=await api("/api/assets");
   if(!Number.isInteger(data.revision)||data.revision<0)throw Error("Invalid shared asset response.");
   const assets=data.pack?validateAssetPack(data.pack):[];
   for(const a of assets)if(a.kind==="fixture")parse(a.svg,true);
   sharedAssets=assets;sharedAssetRevision=data.revision;combineAssetLibraries();
   $("asset-shared-state").textContent=sharedAssets.length?"Shared revision "+sharedAssetRevision+" · "+sharedAssets.length+" assets":"No shared asset pack published yet.";
   assetStatus("Shared asset library refreshed.");
  }catch(e){$("asset-shared-state").textContent="Shared library unavailable: "+e.message;if(strict)throw e;}
  finally{assetSyncBusy=false;}
 }
 async function loadBuiltInAssets(){
  try{const data=await api("./studio-assets-v1.json");const assets=validateAssetPack(data);for(const a of assets)if(a.kind==="fixture")parse(a.svg,true);
   builtInAssets=assets;combineAssetLibraries();$("asset-built-in-state").textContent=assets.length+" built-in assets loaded from the versioned studio collection.";
  }catch(e){$("asset-built-in-state").textContent="Built-in collection unavailable in this deployment. Shared and device-local imports remain available.";}
 }
 async function loadCoreBrushLibrary(){
  const stateField=$("brush-core-state");if(stateField)stateField.textContent="Loading the 100 existing Asset Core tips…";
  try{const items=validateCorePack("brush",await (await coreFetch("original/"+PACKS.brush[0])).json());const converted=await Promise.all(items.map(async a=>adaptCoreSample(a,"brush",await coreHash(JSON.stringify([a.id,"brush",a.alpha])))));
   coreRuntimeAssets=mergeAssets(coreRuntimeAssets,converted);combineAssetLibraries();if(stateField)stateField.textContent=converted.length+" original Core brush tips · experimental alpha-mask presets.";
  }catch(e){if(stateField)stateField.textContent="Core brush tips unavailable: "+e.message+"; built-in and imported brushes remain usable.";}
 }
 let privateTipSource=null,privateTipDraft=null,privateTipBusy=false,privateTipWritable=false;
 function privateTipStatus(message){$("private-tip-status").textContent=message;status(message);}
 function renderPrivateTips(){const pick=$("private-tip-list"),prior=pick.value;pick.replaceChildren(new Option("Choose my tip",""),...privateTips.map(a=>new Option(a.name,a.id)));pick.value=privateTips.some(a=>a.id===prior)?prior:"";$("private-tip-remove").disabled=!pick.value;$("private-tip-export").disabled=!privateTips.length;}
 function previewPrivateTip(){privateTipDraft=null;$("private-tip-save").disabled=true;const view=$("private-tip-preview"),ctx=view.getContext("2d");ctx.clearRect(0,0,64,64);if(!privateTipSource)return;try{const {pixels,w,h}=privateTipSource;privateTipDraft=brushTipMask(pixels,w,h,$("private-tip-mode").value,$("private-tip-invert").checked);const im=ctx.createImageData(64,64);for(let i=0;i<4096;i++){im.data[i*4]=30;im.data[i*4+1]=37;im.data[i*4+2]=42;im.data[i*4+3]=privateTipDraft.values[i];}ctx.putImageData(im,0,0);$("private-tip-save").disabled=false;privateTipStatus("64 × 64 editable alpha stamp preview. Name and save to My tips.");}catch(e){privateTipStatus(e.message);}}
 function samplePrivateTip(image){const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height;if(!iw||!ih||iw*ih>16000000)throw Error("Use source images up to 16 megapixels.");const scale=Math.min(1,768/Math.max(iw,ih)),w=Math.max(1,Math.round(iw*scale)),h=Math.max(1,Math.round(ih*scale)),c=document.createElement("canvas");c.width=w;c.height=h;try{const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(image,0,0,w,h);privateTipSource={pixels:ctx.getImageData(0,0,w,h).data,w,h};previewPrivateTip();}finally{c.width=c.height=1;}}
 bindFile("private-tip-image",async f=>{if(!["image/png","image/jpeg","image/webp"].includes(f.type)||f.size>8000000)throw Error("Choose a local PNG, JPEG or WebP up to 8 MB.");const url=URL.createObjectURL(f);try{samplePrivateTip(await imageFromURL(url));if(!$("private-tip-name").value)$("private-tip-name").value=f.name.replace(/\.[^.]+$/,"").slice(0,64);}finally{URL.revokeObjectURL(url);}});
 $("private-tip-artwork").onclick=async()=>{try{const svg=materialize(state.svg,state.effects),vb=parseViewBox(svg.getAttribute("viewBox")),scale=768/Math.max(vb[2],vb[3]);svg.setAttribute("width",Math.max(1,Math.round(vb[2]*scale)));svg.setAttribute("height",Math.max(1,Math.round(vb[3]*scale)));const url=URL.createObjectURL(new Blob([serial(svg)],{type:"image/svg+xml"}));try{samplePrivateTip(await imageFromURL(url));if(!$("private-tip-name").value)$("private-tip-name").value=state.name.slice(0,64);}finally{URL.revokeObjectURL(url);}}catch(e){privateTipStatus(e.message);}};
 for(const id of ["private-tip-mode","private-tip-invert"])$(id).onchange=previewPrivateTip;
 async function savePrivateTips(next){if(!privateTipWritable)throw Error("Private brush storage not verified; existing records protected. Reload and retry.");const pack=makePrivateTipPack(next);const verified=readPrivateTipPack(pack);await assetStore(true,pack,"private-tips");privateTips=verified;combineAssetLibraries();renderPrivateTips();}
 function selectPrivateTip(id){const pick=$("asset-pen-tip");pick.value=id;pick.dispatchEvent(new Event("change",{bubbles:true}));settingsChanged();$("private-tip-list").value=id;$("private-tip-remove").disabled=false;}
 $("private-tip-save").onclick=async()=>{if(privateTipBusy||!privateTipDraft)return;privateTipBusy=true;try{const name=$("private-tip-name").value,draft=privateTipDraft,hash=await coreHash(JSON.stringify(draft.values)),asset=privateBrushAsset(name,draft.values,hash),next=privateTips.filter(a=>a.id!==asset.id);if(next.length>=PRIVATE_TIP_LIMIT)throw Error("Private tip limit reached. Export and remove a tip first.");await savePrivateTips([...next,asset]);selectPrivateTip(asset.id);privateTipSource=privateTipDraft=null;$("private-tip-save").disabled=true;privateTipStatus("Saved and selected "+asset.name+" locally. Source image discarded.");}catch(e){privateTipStatus(e.message);}finally{privateTipBusy=false;}};
 $("private-tip-list").onchange=()=>{const id=$("private-tip-list").value;if(id)selectPrivateTip(id);else $("private-tip-remove").disabled=true;};
 $("private-tip-remove").onclick=async()=>{if(privateTipBusy)return;privateTipBusy=true;try{const id=$("private-tip-list").value;if(!id)return;await savePrivateTips(privateTips.filter(a=>a.id!==id));if($("asset-pen-tip").value===id){$("asset-pen-tip").value="";$("asset-pen-tip").dispatchEvent(new Event("change",{bubbles:true}));}privateTipStatus("Private tip removed; existing painted artwork is unchanged.");}catch(e){privateTipStatus(e.message);}finally{privateTipBusy=false;}};
 $("private-tip-export").onclick=()=>download(new Blob([JSON.stringify(makePrivateTipPack(privateTips))],{type:"application/json"}),"INKLITH-my-brush-tips.json");
 bindFile("private-tip-import",async f=>{if(privateTipBusy)throw Error("Private brush library is busy.");privateTipBusy=true;try{if(f.size>1000000)throw Error("Private tip pack exceeds 1 MB.");const items=readPrivateTipPack(JSON.parse(await f.text()));for(const a of items)if(await coreHash(JSON.stringify(a.values))!==a.sha256)throw Error("Private tip digest mismatch.");const next=[...new Map([...privateTips,...items].map(a=>[a.id,a])).values()];await savePrivateTips(next);privateTipStatus(items.length+" private tips restored locally; original images not included.");}finally{privateTipBusy=false;}});
 async function loadAssets(){if(!$("asset-import"))return;try{const raw=await assetStore(false);if(raw)localAssets=validateAssetPack(raw);}catch(e){assetStatus("Local assets unavailable: "+e.message);}try{const privateRaw=await assetStore(false,null,"private-tips");if(privateRaw){const checked=readPrivateTipPack(privateRaw);for(const a of checked)if(await coreHash(JSON.stringify(a.values))!==a.sha256)throw Error("Private tip digest mismatch.");privateTips=checked;}privateTipWritable=true;}catch(e){privateTipStatus("Private tip storage unavailable: "+e.message+"; existing records protected.");}combineAssetLibraries();renderPrivateTips();await Promise.all([loadBuiltInAssets(),syncSharedAssets(false),loadCoreBrushLibrary()]);}

 function syncBrandNetwork(){const notice=document.querySelector(".ik-offline");if(notice)notice.hidden=navigator.onLine!==false;}window.addEventListener("online",syncBrandNetwork);window.addEventListener("offline",syncBrandNetwork);syncBrandNetwork();
 async function init(){state=fresh(sample,"Three-signal construction sample");const initialId=state.id;try{const draft=await store("readonly",s=>s.get("__draft"));if(draft&&state.id===initialId){if(draft.assetBacked){const recovered=await readLocalDocument(await db(),draft.draftId);if(!recovered)throw Error("Saved raster document is missing; recovery protected.");if(state.id===initialId){documentSeed=readDocument(recovered,normalized);state=documentSeed.artwork;}}else state=normalized({...draft,id:draft.draftId});}}catch(e){status("Browser storage unavailable. Export files to preserve work.");}if(!documentSession||documentSession.id!==state.id){beginDocumentSession();if(state.id!==initialId)nativeProjectChanged();}render();resumeWorkingSelection();const opened=state;await documentSession.load.catch(()=>{});try{const record=await readLocalEditing(await db(),opened);if(state===opened&&!history.length&&!future.length){const saved=restoreEditingHistory(record,opened,normalized);if(saved){history=saved.history;future=saved.future;refreshControls();}}}catch{}await library();await loadAssets();}

 // Browser-first production tools, isolated from the master artwork and paid AI.
 if($("print-size")){
  const output=(id,msg)=>{$(id).textContent=msg;status(msg);};
  const blackThreshold=()=>{const n=Number($("preflight-black").value);if(!Number.isFinite(n)||n<0||n>255)throw Error("Dark threshold must be 0–255.");return n;};
  let productionUnit="in";const physicalFields={"print-size":["Artboard long edge",10,1200],"print-overlap":["Tile overlap",0,30],"preflight-gap":["Review gap below",.05,20],"preflight-stroke":["Review stroke below",.05,20]};
  const physicalValue=id=>toMillimeters($(id).value,productionUnit);
  const physicalText=(mm,digits=2)=>fromMillimeters(mm,productionUnit).toFixed(productionUnit==="in"?digits+1:digits)+" "+productionUnit;
  $("production-units").onchange=()=>{const unit=$("production-units").value;if(unit===productionUnit)return;for(const [id,[label,min,max]] of Object.entries(physicalFields)){const el=$(id),mm=physicalValue(id);el.min=fromMillimeters(min,unit);el.max=fromMillimeters(max,unit);el.step="any";el.value=Number(fromMillimeters(mm,unit).toFixed(8));$(id+"-label").textContent=label+" ("+unit+")";}productionUnit=unit;};
  readProductionSettings=()=>({unit:productionUnit,sizeMM:physicalValue("print-size"),overlapMM:physicalValue("print-overlap"),gapMM:physicalValue("preflight-gap"),strokeMM:physicalValue("preflight-stroke"),paper:$("print-paper").value,kind:$("print-kind").value,mirror:$("print-mirror").checked,dark:Number($("preflight-black").value),resolution:Number($("preflight-resolution").value),map:$("preflight-kind").value,color:$("preflight-color").value,tolerance:Number($("preflight-tolerance").value),exportEdge:Number($("resolution").value),rasterQuality:$("raster-quality").value,rasterStorage:$("raster-storage").value});
  applyProductionSettings=p=>{$("production-units").value=p.unit;$("production-units").onchange();for(const [id,key] of [["print-size","sizeMM"],["print-overlap","overlapMM"],["preflight-gap","gapMM"],["preflight-stroke","strokeMM"]])$(id).value=Number(fromMillimeters(p[key],p.unit).toFixed(8));for(const [id,key] of [["print-paper","paper"],["print-kind","kind"],["preflight-black","dark"],["preflight-resolution","resolution"],["preflight-kind","map"],["preflight-color","color"],["preflight-tolerance","tolerance"],["resolution","exportEdge"]])$(id).value=p[key];$("print-mirror").checked=p.mirror;$("raster-quality").value=p.rasterQuality;$("raster-storage").value=p.rasterStorage;};
  const sizeOf=(s=state)=>physicalSize(parseViewBox(parse(s.svg).getAttribute("viewBox")),physicalValue("print-size"));
  const toBlob=(c,type="image/png",quality)=>new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(Error("Image encoding failed")),type,quality));
  const makeCanvas=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c;};
  const release=c=>{if(c){c.width=1;c.height=1;}};
  function printPlan(){const s=sizeOf(),l=printTiles(s.width,s.height,$("print-paper").value,physicalValue("print-overlap"));return {s,l};}
  $("print-plan").onclick=()=>{try{const {s,l}=printPlan();output("print-status",physicalText(s.width)+" × "+physicalText(s.height)+" (artboard) · "+l.tiles.length+" page(s) · approx. "+Math.round(printResolution(Math.max(s.width,s.height)).ppi)+" ppi · print at actual size.");}catch(e){output("print-status",e.message);}};
  async function sourceCanvas(base,kind,edge){
   let svg=materialize(base.svg,base.effects);
   if(kind==="stencil"){
    const sample=await sampleArtwork(base,320);
    const opts={...readLineSettings(),background:"alpha",color:"#000000"};
    // Reuse the approved linework renderer, then restore original artboard proportions.
    const next=(opts.mode==="native"?existingStrokeStudy(base,opts):buildLineworkFinish(base,sample,opts)).next;svg=parse(next.svg);
    
   }
   const vb=parseViewBox(parse(base.svg).getAttribute("viewBox")),[w,h]=exportSize(vb,edge);
   const c=await rasterCanvas(svg,w,h);
   if(["black","gray","tones","color-mask"].includes(kind)){const ctx=c.getContext("2d"),im=ctx.getImageData(0,0,w,h);im.data.set(kind==="color-mask"?colorMask(im.data,$("preflight-color").value,Number($("preflight-tolerance").value)):referencePixels(im.data,kind,blackThreshold()));ctx.putImageData(im,0,0);}
   return c;
  }
  // One calibrated tile/PDF pipeline for editable artwork and fitted tattoo snapshots.
  async function buildPrintCanvasBytes(source,s,l,mirror,lossless=false){let tile;try{const images=[];
    for(const t of l.tiles){const w=Math.max(1,Math.round(t.w/s.width*source.width)),h=Math.max(1,Math.round(t.h/s.height*source.height));tile=makeCanvas(w,h);const ctx=tile.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);const sx=(mirror?s.width-t.x-t.w:t.x)/s.width*source.width,sy=t.y/s.height*source.height;if(mirror){ctx.translate(w,0);ctx.scale(-1,1);}ctx.drawImage(source,sx,sy,t.w/s.width*source.width,t.h/s.height*source.height,0,0,w,h);if(lossless)images.push(await losslessStencilPage(ctx.getImageData(0,0,w,h).data,w,h));else{const blob=await toBlob(tile,"image/jpeg",.96);images.push({w,h,bytes:new Uint8Array(await blob.arrayBuffer())});}release(tile);tile=null;}
    return makePrintPDF(l,images,mirror);
   }finally{release(tile);}}
  async function buildPrintBytes(base,s,l,kind,mirror){let source;const {edge}=printResolution(Math.max(s.width,s.height));try{
    source=await sourceCanvas(base,kind,edge);return {bytes:await buildPrintCanvasBytes(source,s,l,mirror,kind==="black"),edge};
   }finally{release(source);}}
  // Only the explicitly selected isolated tattoo snapshot, not the current artboard,
  // preview, client photo, underlying anatomy, sibling layers or editable project.
  exportPlacementPacket=async({name,image,sourcePNG,s,settings,catalog,paletteCount,guard,printImage=null})=>{
   let darkCanvas,sample;try{
    const l=printTiles(s.width,s.height,settings.paper,settings.overlapMM),dark=settings.dark;
    if(!Number.isFinite(dark)||dark<0||dark>255)throw Error("Dark threshold must be 0–255. Adjust it in the fitted stencil proof or Preflight.");
    if(!catalog.length)throw Error("Pigment catalog not loaded. Wait for Ink & Color to initialize.");
    const actual=printImage||image,w=actual.width,h=actual.height,ppi=[w*25.4/s.width,h*25.4/s.height],rgba=actual.getContext("2d",{willReadFrequently:true}).getImageData(0,0,w,h);
    const {pixels:mask,ink,coverage:darkCoverage}=darkStencilPixels(rgba.data,w,h,dark);
    if(!ink)throw Error("No dark coverage at the current threshold. Adjust the stencil proof / Preflight dark threshold; no blank stencil was exported.");
    darkCanvas=makeCanvas(w,h);darkCanvas.getContext("2d").putImageData(new ImageData(mask,w,h),0,0);
    const pdf=await buildPrintCanvasBytes(darkCanvas,s,l,settings.mirror,true);guard();
    const scale=Math.min(1,320/Math.max(w,h));sample=makeCanvas(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));
    const sc=sample.getContext("2d",{willReadFrequently:true});sc.drawImage(actual,0,0,sample.width,sample.height);const a=sc.getImageData(0,0,sample.width,sample.height).data,
      palette=inkMapPalette(a,paletteCount),coverage=artworkInkRegionMap(a,sample.width,sample.height,palette).coverage,plan=artworkInkPlan(coverage,catalog);
    const safe=v=>{let t=String(v??"");if(/^[=+@-]/.test(t))t="'"+t;return '"'+t.replaceAll('"','""')+'"';};
    const rows=[["Target HEX","Visible sample % (not ink amount)","Nearest owned ink","Owned HEX","Nearest catalog ink","Catalog HEX"],...plan.map(r=>[r.target,(r.fraction*100).toFixed(2),r.owned?[r.owned.brand,r.owned.name].join(" / "):"No owned match",r.owned?.hex,r.catalog?[r.catalog.brand,r.catalog.name].join(" / "):"",r.catalog?.hex])];
    const zip=createMotionZip(),meta={format:"inklith.selected-tattoo-print",version:1,name,widthMM:s.width,heightMM:s.height,sourcePixels:[w,h],sourcePPI:ppi,paper:settings.paper,overlapMM:settings.overlapMM,mirror:settings.mirror,darkThreshold:dark,darkCoverage,stencilEncoding:"lossless grayscale PDF",pages:l.tiles.length,source:printImage?"verified matching editable artwork render":"selected isolated placement snapshot",...(printImage?{placementSnapshotPixels:[image.width,image.height]}:{}),frame:"approximate projected frame; flat artwork, not curved-surface unwrapping"};
    zip.add("01-selected-dark-stencil.pdf",pdf);zip.add("02-selected-color-reference.png",sourcePNG);zip.add("03-selected-ink-reference-plan.csv",rows.map(r=>r.map(safe).join(",")).join("\r\n"));zip.add("04-placement-print.json",JSON.stringify(meta,null,2));if(printImage){zip.add("05-matching-print-render.png",new Uint8Array(await (await toBlob(printImage)).arrayBuffer()));guard();}
    zip.add("README.txt",["INKLITH — selected tattoo print packet",name,`Flat rectangular frame: ${s.width.toFixed(2)} × ${s.height.toFixed(2)} mm; ${l.tiles.length} page(s). Approximate projected anatomical dimensions, not a flattened curved skin surface or measured skin length. Body pose, warp, rotation, opacity and skin appearance are preview-only and not baked into this flat packet.`,(printImage?`Explicit matching-source raster: ${w} × ${h} pixels, effective ${ppi.map(n=>Math.round(n)).join(" × ")} rendered ppi at the chosen frame. Exact captured editable revision was verified; existing raster detail cannot be recovered or enhanced by rendering. 02 is the exact unmirrored placement snapshot; 05 is its verified high-resolution print render.`:`Native stored image: ${w} × ${h} pixels, effective ${ppi.map(n=>Math.round(n)).join(" × ")} ppi at the chosen frame; no higher-resolution artwork recovered. The PNG is the exact unmirrored snapshot, not a sized print file.`)+" The PDF defines physical size; print at 100%, check 50 mm calibration bar and physically measure/test fit.",`Dark coverage threshold ${dark}; ${settings.mirror?"mirrored":"not mirrored"}. Verify stencil before use. Paper, overlap, mirror and dark threshold from Production settings.`,"Ink references are digital nearest-color comparisons, not physical measurements, amounts, mixtures or healed results. No reviewed pins are transferred from unrelated current artwork.","Only the selected isolated tattoo image is included. No anatomy, other tattoos, artwork project, other references or client photos sent or uploaded."].join("\n"));
    guard();return {blob:zip.finish(),ppi,pages:l.tiles.length};
   }finally{release(darkCanvas);release(sample);}
  };
  $("print-pdf").onclick=async()=>{const btn=$("print-pdf");btn.disabled=true;try{const base=structuredClone(state),{s,l}=printPlan(),settings=JSON.stringify([readProductionSettings(),readLineSettings()]),kind=$("print-kind").value,mirror=$("print-mirror").checked;output("print-status","Preparing "+l.tiles.length+" page(s) locally…");const {bytes,edge}=await buildPrintBytes(base,s,l,kind,mirror);if(JSON.stringify(state)!==JSON.stringify(base)||settings!==JSON.stringify([readProductionSettings(),readLineSettings()]))throw Error("Artwork or print settings changed. Retry export.");download(new Blob([bytes],{type:"application/pdf"}),fileName("pdf"));output("print-status","PDF exported · "+l.tiles.length+" pages · approx. "+Math.round(edge/Math.max(s.width,s.height)*25.4)+" ppi · verify the 50 mm calibration bar after printing.");}catch(e){output("print-status","Print preparation failed: "+e.message);}finally{btn.disabled=false;}};
  $("print-review").onclick=async()=>{const b=$("print-review"),preview=$("print-review-canvas");b.disabled=true;let source;try{const base=structuredClone(state),settings=JSON.stringify([readProductionSettings(),readLineSettings()]),{s,l}=printPlan(),kind=$("print-kind").value,mirror=$("print-mirror").checked;source=await sourceCanvas(base,kind,640);if(JSON.stringify(state)!==JSON.stringify(base)||settings!==JSON.stringify([readProductionSettings(),readLineSettings()]))throw Error("Artwork or print settings changed. Retry preview.");preview.width=source.width;preview.height=source.height;const ctx=preview.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,preview.width,preview.height);if(mirror){ctx.translate(preview.width,0);ctx.scale(-1,1);}ctx.drawImage(source,0,0);preview.hidden=false;printReviewArtwork=state;output("print-status","Screen review · "+physicalText(s.width)+" × "+physicalText(s.height)+" · "+l.tiles.length+" page(s) · "+(mirror?"mirrored":"not mirrored")+". Actual PDF uses bounded print resolution and calibration marks.");}catch(e){preview.hidden=true;output("print-status",e.message);}finally{release(source);b.disabled=false;}};
  for(const id of ["print-kind","print-mirror","print-size","print-paper","print-overlap","preflight-black","production-units"])$(id).addEventListener("change",()=>{$("print-review-canvas").hidden=true;});
  $("print-packet").onclick=async()=>{const b=$("print-packet");b.disabled=true;let source;try{
    const base=structuredClone(state),settings=JSON.stringify(readProductionSettings()),{s,l}=printPlan(),mirror=$("print-mirror").checked,includeProject=$("print-packet-project").checked,catalog=pigmentUI.catalogSnapshot(),projectInk=pigmentUI.readProject(),paletteCount=Number($("palette-count").value),dark=blackThreshold();if(!catalog.length)throw Error("Pigment catalog not loaded. Wait for Ink & Color to initialize.");
    const guard=()=>{if(JSON.stringify(state)!==JSON.stringify(base)||settings!==JSON.stringify(readProductionSettings())||JSON.stringify(projectInk)!==JSON.stringify(pigmentUI.readProject())||JSON.stringify(catalog)!==JSON.stringify(pigmentUI.catalogSnapshot())||paletteCount!==Number($("palette-count").value))throw Error("Artwork, print or ink settings changed. Retry packet; nothing was exported.");};
    output("print-status","Preparing tattoo production packet locally…");
    const zip=createMotionZip(),stencil=await buildPrintBytes(base,s,l,"black",mirror);guard();zip.add("01-native-dark-stencil.pdf",stencil.bytes);
    source=await sourceCanvas(base,"color",stencil.edge);const color=await toBlob(source);zip.add("02-color-reference.png",new Uint8Array(await color.arrayBuffer()));release(source);source=null;
    const sample=await sampleArtwork(base,320),palette=inkMapPalette(sample.rgba,paletteCount),coverage=artworkInkRegionMap(sample.rgba,sample.w,sample.h,palette).coverage,plan=artworkInkPlan(coverage,catalog),safe=v=>{let t=String(v??"");if(/^[=+@-]/.test(t))t="'"+t;return '"'+t.replaceAll('"','""')+'"';};
    const rows=[["Target HEX","Visible sample % (not ink amount)","Nearest owned ink","Owned HEX","Nearest catalog ink","Catalog HEX"],...plan.map(r=>[r.target,(r.fraction*100).toFixed(2),r.owned?[r.owned.brand,r.owned.name].join(" / "):"No owned match",r.owned?.hex,r.catalog?[r.catalog.brand,r.catalog.name].join(" / "):"",r.catalog?.hex])];zip.add("03-ink-reference-plan.csv",rows.map(r=>r.map(safe).join(",")).join("\r\n"));zip.add("04-editable-artwork.json",JSON.stringify(base));zip.add("05-reviewed-ink-plan.json",JSON.stringify(projectInk,null,2));
    if(includeProject){const doc=await documentCapture(base,documentSession),archive=await createProjectArchive(doc);zip.add("06-private-editable-studio-project.inklith.zip",new Uint8Array(await archive.arrayBuffer()));}
    guard();zip.add("README.txt",["INKLITH — private tattoo production packet",base.name,"Artboard "+s.width.toFixed(2)+" × "+s.height.toFixed(2)+" mm; "+l.tiles.length+" stencil page(s).","Stencil: actual native-resolution dark coverage, threshold "+dark+", "+(mirror?"mirrored":"not mirrored")+". Print at 100% and verify 50 mm calibration bar; artist review required.","Color reference is original rendered artwork, not mirrored or modified. Ink references are perceptual digital comparisons, not physical pigment measurements, amounts, recipes, healed outcomes or medical advice.","Editable source and reviewed ink pins included. "+(includeProject?"Private complete project was explicitly included; it may contain locally retained reference assets. Keep private.":"No complete project, anatomy or retained reference images included; export editable studio project separately when needed."),"No files sent or uploaded."].join("\n"));
    const blob=zip.finish();download(blob,fileName("tattoo-production.zip"));output("print-status","Tattoo packet exported · native stencil PDF, color reference, ink plan and editable source"+(includeProject?", complete private studio project":"")+". Original unchanged.");
   }catch(e){output("print-status","Tattoo packet not exported: "+e.message);}finally{release(source);b.disabled=false;}};

  function explicitStrokeStats(base,scale,minimum){
   const svg=parse(base.svg),host=document.createElement("div");host.style.cssText="position:fixed;left:-100000px;top:0;visibility:hidden;pointer-events:none";host.append(svg);document.body.append(host);
   try{const root=svg.getScreenCTM();if(!root)return {count:0,thin:0,min:null};const inv=root.inverse();let count=0,thin=0,min=Infinity;
    for(const el of regions(svg)){
     if(el.closest('[display="none"],[visibility="hidden"]')||el.getAttribute("vector-effect")==="non-scaling-stroke")continue;
     const sw=el.getAttribute("stroke-width"),paint=el.getAttribute("stroke");
     if(!sw||!/^[0-9]+(?:\.[0-9]+)?$/.test(sw)||!paint||paint==="none"||Number(sw)<=0)continue;
     const matrix=el.getScreenCTM();if(!matrix)continue;const {a,b,c,d}=inv.multiply(matrix),sum=a*a+b*b+c*c+d*d,det=a*d-b*c;
     const factor=Math.sqrt(Math.max(0,(sum-Math.sqrt(Math.max(0,sum*sum-4*det*det)))/2)),mm=Number(sw)*factor*scale;
     if(!Number.isFinite(mm))continue;count++;if(mm<minimum)thin++;min=Math.min(min,mm);
    }return {count,thin,min:Number.isFinite(min)?min:null};
   }finally{host.remove();}
  }
  $("preflight-run").onclick=async()=>{const b=$("preflight-run");b.disabled=true;try{
   const base=structuredClone(state),key=JSON.stringify(state),s=sizeOf(base),black=blackThreshold(),gap=physicalValue("preflight-gap"),stroke=physicalValue("preflight-stroke"),edge=Number($("preflight-resolution").value),sizeSetting=physicalValue("print-size"); if(![512,768].includes(edge))throw Error("Invalid sample resolution.");const sample=await sampleArtwork(base,edge),m=pixelMetrics(sample.rgba,sample.w,sample.h,black);if(JSON.stringify(state)!==key||sizeSetting!==physicalValue("print-size")||black!==blackThreshold()||gap!==physicalValue("preflight-gap")||stroke!==physicalValue("preflight-stroke")||edge!==Number($("preflight-resolution").value))throw Error("Artwork or settings changed during analysis. Run again.");if(!m.visible)throw Error("No visible artwork.");
   const pct=v=>(100*v).toFixed(1)+"%";if(![gap,stroke].every(v=>Number.isFinite(v)&&v>0&&v<=20.000001))throw Error("Review thresholds must be greater than 0 and at most "+physicalText(20)+".");const g=gapMetrics(sample.rgba,sample.w,sample.h,s.width/sample.w,s.height/sample.h,gap),st=explicitStrokeStats(base,s.scale,stroke),dt=darkThickness(sample.rgba,sample.w,sample.h,s.width/sample.w,s.height/sample.h,stroke,black);
   $("preflight-result").textContent="Artboard: "+physicalText(s.width)+" × "+physicalText(s.height)+"\nVisible coverage: "+pct(m.coverage)+"\nDark coverage of visible pixels: "+pct(m.darkFraction)+"\nMidtone coverage: "+pct(m.mid/m.visible)+"\nLight coverage: "+pct(m.light/m.visible)+"\nAdjacent high-contrast transitions per 100 visible pixels: "+(100*m.edgeDensity).toFixed(1)+"\nSample resolution: "+sample.w+" × "+sample.h+" px ("+physicalText(Math.max(s.width,s.height)/edge,3)+"/sample along long edge).";
   $("preflight-result").textContent+="\nEnclosed transparent scanline gaps below "+physicalText(gap,3)+": "+g.narrow+" of "+g.total+" runs"+(g.min===null?"":" (smallest sampled "+physicalText(g.min,3)+")")+"\nExplicit numeric strokes below "+physicalText(stroke,3)+": "+st.thin+" of "+st.count+(st.min===null?"":" (smallest estimated "+physicalText(st.min,3)+")");
   $("preflight-result").textContent+="\nDark-region ridge samples below "+physicalText(stroke,3)+": "+dt.narrow+" of "+dt.ridges+(dt.min===null?" (no measurable dark regions)":" (smallest approximate "+physicalText(dt.min,3)+")")+(dt.border?"\nDark artwork touches artboard edge; width estimates may be clipped.":"")+(dt.thresholdBelowSample?"\nReview threshold is below sample spacing; increase sample resolution or inspect manually.":"")+(st.count===0?"\nNo explicit numeric strokes measured; this is not a pass.":"");
   output("preflight-status","Sampled review only. Ridge estimates include filled dark outlines, black masses and corners, not unique defects or exact contour widths. Inherited and non-scaling strokes are not individually measured.");
  }catch(e){output("preflight-status",e.message);}finally{b.disabled=false;}};
  $("preflight-map").onclick=async()=>{let c;const b=$("preflight-map");b.disabled=true;try{c=await sourceCanvas(structuredClone(state),$("preflight-kind").value,Math.min(1500,Number($("resolution").value)));download(await toBlob(c),fileName("png"));output("preflight-status","Transparent reference map exported.");}catch(e){output("preflight-status",e.message);}finally{release(c);b.disabled=false;}};
  $("layer-visibility").onclick=()=>toggleComponentVisibility(selected);
  $("layer-opacity-apply").onclick=()=>{const field=$("layer-opacity-value"),value=Number(field.value);if(!field.value.trim()||!Number.isFinite(value)||value<0||value>100)return status("Enter opacity from 0 to 100%.");edit(el=>el.setAttribute("opacity",String(value/100)),"Component opacity updated.");};
  $("layer-show-all").onclick=()=>{try{const svg=parse(state.svg);for(const el of regions(svg))el.removeAttribute("display");for(const el of svg.querySelectorAll("[data-vf-owner]"))el.removeAttribute("display");commit({...state,svg:serial(parse(serial(svg)))});status("All component display overrides cleared; hidden parent groups remain unchanged.");}catch(e){status(e.message);}};
  $("palette-replace").onclick=()=>{try{
   const svg=parse(state.svg),from=$("palette-from").value.toLowerCase(),to=$("palette-to").value;let count=0;
   for(const el of [...regions(svg),...svg.querySelectorAll("linearGradient stop,radialGradient stop")])for(const k of ["fill","stroke","stop-color"]){if(el.getAttribute(k)?.toLowerCase()===from){el.setAttribute(k,to);count++;}}
   if(!count)throw Error("No exact explicit color matches. Use a six-digit source color.");commit({...state,svg:serial(parse(serial(svg)))});status(count+" exact paint values replaced. Undo restores the original.");
  }catch(e){status(e.message);}};

  if($("layer-group")){
   function batch(fn,message){try{const svg=parse(state.svg),els=regions(svg).filter(e=>layerSet.has(e.id));if(!els.length)throw Error("Select batch components with their checkboxes.");fn(svg,els);commit({...state,svg:serial(parse(serial(svg)))},selected);status(message);}catch(e){status(e.message);}}
   function ensureFree(svg,els){for(const e of els)if(e.hasAttribute("data-vf-owner")||e.closest("[data-vf-owner]")||[...svg.querySelectorAll("[data-vf-owner]")].some(g=>g.getAttribute("data-vf-owner")===e.id))throw Error("Baked material-owned geometry cannot be regrouped or transformed in this operation. Use the uncoated master.");}
   $("layer-clear-batch").onclick=()=>{layerSet.clear();refreshControls();drawTransforms();};
   $("layer-group").onclick=()=>batch((svg,els)=>{if(els.length<2)throw Error("Select two or more components.");ensureFree(svg,els);const parent=els[0].parentNode;if(els.some(e=>e.parentNode!==parent))throw Error("Group components that share the same parent.");const ordered=[...parent.children],idx=els.map(e=>ordered.indexOf(e)).sort((a,b)=>a-b);if(idx[idx.length-1]-idx[0]+1!==idx.length)throw Error("Select adjacent components to preserve stacking order.");const g=groupLabel($("layer-group-name").value.trim().slice(0,80)||"Artwork group");parent.insertBefore(g,ordered[idx[0]]);for(const i of idx)g.append(ordered[i]);},"Adjacent components grouped; stacking order retained.");
   $("layer-ungroup").onclick=()=>{try{const svg=parse(state.svg),el=lookup(svg,selected),g=el?.parentElement;if(!g||g.localName!=="g"||g.closest("[data-vf-owner]"))throw Error("Select a component in a plain group.");if([...g.attributes].some(a=>!["id","data-vf-label"].includes(a.name)))throw Error("This group has transforms, masks, or other presentation properties. Ungrouping would change its appearance.");if(g.id&&[...svg.querySelectorAll("*")].some(e=>[...e.attributes].some(a=>a.value==="url(#"+g.id+")"||a.name==="href"&&a.value==="#"+g.id)))throw Error("Group has references; cannot safely ungroup.");while(g.firstChild)g.parentNode.insertBefore(g.firstChild,g);g.remove();commit({...state,svg:serial(parse(serial(svg)))});status("Plain group expanded without changing order.");}catch(e){status(e.message);}};
   $("layer-batch-move").onclick=()=>batch((svg,els)=>{ensureFree(svg,els);if(els.some(e=>e.parentNode!==els[0].parentNode))throw Error("Batch translation requires a common parent coordinate system.");const dx=Number($("layer-dx").value),dy=Number($("layer-dy").value);if(![dx,dy].every(n=>Number.isFinite(n)&&Math.abs(n)<=100000))throw Error("Invalid translation.");for(const e of els)e.setAttribute("transform",moveTransform(e.getAttribute("transform"),dx,dy));},"Batch translated in common parent coordinates.");
   for(const [id,type] of [["geometry-rotate","rotate"],["geometry-flip-x","flipX"],["geometry-flip-y","flipY"]])$(id).onclick=()=>edit((el,svg)=>{ensureFree(svg,[el]);const g=sampledGeometry(el);if(!g)throw Error("Component bounds unavailable.");const b=g.bounds,x=b.x+b.width/2,y=b.y+b.height/2;const angle=Number($("geometry-angle").value);if(type==="rotate"&&(!Number.isFinite(angle)||Math.abs(angle)>360))throw Error("Rotation must be between -360 and 360 degrees.");const t=type==="rotate"?"rotate("+angle+" "+x+" "+y+")":"translate("+x+" "+y+") scale("+(type==="flipX"?"-1 1":"1 -1")+") translate("+(-x)+" "+(-y)+")";el.setAttribute("transform",((el.getAttribute("transform")||"")+" "+t).trim());},"Component transformed around its local bounds.");
  }
  // Placement is an independent local visualization, never part of AI requests.
  let photo=null,art=null,placementToken=0;const pc=$("placement-canvas");
  function drawPlacement(){if(!photo||!art)return;const ctx=pc.getContext("2d"),w=pc.width,h=pc.height;ctx.clearRect(0,0,w,h);ctx.drawImage(photo,0,0,w,h);
   const scale=Number($("placement-scale").value)/100,aw=w*scale,ah=aw*art.height/art.width;
   ctx.save();ctx.translate(w*Number($("placement-x").value)/100,h*Number($("placement-y").value)/100);ctx.rotate(Number($("placement-angle").value)*Math.PI/180);ctx.globalAlpha=Number($("placement-opacity").value)/100;ctx.drawImage(art,-aw/2,-ah/2,aw,ah);ctx.restore();}
  $("placement-load").onchange=async()=>{const f=$("placement-load").files?.[0];if(!f)return;const token=++placementToken;let url;
   try{if(!["image/jpeg","image/png","image/webp"].includes(f.type)||f.size>15000000)throw Error("Use PNG, JPEG or WebP up to 15 MB.");url=URL.createObjectURL(f);const img=new Image();await new Promise((res,rej)=>{img.onload=res;img.onerror=()=>rej(Error("Photo could not be decoded"));img.src=url;});if(token!==placementToken)return;const q=Math.min(1,1200/Math.max(img.width,img.height));const next=makeCanvas(Math.max(1,Math.round(img.width*q)),Math.max(1,Math.round(img.height*q)));next.getContext("2d").drawImage(img,0,0,next.width,next.height);release(photo);release(art);art=null;photo=next;pc.width=photo.width;pc.height=photo.height;$("placement-canvas").hidden=false;pc.getContext("2d").drawImage(photo,0,0);output("placement-status","Local photo loaded. Capture current artwork to place it.");}catch(e){output("placement-status",e.message);}finally{if(url)URL.revokeObjectURL(url);}};
  $("placement-capture").onclick=async()=>{const b=$("placement-capture");b.disabled=true;let next;try{if(!photo)throw Error("Load a photo first.");const token=placementToken;next=await sourceCanvas(structuredClone(state),"color",1000);if(token!==placementToken){release(next);return;}release(art);art=next;drawPlacement();output("placement-status","Artwork captured. Adjust placement; this is a flat visual mockup, not a surface or healing simulation.");}catch(e){output("placement-status",e.message);}finally{b.disabled=false;}};
  for(const id of ["placement-x","placement-y","placement-scale","placement-angle","placement-opacity"])$(id).oninput=drawPlacement;
  $("placement-export").onclick=async()=>{try{if(!photo||!art)throw Error("Load a photo and capture artwork first.");download(await toBlob(pc),fileName("png"));output("placement-status","Local placement mockup exported.");}catch(e){output("placement-status",e.message);}};
  $("placement-clear").onclick=()=>{placementToken++;release(photo);release(art);photo=null;art=null;release(pc);pc.hidden=true;$("placement-load").value="";output("placement-status","Local photo and placement cleared.");};
 }




 function graphicOutlineBlock(b,canvas,ctx,font,groupId=uid(),lineIds=null){
     const g=node("g",{id:groupId,"data-vf-label":b.label}),sourceText=node("title"),members=[];
     sourceText.textContent=b.wording;g.append(sourceText);
     for(let i=0;i<b.lines.length;i++){
      const line=b.lines[i];ctx.font=font(b.size,b.weight);const m=ctx.measureText(line),left=m.actualBoundingBoxLeft,right=m.actualBoundingBoxRight,ascent=m.actualBoundingBoxAscent,descent=m.actualBoundingBoxDescent,tw=left+right,th=ascent+descent;
      if(![left,right,ascent,descent,tw,th].every(Number.isFinite)||tw<=0||th<=0||tw>b.w+.001||th>b.step+.001)throw Error(b.label+" cannot be outlined within its measured box.");
      const scale=Math.min(3,508/tw,508/th),pad=2;
      canvas.width=Math.ceil(tw*scale)+2*pad;canvas.height=Math.ceil(th*scale)+2*pad;
      ctx.font=font(b.size,b.weight);ctx.fillStyle=b.fill;ctx.setTransform(scale,0,0,scale,pad+left*scale,pad+ascent*scale);ctx.fillText(line,0,0);
      const traced=traceRaster(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height,{extended:true,colors:2,minArea:1,smoothing:false});
      const d=regions(parse(traced.svg)).map(el=>el.getAttribute("d")).join(" ");if(!d||!isValidPathData(d))throw Error("Could not outline "+b.label+".");
      const id=lineIds?lineIds[i]:uid(),x=b.x-pad/scale,y=b.y+i*b.step+(b.step-th)/2-pad/scale;
      g.append(node("path",{id,d,fill:b.fill,"fill-rule":"evenodd",stroke:"none",transform:"translate("+x+" "+y+") scale("+(1/scale)+")","data-vf-label":b.label+" / line "+(i+1),"data-vf-art-role":"detail"}));members.push(id);
     }
    return {g,members};
 }

 // Deterministic card composition: create a separate reviewed study; never overwrite current artwork.
 if($("graphic-card-preview")){
  const message=s=>{$("graphic-card-status").textContent=s;status(s);};
  $("graphic-card-preview").onclick=()=>{
   if(localBusy||directorBusy||!state)return;
   localBusy=true;$("graphic-card-preview").disabled=true;
   const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
   try{
    if(!ctx)throw Error("Local text rendering unavailable.");
    const base=JSON.stringify(state),font=(size,weight)=>weight+" "+size+"px sans-serif";
    const measure=(text,size,weight)=>{ctx.font=font(size,weight);const m=ctx.measureText(text);return Math.max(m.width,m.actualBoundingBoxLeft+m.actualBoundingBoxRight);};
    const plan=planGraphicCard({brand:$("graphic-card-brand").value,title:$("graphic-card-title").value,ink:$("graphic-card-ink").value,paper:$("graphic-card-paper").value,accent:$("graphic-card-accent").value,sections:[1,2,3].map(i=>({heading:$("graphic-card-heading-"+i).value,body:$("graphic-card-body-"+i).value}))},measure);
    const svg=node("svg",{viewBox:plan.viewBox.join(" ")}),groups=[],root="soi-"+uid().slice(3),surface=[];
    const title=node("title");title.textContent=$("graphic-card-title").value;svg.append(title);
    for(const r of plan.rects){const id=uid();svg.append(node("rect",{id,x:r.x,y:r.y,width:r.w,height:r.h,rx:r.r,fill:r.fill,stroke:r.stroke,"stroke-width":r.sw,"data-vf-label":r.label,"data-vf-art-role":"base"}));surface.push(id);}
    groups.push({id:"soi-"+uid().slice(3),parentId:root,name:"Card panels and border",kind:"background",members:surface});
    for(const b of plan.blocks){
     const {g,members}=graphicOutlineBlock(b,canvas,ctx,font);
     svg.append(g);groups.push({id:"soi-"+uid().slice(3),parentId:root,name:b.label,kind:"other",members});
    }
    writeLogicalRegistry(svg,{version:2,groups:[{id:root,parentId:null,name:"Graphic card",kind:"other",members:[]},...groups]});
    const next={...state,name:$("graphic-card-title").value.slice(0,100),svg:serial(parse(serial(svg))),effects:{}};
    if(!documentBudget(next).local)throw Error("Card exceeds local artwork budget.");
    showLocalFinish(next,base,"geometry","Local graphic card · "+plan.rects.length+" panels/borders · "+plan.blocks.length+" wording blocks · outlined sans-serif");
    document.querySelector(".review-toolbar>strong").textContent="Graphic card review";
    message("Preview ready. Apply creates a separate editable draft; original unchanged. Lettering is traced local sans-serif geometry, not live font text. Exact entered wording is retained in block titles.");
   }catch(e){message(e.message);}finally{canvas.width=canvas.height=1;localBusy=false;$("graphic-card-preview").disabled=false;}
  };
 }


 // Scoped local wording revision for the original card composer. Reuse its outline renderer.
 if($("graphic-wording-load")){
  let wordingBase=null,wordingEntries=[];
  const picker=$("graphic-wording-target"),field=$("graphic-wording-text"),button=$("graphic-wording-preview");
  const msg=s=>{$("graphic-wording-status").textContent=s;status(s);};
  function captureWordings(svg){
   if(parseViewBox(svg.getAttribute("viewBox")).join(" ")!=="0 0 500 700"||svg.hasAttribute("transform"))throw Error("Load an untransformed card produced by Graphic card composition.");
   const registry=logicalRegistry(svg),refs=logicalReferenceIndex(registry),out=[];
   for(const item of registry.groups){
    if(!CARD_WORDING_SLOTS.includes(item.name))continue;
    const ref=refs.object(item.id);if(ref.path.length!==2||ref.path[0].name!=="Graphic card"||ref.object.kind!=="other"||ref.children.length||!ref.directMembers.length)continue;
    const paths=ref.directMembers.map(id=>lookup(svg,id)),g=paths[0]?.parentElement;
    if(!g||g.parentElement!==svg||g.localName!=="g"||g.getAttribute("data-vf-label")!==item.name||!g.id||paths.some(p=>!p||p.parentElement!==g||p.localName!=="path"))continue;
    const children=[...g.children],title=children[0];
    if(title?.localName!=="title"||title.children.length||children.length!==paths.length+1||paths.some((p,i)=>p!==children[i+1]))continue;
    out.push({target:item.id,slot:item.name,groupId:g.id,wording:title.textContent,ids:ref.directMembers,fill:paths[0].getAttribute("fill")});
   }
   return out;
  }
  function clearScope(){wordingBase=null;wordingEntries=[];picker.replaceChildren();picker.disabled=field.disabled=button.disabled=true;field.value="";}
  function choose(){const e=wordingEntries.find(x=>x.target===picker.value);field.value=e?.wording||"";field.disabled=button.disabled=!e;}
  $("graphic-wording-load").onclick=()=>{clearScope();try{const svg=parse(state.svg);wordingEntries=captureWordings(svg);if(!wordingEntries.length)throw Error("No eligible card wording blocks found.");wordingBase=JSON.stringify(state);picker.replaceChildren(...wordingEntries.map(e=>new Option(e.slot+" ["+e.target+"]",e.target)));picker.disabled=false;choose();msg(wordingEntries.length+" wording blocks loaded. Select an exact block and preview new wording.");}catch(e){msg(e.message);}};
  picker.onchange=choose;
  button.onclick=()=>{
   if(localBusy||directorBusy||!wordingBase)return;
   localBusy=true;button.disabled=true;const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
   try{
    if(JSON.stringify(state)!==wordingBase)throw Error("Artwork changed. Load current card again.");
    if(!ctx)throw Error("Local text rendering unavailable.");
    const svg=parse(state.svg),entry=wordingEntries.find(e=>e.target===picker.value);
    if(!entry)throw Error("Choose an exact wording block.");
    const current=captureWordings(svg).find(e=>e.target===entry.target);
    if(JSON.stringify(current)!==JSON.stringify(entry))throw Error("Wording scope changed. Load current card again.");
    const g=lookup(svg,entry.groupId),targets=new Set([entry.groupId,...entry.ids]),locks=layerLocks();
    if([...targets].some(id=>locks.has(id)||state.effects[id]))throw Error("Protected wording: unlock or remove effects before revision.");
    for(const el of [svg,...svg.querySelectorAll("*")]){
     if(targets.has(el.id))continue;
     if([...el.attributes].some(a=>targets.has(a.value.match(/^url\(#([^)]+)\)$/)?.[1])||a.localName==="href"&&targets.has(a.value.slice(1))||a.name==="data-vf-owner"&&targets.has(a.value)))throw Error("Wording is referenced by another component. Revise it manually.");
    }
    // Refuse manually altered glyph geometry or unsupported local font differences rather than silently discard them.
    const font=(size,weight)=>weight+" "+size+"px sans-serif";
    const measure=(text,size,weight)=>{ctx.font=font(size,weight);const m=ctx.measureText(text);return Math.max(m.width,m.actualBoundingBoxLeft+m.actualBoundingBoxRight);};
    const oldBlock=planCardWording(entry.slot,entry.wording,entry.fill,measure);
    if(oldBlock.lines.length!==entry.ids.length)throw Error("Original text layout differs from this device. Revise manually.");
    const original=graphicOutlineBlock(oldBlock,canvas,ctx,font,entry.groupId,entry.ids).g;
    if(JSON.stringify(lockNode(original))!==JSON.stringify(lockNode(g)))throw Error("Original wording outlines were modified or use different font metrics. Revise manually to preserve those edits.");
    const nextBlock=planCardWording(entry.slot,field.value,entry.fill,measure);
    if(nextBlock.wording===entry.wording)throw Error("Enter different wording.");
    const transaction=reviseCardMembership(logicalRegistry(svg),{target:entry.target,slot:entry.slot,oldIds:entry.ids,lineCount:nextBlock.lines.length,available:logicalSourceIds(svg),allIds:[...svg.querySelectorAll("[id]")].map(e=>e.id),protectedIds:[...locks],},uid);
    const replacement=graphicOutlineBlock(nextBlock,canvas,ctx,font,entry.groupId,transaction.ids).g;
    g.replaceWith(replacement);writeLogicalRegistry(svg,transaction.registry);
    const next={...state,svg:serial(parse(serial(svg)))};
    assertLayerLocks(state,next);if(!documentBudget(next).local)throw Error("Card exceeds local artwork budget.");
    showLocalFinish(next,wordingBase,"graphic-wording","One wording block · "+entry.ids.length+" → "+transaction.ids.length+" outline lines · "+transaction.created.length+" new / "+transaction.retired.length+" retired IDs");
   }catch(e){msg(e.message);}finally{canvas.width=canvas.height=1;localBusy=false;button.disabled=!wordingBase||!picker.value;}
  };
 }


 // Structured layout authoring: compile one reviewed independent draft, no runtime schema.
 if($("structured-layout-preview")){
  const button=$("structured-layout-preview"),msg=s=>{$("structured-layout-status").textContent=s;status(s);};
  $("creative-preview").onclick=()=>{try{const design=composeFlash({subject:$("creative-subject").value,variation:Number($("creative-variation").value),palette:$("creative-palette").value,finish:$("creative-finish").value,lightAngle:Number($("creative-light").value)});$("structured-layout-complex").checked=design.elements.length>32;$("structured-layout-json").value=JSON.stringify(design,null,2);button.click();}catch(e){msg(e.message);}};
  $("ornament-preview").onclick=()=>{try{const design=ornamentDesign({petals:Number($("ornament-petals").value),spread:Number($("ornament-spread").value),ink:$("ornament-ink").value,outer:$("ornament-outer").value,inner:$("ornament-inner").value,accent:$("ornament-accent").value});$("structured-layout-complex").checked=design.elements.length>32;$("structured-layout-json").value=JSON.stringify(design,null,2);button.click();}catch(e){msg(e.message);}};

  button.onclick=()=>{
   if(localBusy||directorBusy||!state)return;
   localBusy=true;button.disabled=true;const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
   try{
    if(!ctx)throw Error("Local lettering rendering unavailable.");
    const base=JSON.stringify(state),font=(size,weight)=>weight+" "+size+"px sans-serif";
    const measure=(text,size,weight)=>{ctx.font=font(size,weight);const m=ctx.measureText(text);return Math.max(m.width,m.actualBoundingBoxLeft+m.actualBoundingBoxRight);};
    const plan=readStructuredLayout($("structured-layout-json").value,measure,{complexLocal:$("structured-layout-complex").checked}),svg=node("svg",{viewBox:plan.viewBox.join(" ")}),root="soi-"+uid().slice(3),semanticIds=new Map(plan.elements.map(e=>[e.key,"soi-"+uid().slice(3)])),groups=[];
    const title=node("title");title.textContent=plan.name;svg.append(title);
    for(const e of plan.elements){
     let members;
     if(e.type==="text"){const b=graphicOutlineBlock(e.block,canvas,ctx,font);svg.append(b.g);members=b.members;if(e.role)for(const id of members)lookup(svg,id)?.setAttribute("data-vf-art-role",e.role);}
     else{
      const id=uid(),geometry=e.type==="rect"?{x:e.x,y:e.y,width:e.w,height:e.h,rx:e.radius}:e.type==="path"?{d:e.d,"stroke-linejoin":"round","stroke-linecap":"round"}:{cx:e.x+e.w/2,cy:e.y+e.h/2,rx:e.w/2,ry:e.h/2};
      let paint=e.fill;
      if(plan.treatment?.mode==="directional"&&["base","plane","shadow"].includes(e.role)){
       const radians=plan.treatment.angle*Math.PI/180,dx=.5*Math.cos(radians),dy=.5*Math.sin(radians),key="vf-light-"+uid().slice(3);
       const gradient=node("linearGradient",{id:key,x1:String(.5-dx),y1:String(.5-dy),x2:String(.5+dx),y2:String(.5+dy)});
       const ramps=chromaCurve(e.fill,{stops:3,shadow:.02,light:.97,shift:5,highlightShift:-4,chroma:1,shadowChroma:.9,lightChroma:.9});
       // Interpolate each end toward the exact source color for a bounded
       // highlight/shadow treatment rather than replacing the original palette.
       const blend=(a,b,t)=>"#"+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,"0")).join("");
       const amount=e.role==="shadow"?.22:.45;
       ramps.forEach((v,i)=>gradient.append(node("stop",{offset:String(v.offset),"stop-color":i===1?e.fill:blend(e.fill,v.hex,amount)})));
       defs(svg).append(gradient);paint="url(#"+key+")";
      }
      svg.append(node(e.type,{id,...geometry,fill:paint,stroke:e.stroke,"stroke-width":e.strokeWidth,"data-vf-label":e.label,"data-vf-art-role":e.role||"base",...(e.kind?{"data-vf-object-kind":e.kind}:{})}));members=[id];
     }
     groups.push({id:semanticIds.get(e.key),parentId:e.parent===null?root:semanticIds.get(e.parent),name:e.label,kind:e.kind||"other",members});
    }
    writeLogicalRegistry(svg,{version:2,groups:[{id:root,parentId:null,name:"Structured layout",kind:"other",members:[]},...groups]});
    const next={...state,name:plan.name,svg:serial(parse(serial(svg))),effects:{}};
    if(!documentBudget(next).local)throw Error("Layout exceeds local artwork budget.");
    showLocalFinish(next,base,"geometry","Structured layout · "+plan.elements.length+" elements · "+plan.textCount+" outlined wording blocks");
    document.querySelector(".review-toolbar>strong").textContent="Structured layout review";
    msg("Preview ready. Apply creates a separate local draft. Element array order controls paint; semantic parent links do not move artwork. Text is outlined, not native typography.");
   }catch(e){msg(e.message);}finally{canvas.width=canvas.height=1;localBusy=false;button.disabled=false;}
  };
 }

 // Artist-guided planar completion. Guides and overlays are transient, never serialized into the master.
 if($("planar-load")){
  let planarBase=null,planarVB=null,planarPoints=[],planarDrawing=null,planarOverlay=null;
  const msg=s=>{$("planar-status").textContent=s;};
  const curved=()=>$("planar-shape").value==="ellipse",guideCount=()=>curved()?2:4,completion=(guides,v)=>curved()?ellipticalArtboardPath(guides,v):planarArtboardPath(guides,v);
  $("planar-shape").onchange=()=>{$("planar-guides").value="";planarPoints=[];$("planar-guide-help").textContent=curved()?"Two complete, perpendicular diameters sharing a center (x1 y1 x2 y2, percentages). The artist specifies both visible or inferred endpoints.":"Four supporting edge segments in boundary order (x1 y1 x2 y2, percentages).";try{checkPlanarBase();drawPlanarGuides();}catch(e){msg(e.message);}};
  function checkPlanarBase(){if(!state||!planarBase||JSON.stringify(state)!==planarBase)throw Error("Artwork changed. Load the current artwork again.");}
  function drawPlanarGuides(){
   if(!planarDrawing||!planarOverlay)return;
   planarOverlay.replaceChildren();
   const guides=readPlanarGuides($("planar-guides").value),v=planarVB,xy=p=>[v[0]+p[0]*v[2]/100,v[1]+p[1]*v[3]/100],r=Math.min(v[2],v[3])*.008;
   for(const g of guides){const a=xy(g[0]),b=xy(g[1]);planarOverlay.append(node("path",{d:"M"+a.join(" ")+"L"+b.join(" "),fill:"none",stroke:"#fbbf24","stroke-width":2,"vector-effect":"non-scaling-stroke","stroke-dasharray":"5 3"}));for(const p of [a,b])planarOverlay.append(node("circle",{cx:p[0],cy:p[1],r,fill:"#fbbf24",stroke:"#20182b","stroke-width":1,"vector-effect":"non-scaling-stroke"}));}
   if(planarPoints.length){const p=xy(planarPoints[0]);planarOverlay.append(node("circle",{cx:p[0],cy:p[1],r,fill:"#fbbf24"}));}
   if(guides.length===guideCount()){const q=completion(guides,v);planarOverlay.append(node("path",{d:q.d,fill:"#44c6bb","fill-opacity":".18",stroke:"#44c6bb","stroke-width":2,"stroke-dasharray":"6 3","vector-effect":"non-scaling-stroke"}));msg("Guides ready. Cyan indicates the inferred full silhouette, not a verified hidden-pixel mask.");}
   else msg(guides.length+"/"+guideCount()+(curved()?" diameters":" edges")+" · "+(planarPoints.length?"tap the second endpoint.":curved()?"tap the endpoints of the next diameter.":"tap two points along the next supporting edge."));
  }
  $("planar-load").onclick=()=>{try{
   if(!state)throw Error("Open artwork first.");planarBase=JSON.stringify(state);planarVB=parseViewBox(parse(state.svg).getAttribute("viewBox"));planarPoints=[];
   planarDrawing=reviewClone(state,"planar-guide-");planarDrawing.setAttribute("width","100%");planarDrawing.removeAttribute("height");planarDrawing.style.cssText="width:100%;height:auto;display:block;max-height:340px;cursor:crosshair;touch-action:manipulation";
   planarOverlay=node("g",{"pointer-events":"none"});planarDrawing.append(planarOverlay);$("planar-canvas").replaceChildren(planarDrawing);
   planarDrawing.addEventListener("click",event=>{try{checkPlanarBase();const guides=readPlanarGuides($("planar-guides").value);if(guides.length>=guideCount())throw Error("All guides entered. Edit coordinates or clear to start again.");const m=planarDrawing.getScreenCTM();if(!m)throw Error("Guide canvas not ready.");const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(m.inverse()),v=planarVB,x=(p.x-v[0])*100/v[2],y=(p.y-v[1])*100/v[3];if(x<0||x>100||y<0||y>100)throw Error("Tap inside the artboard.");planarPoints.push([Number(x.toFixed(3)),Number(y.toFixed(3))]);if(planarPoints.length===2){guides.push(planarPoints);planarPoints=[];$("planar-guides").value=guides.map(g=>g.flat().join(" ")).join("\n");}drawPlanarGuides();}catch(e){msg(e.message);}});
   drawPlanarGuides();
  }catch(e){msg(e.message);}};
  $("planar-guides").oninput=()=>{planarPoints=[];try{checkPlanarBase();drawPlanarGuides();}catch(e){msg(e.message);}};
  $("planar-clear").onclick=()=>{$("planar-guides").value="";planarPoints=[];try{checkPlanarBase();drawPlanarGuides();}catch(e){msg(e.message);}};
  $("planar-preview").onclick=async()=>{if(localBusy||directorBusy)return;localBusy=true;$("planar-preview").disabled=true;try{
   checkPlanarBase();const guides=readPlanarGuides($("planar-guides").value);if(guides.length!==guideCount())throw Error(curved()?"Enter two complete diameter guides.":"Enter four ordered supporting edges.");
   const q=completion(guides,planarVB),base=structuredClone(state),svg=parse(base.svg),mode=$("planar-mode").value,kind=curved()?"elliptical":"planar",strict=$("planar-preserve").checked,key=planarBase;
   if(mode==="replace"){
    const el=lookup(svg,selected);if(!el||el.localName!=="path"||el.parentElement!==svg||!regions(svg).includes(el)||!/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(el.getAttribute("fill")||"")||base.effects[el.id]||[svg,el].some(e=>["transform","mask","clip-path","opacity","fill-opacity","display","visibility","data-vf-owner","data-vf-sculpt","data-vf-family","data-vf-role"].some(k=>e.hasAttribute(k))))throw Error("Replacement requires an untransformed, top-level, opaque, solid-filled path without effects or masks.");
    if([...svg.querySelectorAll("*")].some(e=>e!==el&&(e.getAttribute("data-vf-owner")===el.id||[...e.attributes].some(a=>a.value.includes("url(#"+el.id+")")||a.name==="href"&&a.value==="#"+el.id))))throw Error("Path is referenced by another component; add behind instead.");
    el.setAttribute("d",q.d);el.setAttribute("fill-rule","nonzero");el.setAttribute("data-vf-label",(label(el).replace(/ · inferred (?:planar|elliptical)$/,"").slice(0,75)+" · inferred "+kind));
   }else if(mode==="behind"||mode==="behind-selected"){
    const shape=node("path",{id:uid(),d:q.d,fill:$("planar-color").value,stroke:"none","data-vf-label":kind==="planar"&&mode==="behind"?"Guided planar completion":"Inferred "+kind+" completion"});
    let before;if(mode==="behind-selected"){before=lookup(svg,selected);if(!before||before.parentElement!==svg||!regions(svg).includes(before)||base.effects[before.id]||svg.hasAttribute("transform"))throw Error("Select an eligible top-level component without a material effect or transformed artboard.");}else before=[...svg.children].find(e=>!["defs","title","desc"].includes(e.localName));svg.insertBefore(shape,before||null);
   }else throw Error("Unknown completion mode.");
   const next={...base,name:treatmentName(base,kind+" completion"),svg:serial(parse(serial(svg)))};
   let evidence="";if(strict){const ratio=planarVB[2]/planarVB[3],w=Math.max(1,Math.round(768*Math.min(1,ratio))),h=Math.max(1,Math.round(768*Math.min(1,1/ratio)));async function pixels(s){const c=await rasterCanvas(materialize(s.svg,s.effects),w,h);try{return c.getContext("2d").getImageData(0,0,w,h).data;}finally{c.width=c.height=1;}}const delta=completionPixelDelta(await pixels(base),await pixels(next));if(!delta.unchanged)throw Error("Preserve-visible gate refused: "+delta.changed+" rendered pixels changed at "+w+" × "+h+". Adjust guides or explicitly disable the gate to review a visible change.");evidence=" · exact sampled visible match at "+w+" × "+h;}
   showLocalFinish(next,key,"geometry","Artist-guided "+kind+" completion · "+Number(q.area.toFixed(2))+" square artboard units · inferred geometry only"+evidence);msg("Preview ready. Apply creates a new undoable study; discard preserves the source."+evidence);
  }catch(e){msg(e.message);status(e.message);}finally{localBusy=false;$("planar-preview").disabled=false;}};
 }

 // Reviewed engraving detail uses actual connected source fill geometry.
 let engravingLocks=null;
 $("engraving-style").onchange=()=>{$("engraving-bend-field").hidden=$("engraving-style").value!=="flow";$("engraving-seed-field").hidden=$("engraving-style").value!=="stipple";};
 $("engraving-preview").onclick=()=>{
  if(localBusy||directorBusy)return;localBusy=true;const button=$("engraving-preview");button.disabled=true;let host=null;
  try{
   const base=structuredClone(state),key=JSON.stringify(state),svg=parse(base.svg),ids=currentObjectIds();
   if(!ids.length||ids.length>12)throw Error("Select 1–12 visible filled vector components.");
   engravingLocks=layerLocks();const registry=logicalRegistry(svg),refs=logicalReferenceIndex(registry),groups=registry.groups.map(g=>({...g,parentId:g.parentId??null})),pending=[];
   const stroke=$("engraving-color").value,settings={angle:$("engraving-angle").valueAsNumber,spacing:$("engraving-spacing").valueAsNumber,width:$("engraving-width").valueAsNumber,style:$("engraving-style").value,bend:$("engraving-style").value==="flow"?$("engraving-bend").valueAsNumber/100:.35,seed:$("engraving-style").value==="stipple"?$("engraving-seed").valueAsNumber:42};
   host=node("svg",{width:1,height:1});host.style.cssText="position:fixed;left:-10000px;top:-10000px;visibility:hidden;pointer-events:none";host.append(svg);document.body.append(host);
   const selectedNodes=ids.map(id=>lookup(svg,id)),measured=measureSemanticSources(svg,selectedNodes.filter(Boolean)).records,byId=new Map(measured.map(r=>[r.id,r]));
   const root=svg.getScreenCTM(),owned=new Set([...svg.querySelectorAll("[data-vf-owner]")].map(e=>e.getAttribute("data-vf-owner")));let probes=0,total=0;
   for(const el of selectedNodes){
    if(!el||!regions(svg).includes(el)||!["path","rect","circle","ellipse","polygon"].includes(el.localName)||!byId.has(el.id)||owned.has(el.id)||base.effects[el.id]||lockChain(el,svg).some(n=>isLayerLocked(n.id)||n.hasAttribute("mask")||n.hasAttribute("clip-path")||n.hasAttribute("filter")||n.hasAttribute("data-vf-owner")||n.hasAttribute("data-vf-sculpt")||["opacity","fill-opacity"].some(k=>n.hasAttribute(k)&&Number(n.getAttribute(k))!==1)))throw Error("Choose visible, unlocked, unmasked native fill components without baked effects.");
    const raw=byId.get(el.id).fill,gradient=readSemanticGradient(svg,raw);if(!/^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(raw||"")&&(!gradient||gradient.stops.some(s=>Number(s.opacity)!==1)))throw Error("Choose a solid or opaque local-gradient fill.");
    const matrix=el.getScreenCTM().inverse().multiply(root),q=svg.createSVGPoint(),contains=(x,y)=>{q.x=matrix.a*x+matrix.c*y+matrix.e;q.y=matrix.b*x+matrix.d*y+matrix.f;return el.isPointInFill(q);};
    const plan=planContourEngraving({...settings,bounds:byId.get(el.id).bounds,contains});probes+=plan.probes;if(probes>180000)throw Error("Selection exceeds the engraving budget. Choose fewer components or increase spacing.");
    if(!plan.markCount)continue;total+=plan.markCount;if(total>700)throw Error("Too much detail in this selection. Increase spacing.");
    const parent=semanticParentMatrix(el,svg);if(!parent)throw Error("Unsupported parent coordinate system.");pending.push({el,plan,transform:svgMatrix(inverse(parent)),owner:refs.owner(el.id)?.object.id??null});
   }
   if(!pending.length)throw Error("No room for detail at these settings; reduce spacing or line width.");
   host.remove();host=null;
   for(const {el,plan,transform,owner} of pending){
    const id=uid(),detail=node("path",{id,d:plan.d,...(plan.paintMode==="fill"?{fill:stroke,stroke:"none"}:{fill:"none",stroke,"stroke-width":plan.width,"stroke-linecap":"round"}),transform,"data-vf-label":(label(el)+" / engraving").slice(0,80),"data-vf-art-role":"detail"});
    el.after(detail);let parent=owner;
    if(!parent){parent="soi-"+uid().slice(3);groups.push({id:parent,parentId:null,name:label(el).slice(0,80),kind:"other",members:[el.id]});}
    groups.push({id:"soi-"+uid().slice(3),parentId:parent,name:(label(el)+" engraving").slice(0,80),kind:"ornament",members:[id]});
   }
   writeLogicalRegistry(svg,{version:2,groups});const next={...base,svg:serial(parse(serial(svg)))};assertLayerLocks(state,next);if(!documentBudget(next).local)throw Error("Contour detail exceeds the local artwork budget.");
   showLocalFinish(next,key,"engraving",total+" measured interior marks · "+pending.length+" editable detail layers · original source geometry retained");
  }catch(e){$("engraving-status").textContent=e.message;status(e.message);}finally{host?.remove();localBusy=false;button.disabled=false;}
 };

 // Geometry studies use a bounded alpha sampling grid and reconstruct editable paths.
 // Source geometry, material effects and project history remain unchanged until approval.
 if($("geometry-study-preview")){
  const syncGeometryEngine=()=>{const precise=$("geometry-study-engine").value==="precision";$("geometry-precision-controls").hidden=!precise;for(const id of ["geometry-study-grid","geometry-study-offset","geometry-study-smooth"])$(id).disabled=precise;};$("geometry-study-engine").onchange=syncGeometryEngine;syncGeometryEngine();
  $("geometry-study-preview").onclick=async()=>{
   if(localBusy)return;localBusy=true;const btn=$("geometry-study-preview");btn.disabled=true;localSourcePanel="geometry";
   const base=structuredClone(state),key=JSON.stringify(state),op=$("geometry-study-operation").value,paint=$("geometry-study-color").value;
   try{
    const original=parse(base.svg),list=regions(original),ids=layerSet.size?[...layerSet]:selected?[selected]:[];
    if(!ids.length||ids.length>12)throw Error("Select one to twelve components using Layers checkboxes, or select one component.");
    if(op==="subtract"&&!ids.includes(selected))throw Error("For subtraction, tap the base component while keeping it included in the checked batch.");
    if(op==="subtract"){ids.splice(ids.indexOf(selected),1);ids.unshift(selected);}
    if(["intersect","subtract","xor"].includes(op)&&ids.length<2)throw Error("Select at least two components.");
    if(["taper","stroke"].includes(op)&&ids.length!==1)throw Error("Select exactly one component.");
    const checked=ids.map(id=>lookup(original,id));if(checked.some(el=>!el||!list.includes(el)||el.closest('[display="none"],[visibility="hidden"],[data-vf-owner]')))throw Error("Choose visible source components, not baked material effects.");
    if(op==="clip"){
     if(ids.length<2||!ids.includes(selected))throw Error("Check at least two adjacent siblings and tap the intended clipping shape.");
     const clipper=lookup(original,selected),parent=clipper.parentNode,ordered=[...parent.children],positions=checked.map(e=>ordered.indexOf(e)).sort((a,b)=>a-b);
     if(checked.some(e=>e.parentNode!==parent)||positions[positions.length-1]-positions[0]+1!==positions.length)throw Error("Clipping requires adjacent sibling components.");
     if(["line","polyline"].includes(clipper.localName)||clipper.getAttribute("fill")==="none"||clipper.hasAttribute("mask")||clipper.hasAttribute("clip-path"))throw Error("Use a filled unclipped shape as the clip.");
     if(checked.some(e=>base.effects[e.id]||[...original.querySelectorAll("[data-vf-owner]")].some(g=>g.getAttribute("data-vf-owner")===e.id)))throw Error("Use uncoated components for clipping.");
     const id=uid(),clip=node("clipPath",{id,clipPathUnits:"userSpaceOnUse"}),shape=cloneRegion(clipper);
     for(const k of ["fill-opacity","stroke-opacity","opacity","display","visibility","stroke-width","stroke-dasharray","stroke-dashoffset","stroke-linecap","stroke-linejoin","stroke-miterlimit","vector-effect"])shape.removeAttribute(k);
     shape.setAttribute("fill","#000000");shape.setAttribute("stroke","none");shape.setAttribute("clip-rule",clipper.getAttribute("fill-rule")||"nonzero");
     clip.append(shape);defs(original).append(clip);
     const g=groupLabel("Clipped artwork",{"clip-path":"url(#"+id+")"});parent.insertBefore(g,ordered[positions[0]]);
     for(const i of positions){const e=ordered[i];if(e!==clipper)g.append(e);}
     clipper.setAttribute("display","none"); // Keep the clipping source recoverable in the draft.
     const next={...base,name:treatmentName(base,"Clipping study"),svg:serial(parse(serial(original)))};
     showLocalFinish(next,key,"geometry","Native SVG clipping group · editable source artwork retained · clipping template hidden");return;
    }
    if(op==="taper"){
     const el=checked[0];if(!["path","line","polyline"].includes(el.localName)||el.localName==="path"&&(/[zZ]/.test(el.getAttribute("d"))||(el.getAttribute("d").match(/[mM]/g)||[]).length!==1))throw Error("Choose a single open path, line or polyline. Closed shapes are not supported.");
     if(el.closest("[mask],[clip-path]"))throw Error("Use an unmasked, unclipped centerline.");
     const geo=sampledGeometry(el,240);if(!geo)throw Error("Centerline could not be sampled.");
     const widths=["taper-start","taper-middle","taper-end"].map(id=>Number($(id).value));
     const d=taperedContour(geo.points,...widths);
     // Preserve the ancestor coordinate systems and original artboard. The study contains
     // just the new outline; it is a separate draft, not a replacement in the saved master.
     const svg=parse(base.svg),target=lookup(svg,el.id),keep=$("geometry-study-keep").checked;
     if(!keep)for(const other of regions(svg))if(other!==target)other.remove();
     const shape=node("path",{id:uid(),d,fill:paint,stroke:"none","fill-rule":"evenodd","data-vf-label":"Tapered centerline",...(target.hasAttribute("transform")?{transform:target.getAttribute("transform")}:{})});
     if(keep)target.parentNode.insertBefore(shape,target.nextSibling);else target.parentNode.replaceChild(shape,target);
     const next={...base,name:treatmentName(base,"Tapered contour"),svg:serial(parse(serial(svg))),effects:keep?base.effects:{}};
     showLocalFinish(next,key,"geometry","Editable sampled variable-width outline");return;
    }
    if($("geometry-study-engine").value==="precision"){
     if(!["union","intersect","subtract","xor","offset","border"].includes(op))throw Error("Use Sampled geometry for stroke expansion.");
     const operands=checked.map(el=>precisionOperand(el,original)),distance=Number($("geometry-precision-offset").value),keep=$("geometry-study-keep").checked;
     finishStatus("Computing precision geometry locally…");
     const result=await precisionGeometry({operation:op,operands,distance});if(!result.d)throw Error("No filled area remains. Adjust selection or offset.");
     const vb=parseViewBox(original.getAttribute("viewBox")),[x,y,w,h]=result.bounds,minX=Math.min(vb[0],x),minY=Math.min(vb[1],y),maxX=Math.max(vb[0]+vb[2],x+w),maxY=Math.max(vb[1]+vb[3],y+h),box=[minX,minY,maxX-minX,maxY-minY];
     const svg=keep?parse(base.svg):node("svg",{viewBox:box.join(" ")});svg.setAttribute("viewBox",box.join(" "));
     svg.append(node("path",{id:uid(),d:result.d,fill:paint,stroke:"none","fill-rule":"nonzero","data-vf-label":"Precision geometry / "+op}));
     showLocalFinish({...base,name:treatmentName(base,"Precision "+op),svg:serial(parse(serial(svg))),effects:keep?base.effects:{}},key,"geometry","Paper.js precision "+op+" · editable path · "+Number(result.area.toFixed(2))+" square artboard units · source fill silhouette only");return;
    }
    const vb=parseViewBox(original.getAttribute("viewBox")),pad=Math.max(vb[2],vb[3])*((op==="offset"||op==="border")?.26:.04),box=[vb[0]-pad,vb[1]-pad,vb[2]+2*pad,vb[3]+2*pad],edge=Number($("geometry-study-grid").value);
    if(![160,240,320].includes(edge))throw Error("Invalid sampling resolution.");
    const w=Math.max(1,Math.round(edge*box[2]/Math.max(box[2],box[3]))),h=Math.max(1,Math.round(edge*box[3]/Math.max(box[2],box[3]))),masks=[];
    finishStatus("Sampling selected source geometry locally…");
    for(const id of ids){
     const svg=parse(base.svg),el=lookup(svg,id);
     svg.setAttribute("viewBox",box.join(" "));for(const other of regions(svg))if(other!==el)other.setAttribute("display","none");
     if(op==="stroke"){if(!el.getAttribute("stroke")||el.getAttribute("stroke")==="none")throw Error("Choose a component with an explicit visible stroke.");el.setAttribute("fill","none");}
     const canvas=await rasterCanvas(svg,w,h);try{const data=canvas.getContext("2d",{willReadFrequently:true}).getImageData(0,0,w,h).data;masks.push(Uint8Array.from({length:w*h},(_,i)=>data[4*i+3]>=128?1:0));}finally{canvas.width=1;canvas.height=1;}
    }
    let mask=combineMasks(masks,w,h,["intersect","subtract","xor"].includes(op)?op:"union");
    if(op==="offset"||op==="border"){const radius=Number($("geometry-study-offset").value);const altered=offsetMask(mask,w,h,radius);mask=op==="offset"?altered:combineMasks(radius>=0?[altered,mask]:[mask,altered],w,h,"subtract");}
    if(!mask.some(Boolean))throw Error("No filled area remains. Adjust selection or offset.");
    const result=traceRaster(maskRGBA(mask,w,h,paint),w,h,{colors:2,minArea:1,smoothing:$("geometry-study-smooth").checked}),traced=parse(result.svg);
    const keep=$("geometry-study-keep").checked,svg=keep?parse(base.svg):node("svg",{viewBox:box.join(" ")}),group=groupLabel("Sampled "+op,{transform:gridTransform({vb:box,w,h})});if(keep)svg.setAttribute("viewBox",box.join(" "));
    for(const el of regions(traced)){el.id=uid();el.setAttribute("data-vf-label","Geometry / "+op);group.append(el);}svg.append(group);
    const next={...base,name:treatmentName(base,"Geometry "+op),svg:serial(parse(serial(svg))),effects:keep?base.effects:{}};
    showLocalFinish(next,key,"geometry",result.regions+" editable regions · "+w+" × "+h+" sampled grid · approx. "+(Math.max(box[2],box[3])/edge).toFixed(2)+" artboard units per sample");
   }catch(e){finishStatus("Geometry study unavailable: "+e.message);}finally{localBusy=false;btn.disabled=false;}
  };
 }


 function remapPaint(svg,palette,preserve){let count=0;for(const el of [svg,...regions(svg),...svg.querySelectorAll("g,linearGradient stop,radialGradient stop")])for(const key of ["fill","stroke","stop-color"]){const old=el.getAttribute(key);if(!/^#[0-9a-f]{6}$/i.test(old||""))continue;const next=paletteMap(old,palette,preserve);if(next.toLowerCase()!==old.toLowerCase()){el.setAttribute(key,next);count++;}}return count;}
 function renderCustomPalette(){try{const colors=paletteText($("palette-custom").value),target=$("palette-custom-swatches");target.replaceChildren(...colors.map(hex=>{const b=document.createElement("button");b.type="button";b.style.cssText="background:"+hex+";min-width:32px;height:32px";b.title=hex;b.setAttribute("aria-label","Use "+hex+" as ramp base");b.onclick=()=>{$("ramp-base").value=hex;showRamp();};return b;}));$("palette-status").textContent=colors.length+" swatches. Tap to set chroma base.";}catch(e){$("palette-status").textContent=e.message;}}
 $("palette-custom").oninput=renderCustomPalette;
 $("palette-generate").onclick=()=>{try{$("palette-custom").value=harmony($("ramp-base").value,$("palette-harmony").value).join(", ");renderCustomPalette();}catch(e){status(e.message);}};
 $("palette-curve").onclick=()=>{$("palette-custom").value=currentRamp().join(", ");renderCustomPalette();};
 $("palette-extract").onclick=async()=>{const b=$("palette-extract");b.disabled=true;try{const base=structuredClone(state),sample=$("palette-extract-source").value==="reference"?sampleLineImage($("reference"),320):await sampleArtwork(base,320);$("palette-custom").value=extractPalette(sample.rgba,Number($("palette-count").value)).join(", ");renderCustomPalette();}catch(e){$("palette-status").textContent=e.message;}finally{b.disabled=false;}};
 $("palette-remap").onclick=()=>{try{const svg=parse(state.svg),count=remapPaint(svg,paletteText($("palette-custom").value),$("palette-preserve").checked);if(!count)throw Error("No matching explicit hex paints to change.");commit({...state,svg:serial(parse(serial(svg)))});status(count+" paint values recolored; original recoverable with Undo.");}catch(e){status(e.message);}};
 $("palette-download").onclick=()=>{try{download(new Blob([JSON.stringify({name:"INKLITH palette",colors:paletteText($("palette-custom").value),base:$("ramp-base").value,curve:curveSettings(),angle:Number($("curve-angle").value),type:$("curve-type").value},null,2)],{type:"application/json"}),"inklith-palette.json");}catch(e){status(e.message);}};
 $("palette-use-import").onclick=()=>{try{const a=assetById($("asset-color-palette").value);if(!a)throw Error("Choose an imported asset palette first.");$("palette-custom").value=paletteText(a.colors.join(", ")).join(", ");renderCustomPalette();}catch(e){status(e.message);}};
 const colorFields=["ramp-base","ramp-shift","ramp-chroma","curve-stops","curve-shadow","curve-light","curve-highlight-shift","curve-shape","curve-shadow-chroma","curve-light-chroma","curve-angle","curve-type","palette-custom","palette-harmony","palette-extract-source","palette-count"];
 $("palette-save-local").onclick=()=>{try{paletteText($("palette-custom").value);localStorage.setItem("inklith-lite-color-preset-v1",JSON.stringify(Object.fromEntries(colorFields.map(id=>[id,$(id).value]))));status("Color workshop preset saved on this device.");}catch(e){status(e.message);}};
 $("palette-load-local").onclick=()=>{try{const raw=localStorage.getItem("inklith-lite-color-preset-v1");if(!raw)throw Error("No saved preset on this device.");const preset=JSON.parse(raw);paletteText(preset["palette-custom"]);for(const id of colorFields)if(typeof preset[id]==="string")$(id).value=preset[id];renderCustomPalette();showRamp();status("Local color workshop preset restored.");}catch(e){status(e.message);}};

 const colorLibraryKey="inklith-lite-color-library-v1";
 function readColorLibrary(){const raw=localStorage.getItem(colorLibraryKey);if(!raw)return [];const list=JSON.parse(raw);if(!Array.isArray(list)||list.length>32)throw Error("Invalid saved color library.");return list;}
 function refreshColorLibrary(){try{const list=readColorLibrary(),sel=$("palette-library");sel.replaceChildren();for(const p of list){const o=document.createElement("option");o.value=p.id;o.textContent=p.name;sel.append(o);}}catch(e){$("palette-status").textContent=e.message;}}
 $("palette-library-save").onclick=()=>{try{paletteText($("palette-custom").value);const name=$("palette-name").value.trim().slice(0,80);if(!name)throw Error("Enter a preset name.");const list=readColorLibrary(),prior=list.find(p=>p.name===name);if(prior&&!confirm("Replace the existing preset with this name?"))return;if(!prior&&list.length>=32)throw Error("Maximum 32 local presets.");const next={id:prior?.id||uid(),name,fields:Object.fromEntries(colorFields.map(id=>[id,$(id).value]))};localStorage.setItem(colorLibraryKey,JSON.stringify([...list.filter(p=>p.id!==next.id),next]));refreshColorLibrary();$("palette-library").value=next.id;status("Named color preset saved locally.");}catch(e){status(e.message);}};
 $("palette-library-load").onclick=()=>{try{const p=readColorLibrary().find(p=>p.id===$("palette-library").value);if(!p)throw Error("Choose a preset.");paletteText(p.fields["palette-custom"]);for(const id of colorFields)if(typeof p.fields[id]==="string")$(id).value=p.fields[id];$("palette-name").value=p.name;renderCustomPalette();showRamp();status("Named preset restored.");}catch(e){status(e.message);}};
 $("palette-library-delete").onclick=()=>{try{const list=readColorLibrary(),p=list.find(p=>p.id===$("palette-library").value);if(!p||!confirm("Delete "+p.name+"?"))return;localStorage.setItem(colorLibraryKey,JSON.stringify(list.filter(q=>q.id!==p.id)));refreshColorLibrary();status("Local preset removed.");}catch(e){status(e.message);}};
 bindFile("palette-import-json",async f=>{if(f.size>100000)throw Error("Palette JSON exceeds 100 KB.");const p=JSON.parse(await f.text());if(!Array.isArray(p.colors))throw Error("Expected a colors array.");const colors=paletteText(p.colors.join(", "));$("palette-custom").value=colors.join(", ");if(/^#[0-9a-f]{6}$/i.test(p.base||""))$("ramp-base").value=p.base;const c=p.curve||{};for(const [id,k,mult] of [["curve-stops","stops",1],["curve-shadow","shadow",100],["curve-light","light",100],["ramp-shift","shift",1],["curve-highlight-shift","highlightShift",1],["ramp-chroma","chroma",100],["curve-shape","shape",100],["curve-shadow-chroma","shadowChroma",100],["curve-light-chroma","lightChroma",100]])if(Number.isFinite(c[k]))$(id).value=c[k]*mult;if(Number.isFinite(p.angle))$("curve-angle").value=p.angle;if(["linear","radial"].includes(p.type))$("curve-type").value=p.type;renderCustomPalette();showRamp();status("Palette and compatible curve settings imported.");});
 refreshColorLibrary();
 renderCustomPalette();showRamp();
 pigmentUI=installPigmentInventory({projectChanged:()=>settingsChanged({target:{id:"pigment-project-state"}}),panel:document.querySelector('[data-panel="color"]'),isArtworkCurrent:revision=>state.id===revision.id&&state.svg===revision.svg&&JSON.stringify(state.effects)===revision.effects,getPalette:()=>paletteText($("palette-custom").value),readBodySkin:()=>$("native-uv-skin").value,sampleForSkin:async()=>{const base=structuredClone(state),sample=await sampleArtwork(base,320);if(JSON.stringify(state)!==JSON.stringify(base))throw Error("Artwork changed during preview.");return sample;},extractArtwork:async()=>{const base=structuredClone(state),sample=await sampleArtwork(base,320);if(JSON.stringify(state)!==JSON.stringify(base))throw Error("Artwork changed during sampling; try again.");const colors=inkMapPalette(sample.rgba,Number($("palette-count").value)),map=artworkInkRegionMap(sample.rgba,sample.w,sample.h,colors);return {colors,coverage:map.coverage,map,rgba:sample.rgba,revision:{id:base.id,svg:base.svg,effects:JSON.stringify(base.effects)}};},applyBrushSwatch:hex=>{for(const id of ["brush-color","pen-color"]){$(id).value=hex;$(id).dispatchEvent(new Event("input",{bubbles:true}));settingsChanged({target:{id}});}showBrushSample();},applySwatch:hex=>{
  const svg=parse(state.svg),el=lookup(svg,selected);
  if(!el||!["path","rect","circle","ellipse","polygon","polyline"].includes(el.localName)||!/^#[0-9a-f]{3,6}$/i.test(el.getAttribute("fill")||"")||el.closest("defs,mask,clipPath,[mask],[clip-path]")||lockChain(el,svg).some(n=>isLayerLocked(n.id))||state.effects?.[selected])throw Error("Select one unprotected, solid-color vector component.");
  el.setAttribute("fill",hex);commit({...state,svg:serial(parse(serial(svg)))},selected);status("Selected vector fill updated from pigment inventory. Other artwork unchanged.");
 },editablePalette:()=>{
  const svg=parse(state.svg),ids=[],colors=[];
  for(const el of regions(svg)){
   const fill=el.getAttribute("fill");if(!/^#[0-9a-f]{6}$/i.test(fill||"")||el.closest("defs,mask,clipPath,[mask],[clip-path],[data-vf-owner],[display='none'],[visibility='hidden']")||lockChain(el,svg).some(n=>isLayerLocked(n.id))||state.effects?.[el.id])continue;
   ids.push({id:el.id,fill:fill.toLowerCase()});if(!colors.includes(fill.toLowerCase()))colors.push(fill.toLowerCase());
  }
  if(!ids.length)throw Error("No editable solid fills found.");
  return {source:state,ids,colors};
 },applyPalettePlan:(base,plan)=>{
  if(base.source!==state)throw Error("Artwork changed after palette review. Plan it again.");
  const svg=parse(state.svg),map=new Map(plan.map(r=>[r.target,r.pigment.hex]));
  for(const row of base.ids){const el=lookup(svg,row.id);if(!el||el.getAttribute("fill").toLowerCase()!==row.fill||lockChain(el,svg).some(n=>isLayerLocked(n.id)))throw Error("Artwork or protection state changed. Plan again.");el.setAttribute("fill",map.get(row.fill));}
  commit({...state,svg:serial(parse(serial(svg)))},selected);
 },download,diagnostics:diagnosticCore});

 // Local procedural 3D templates; no external assets, client images or AI calls.

 let bodyViewer=null,bodyToken=0,bodyBusy=false,placements=[],activePlacement=null,atlasDirty=true;const bodyCanvas=$("body3d-canvas"),atlas=$("body3d-atlas");
 const bodyStatus=msg=>{$("body3d-status").textContent=msg;status(msg);};
 const val=id=>Number($(id).value),currentPlacement=()=>placements.find(p=>p.id===activePlacement);
 function bodySettings(){return {part:$("body3d-part").value,length:val("body3d-length"),circ:val("body3d-circ"),skin:$("body3d-skin").value};}
 function renderBody(){
  try{const s=bodySettings();if(!BODY_PARTS[s.part]||!Number.isFinite(s.length)||s.length<5||s.length>100||!Number.isFinite(s.circ)||s.circ<5||s.circ>180)throw Error("Check template measurements.");
   if(atlasDirty){drawPlacementAtlas(atlas,placements,s.length,s.circ);atlasDirty=false;if(bodyViewer)bodyViewer.setArtwork(atlas);}
   const p=currentPlacement(),warnings=placements.filter(p=>p.visible&&(placementBounds(p,s.length,s.circ).wraps||placementBounds(p,s.length,s.circ).clipped));
   $("body3d-size").textContent=(p?p.width.toFixed(1)+" × "+(p.width/p.aspect).toFixed(1)+" cm (nominal artboard) · ":"")+placements.length+"/12 placements"+(warnings.length?" · "+warnings.length+" exceed template boundaries; over-wide designs omitted, vertical overflow clipped.":"");
   if(!bodyViewer){bodyViewer=createBodyViewer(bodyCanvas);bodyViewer.setArtwork(atlas);}
   bodyViewer.draw({...s,skin:[1,3,5].map(i=>parseInt(s.skin.slice(i,i+2),16)/255),width:1,height:1,yaw:val("body3d-yaw"),pitch:val("body3d-pitch"),around:0,vertical:50,rotation:0,opacity:1,atlas:true});return true;
  }catch(e){bodyStatus("3D placement: "+e.message+" UV atlas remains available when supported.");return false;}
 }
 function refreshPlacements(){
  const list=$("body3d-list");list.replaceChildren();for(const p of placements){const o=document.createElement("option");o.value=p.id;o.textContent=(p.visible?"":"Hidden · ")+p.name;list.append(o);}if(!placements.some(p=>p.id===activePlacement))activePlacement=placements.at(-1)?.id||null;if(activePlacement)list.value=activePlacement;
  const p=currentPlacement();for(const id of ["body3d-name","body3d-width","body3d-around","body3d-vertical","body3d-rotation","body3d-opacity","body3d-visible","body3d-remove","body3d-duplicate","body3d-up","body3d-down"])$(id).disabled=!p;
  if(p){$("body3d-name").value=p.name;$("body3d-width").value=p.width;$("body3d-around").value=p.around;$("body3d-vertical").value=p.vertical;$("body3d-rotation").value=p.rotation;$("body3d-opacity").value=p.opacity*100;$("body3d-visible").checked=p.visible;}
 }
 function dirtyBody(){atlasDirty=true;renderBody();}
 function releaseImage(c){if(c instanceof HTMLCanvasElement){c.width=1;c.height=1;}}
 function bodyRecord(image,name){return {id:uid(),name:String(name||"Artwork").slice(0,100),image,aspect:image.width/image.height,width:Math.min(12,val("body3d-circ")*.6),around:0,vertical:50,rotation:0,opacity:.9,visible:true};}
 function addPlacement(image,name){if(placements.length>=12)throw Error("Maximum 12 placements. Remove one first.");const p=bodyRecord(image,name);placements.push(p);activePlacement=p.id;refreshPlacements();dirtyBody();}
 function bodyLock(b){bodyBusy=b;for(const id of ["body3d-capture","body3d-image","body3d-import"])$(id).disabled=b;}
 function imageFromURL(url){return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error("Image decode failed."));image.src=url;});}
 function reducedImage(image){const k=Math.min(1,768/Math.max(image.width,image.height)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(image.width*k));c.height=Math.max(1,Math.round(image.height*k));c.getContext("2d").drawImage(image,0,0,c.width,c.height);return c;}
 $("body3d-part").onchange=()=>{const p=BODY_PARTS[$("body3d-part").value];$("body3d-length").value=p.length;$("body3d-circ").value=p.circ;dirtyBody();};
 for(const id of ["body3d-length","body3d-circ"])$(id).oninput=dirtyBody;
 for(const id of ["body3d-yaw","body3d-pitch","body3d-skin"])$(id).oninput=renderBody;
 $("body3d-canvas").closest("details")?.addEventListener("toggle",e=>{if(e.currentTarget.open)renderBody();});
 $("body3d-list").onchange=()=>{activePlacement=$("body3d-list").value;refreshPlacements();};
 for(const [id,key] of [["body3d-width","width"],["body3d-around","around"],["body3d-vertical","vertical"],["body3d-rotation","rotation"],["body3d-opacity","opacity"]])$(id).oninput=()=>{const p=currentPlacement();if(!p)return;const v=val(id)/(key==="opacity"?100:1);try{const s=bodySettings();placementBounds({...p,[key]:v},s.length,s.circ);p[key]=v;dirtyBody();}catch(e){bodyStatus(e.message);}};
 $("body3d-name").onchange=()=>{const p=currentPlacement();if(p){p.name=$("body3d-name").value.trim().slice(0,100)||"Artwork";refreshPlacements();}};
 $("body3d-visible").onchange=()=>{const p=currentPlacement();if(p){p.visible=$("body3d-visible").checked;refreshPlacements();dirtyBody();}};
 $("body3d-capture").onclick=async()=>{if(bodyBusy)return;const token=++bodyToken;bodyLock(true);let c;try{const name=state.name,svg=materialize(state.svg,state.effects),[w,h]=exportSize(parseViewBox(svg.getAttribute("viewBox")),768);c=await rasterCanvas(svg,w,h);if(token!==bodyToken)return;addPlacement(c,name);c=null;bodyStatus("Artwork added to sleeve layout. Select a design to adjust independently.");}catch(e){bodyStatus(e.message);}finally{if(c)releaseImage(c);bodyLock(false);}};
 bindFile("body3d-image",async f=>{if(bodyBusy)return;if(!["image/png","image/jpeg","image/webp"].includes(f.type)||f.size>15000000)throw Error("Choose PNG, JPEG or WebP under 15 MB.");const token=++bodyToken,url=URL.createObjectURL(f);bodyLock(true);let c;try{const image=await imageFromURL(url);if(token!==bodyToken)return;c=reducedImage(image);addPlacement(c,f.name.replace(/\.[^.]+$/,""));c=null;bodyStatus("Local design added. No image sent to AI.");}finally{if(c)releaseImage(c);URL.revokeObjectURL(url);bodyLock(false);}});
 $("body3d-duplicate").onclick=()=>{try{const p=currentPlacement();if(!p||placements.length>=12)throw Error("Select a placement; maximum 12.");const c=reducedImage(p.image),copy={...p,id:uid(),name:(p.name+" copy").slice(0,100),image:c,around:((p.around+30+540)%360)-180};placements.push(copy);activePlacement=copy.id;refreshPlacements();dirtyBody();}catch(e){bodyStatus(e.message);}};
 $("body3d-remove").onclick=()=>{const p=currentPlacement();if(!p)return;releaseImage(p.image);placements=placements.filter(q=>q!==p);activePlacement=null;refreshPlacements();dirtyBody();};
 for(const [id,delta] of [["body3d-up",1],["body3d-down",-1]])$(id).onclick=()=>{const i=placements.findIndex(p=>p.id===activePlacement),j=i+delta;if(i<0||j<0||j>=placements.length)return;[placements[i],placements[j]]=[placements[j],placements[i]];refreshPlacements();dirtyBody();};
 $("body3d-clear").onclick=()=>{if(placements.length&&!confirm("Clear all placements from this unsaved layout?"))return;bodyToken++;placements.forEach(p=>releaseImage(p.image));placements=[];activePlacement=null;refreshPlacements();dirtyBody();bodyStatus("Layout cleared.");};
 function canvasDownload(canvas,name){canvas.toBlob(b=>{if(b)download(b,name);else bodyStatus("Preview export unavailable.");},"image/png");}
 $("body3d-export").onclick=()=>{if(renderBody())canvasDownload(bodyCanvas,"inklith-placement-3d.png");};
 $("body3d-export-uv").onclick=()=>{try{const s=bodySettings();drawPlacementAtlas(atlas,placements,s.length,s.circ);canvasDownload(atlas,"inklith-uv-layout.png");}catch(e){bodyStatus(e.message);}};
 $("body3d-save").onclick=()=>{try{const data={format:"inklith.body-layout",version:1,...bodySettings(),placements:placements.map(p=>({...p,image:p.image.toDataURL("image/png")}))};validateLayout(data);download(new Blob([JSON.stringify(data)],{type:"application/json"}),"inklith-body-layout.json");bodyStatus("Portable local layout exported. It contains the captured artwork images.");}catch(e){bodyStatus(e.message);}};
 bindFile("body3d-import",async f=>{if(bodyBusy)return;if(f.size>16500000)throw Error("Layout file exceeds 16.5 MB.");const data=validateLayout(JSON.parse(await f.text()));if(placements.length&&!confirm("Replace the current placement layout?"))return;const token=++bodyToken;bodyLock(true);const next=[];let adopted=false;try{for(const p of data.placements){const image=await imageFromURL(p.image);if(image.width>768||image.height>768||Math.abs(image.width/image.height-p.aspect)>.001)throw Error("Invalid placement image dimensions.");next.push({...p,image:reducedImage(image)});}if(token!==bodyToken)return;placements.forEach(p=>releaseImage(p.image));placements=next;adopted=true;activePlacement=null;for(const [id,v] of [["body3d-part",data.part],["body3d-length",data.length],["body3d-circ",data.circ],["body3d-skin",data.skin]])$(id).value=v;refreshPlacements();dirtyBody();bodyStatus("Portable layout restored locally.");}finally{if(!adopted)next.forEach(p=>releaseImage(p.image));bodyLock(false);}});
 let orbit=null;bodyCanvas.style.touchAction="none";bodyCanvas.addEventListener("pointerdown",e=>{if(orbit||e.button>0)return;orbit={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:val("body3d-yaw"),pitch:val("body3d-pitch")};bodyCanvas.setPointerCapture(e.pointerId);});
 bodyCanvas.addEventListener("pointermove",e=>{if(!orbit||orbit.id!==e.pointerId)return;$("body3d-yaw").value=((orbit.yaw+(e.clientX-orbit.x)*.8+540)%360+360)%360-180;$("body3d-pitch").value=Math.max(-65,Math.min(65,orbit.pitch+(e.clientY-orbit.y)*.4));renderBody();});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])bodyCanvas.addEventListener(event,e=>{if(orbit?.id===e.pointerId)orbit=null;});
 for(const [id,yaw] of [["body3d-front",0],["body3d-back",180],["body3d-side",90]])$(id).onclick=()=>{$("body3d-yaw").value=yaw;$("body3d-pitch").value=0;renderBody();};
 refreshPlacements();


 // Asset Core packs are fetched only on explicit request. Converted samples are session-local.

 const coreStatus=s=>{$("core-status").textContent=s;status(s);};
 const coreRoles=["highlight","reflected","local","shadow","occlusion"];
 const coreSelect=$("core-pack"),coreList=$("core-item");
 const coreNames={lineweight:"Lineweight profiles",pressure:"Pressure curves",color:"Chromatic families",shape:"SVG construction shapes",brush:"Brush tips",material1:"Material maps 1",material2:"Material maps 2",material3:"Material maps 3",light:"Lighting rigs",qa:"Regression fixtures",print:"Print calibration",lettering:"Lettering guides",mypaint1:"MyPaint ink / texture (reference)",mypaint2:"MyPaint paint / dab (reference)"};
 for(const [key,name] of Object.entries(coreNames))coreSelect.append(new Option(name,key));
 async function coreFetch(path){const r=await fetch("./asset-core/"+path,{credentials:"same-origin",cache:"default"});if(!r.ok)throw Error("Asset pack unavailable ("+r.status+")");return r;}
 function corePicked(){const a=coreItems.find(x=>x.id===coreList.value);if(!a)throw Error("Load a pack and select an asset.");return a;}
 async function coreHash(value){const bytes=new TextEncoder().encode(value),digest=await crypto.subtle.digest("SHA-256",bytes);return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,"0")).join("");}
 function filterCoreItems(){const q=$("core-search").value.trim().toLowerCase(),old=coreList.value,items=coreItems.filter(a=>!q||((a.name||"")+" "+a.id).toLowerCase().includes(q));coreList.replaceChildren(...items.map(a=>new Option(a.name||a.id,a.id)));if(items.some(a=>a.id===old))coreList.value=old;renderCoreItem();}
 $("core-search").oninput=filterCoreItems;
 function renderCoreItem(){
  const a=coreItems.find(x=>x.id===coreList.value),v=$("core-preview");v.replaceChildren();$("core-use").disabled=!a||!["lineweight","pressure","color","shape","brush","material1","material2","material3","light"].includes(coreKey);$("core-download").disabled=!a;
  if(!a)return;
  if(coreKey==="color"){for(const role of coreRoles){const b=document.createElement("span");b.className="asset-swatch";b.style.background=a.roles[role];b.title=role+" "+a.roles[role];v.append(b);}}
  else if(coreKey==="shape"){const s=node("svg",{viewBox:"0 0 100 100",width:110,height:110});s.append(node("path",{d:a.path,fill:"#F26C48","fill-rule":"evenodd"}));v.append(s);}
  else if(["lineweight","pressure"].includes(coreKey)){const s=node("svg",{viewBox:"0 0 200 90",width:200,height:90});s.append(node("polyline",{points:a.points.map(([x,y])=>[5+x*190,85-y*(coreKey==="pressure"?80:40)].join(",")).join(" "),stroke:"#F26C48","stroke-width":2,fill:"none"}));v.append(s);}
  else if(coreKey==="brush"){v.append(samplePreview({kind:"brush",size:64,values:decodeMap(a.alpha,4096)}));}
  else if(coreKey.startsWith("material")){v.append(samplePreview({kind:"normal",size:64,values:decodeMap(a.maps.normal,12288)}),samplePreview({kind:"roughness",size:64,values:decodeMap(a.maps.roughness,4096)}));}
  else{const p=document.createElement("p");p.textContent=a.name||a.id;v.append(p);}
  $("core-info").textContent=(a.name||a.id)+" · "+(coreKey.startsWith("mypaint")?"Upstream settings reference; not a compatible brush engine.":a.note||"Candidate Asset Core 001 resource; artist review required.");
 }
 coreList.onchange=renderCoreItem;
 $("core-load").onclick=async()=>{if(coreBusy)return;coreBusy=true;const button=$("core-load"),key=coreSelect.value;button.disabled=true;try{
  let items;if(key.startsWith("mypaint")){const data=await (await coreFetch("vendor/mypaint/"+(key==="mypaint1"?"ink-and-texture.json":"paint-and-dab.json"))).json();if(data.format!=="inklith.vendor.mypaint-settings"||data.version!==1||!Array.isArray(data.brushes)||data.brushes.length!==8)throw Error("Invalid brush reference pack");items=data.brushes.map((a,i)=>({...a,id:"mypaint-"+i}));}else{if(!Object.hasOwn(PACKS,key))throw Error("Unknown pack");items=validateCorePack(key,await (await coreFetch("original/"+PACKS[key][0])).json());}
  coreItems=items;coreKey=key;$("core-search").value="";filterCoreItems();coreStatus(items.length+" "+coreNames[key]+" loaded for this session.");
 }catch(e){coreStatus(e.message);}finally{coreBusy=false;button.disabled=false;}};
 $("core-download").onclick=()=>{try{const a=corePicked(),svg=["print","lettering","shape"].includes(coreKey)?a.svg:null;download(new Blob([svg||JSON.stringify(a,null,2)],{type:svg?"image/svg+xml":"application/json"}),a.id+(svg?".svg":".json"));}catch(e){coreStatus(e.message);}};
 $("core-use").onclick=async()=>{if(coreBusy)return;coreBusy=true;const btn=$("core-use");btn.disabled=true;try{const a=corePicked(),key=coreKey;
  if(key==="lineweight"){coreContour=a;$("line-style").value="adaptive";$("core-contour-active").textContent=a.name;invalidateLineStudy();updateWeightPreview();setPanel("linework");}
  else if(key==="pressure"){corePressure=a;$("core-pressure-active").textContent=a.name;syncBrushInstrumentRecall();showBrushSample();settingsChanged({target:{id:"core-pressure-active"}});setPanel("brush");}
  else if(key==="color"){activeFamily=a.id;$("family-active").textContent=a.name;$("palette-custom").value=coreRoles.map(r=>a.roles[r]).join(", ");$("ramp-base").value=a.roles.local;renderCustomPalette();showRamp();setPanel("color");}
  else if(key==="shape"){const svg=parse(state.svg),vb=parseViewBox(svg.getAttribute("viewBox")),size=Math.min(vb[2],vb[3])*.3,g=groupLabel("Asset Core / "+a.name,{transform:"translate("+(vb[0]+(vb[2]-size)/2)+" "+(vb[1]+(vb[3]-size)/2)+") scale("+size/100+")"}),el=addShape(g,a.name,a.path,{fill:$("fill-color").value,stroke:"none"});svg.append(g);commit({...state,svg:serial(parse(serial(svg)))},el.id);setPanel("geometry");}
  else if(key==="brush"||key.startsWith("material")){
   const kinds=key==="brush"?["brush"]:["normal","roughness"],converted=[];for(const kind of kinds){const hash=await coreHash(JSON.stringify([a.id,kind,kind==="brush"?a.alpha:a.maps[kind]]));converted.push(adaptCoreSample(a,kind,hash));}
   if(coreRuntimeAssets.length+converted.filter(x=>!coreRuntimeAssets.some(y=>y.id===x.id)).length>220)throw Error("Session Core sample limit reached. Reload to release cached samples.");
   coreRuntimeAssets=mergeAssets(coreRuntimeAssets,converted);combineAssetLibraries();
   if(key==="brush"){$("asset-pen-tip").value=converted[0].id;applyTipDefaults();syncBrushInstrumentRecall();settingsChanged({target:{id:"brush-instrument-state"}});setPanel("brush");}
   else{activeCoreSurface={normalId:converted[0].id,roughnessId:converted[1].id,height:{kind:"height",size:32,values:downsample64(decodeMap(a.maps.height,4096),1)},metallic:{kind:"metallic",size:32,values:downsample64(decodeMap(a.maps.metallic,4096),1)}};$("asset-material-normal").value=converted[0].id;$("asset-material-roughness").value=converted[1].id;$("surface-core-active").textContent=a.name+" · all four maps loaded";settingsChanged();setPanel("styles");coreStatus("Normal, roughness, height and metallic maps selected for the current session.");return;}
  }else if(key==="light"){$("asset-light-angle").value=((a.key.azimuth%360)+360)%360;const v=(x,lo,hi,d)=>Number.isFinite(x)?Math.max(lo,Math.min(hi,x)):d;$("surface-elevation").value=v(a.key.elevation,5,90,40);$("surface-key").value=v(a.key.intensity,0,2,1)*100;$("surface-fill").value=v(a.fill?.intensity,0,1,.35)*100;$("surface-rim").value=v(a.rim?.intensity,0,1,.15)*100;$("surface-temperature").value=v(a.key.temperatureKelvin,2500,10000,5600);$("surface-rig-active").textContent=a.name;settingsChanged();$("line-weight-direction").value=a.key.azimuth;invalidateLineStudy();updateWeightPreview();setPanel("styles");coreStatus("Lighting rig transferred: key direction, elevation, intensity, fill, rim and temperature.");return;}
  coreStatus("Applied "+(a.name||a.id)+" to its workspace.");
 }catch(e){coreStatus(e.message);}finally{coreBusy=false;renderCoreItem();}};
 $("surface-core-clear").onclick=()=>{activeCoreSurface=null;$("asset-material-normal").value="";$("asset-material-roughness").value="";$("surface-core-active").textContent="No four-map set selected";settingsChanged({target:$("asset-material-normal")});settingsChanged({target:$("asset-material-roughness")});};
 for(const id of ["asset-material-normal","asset-material-roughness"])$(id).addEventListener("change",()=>{$("surface-core-active").textContent=activeCoreSurface&&$("asset-material-normal").value===activeCoreSurface.normalId&&$("asset-material-roughness").value===activeCoreSurface.roughnessId?"Four-map set active":"Independent map selection · height and metallic inactive";});
 for(const id of ["asset-light-angle","surface-elevation","surface-key","surface-fill","surface-rim","surface-temperature"])$(id).addEventListener("input",()=>{$("surface-rig-active").textContent="Custom lighting";});
 $("core-contour-clear").onclick=()=>{coreContour=null;$("core-contour-active").textContent="Adaptive default";invalidateLineStudy();updateWeightPreview();};
 $("core-pressure-clear").onclick=()=>{corePressure=null;$("core-pressure-active").textContent="Default pressure response";syncBrushInstrumentRecall();showBrushSample();settingsChanged({target:{id:"core-pressure-active"}});};
 // The acquired OBJ is a separate inspection model, not a replacement UV atlas for the sleeve planner.
 function renderReferenceMesh(){if(!referenceMesh)return;try{if(!referenceViewer)referenceViewer=createBodyViewer($("core-mesh-canvas"));referenceViewer.draw({part:"reference",length:1,circ:1,width:1,height:1,yaw:Number($("core-mesh-yaw").value),pitch:Number($("core-mesh-pitch").value),around:0,vertical:50,rotation:0,opacity:0,skin:[.68,.64,.60],referenceMesh});}catch(e){$("core-mesh-status").textContent=e.message;}}
 $("core-mesh-load").onclick=async()=>{const b=$("core-mesh-load");b.disabled=true;try{referenceMesh=parseBodyOBJ(await (await coreFetch("vendor/makehuman/base.obj")).text());$("core-mesh-status").textContent=referenceMesh.vertices+" body vertices · "+referenceMesh.faces+" body faces · helper groups excluded. Inspection only.";renderReferenceMesh();}catch(e){$("core-mesh-status").textContent=e.message;}finally{b.disabled=false;}};
 for(const id of ["core-mesh-yaw","core-mesh-pitch"])$(id).oninput=renderReferenceMesh;


 // A sculpt edit is staged on a single contour and committed as one undoable action.
 let sculptDraft=null,sculptBase=null,sculptTarget=null,activeFamily=null;
 const sculptStatus=s=>{$("sculpt-status").textContent=s;status(s);};
 function sculptPreview(){const box=$("sculpt-preview");box.replaceChildren();$("sculpt-apply").disabled=!sculptDraft;if(!sculptDraft)return;
  const spec=sculptSpec(sculptDraft),d=sculptOutline(spec),s=node("svg",{viewBox:"0 0 300 110",width:"100%",height:110});
  s.append(node("path",{d:"M10 98H290",stroke:"#808080","stroke-width":.5}));const points=spec.points.map(([t,w])=>[10+t*280,98-w*29]);s.append(node("polyline",{points:points.map(p=>p.join(",")).join(" "),stroke:"#F26C48","stroke-width":2,fill:"none"}));
  for(let i=0;i<points.length;i++){const [x,y]=points[i],handle=node("circle",{cx:x,cy:y,r:5,fill:"#F26C48"});handle.style.touchAction="none";handle.addEventListener("pointerdown",e=>{e.preventDefault();const move=ev=>{const b=s.getBoundingClientRect(),scale=Math.min(b.width/300,b.height/110);if(!scale)return;const py=(ev.clientY-b.top-(b.height-110*scale)/2)/scale;sculptDraft.points[i][1]=Math.round(Math.min(3,Math.max(.02,(98-py)/29))*100)/100;handle.setAttribute("cy",98-sculptDraft.points[i][1]*29);};const end=()=>{window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",end);window.removeEventListener("pointercancel",end);sculptControls();};window.addEventListener("pointermove",move);window.addEventListener("pointerup",end);window.addEventListener("pointercancel",end);});s.append(handle);}box.append(s);const xs=spec.centerline.map(p=>p[0]),ys=spec.centerline.map(p=>p[1]),pad=Math.max(spec.width*2,1),x=Math.min(...xs)-pad,y=Math.min(...ys)-pad,w=Math.max(...xs)-x+pad,h=Math.max(...ys)-y+pad,preview=node("svg",{viewBox:[x,y,w,h].join(" "),width:"100%",height:120});preview.append(node("path",{d,fill:"#F26C48","fill-rule":"evenodd"}));box.append(preview);
  $("sculpt-result").textContent="Width: "+spec.width+" local SVG units · "+spec.points.length+" control points · "+d.length+" outline characters";
 }
 function sculptControls(){const box=$("sculpt-points");box.replaceChildren();if(!sculptDraft){sculptPreview();return;}
  $("sculpt-width").value=sculptDraft.width;for(let i=0;i<sculptDraft.points.length;i++){const row=document.createElement("label"),caption=document.createElement("span"),slider=document.createElement("input");caption.textContent=Math.round(sculptDraft.points[i][0]*100)+"% along path · "+sculptDraft.points[i][1].toFixed(2)+"×";slider.type="range";slider.min=".02";slider.max="3";slider.step=".02";slider.value=sculptDraft.points[i][1];slider.oninput=()=>{sculptDraft.points[i][1]=Number(slider.value);caption.textContent=Math.round(sculptDraft.points[i][0]*100)+"% along path · "+Number(slider.value).toFixed(2)+"×";sculptPreview();if(mode==="sculpt")drawSculptHandles();};row.append(caption,slider);box.append(row);}sculptPreview();if(mode==="sculpt")drawSculptHandles();}
 $("sculpt-load").onclick=()=>{try{const svg=parse(state.svg),el=lookup(svg,selected);if(!el||el.localName!=="path")throw Error("Select an open path with an explicit solid stroke, or an existing sculpted contour.");if(state.effects[el.id])throw Error("Remove material effects from the selected contour before sculpting.");
  if(el.hasAttribute("data-vf-sculpt"))sculptDraft=readSculpt(el.getAttribute("data-vf-sculpt"),el.getAttribute("d"));
  else{const d=el.getAttribute("d")||"",stroke=el.getAttribute("stroke"),width=Number(el.getAttribute("stroke-width"));if((d.match(/[Mm]/g)||[]).length!==1||/[Zz]/.test(d)||el.getAttribute("fill")!=="none"||!/^#[a-f0-9]{6}$/i.test(stroke||"")||!(width>0)||el.hasAttribute("stroke-dasharray")||el.hasAttribute("vector-effect")||el.hasAttribute("mask")||el.hasAttribute("clip-path"))throw Error("Use a single open, unfilled path with explicit solid stroke and width; dashed, masked, clipped and non-scaling strokes are not supported.");const g=sampledGeometry(el,120);if(!g)throw Error("Could not sample path centerline.");sculptDraft=sculptSpec({version:1,centerline:g.points,width,points:Array.from({length:7},(_,i)=>[i/6,1])});}
  sculptBase=state.svg;sculptTarget=selected;sculptControls();if(mode==="sculpt")drawSculptHandles();sculptStatus("Contour loaded. Adjust widths, then apply as one undoable edit.");
 }catch(e){sculptDraft=null;sculptControls();sculptStatus(e.message);}};
 $("sculpt-width").oninput=()=>{if(!sculptDraft)return;try{const v=Number($("sculpt-width").value);sculptDraft=sculptSpec({...sculptDraft,width:v});sculptPreview();drawSculptHandles();}catch(e){sculptStatus(e.message);}};
 $("sculpt-core").onclick=()=>{try{if(!sculptDraft||!coreContour)throw Error("Load a contour and apply a Core lineweight profile in Assets first.");sculptDraft=sculptSpec({...sculptDraft,points:coreContour.points,asset:coreContour.id});sculptControls();sculptStatus("Core profile loaded into contour editor.");}catch(e){sculptStatus(e.message);}};
 $("sculpt-reset").onclick=()=>{if(!sculptDraft)return;sculptDraft={...sculptDraft,points:Array.from({length:7},(_,i)=>[i/6,1])};delete sculptDraft.asset;sculptControls();};
 $("sculpt-apply").onclick=()=>{try{if(!sculptDraft||state.svg!==sculptBase||selected!==sculptTarget)throw Error("Artwork or selection changed; reload contour.");const svg=parse(state.svg),el=lookup(svg,sculptTarget),spec=sculptSpec(sculptDraft);if(!el)throw Error("Contour missing.");const paint=el.hasAttribute("data-vf-sculpt")?el.getAttribute("fill"):el.getAttribute("stroke"),opacity=el.getAttribute("stroke-opacity");if(!/^#[a-f0-9]{6}$/i.test(paint||""))throw Error("Sculpting currently requires a solid hexadecimal paint.");
  el.setAttribute("d",sculptOutline(spec));el.setAttribute("fill",paint);el.setAttribute("stroke","none");el.removeAttribute("stroke-width");if(opacity!==null){el.setAttribute("fill-opacity",opacity);el.removeAttribute("stroke-opacity");}el.setAttribute("fill-rule","evenodd");el.setAttribute("data-vf-sculpt",JSON.stringify(spec));const next={...state,svg:serial(parse(serial(svg)))};commit(next,sculptTarget);sculptBase=state.svg;sculptStatus("Sculpted outline applied. Centerline and width profile retained in SVG.");
 }catch(e){sculptStatus(e.message);}};

 // Raster layers are real canvas pixels serialized as bounded PNGs in top-level SVG images.
 // Existing vector regions deliberately exclude them, so vector-only tools cannot edit their pixels.
 let rasterSelected=null,rasterProject=null,rasterStroke=null,sculptDrag=null,rasterSmudge=false,rasterClone=false,cloneSource=null,clonePick=null;
 const rasterLayers=svg=>[...svg.children].filter(isRasterPaint);
 const rasterLayer=svg=>rasterLayers(svg).find(el=>el.id===rasterSelected);
 const rasterBox=el=>["x","y","width","height"].map(k=>Number(el.getAttribute(k)));
 // Derived alpha extents are transient. They depend only on original tile content and
 // registration, not the layer's affine matrix, selection, label, mask or opacity.
 const paintBoundsCache=new Map();
 let paintBoundsProject=null;
 function paintBoundsEntry(el){
  if(paintBoundsProject!==state.id){paintBoundsCache.clear();paintBoundsProject=state.id;}
  const registered=rasterBox(el),grid=rasterDimensions(el),tiled=isTiledRaster(el),
   tiles=tiled?[...el.children].filter(t=>t.localName==="image").map(t=>[t.getAttribute("data-vf-tile"),t.getAttribute("href")]):[[null,el.getAttribute("href")]],
   signature=[...registered,grid.width,grid.height,tiled,...tiles.flat()],id=el.id,project=state.id;
  let entry=paintBoundsCache.get(id);
  if(entry&&entry.signature.length===signature.length&&entry.signature.every((v,i)=>v===signature[i]))return entry;
  entry={signature,box:null,error:null,ready:false,promise:null};
  paintBoundsCache.set(id,entry);
  while(paintBoundsCache.size>MAX_RASTER_LAYERS)paintBoundsCache.delete(paintBoundsCache.keys().next().value);
  const current=()=>state.id===project&&paintBoundsCache.get(id)===entry;
  entry.promise=(async()=>{
   const extents=[];
   for(const [key,href] of tiles){
    if(!current())return;
    const rr=tiled?rasterTileRegistration(grid,registered,...key.split(" ").map(Number)):{x:0,y:0,w:grid.width,h:grid.height};
    const image=await imageFromURL(href);if(!current())return;
    if(image.width!==rr.w||image.height!==rr.h)throw Error("Invalid raster bounds image registration.");
    const canvas=rasterCanvasNew(rr.w,rr.h);
    try{const ctx=canvas.getContext("2d",{willReadFrequently:true});ctx.drawImage(image,0,0);const r=nativeAlphaBounds(ctx.getImageData(0,0,rr.w,rr.h).data,rr.w,rr.h);if(r)extents.push({...r,x:r.x+rr.x,y:r.y+rr.y});}
    finally{canvas.width=canvas.height=1;}
   }
   const [x,y,width,height]=registered;
   entry.box=registeredAlphaBounds(extents,grid,registered)||{x,y,width,height};
   entry.ready=true;
  })().catch(e=>{entry.error=e instanceof Error?e:Error(String(e));}).then(()=>{
   if(current()&&mode==="move"&&!transformDrag&&transformIds().includes(id))drawTransforms();
  });
  return entry;
 }
 function rasterTransformBox(el){
  const entry=paintBoundsEntry(el);
  if(entry.error)throw entry.error;
  if(!entry.ready)throw Error("Measuring native paint bounds…");
  return entry.box;
 }

 const rasterMask=(svg,el)=>{const id=(el?originalLayerMask(el)||"":"").match(/^url\(#([\w:.-]+)\)$/)?.[1],mask=lookup(svg,id),content=renderedRasterMaskContent(mask);return mask?.localName==="mask"&&(isTiledMask(content)||content?.getAttribute("data-vf-raster")==="mask")?mask:null;};
 function rasterCanvasNew(w,h,white=false){const c=document.createElement("canvas");c.width=w;c.height=h;if(white){const ctx=c.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);}return c;}
 function rasterImage(id,vb,href,type="paint",print=false){return node("image",{...(print?{"data-vf-raster-quality":"print"}:{}),id,x:vb[0],y:vb[1],width:vb[2],height:vb[3],preserveAspectRatio:"none",href,"data-vf-raster":type,"data-vf-label":"Raster paint"});}
 function tiledRasterLayer(id,vb,w,h,print,mask=false){const g=node("g",{id,x:vb[0],y:vb[1],width:vb[2],height:vb[3],"data-vf-raster":mask?"tile-mask":"tile-layer","data-vf-raster-grid":w+" "+h,...(print?{"data-vf-raster-quality":"print"}:{}),"data-vf-label":mask?"Raster mask":"Raster paint"});if(mask)g.append(node("rect",{x:vb[0],y:vb[1],width:vb[2],height:vb[3],fill:"#fff"}));return g;}
 function writeRasterTiles(el,canvas,regions=null){
  const grid=rasterDimensions(el),box=rasterBox(el),byKey=new Map([...el.children].map(t=>[t.getAttribute("data-vf-tile"),t])),todo=regions||Array.from({length:grid.cols*grid.rows},(_,i)=>({x:(i%grid.cols)*RASTER_TILE_EDGE,y:Math.floor(i/grid.cols)*RASTER_TILE_EDGE}));let changed=0;
  for(const area of todo){const rr=rasterTileRegistration(grid,box,Math.floor(area.x/RASTER_TILE_EDGE),Math.floor(area.y/RASTER_TILE_EDGE)),key=rr.col+" "+rr.row,prior=byKey.get(key),tile=area.canvas||rasterCanvasNew(rr.w,rr.h);try{const ctx=tile.getContext("2d",{willReadFrequently:true});if(!area.canvas)ctx.drawImage(canvas,rr.x,rr.y,rr.w,rr.h,0,0,rr.w,rr.h);const pixels=ctx.getImageData(0,0,rr.w,rr.h).data;let visible=false;for(let i=0;i<pixels.length;i+=4)if(isTiledMask(el)?pixels[i]!==255||pixels[i+1]!==255||pixels[i+2]!==255||pixels[i+3]!==255:pixels[i+3]!==0){visible=true;break;}
   if(!visible){if(prior){prior.remove();byKey.delete(key);changed++;}continue;}
   const uri=tile.toDataURL("image/png");if(prior?.getAttribute("href")===uri)continue;
   const [x,y,width,height]=rr.box,image=node("image",{x,y,width,height,href:uri,preserveAspectRatio:"none","data-vf-raster":"tile","data-vf-tile":key});if(prior)prior.replaceWith(image);else el.append(image);changed++;
  }finally{if(!area.canvas)tile.width=tile.height=1;}}
  return changed;
 }
 async function loadRasterTiles(el){const map=new Map(),tiles=[...el.children].filter(t=>t.localName==="image");for(let i=0;i<tiles.length;i+=8){const batch=tiles.slice(i,i+8);await Promise.all(batch.map(async t=>map.set(t.getAttribute("data-vf-tile"),await imageFromURL(t.getAttribute("href")))));}return map;}
 async function rasterSource(el){if(!isTiledRaster(el))return imageFromURL(el.getAttribute("href"));const grid=rasterDimensions(el),c=rasterCanvasNew(grid.width,grid.height),ctx=c.getContext("2d");try{if(isTiledMask(el)){ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);}for(const tile of [...el.children].filter(t=>t.localName==="image")){const [col,row]=tile.getAttribute("data-vf-tile").split(" ").map(Number),rr=rasterTileRegistration(grid,rasterBox(el),col,row),image=await imageFromURL(tile.getAttribute("href"));ctx.drawImage(image,rr.x,rr.y,rr.w,rr.h);}return c;}catch(e){c.width=c.height=1;throw e;}}
 async function convertRasterPaintToTiles(){const base=state,svg=parse(base.svg),el=rasterLayer(svg);if(!el||isTiledRaster(el)||isLayerLocked(el.id))return status("Choose an unlocked legacy PNG raster layer.");const sourceId=el.id;let canvases=[];
  function canvasFrom(image,w,h){const c=rasterCanvasNew(w,h);canvases.push(c);c.getContext("2d").drawImage(image,0,0,w,h);return c;}
  async function verify(original,tiled){const rebuilt=await rasterSource(tiled);canvases.push(rebuilt);const w=original.width,h=original.height,a=original.getContext("2d").getImageData(0,0,w,h).data,b=rebuilt.getContext("2d").getImageData(0,0,w,h).data;for(let i=0;i<a.length;i+=4){if(a[i+3]!==b[i+3])throw Error("Tile conversion changed alpha");for(let j=0;j<3;j++)if(Math.abs(Math.round(a[i+j]*a[i+3]/255)-Math.round(b[i+j]*b[i+3]/255))>1)throw Error("Tile conversion changed visible source pixels");}}
  try{status("Converting legacy paint to spatial tiles. Original remains unchanged until verification.");const {width:w,height:h}=rasterDimensions(el),box=rasterBox(el),print=el.getAttribute("data-vf-raster-quality")==="print",image=await rasterSource(el),original=canvasFrom(image,w,h),tiled=tiledRasterLayer(el.id,box,w,h,print);for(const a of ["data-vf-label","opacity","display","visibility","transform","mask","style","data-vf-alpha-lock",CLIP_BASE])if(el.hasAttribute(a))tiled.setAttribute(a,el.getAttribute(a));writeRasterTiles(tiled,original);await verify(original,tiled);
   const mask=rasterMask(svg,el);if(mask&&!isTiledMask(mask.firstElementChild)){const m=mask.firstElementChild,source=canvasFrom(await rasterSource(m),w,h),nextMask=tiledRasterLayer(m.id||uid(),box,w,h,print,true);writeRasterTiles(nextMask,source);await verify(source,nextMask);m.replaceWith(nextMask);}
   if(state!==base||rasterSelected!==sourceId||isLayerLocked(sourceId))throw Error("Artwork changed during conversion; try again.");el.replaceWith(tiled);rasterCommit(svg,"Converted to sparse tiles; verified alpha and visible pixels. Undo restores the exact prior source and its registered studio studies.");
  }catch(e){status(e.message);}finally{for(const c of canvases)c.width=c.height=1;}
 }
 $("layer-raster-convert").onclick=convertRasterPaintToTiles;
 function rasterCommit(svg,message){const next=serial(parse(serial(svg)));commit({...state,svg:next},selected);status(message);}
 function rasterInventoryOf(svg){return [...rasterLayers(svg).map(el=>isTiledRaster(el)?validateTiledRaster(el,svg):({...rasterDimensions(el),type:"paint"})),...[...svg.querySelectorAll('image[data-vf-raster="mask"],g[data-vf-raster="tile-mask"]')].map(el=>isTiledMask(el)?validateTiledRaster(el,svg):({...rasterDimensions(el),type:"mask"}))];}
 function renderRasterLayers(){if(!state)return;const svg=parse(state.svg),layers=rasterLayers(svg);if(rasterProject!==state.id){cancelRasterSelectionGesture();rasterSelection=null;selectionRefinementUndo=null;rasterProject=state.id;rasterSelected=null;}if(!layers.some(el=>el.id===rasterSelected))rasterSelected=layers.at(-1)?.id||null;
  const box=$("raster-layer-list");box.replaceChildren();for(const el of [...layers].reverse()){const o=new Option((el.getAttribute("display")==="none"?"Hidden · ":"")+label(el),el.id);box.append(o);}box.value=rasterSelected||"";
  const el=rasterLayer(svg);$("raster-alpha-lock").checked=!!el?.hasAttribute("data-vf-alpha-lock");$("raster-alpha-lock").disabled=!el||isLayerLocked(el.id);$("raster-fill").disabled=!el||isLayerLocked(el.id)||isPaintProtected(el.id)||el.getAttribute("display")==="none";$("raster-layer-name").value=el?label(el):"";$("raster-layer-opacity").value=el?Math.round(Number(el.getAttribute("opacity")??1)*100):100;$("raster-layer-visible").checked=!!el&&!layerOwnHidden(el);$("raster-mask-target").disabled=!el;$("raster-mask-target").value=el&&rasterMask(svg,el)?$("raster-mask-target").value:"paint";
  for(const id of ["raster-layer-name","raster-layer-opacity","raster-layer-visible","raster-layer-up","raster-layer-down","raster-layer-remove","raster-mask-add","raster-mask-clear"])$(id).disabled=!el;
  for(const id of ["raster-transform","raster-flip-x","raster-flip-y","raster-reset-transform"])$(id).disabled=!el||el.getAttribute("display")==="none";if(rasterTransformActive)drawTransforms();
  for(const id of ["brush-smudge","raster-smudge-mode","brush-clone","raster-clone-mode"])$(id).disabled=!el||isLayerLocked(el.id)||isPaintProtected(el.id)||el.getAttribute("display")==="none";$("raster-layer-add").disabled=layers.length>=MAX_RASTER_LAYERS;$("raster-layer-import").disabled=layers.length>=MAX_RASTER_LAYERS;if(rasterSelection&&(!el||rasterSelection.layer!==el.id||rasterSelection.w!==rasterDimensions(el).width||rasterSelection.h!==rasterDimensions(el).height)){rasterSelection=null;selectionRefinementUndo=null;}syncSelectionLiftControls(el);$("raster-layer-status").textContent=layers.length+"/"+MAX_RASTER_LAYERS+" paint layers · "+(checkRasterCapacity(rasterInventoryOf(svg)).decodedBytes/1048576).toFixed(1)+" MiB allocated image pixels / "+(DOCUMENT_RASTER_PIXELS*4/1048576).toFixed(1)+" MiB limit · "+(state.svg.length/1000000).toFixed(2)+"/12 MB local artwork budget";
 }
 function addRasterLayer(image=null,name="Raster paint",aboveActive=false){const svg=parse(state.svg);if(rasterLayers(svg).length>=MAX_RASTER_LAYERS)throw Error("Maximum paint layer count reached.");const vb=parseViewBox(svg.getAttribute("viewBox")),print=$("raster-quality").value==="print",tiled=$("raster-storage").value==="tiles",[w,h]=print?printRasterSize(vb,readProductionSettings().sizeMM):rasterSize(vb);checkRasterCapacity([...rasterInventoryOf(svg),{width:w,height:h,type:"paint",...(tiled?{tiled:true,allocatedPixels:0}:{})}]);const id=uid();let el;
  if(tiled&&!image)el=tiledRasterLayer(id,vb,w,h,print);
  else{const c=rasterCanvasNew(w,h);try{const ctx=c.getContext("2d");if(image){const k=Math.min(w/image.width,h/image.height),iw=image.width*k,ih=image.height*k;ctx.drawImage(image,(w-iw)/2,(h-ih)/2,iw,ih);}el=tiled?tiledRasterLayer(id,vb,w,h,print):rasterImage(id,vb,c.toDataURL("image/png"),"paint",print);if(tiled)writeRasterTiles(el,c);}finally{c.width=c.height=1;}}
  el.setAttribute("data-vf-label",name.slice(0,100));if(aboveActive)insertAboveActiveLayer(svg,el);else svg.append(el);rasterSelected=id;rasterCommit(svg,"Raster layer added · "+w+" × "+h+" px"+(print?" at current 300 PPI print size.":".")+(tiled?" Sparse tiles.":""));
 }
 function editRasterLayer(fn,message){try{const svg=parse(state.svg),el=rasterLayer(svg);if(!el)throw Error("Select a raster layer.");fn(svg,el);rasterCommit(svg,message);}catch(e){status(e.message);}}
 let selectionLiftBusy=false;
 function syncSelectionLiftControls(el=rasterLayer($("stage").querySelector("svg")||parse(state.svg))){
 const valid=!!el&&el.id===rasterSelected&&!isLayerLocked(el.id)&&el.getAttribute("display")!=="none";
 const dims=valid?rasterDimensions(el):null,active=valid&&activeRasterSelection(el.id,dims.width,dims.height);
 const canEdit=valid&&!selectionLiftBusy&&!selectionRefinement&&!rasterColorSelectionBusy;
 const on=!!active&&canEdit;
 $("layer-raster-select-alpha").disabled=!canEdit||!layerRasterFocus;$("layer-raster-select-reference-alpha").disabled=!canEdit||!layerRasterFocus||!$("layer-fill-reference").value;
 for(const id of ["raster-copy-selection","raster-lift-selection","layer-raster-copy-selection","layer-raster-lift-selection"])$(id).disabled=!on;
 for(const prefix of ["raster-","layer-raster-"]){$(prefix+"selection-all").disabled=!canEdit;for(const action of ["invert","grow","shrink","feather"])$(prefix+"selection-"+action).disabled=!on;$(prefix+"selection-undo").disabled=!canEdit||selectionRefinementUndo?.target!==rasterSelection;}
 }
 async function separateRasterSelection(lift){if(selectionLiftBusy)return;const base=state,svg=parse(base.svg),el=rasterLayer(svg),sel=rasterSelection;if(!el||!sel||!activeRasterSelection(el.id,sel.w,sel.h))return status("Select native pixels first.");if(isLayerLocked(el.id)||isPaintProtected(el.id))return status("Unlock the active paint layer first.");if(rasterLayers(svg).length>=MAX_RASTER_LAYERS)return status("Maximum paint layer count reached; artwork unchanged.");
  if(lift&&(el.hasAttribute("data-vf-alpha-lock")||readLayerBlendStyle(el.getAttribute("style"))!=="normal"||Number(el.getAttribute("opacity")??1)!==1||el.hasAttribute(CLIP_BASE)||[...svg.children].some(n=>n.getAttribute(CLIP_BASE)===el.id)))return status("Lift requires unlocked alpha, normal 100% opacity and no clipping relationship. Copy works without modifying the original.");
  selectionLiftBusy=true;syncSelectionLiftControls();const canvases=[];try{const grid=rasterTileGrid(sel.w,sel.h,el.getAttribute("data-vf-raster-quality")==="print"),box=rasterBox(el),print=el.getAttribute("data-vf-raster-quality")==="print",id=uid(),target=tiledRasterLayer(id,box,sel.w,sel.h,print);for(const a of ["transform","opacity","style",CLIP_BASE])if(el.hasAttribute(a))target.setAttribute(a,el.getAttribute(a));target.setAttribute("data-vf-label",(label(el)+(lift?" lifted pixels":" selected copy")).slice(0,100));
   const originalTiled=isTiledRaster(el),sources=new Map(originalTiled?[...el.children].filter(n=>n.localName==="image").map(n=>[n.getAttribute("data-vf-tile"),n.getAttribute("href")]):[]),original=originalTiled?null:await imageFromURL(el.getAttribute("href"));
   const mask=rasterMask(svg,el),maskSource=mask?.firstElementChild,maskTiled=!!maskSource&&isTiledMask(maskSource),maskImages=new Map(maskTiled?[...maskSource.children].filter(n=>n.localName==="image").map(n=>[n.getAttribute("data-vf-tile"),n.getAttribute("href")]):[]),maskOriginal=lift&&maskSource&&!maskTiled?await imageFromURL(maskSource.getAttribute("href")):null;
   let legacy=null;if(lift&&!originalTiled){legacy=rasterCanvasNew(sel.w,sel.h);canvases.push(legacy);legacy.getContext("2d").drawImage(original,0,0);}
   let changed=0;for(let row=0;row<grid.rows;row++)for(let col=0;col<grid.cols;col++){if(state!==base||rasterSelection!==sel)throw Error("Artwork or selection changed; no pixels moved.");const rr=rasterTileRegistration(grid,box,col,row),key=col+" "+row;if(originalTiled&&!sources.has(key))continue;const selection=new Uint8Array(rr.w*rr.h);let any=false;for(let y=0;y<rr.h;y++){const line=sel.mask.subarray((rr.y+y)*sel.w+rr.x,(rr.y+y)*sel.w+rr.x+rr.w);selection.set(line,y*rr.w);if(line.some(v=>v!==0))any=true;}if(!any)continue;
    const cell=rasterCanvasNew(rr.w,rr.h);canvases.push(cell);const c=cell.getContext("2d",{willReadFrequently:true});if(originalTiled)c.drawImage(await imageFromURL(sources.get(key)),0,0);else c.drawImage(original,rr.x,rr.y,rr.w,rr.h,0,0,rr.w,rr.h);let coverage=null;
    if(lift&&maskSource&&(maskOriginal||maskImages.has(key))){const mc=rasterCanvasNew(rr.w,rr.h);canvases.push(mc);const m=mc.getContext("2d",{willReadFrequently:true});if(maskTiled)m.drawImage(await imageFromURL(maskImages.get(key)),0,0);else m.drawImage(maskOriginal,rr.x,rr.y,rr.w,rr.h,0,0,rr.w,rr.h);const pixels=m.getImageData(0,0,rr.w,rr.h).data;coverage=new Uint8Array(rr.w*rr.h);for(let i=0;i<coverage.length;i++)coverage[i]=Math.round((pixels[i*4]*.2126+pixels[i*4+1]*.7152+pixels[i*4+2]*.0722)*pixels[i*4+3]/255);mc.width=mc.height=1;}
    const split=splitRasterSelectionPixels(c.getImageData(0,0,rr.w,rr.h).data,selection,{lift,maskAlpha:coverage});if(!split.changed){cell.width=cell.height=1;continue;}changed++;
    c.putImageData(new ImageData(split.copied,rr.w,rr.h),0,0);writeRasterTiles(target,null,[{x:rr.x,y:rr.y,canvas:cell}]);if(lift){c.putImageData(new ImageData(split.remaining,rr.w,rr.h),0,0);if(originalTiled)writeRasterTiles(el,null,[{x:rr.x,y:rr.y,canvas:cell}]);else{const lc=legacy.getContext("2d");lc.clearRect(rr.x,rr.y,rr.w,rr.h);lc.drawImage(cell,rr.x,rr.y);}}cell.width=cell.height=1;
   }
   if(!changed)throw Error("No visible pigment inside the selected pixels.");if(legacy)el.setAttribute("href",legacy.toDataURL("image/png"));if(mask){const copy=mask.cloneNode(true);copy.id=uid();copy.firstElementChild.id=uid();defs(svg).append(copy);target.setAttribute("mask","url(#"+copy.id+")");}insertLayerAfter(svg,el,target);
   if(state!==base||rasterSelection!==sel)throw Error("Artwork changed; retry selection transaction.");const next=serial(parse(serial(svg)));rasterSelection=null;selectionRefinementUndo=null;cancelRasterSelectionGesture();commit({...state,svg:next},null);focusRasterLayer(id);if(!(rasterTransformActive&&mode==="move"))$("raster-transform").click();status((lift?"Selected pixels lifted":"Selected pixels copied")+" into a new editable native layer. Move or transform it; Undo restores previous artwork.");
  }catch(e){status(e.message);}finally{for(const c of canvases)c.width=c.height=1;selectionLiftBusy=false;syncSelectionLiftControls();}
 }
 for(const id of ["raster-copy-selection","layer-raster-copy-selection"])$(id).onclick=()=>separateRasterSelection(false);
 for(const id of ["raster-lift-selection","layer-raster-lift-selection"])$(id).onclick=()=>separateRasterSelection(true);
 function activeRasterSelection(id,w,h){const s=rasterSelection;return s&&s.project===state.id&&s.layer===id&&s.w===w&&s.h===h?s.mask:null;}
 function cancelRasterSelectionGesture(){if(selectionRefinement){selectionRefinement.worker.terminate();selectionRefinement=null;syncSelectionLiftControls();}rasterColorSelectionEpoch++;rasterSelectionArmed=false;rasterSelectionDrag=null;for(const id of ["raster-select-pixels","layer-raster-select","layer-raster-color-select"])$(id)?.setAttribute("aria-pressed","false");}
 function clearRasterSelection(){cancelRasterSelectionGesture();rasterSelection=null;selectionRefinementUndo=null;syncSelectionLiftControls();drawRasterSelectionGuide();status("Pixel selection cleared.");}
 function armRasterSelection(){if(rasterSelectionArmed){cancelRasterSelectionGesture();drawRasterSelectionGuide();return;}activatePaintTool("raster-paint");rasterSelectionArmed=true;for(const id of ["raster-select-pixels","layer-raster-select","layer-raster-color-select"])$(id).setAttribute("aria-pressed",String(id==="raster-select-pixels"||(id==="layer-raster-color-select")===($("raster-selection-shape").value==="color")));status($("raster-selection-shape").value==="color"?"Tap visible ink to select all matching pigment on this layer.":"Drag a pixel selection on the active layer, then paint or fill inside it.");document.dispatchEvent(new Event("inklith-paint-return-to-canvas"));}
 $("raster-select-pixels").onclick=armRasterSelection;$("layer-raster-select").onclick=armRasterSelection;$("layer-raster-color-select").onclick=()=>{if(rasterSelectionArmed&&$("raster-selection-shape").value==="color"){cancelRasterSelectionGesture();return;}cancelRasterSelectionGesture();$("raster-selection-shape").value=$("layer-raster-selection-shape").value="color";armRasterSelection();};$("raster-clear-selection").onclick=clearRasterSelection;$("layer-raster-clear-selection").onclick=clearRasterSelection;
 for(const [from,to] of [["raster-selection-tolerance","raster-selection-tolerance-brush"],["raster-selection-tolerance-brush","raster-selection-tolerance"]])$(from).oninput=()=>{$(to).value=$(from).value;};
 for(const suffix of ["selection-shape","selection-operation","selection-radius"]){const a=$("raster-"+suffix),b=$("layer-raster-"+suffix);a.addEventListener("input",()=>{b.value=a.value;});b.addEventListener("input",()=>{a.value=b.value;});}
 function refineSelection(action,prefix){
  try{
   if(rasterStroke||selectionLiftBusy||rasterColorSelectionBusy)return status("Finish the current paint or selection operation first.");
   if(selectionRefinement)return status("Selection refinement is running. Press Escape to cancel.");
   const svg=parse(state.svg),el=rasterLayer(svg);if(!el||isLayerLocked(el.id)||el.getAttribute("display")==="none")throw Error("Select an editable visible paint layer.");
   const {width:w,height:h}=rasterDimensions(el),prior=activeRasterSelection(el.id,w,h),previous=prior?rasterSelection:null;
   if(action==="undo"){
    if(selectionRefinementUndo?.target!==rasterSelection)throw Error("No selection refinement to undo.");
    rasterSelection=selectionRefinementUndo.previous;selectionRefinementUndo=null;syncSelectionLiftControls();drawRasterSelectionGuide();status("Previous pixel selection restored; artwork unchanged.");return;
   }
   if(action!=="all"&&!prior)throw Error("Select native pixels first.");
   const radius=["grow","shrink","feather"].includes(action)?$(prefix+"selection-radius").valueAsNumber:1;
   if(!Number.isInteger(radius)||radius<1||radius>SELECTION_REFINE_MAX_RADIUS)throw Error("Enter an edge radius of 1–128 native pixels.");
   if(!layerRasterFocus||!["raster-paint","raster-erase"].includes(mode))activatePaintTool("raster-paint");
   cancelRasterSelectionGesture();cancelRasterFill();const base=state,worker=new Worker(new URL("./raster-selection-worker.mjs",import.meta.url),{type:"module"}),ticket={worker,base,previous,selectionAtStart:rasterSelection,layer:el.id,w,h};selectionRefinement=ticket;
   const finish=()=>{worker.terminate();if(selectionRefinement!==ticket)return false;selectionRefinement=null;return true;};
   worker.onerror=()=>{if(finish()){syncSelectionLiftControls();status("Selection refinement failed; previous selection kept.");}};
   worker.onmessage=({data:r})=>{
    if(!finish())return;
    try{
     if(state!==ticket.base||rasterSelected!==ticket.layer||!layerRasterFocus||rasterSelection!==ticket.selectionAtStart||isLayerLocked(ticket.layer))throw Error("Artwork or layer changed; previous selection kept.");
     if(!r.ok)throw Error(r.message||"Selection refinement failed");
     if(!(r.mask instanceof Uint8Array)||r.mask.length!==w*h)throw Error("Invalid selection result.");
     const next={project:base.id,layer:el.id,w,h,mask:r.mask,preview:selectionPreview(r.mask,w,h)};
     rasterSelection=next;selectionRefinementUndo={target:next,previous:ticket.previous};drawRasterSelectionGuide();
     status(r.count.toLocaleString()+" pixels selected · "+r.partial.toLocaleString()+" with partial coverage · artwork unchanged.");
    }catch(error){status(error.message);}finally{syncSelectionLiftControls();}
   };
   const copy=prior&&action!=="all"?prior.slice():null;syncSelectionLiftControls();status("Refining native pixel selection… Esc cancels.");worker.postMessage({mask:copy,w,h,operation:action,radius},copy?[copy.buffer]:[]);
  }catch(error){if(selectionRefinement){selectionRefinement.worker.terminate();selectionRefinement=null;}syncSelectionLiftControls();status(error.message);}
 }
 for(const prefix of ["raster-","layer-raster-"])for(const action of ["all","invert","grow","shrink","feather","undo"])$(prefix+"selection-"+action).onclick=()=>refineSelection(action,prefix);
 // An active native worker owns Escape even when the Layers context would otherwise close its inspector.
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&selectionRefinement){e.preventDefault();e.stopImmediatePropagation();cancelRasterSelectionGesture();drawRasterSelectionGuide();status("Pixel selection refinement cancelled.");}},true);

 function selectionPoint(e,g){const p=localPoint(e,g.el),[x,y,w,h]=g.vb;return [Math.max(0,Math.min(g.w,(p.x-x)*g.w/w)),Math.max(0,Math.min(g.h,(p.y-y)*g.h/h))];}
 function startRasterSelection(e,svg){const el=rasterLayer(svg);if(!el||isLayerLocked(el.id)||el.getAttribute("display")==="none"){cancelRasterSelectionGesture();status("Select an editable visible paint layer.");return;}if($("raster-selection-shape").value==="color"){selectRasterColorAt(e,el).catch(err=>status(err.message));return;}const {width:w,height:h}=rasterDimensions(el),g={pointer:e.pointerId,base:state,el,layer:el.id,vb:rasterBox(el),w,h,kind:$("raster-selection-shape").value,operation:$("raster-selection-operation").value,points:[]};g.points=[selectionPoint(e,g),selectionPoint(e,g)];rasterSelectionDrag=g;try{$("stage").setPointerCapture(e.pointerId);}catch{}drawRasterSelectionGuide();}
 async function selectRasterColorAt(event,live){
  cancelRasterSelectionGesture();const ticket=rasterColorSelectionEpoch,base=state,id=live.id,el=live.cloneNode(true),grid=rasterDimensions(el),{width:w,height:h}=grid,operation=$("raster-selection-operation").value,tolerance=$("raster-selection-tolerance").valueAsNumber;
  const point=localPoint(event,live),box=rasterBox(el),x=Math.floor((point.x-box[0])*w/box[2]),y=Math.floor((point.y-box[1])*h/box[3]);if(x<0||x>=w||y<0||y>=h)throw Error("Tap inside the paint layer.");if(!Number.isFinite(tolerance)||tolerance<0||tolerance>100)throw Error("Set a color match tolerance of 0–100.");
  const guard=()=>{if(ticket!==rasterColorSelectionEpoch||base!==state||rasterSelected!==id||isLayerLocked(id)||mode!=="raster-paint")throw Error("Color selection cancelled; source artwork unchanged.");};
  rasterColorSelectionBusy=true;syncSelectionLiftControls(live);status("Finding matching visible pigment on the active layer…");let c;
  try{const prior=activeRasterSelection(id,w,h),dest=operation==="replace"?new Uint8Array(w*h):prior?prior.slice():new Uint8Array(w*h).fill(operation==="subtract"?255:0);let seed,matched=0;
   if(isTiledRaster(el)){const tiles=new Map([...el.children].filter(n=>n.localName==="image").map(n=>[n.getAttribute("data-vf-tile"),n])),key=Math.floor(x/RASTER_TILE_EDGE)+" "+Math.floor(y/RASTER_TILE_EDGE),tile=tiles.get(key);if(!tile)throw Error("Tap visible ink, not transparent canvas.");
    const ic=await imageFromURL(tile.getAttribute("href"));guard();c=rasterCanvasNew(ic.width,ic.height);c.getContext("2d").drawImage(ic,0,0);seed=Array.from(c.getContext("2d").getImageData(x%RASTER_TILE_EDGE,y%RASTER_TILE_EDGE,1,1).data);c.width=c.height=1;c=null;if(!seed[3])throw Error("Tap visible ink, not transparent canvas.");
    for(const [k,t] of tiles){guard();const [col,row]=k.split(" ").map(Number),rr=rasterTileRegistration(grid,box,col,row),im=await imageFromURL(t.getAttribute("href"));guard();c=rasterCanvasNew(rr.w,rr.h);const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(im,0,0);matched+=selectMatchingRasterColor(ctx.getImageData(0,0,rr.w,rr.h).data,rr.w,rr.h,seed,tolerance,dest,{stride:w,x:rr.x,y:rr.y,operation});c.width=c.height=1;c=null;}
   }else{const im=await imageFromURL(el.getAttribute("href"));guard();c=rasterCanvasNew(w,h);const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(im,0,0);seed=Array.from(ctx.getImageData(x,y,1,1).data);if(!seed[3])throw Error("Tap visible ink, not transparent canvas.");matched=selectMatchingRasterColor(ctx.getImageData(0,0,w,h).data,w,h,seed,tolerance,dest,{operation});}
   guard();let count=0;for(const a of dest)if(a)count++;selectionRefinementUndo=null;rasterSelection={project:base.id,layer:id,w,h,mask:dest,preview:selectionPreview(dest,w,h)};syncSelectionLiftControls();drawRasterSelectionGuide();status(count.toLocaleString()+" pixels selected · "+matched.toLocaleString()+" matching visible ink pixels. Artwork unchanged.");
  }finally{if(c)c.width=c.height=1;rasterColorSelectionBusy=false;syncSelectionLiftControls();}
 }
 function moveRasterSelection(e){const g=rasterSelectionDrag;if(!g||g.pointer!==e.pointerId)return false;e.preventDefault();const pt=selectionPoint(e,g);if(g.kind==="freehand"){if(g.points.length<2048&&Math.hypot(pt[0]-g.points.at(-1)[0],pt[1]-g.points.at(-1)[1])>1)g.points.push(pt);}else g.points[1]=pt;drawRasterSelectionGuide();return true;}
 async function selectLayerAlpha(useReference=false,operationOverride=null){
  if(rasterStroke||selectionLiftBusy||selectionRefinement||rasterColorSelectionBusy)return status("Finish the current paint or selection operation first.");
  const base=state,svg=parse(base.svg),el=rasterLayer(svg),refId=useReference?$("layer-fill-reference").value:"";if(!el||!layerRasterFocus||isLayerLocked(el.id)||el.getAttribute("display")==="none")return status("Select an editable visible raster layer.");
  if(useReference&&(!refId||!referenceLayerChoices(svg,el).some(q=>q.id===refId)))return status("Choose a separate visible reference layer in Layers first.");
  $("raster-mask-target").value="paint";activatePaintTool("raster-paint");const ticket=rasterColorSelectionEpoch,id=el.id,{width:w,height:h}=rasterDimensions(el),prior=activeRasterSelection(id,w,h),operation=operationOverride||$("raster-selection-operation").value,previous=prior?rasterSelection:null,dest=operation==="replace"?new Uint8Array(w*h):prior?prior.slice():new Uint8Array(w*h).fill(operation==="subtract"?255:0);
  const guard=()=>{if(ticket!==rasterColorSelectionEpoch||base!==state||rasterSelected!==id||!layerRasterFocus||mode!=="raster-paint"||isLayerLocked(id)||activeRasterSelection(id,w,h)!==prior||useReference&&$("layer-fill-reference").value!==refId)throw Error("Layer or selection changed; previous selection retained.");};
  rasterColorSelectionBusy=true;syncSelectionLiftControls();status("Selecting native alpha coverage without editing artwork…");let c=null;
  try{
   if(useReference){const live=rasterLayer($("stage").querySelector("svg"));c=await rasterFillReference(base,refId,live,rasterBox(el),w,h);guard();combineLayerAlpha(dest,c.getContext("2d").getImageData(0,0,w,h).data,w,h,{operation});}
   else if(isTiledRaster(el)){const grid=rasterDimensions(el),box=rasterBox(el);for(const t of [...el.children].filter(n=>n.localName==="image")){guard();const [col,row]=t.getAttribute("data-vf-tile").split(" ").map(Number),rr=rasterTileRegistration(grid,box,col,row),im=await imageFromURL(t.getAttribute("href"));guard();c=rasterCanvasNew(rr.w,rr.h);const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(im,0,0);combineLayerAlpha(dest,ctx.getImageData(0,0,rr.w,rr.h).data,rr.w,rr.h,{stride:w,x:rr.x,y:rr.y,operation});c.width=c.height=1;c=null;}}
   else{const im=await imageFromURL(el.getAttribute("href"));guard();c=rasterCanvasNew(w,h);const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(im,0,0);combineLayerAlpha(dest,ctx.getImageData(0,0,w,h).data,w,h,{operation});}
   guard();let count=0;for(const a of dest)if(a)count++;const next={project:base.id,layer:id,w,h,mask:dest,preview:selectionPreview(dest,w,h)};rasterSelection=next;selectionRefinementUndo={target:next,previous};drawRasterSelectionGuide();status(count.toLocaleString()+" pixels selected from "+(useReference?"reference appearance":"layer pigment alpha")+" · partial coverage retained; artwork unchanged.");
  }catch(e){status(e.message);}finally{if(c)c.width=c.height=1;rasterColorSelectionBusy=false;syncSelectionLiftControls();}
 }
 $("layer-raster-select-alpha").onclick=()=>selectLayerAlpha(false);$("layer-raster-select-reference-alpha").onclick=()=>selectLayerAlpha(true);
 function selectionPreview(mask,w,h){const scale=Math.min(1,600/Math.max(w,h)),pw=Math.max(1,Math.round(w*scale)),ph=Math.max(1,Math.round(h*scale)),c=rasterCanvasNew(pw,ph);try{const ctx=c.getContext("2d"),im=ctx.createImageData(pw,ph);for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){const a=mask[Math.min(h-1,Math.floor(y/scale))*w+Math.min(w-1,Math.floor(x/scale))],i=(y*pw+x)*4;im.data[i]=43;im.data[i+1]=225;im.data[i+2]=206;im.data[i+3]=Math.round(a*.24);}ctx.putImageData(im,0,0);return c.toDataURL();}finally{c.width=c.height=1;}}
 function finishRasterSelection(e){const g=rasterSelectionDrag;if(!g||g.pointer!==e.pointerId)return false;e.preventDefault();moveRasterSelection(e);cancelRasterSelectionGesture();try{if(g.base!==state)throw Error("Artwork changed during selection.");const {mask,count}=buildRasterSelection(g.w,g.h,g.kind,g.points,rasterCanvasNew,activeRasterSelection(g.layer,g.w,g.h),g.operation);selectionRefinementUndo=null;rasterSelection={project:state.id,layer:g.layer,w:g.w,h:g.h,mask,preview:selectionPreview(mask,g.w,g.h)};syncSelectionLiftControls();drawRasterSelectionGuide();status(count.toLocaleString()+" pixels selected · paint and fill restricted to selection.");}catch(err){drawRasterSelectionGuide();status(err.message);}return true;}
 function drawRasterSelectionGuide(){const svg=$("stage").querySelector("svg");if(!svg)return;svg.querySelector("[data-vf-pixel-selection]")?.remove();const el=rasterLayer(svg);if(!el||!layerRasterFocus||!["raster-paint","raster-erase"].includes(mode))return;const [x,y,w,h]=rasterBox(el),g=node("g",{"data-vf-pixel-selection":"true","pointer-events":"none",...(el.hasAttribute("transform")?{transform:el.getAttribute("transform")}:{})}),s=rasterSelection,d=rasterSelectionDrag;
  if(s?.project===state.id&&s.layer===el.id)g.append(node("image",{x,y,width:w,height:h,preserveAspectRatio:"none",href:s.preview,"pointer-events":"none"}));
  if(d?.layer===el.id){const map=p=>[x+p[0]*w/d.w,y+p[1]*h/d.h],a=map(d.points[0]),b=map(d.points.at(-1)),l=Math.min(a[0],b[0]),t=Math.min(a[1],b[1]),ww=Math.abs(b[0]-a[0]),hh=Math.abs(b[1]-a[1]),style={fill:"#34e1ce22",stroke:d.operation==="subtract"?"#ff9b79":"#4de3dc","stroke-width":1.5,"stroke-dasharray":"5 4","vector-effect":"non-scaling-stroke"};if(d.kind==="rectangle")g.append(node("rect",{...style,x:l,y:t,width:ww,height:hh}));else if(d.kind==="ellipse")g.append(node("ellipse",{...style,cx:l+ww/2,cy:t+hh/2,rx:ww/2,ry:hh/2}));else g.append(node("polygon",{...style,points:d.points.map(p=>map(p).join(",")).join(" ")}));}
  if(g.children.length)svg.append(g);
 }
 function setRasterAlphaLock(on,id=rasterSelected){try{const svg=parse(state.svg),el=lookup(svg,id);if(!el||!rasterLayers(svg).includes(el)||isLayerLocked(id))throw Error("Select an unlocked raster layer.");if(el.hasAttribute("data-vf-alpha-lock")===on)return;if(on)el.setAttribute("data-vf-alpha-lock","true");else el.removeAttribute("data-vf-alpha-lock");rasterCommit(svg,on?"Alpha lock on · paint preserves existing transparency.":"Alpha lock off · paint and erase can change transparency.");}catch(error){status(error.message);}}
 $("raster-alpha-lock").onchange=()=>setRasterAlphaLock($("raster-alpha-lock").checked);
 $("layer-raster-alpha-lock").onchange=()=>setRasterAlphaLock($("layer-raster-alpha-lock").checked);
 $("layer-raster-duplicate").onclick=()=>{try{const svg=parse(state.svg),el=rasterLayer(svg);if(!el||isLayerLocked(el.id))throw Error("Select an unlocked raster layer.");const dupe=el.cloneNode(true);dupe.id=uid();dupe.setAttribute("data-vf-label",(label(el)+" copy").slice(0,100));const mask=rasterMask(svg,el);if(mask){const m=mask.cloneNode(true);m.id=uid();m.firstElementChild.id=uid();defs(svg).append(m);dupe.setAttribute("mask","url(#"+m.id+")");}insertLayerAfter(svg,el,dupe);checkRasterCapacity(rasterInventoryOf(svg));rasterCommit(svg,"Raster layer duplicated with independent pixels and mask.");focusRasterLayer(dupe.id);}catch(e){status(e.message);}};
 function mergeRasterPair(svg,top){
  if(!top)return null;const stack=wholeLayerStack(svg),i=stack.findIndex(q=>q.el===top),bottom=stack[i-1]?.el;if(!bottom||!isRasterPaint(top)||!isRasterPaint(bottom)||!stack[i]?.eligible||!stack[i-1]?.eligible||stack[i].locked||stack[i-1].locked)return null;
  if(folderForLayer(svg,top.id)?.id!==folderForLayer(svg,bottom.id)?.id)return null;
  for(const el of [top,bottom])if(isPaintProtected(el.id)||el.hasAttribute("mask")||el.hasAttribute("clip-path")||el.hasAttribute(CLIP_BASE)||el.hasAttribute("transform")||el.getAttribute("display")==="none"||el.getAttribute("visibility")==="hidden"||el.hasAttribute("data-vf-alpha-lock")||readLayerBlendStyle(el.getAttribute("style"))!=="normal"||[...svg.querySelectorAll("["+CLIP_BASE+"]")].some(q=>q.getAttribute(CLIP_BASE)===el.id))return null;
  for(const el of [top,bottom]){const graph=drawingReferenceGraph(svg,el);if(externalLayerReferences(graph.layerIds,graph.references).length)return null;}
  const a=rasterDimensions(top),b=rasterDimensions(bottom);if(a.width!==b.width||a.height!==b.height||JSON.stringify(rasterBox(top))!==JSON.stringify(rasterBox(bottom)))return null;return bottom;
 }
 let rasterMergeBusy=false;
 $("layer-raster-merge").onclick=async()=>{if(rasterMergeBusy)return;const base=state,svg=parse(base.svg),top=rasterLayer(svg),bottom=mergeRasterPair(svg,top);if(!bottom)return status("Merge down needs two adjacent, compatible, unlocked raster layers without masks, clipping or external dependencies.");if(!window.confirm("Merge "+label(top)+" into "+label(bottom)+"? Separate layers can be restored with Undo."))return;rasterMergeBusy=true;const {width:w,height:h}=rasterDimensions(bottom),canvas=rasterCanvasNew(w,h),ctx=canvas.getContext("2d");let source=null;
  try{for(const el of [bottom,top]){source=await rasterSource(el);if(state!==base||rasterSelected!==top.id||!mergeRasterPair(svg,top))throw Error("Layer changed; nothing merged.");ctx.globalAlpha=Number(el.getAttribute("opacity")??1);ctx.drawImage(source,0,0);if(source instanceof HTMLCanvasElement)source.width=source.height=1;source=null;}ctx.globalAlpha=1;if(isTiledRaster(bottom))writeRasterTiles(bottom,canvas);else bottom.setAttribute("href",canvas.toDataURL("image/png"));bottom.removeAttribute("opacity");bottom.setAttribute("data-vf-label",(label(bottom)+" + "+label(top)).slice(0,100));removeFolderMember(svg,top.id);top.remove();rasterCommit(svg,"Merged two compatible native raster layers; Undo restores each layer.");focusRasterLayer(bottom.id);}catch(e){status(e.message);}finally{if(source instanceof HTMLCanvasElement)source.width=source.height=1;canvas.width=canvas.height=1;rasterMergeBusy=false;}
 };
 function cancelRasterFill(){rasterFillArmed=false;for(const id of ["raster-fill","layer-raster-fill"])$(id)?.setAttribute("aria-pressed","false");}
 function armRasterFill(){cancelRasterSelectionGesture();if(rasterFillArmed){cancelRasterFill();status("Fill cancelled.");return;}activatePaintTool("raster-paint");$("raster-mask-target").value="paint";rasterFillArmed=true;for(const id of ["raster-fill","layer-raster-fill"])$(id).setAttribute("aria-pressed","true");status($("layer-fill-reference").value?"Tap a region bounded by the chosen reference layer. Only the active paint layer changes.":"Tap a region on the active paint layer to fill contiguous matching pixels.");document.dispatchEvent(new Event("inklith-paint-return-to-canvas"));}
 function drawRasterSymmetryGuide(){const svg=$("stage").querySelector("svg");if(!svg)return;svg.querySelector("[data-vf-symmetry-guide]")?.remove();const symmetry=$("raster-symmetry").value,el=rasterLayer(svg);if(symmetry==="off"||!el||!layerRasterFocus||!["raster-paint","raster-erase"].includes(mode))return;const [x,y,w,h]=rasterBox(el),g=node("g",{"data-vf-symmetry-guide":"true","pointer-events":"none",...(el.hasAttribute("transform")?{transform:el.getAttribute("transform")}:{})}),line=(x1,y1,x2,y2)=>node("line",{x1,y1,x2,y2,stroke:"#4de3dc","stroke-width":1.5,"stroke-dasharray":"5 5","vector-effect":"non-scaling-stroke",opacity:.85,"pointer-events":"none"});if(symmetry==="vertical"||symmetry==="quad")g.append(line(x+w/2,y,x+w/2,y+h));if(symmetry==="horizontal"||symmetry==="quad")g.append(line(x,y+h/2,x+w,y+h/2));if(symmetry.startsWith("radial-")){const n=Number(symmetry.slice(7)),cx=x+w/2,cy=y+h/2;for(let i=0;i<n;i++){const t=2*Math.PI*i/n,dx=Math.cos(t),dy=Math.sin(t),r=Math.min(w/2/Math.max(1e-9,Math.abs(dx)),h/2/Math.max(1e-9,Math.abs(dy)));g.append(line(cx,cy,cx+r*dx,cy+r*dy));}}svg.append(g);}
 $("raster-symmetry").onchange=()=>{cancelRasterStroke();drawRasterSymmetryGuide();settingsChanged({target:{id:"raster-symmetry"}});};
 $("raster-fill").onclick=armRasterFill;$("layer-raster-fill").onclick=armRasterFill;
 // Preview exact native RGB edits before committing one undoable revision.
 let toneEpoch=0,toneDraft=null,toneRunning=false,toneFocus=null,toneView=null;
 const toneDialog=$("raster-tone-dialog");
 const toneBasic=["brightness","contrast","saturation"],toneLevels=["black","white","gamma"],toneAnchors=["curve-low","curve-mid","curve-high"],toneNumeric=[...toneBasic,...toneLevels,...toneAnchors,"gradient-mix","detail-radius","detail-amount"],toneIds=[...toneNumeric.map(k=>"tone-"+k),"tone-curve-channel","tone-gradient-dark","tone-gradient-light","tone-preview","tone-reset","tone-view-full","tone-view-center"];
 let toneCurves={rgb:[64,128,192],r:[64,128,192],g:[64,128,192],b:[64,128,192]};
 function toneControls(){const busy=toneRunning;for(const id of toneIds)$(id).disabled=busy;$("tone-apply").disabled=busy||!toneDraft;}
 function toneResetPreview(){toneEpoch++;toneDraft=null;toneView=null;for(const id of ["tone-before","tone-after"]){const c=$(id);c.width=c.height=1;}toneControls();}
 function toneHex(id){return [1,3,5].map(i=>parseInt($(id).value.slice(i,i+2),16));}
 function toneSettings(){return {...Object.fromEntries([...toneBasic,...toneLevels].map(key=>[key,$("tone-"+key).valueAsNumber])),detail:{radius:$("tone-detail-radius").valueAsNumber,amount:$("tone-detail-amount").valueAsNumber},curves:Object.fromEntries(Object.entries(toneCurves).map(([k,v])=>[k,[...v]])),gradient:{dark:toneHex("tone-gradient-dark"),light:toneHex("tone-gradient-light"),mix:$("tone-gradient-mix").valueAsNumber}};}
 function toneLabel(){for(const key of toneNumeric)$("tone-"+key+"-value").textContent=$("tone-"+key).value;
  const channel=$("tone-curve-channel").value,values=toneCurves[channel],table=toneCurveTable(values),graph=$("tone-curve-chart");graph.style.color=({r:"#b74d47",g:"#31844f",b:"#4681c6"})[channel]||"var(--ink)";
  $("tone-curve-path").setAttribute("d",Array.from({length:256},(_,i)=>(i?"L":"M")+i+" "+(256-table[i]).toFixed(2)).join(" "));
  $("tone-curve-points").replaceChildren(...values.map((v,i)=>node("circle",{cx:(i+1)*64,cy:256-v,r:5})));
  graph.setAttribute("aria-label",channel+" curve: shadow "+values[0]+", midtone "+values[1]+", highlight "+values[2]);
  $("tone-view-label").textContent=toneFocus?"Native detail (up to 256 × 256 pixels; full layer is edited)":"Whole layer · tap Before to inspect native detail";
  $("tone-gradient-ramp").style.background="linear-gradient(90deg,"+$("tone-gradient-dark").value+","+$("tone-gradient-light").value+")";
 }
 for(const button of toneDialog.querySelectorAll("[data-tone-section]"))button.onclick=()=>{for(const b of toneDialog.querySelectorAll("[data-tone-section]"))b.setAttribute("aria-pressed",String(b===button));for(const panel of toneDialog.querySelectorAll("[data-tone-panel]"))panel.hidden=panel.dataset.tonePanel!==button.dataset.toneSection;};
 function toneLoadCurve(){toneAnchors.forEach((key,i)=>$("tone-"+key).value=toneCurves[$("tone-curve-channel").value][i]);toneLabel();}
 $("tone-curve-channel").onchange=toneLoadCurve;
 function openToneAdjustment(){
  const svg=parse(state.svg),el=rasterLayer(svg);
  if(!el||!layerRasterFocus||isLayerLocked(el.id)||isPaintProtected(el.id)||el.getAttribute("display")==="none")return status("Select an editable visible paint layer first.");
  cancelRasterStroke();cancelRasterFill();cancelRasterSelectionGesture();toneFocus=null;toneResetPreview();toneLabel();$("tone-target").textContent=label(el)+" · "+(activeRasterSelection(el.id,rasterDimensions(el).width,rasterDimensions(el).height)?"selected pixels":"whole paint layer");
  $("tone-status").textContent="Adjust native pigment pixels; opacity, masks and clipping stay separate. Preview before applying.";
  if(!toneDialog.open)toneDialog.showModal();
 }
 for(const id of [...toneNumeric.map(k=>"tone-"+k),"tone-gradient-dark","tone-gradient-light"])$(id).oninput=()=>{
  if(id==="tone-black"&&$("tone-black").valueAsNumber>=$("tone-white").valueAsNumber)$("tone-white").value=$("tone-black").valueAsNumber+1;
  if(id==="tone-white"&&$("tone-white").valueAsNumber<=$("tone-black").valueAsNumber)$("tone-black").value=$("tone-white").valueAsNumber-1;
  if(toneAnchors.map(k=>"tone-"+k).includes(id))toneCurves[$("tone-curve-channel").value]=toneAnchors.map(k=>$("tone-"+k).valueAsNumber);
  toneLabel();toneResetPreview();$("tone-status").textContent="Settings changed. Generate preview to review the result.";
 };
 $("tone-reset").onclick=()=>{for(const k of toneBasic)$("tone-"+k).value=0;for(const [k,v] of Object.entries({black:0,white:255,gamma:1,"gradient-mix":0,"detail-radius":4,"detail-amount":0}))$("tone-"+k).value=v;toneCurves={rgb:[64,128,192],r:[64,128,192],g:[64,128,192],b:[64,128,192]};$("tone-gradient-dark").value="#24394a";$("tone-gradient-light").value="#f2c8a3";toneLoadCurve();toneResetPreview();$("tone-status").textContent="Neutral adjustment. No artwork changed.";};
 function toneInspect(focus){if(toneRunning)return;toneFocus=focus;toneLabel();toneResetPreview();$("tone-preview").click();}
 $("tone-view-full").onclick=()=>toneInspect(null);
 $("tone-view-center").onclick=()=>toneInspect({x:.5,y:.5});
 $("tone-before").onclick=e=>{if(!toneView||toneRunning)return;const c=$("tone-before"),rect=c.getBoundingClientRect(),iw=rect.width-2,ih=rect.height-2,k=Math.min(iw/c.width,ih/c.height),u=(e.clientX-rect.left-1-(iw-c.width*k)/2)/(c.width*k),v=(e.clientY-rect.top-1-(ih-c.height*k)/2)/(c.height*k);if(u<0||u>1||v<0||v>1)return;toneInspect({x:(toneView.x+u*toneView.w)/toneView.fullW,y:(toneView.y+v*toneView.h)/toneView.fullH});};
 $("tone-close").onclick=()=>toneDialog.close();
 toneDialog.addEventListener("close",()=>{toneResetPreview();$("tone-status").textContent="";});
 $("layer-raster-tone").onclick=openToneAdjustment;
 $("tone-preview").onclick=async()=>{
  if(toneRunning)return;const base=state,svg=parse(base.svg),el=rasterLayer(svg);if(!el||!layerRasterFocus||isLayerLocked(el.id)||isPaintProtected(el.id)||el.getAttribute("display")==="none")return $("tone-status").textContent="Select an editable visible paint layer.";
  const {width:w,height:h}=rasterDimensions(el),sel=activeRasterSelection(el.id,w,h),id=el.id,settings=toneSettings(),ticket=++toneEpoch,tiled=isTiledRaster(el),box=rasterBox(el);
  const guard=()=>{if(ticket!==toneEpoch||!toneDialog.open||state!==base||!layerRasterFocus||rasterSelected!==id||isLayerLocked(id)||isPaintProtected(id)||activeRasterSelection(id,w,h)!==sel)throw Error("Layer, project or selection changed. Preview expired; no artwork changed.");};
  toneDraft=null;toneRunning=true;toneControls();$("tone-status").textContent="Rendering native pigment preview…";
  const original=$("tone-before"),after=$("tone-after"),cw=toneFocus?Math.min(w,256):w,ch=toneFocus?Math.min(h,256):h,vx=toneFocus?Math.max(0,Math.min(w-cw,Math.round(toneFocus.x*w-cw/2))):0,vy=toneFocus?Math.max(0,Math.min(h-ch,Math.round(toneFocus.y*h-ch/2))):0,scale=toneFocus?1:Math.min(1,560/Math.max(w,h));
  toneView={x:vx,y:vy,w:cw,h:ch,fullW:w,fullH:h};original.width=after.width=Math.max(1,Math.round(cw*scale));original.height=after.height=Math.max(1,Math.round(ch*scale));const ox=original.getContext("2d"),ax=after.getContext("2d");let c=null,changed=0;
  const drawPreview=(ctx,source,rr)=>ctx.drawImage(source,(rr.x-vx)*original.width/cw,(rr.y-vy)*original.height/ch,rr.w*original.width/cw,rr.h*original.height/ch);
  let halo=null;
  const detail=settings.detail;
  // Always read a frozen source, never tiles already modified by this preview.
  const mutate=(pixels,rr,haloData)=>{const registration={stride:w,x:rr.x,y:rr.y};if(!detail.amount)return adjustRasterTone(pixels.data,rr.w,rr.h,settings,sel,registration);const before=pixels.data.slice();filterRasterPigment(pixels.data,rr.w,rr.h,haloData,detail);adjustRasterTone(pixels.data,rr.w,rr.h,settings);return blendRasterAdjustment(pixels.data,before,rr.w,rr.h,sel,registration);};
  try{
   if(tiled){const grid=rasterDimensions(el),tiles=[...el.children].filter(t=>t.localName==="image"),sources=new Map(tiles.map(t=>[t.getAttribute("data-vf-tile"),t.getAttribute("href")]));
    for(const t of tiles){guard();const [col,row]=t.getAttribute("data-vf-tile").split(" ").map(Number),rr=rasterTileRegistration(grid,box,col,row),image=await imageFromURL(sources.get(col+" "+row));guard();
     c=rasterCanvasNew(rr.w,rr.h);const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(image,0,0);drawPreview(ox,c,rr);const pixels=ctx.getImageData(0,0,rr.w,rr.h);let haloData=null;
     if(detail.amount){const r=detail.radius;halo=rasterCanvasNew(rr.w+2*r,rr.h+2*r);const hx=halo.getContext("2d",{willReadFrequently:true});for(let ny=Math.max(0,row-1);ny<=Math.min(grid.rows-1,row+1);ny++)for(let nx=Math.max(0,col-1);nx<=Math.min(grid.cols-1,col+1);nx++){const uri=sources.get(nx+" "+ny);if(!uri)continue;const neighbor=nx===col&&ny===row?image:await imageFromURL(uri);guard();hx.drawImage(neighbor,nx*RASTER_TILE_EDGE-rr.x+r,ny*RASTER_TILE_EDGE-rr.y+r);}haloData=hx.getImageData(0,0,halo.width,halo.height).data;halo.width=halo.height=1;halo=null;}
     const n=mutate(pixels,rr,haloData);if(n){ctx.putImageData(pixels,0,0);writeRasterTiles(el,null,[{x:rr.x,y:rr.y,canvas:c}]);changed+=n;}drawPreview(ax,c,rr);c.width=c.height=1;c=null;
    }
   }else{
    const image=await imageFromURL(el.getAttribute("href"));guard();c=rasterCanvasNew(w,h);const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(image,0,0);drawPreview(ox,c,{x:0,y:0,w,h});
    if(detail.amount){const r=detail.radius;for(let y=0;y<h;y+=RASTER_TILE_EDGE)for(let x=0;x<w;x+=RASTER_TILE_EDGE){guard();const rr={x,y,w:Math.min(w-x,RASTER_TILE_EDGE),h:Math.min(h-y,RASTER_TILE_EDGE)},p=ctx.getImageData(x,y,rr.w,rr.h);halo=rasterCanvasNew(rr.w+2*r,rr.h+2*r);const hx=halo.getContext("2d",{willReadFrequently:true});hx.drawImage(image,r-x,r-y);const n=mutate(p,rr,hx.getImageData(0,0,halo.width,halo.height).data);halo.width=halo.height=1;halo=null;if(n){ctx.putImageData(p,x,y);changed+=n;}await new Promise(resolve=>setTimeout(resolve,0));}}
    else{const pixels=ctx.getImageData(0,0,w,h);changed=adjustRasterTone(pixels.data,w,h,settings,sel);if(changed)ctx.putImageData(pixels,0,0);}
    if(changed)el.setAttribute("href",c.toDataURL("image/png"));drawPreview(ax,c,{x:0,y:0,w,h});
   }
   guard();if(changed){const next=serial(parse(serial(svg)));toneDraft={base,id,w,h,sel,ticket,next,changed};}$("tone-status").textContent=changed?changed.toLocaleString()+" native pigment pixels changed in preview. Apply to commit one undoable edit.":"No native pigment pixels changed.";
  }catch(e){if(ticket===toneEpoch)$("tone-status").textContent=e.message;toneDraft=null;}finally{if(c)c.width=c.height=1;if(halo)halo.width=halo.height=1;toneRunning=false;toneControls();}
 };
 $("tone-apply").onclick=()=>{const q=toneDraft;if(!q)return;try{if(state!==q.base||rasterSelected!==q.id||!layerRasterFocus||isLayerLocked(q.id)||isPaintProtected(q.id)||activeRasterSelection(q.id,q.w,q.h)!==q.sel||toneEpoch!==q.ticket)throw Error("Layer or selection changed. Generate a new preview.");commit({...state,svg:q.next},selected);toneDialog.close();status("Tonal adjustment applied · "+q.changed.toLocaleString()+" native pigment pixels · alpha preserved.");}catch(e){toneDraft=null;toneControls();$("tone-status").textContent=e.message;}};

 async function rasterFillReference(base,id,target,vb,w,h){const svg=materialize(base.svg,base.effects),source=lookup(svg,id);if(!source||source.parentElement!==svg||source.getAttribute("display")==="none"||source.getAttribute("visibility")==="hidden")throw Error("Reference layer no longer available.");for(const child of [...svg.children])if(child!==source&&!["defs","title","desc"].includes(child.localName))child.remove();const wrapper=node("g",{transform:svgMatrix(inverse(artboardMatrix(target.ownerSVGElement,target)))});source.replaceWith(wrapper);wrapper.append(source);svg.setAttribute("viewBox",vb.join(" "));return rasterCanvas(svg,w,h);}
 async function fillRasterAt(event,liveSvg,{ink=null,direct=false}={}){cancelRasterFill();const el=rasterLayer(liveSvg),base=state,fillMode=direct?mode:"raster-paint";if(!el||isLayerLocked(el.id)||isPaintProtected(el.id)||el.getAttribute("display")==="none")throw Error("Select an editable visible paint layer.");const pt=localPoint(event,el),vb=rasterBox(el),src=el.getAttribute("href"),{width:w,height:h}=rasterDimensions(el),x=Math.floor((pt.x-vb[0])*w/vb[2]),y=Math.floor((pt.y-vb[1])*h/vb[3]);if(x<0||x>=w||y<0||y>=h)throw Error("Tap inside the paint layer.");const refId=$("layer-fill-reference").value,color=ink||$("brush-color").value,tolerance=Number($("raster-fill-tolerance").value),rgba=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)).concat(255),locked=el.hasAttribute("data-vf-alpha-lock"),selectionAtStart=activeRasterSelection(el.id,w,h),image=await rasterSource(el);if(state!==base||mode!==fillMode||!layerRasterFocus||rasterSelected!==el.id||isLayerLocked(el.id)||isPaintProtected(el.id)||activeRasterSelection(el.id,w,h)!==selectionAtStart){if(image instanceof HTMLCanvasElement)image.width=image.height=1;throw Error("Layer or selection changed during fill; no pixels committed.");}const c=rasterCanvasNew(w,h);let refCanvas=null;try{const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(image,0,0);let reference=null;if(refId){if(!referenceLayerChoices(parse(base.svg),el).some(q=>q.id===refId))throw Error("Choose a separate visible reference layer.");refCanvas=await rasterFillReference(base,refId,el,vb,w,h);reference=refCanvas.getContext("2d").getImageData(0,0,w,h).data;}if(state!==base||rasterSelected!==el.id||mode!==fillMode||!layerRasterFocus||isLayerLocked(el.id)||isPaintProtected(el.id)||$("layer-fill-reference").value!==refId||activeRasterSelection(el.id,w,h)!==selectionAtStart)throw Error("Layer/reference changed during fill; no artwork changed.");const im=ctx.getImageData(0,0,w,h),changed=fillRasterPixels(im.data,w,h,x,y,rgba,tolerance,locked,selectionAtStart,reference);if(!changed){status("No matching pixels changed.");return false;}ctx.putImageData(im,0,0);const svg=parse(base.svg),target=lookup(svg,el.id);if(isTiledRaster(target))writeRasterTiles(target,c);else target.setAttribute("href",c.toDataURL("image/png"));rasterCommit(svg,"Filled "+changed.toLocaleString()+" connected pixels"+(refId?" · reference unchanged":"")+(locked?" · alpha preserved.":"."));return true;}finally{if(refCanvas)refCanvas.width=refCanvas.height=1;c.width=c.height=1;if(image instanceof HTMLCanvasElement)image.width=image.height=1;}}
 $("raster-layer-add").onclick=()=>{$("layer-add-raster").click();};
 bindFile("raster-layer-import",async f=>{if(!["image/png","image/jpeg","image/webp"].includes(f.type)||f.size>20000000)throw Error("Choose PNG/JPEG/WebP under 20 MB.");const base=state,url=URL.createObjectURL(f);try{const im=await imageFromURL(url);if(state!==base)throw Error("Project changed during import.");addRasterLayer(im,f.name);}finally{URL.revokeObjectURL(url);}});
 $("raster-layer-list").onchange=()=>{const id=$("raster-layer-list").value;if(id)focusRasterLayer(id);};
 $("raster-transform").onclick=()=>{if(rasterTransformActive&&mode==="move"){setMode("raster-paint");return;}rasterTransformActive=true;setMode("move");status("Transform raster layer: drag inside bounds; drag side/corner handles to resize or use the rotation handle.");};
 async function flipRaster(axis){try{
  const base=state,live=$("stage").querySelector("svg"),el=rasterLayer(live),id=el?.id;
  if(!el||el.closest('[display="none"],[visibility="hidden"]')||isLayerLocked(id))throw Error("Select an unlocked visible raster layer.");
  const entry=paintBoundsEntry(el);if(!entry.ready){status("Measuring native paint bounds…");await entry.promise;}
  if(entry.error)throw entry.error;
  if(!entry.ready||state!==base||rasterSelected!==id||isLayerLocked(id))throw Error("Layer changed during measurement; no transform committed.");
  const svg=$("stage").querySelector("svg"),target=lookup(svg,id);if(!target||target.closest('[display="none"],[visibility="hidden"]'))throw Error("Layer changed during measurement.");
  const global=artboardMatrix(svg,target),parent=artboardMatrix(svg,target.parentNode),local=multiply(inverse(parent),global),
   b=bounds(corners(entry.box).map(p=>apply(global,p))),delta=flipMatrix(b,axis);
  editRasterLayer((s,e)=>e.setAttribute("transform",svgMatrix(transformInParent(delta,parent,local))),"Raster layer flipped around paint bounds; source pixels and local mask preserved.");
 }catch(err){status(err.message);}}
 $("raster-flip-x").onclick=()=>flipRaster("x");$("raster-flip-y").onclick=()=>flipRaster("y");$("raster-reset-transform").onclick=()=>editRasterLayer((s,e)=>e.removeAttribute("transform"),"Raster registration restored; original pixels and mask retained.");
 $("raster-layer-name").onchange=()=>editRasterLayer((s,e)=>e.setAttribute("data-vf-label",$("raster-layer-name").value.trim().slice(0,100)||"Raster paint"),"Raster layer renamed.");
 $("raster-layer-opacity").onchange=()=>editRasterLayer((s,e)=>e.setAttribute("opacity",Number($("raster-layer-opacity").value)/100),"Raster layer opacity updated.");
 $("raster-layer-visible").onchange=()=>editRasterLayer((s,e)=>{setLayerOwnVisibility(s,e,$("raster-layer-visible").checked);},"Raster visibility updated.");
 $("raster-layer-remove").onclick=()=>editRasterLayer((s,e)=>{if(!window.confirm("Delete this raster layer? Undo is available."))throw Error("Deletion canceled.");rasterMask(s,e)?.remove();removeFolderMember(s,e.id);e.remove();},"Raster layer removed.");
 for(const [id,dir] of [["raster-layer-up",1],["raster-layer-down",-1]])$(id).onclick=()=>editRasterLayer((s,e)=>{const parts=[...s.children].filter(ch=>!["defs","title","desc"].includes(ch.localName)),i=parts.indexOf(e),other=parts[i+dir];if(other)dir>0?other.after(e):other.before(e);},"Raster stacking order updated.");
 $("raster-mask-add").onclick=()=>editRasterLayer((s,e)=>{if(rasterMask(s,e))return;const vb=rasterBox(e),print=e.getAttribute("data-vf-raster-quality")==="print",{width:w,height:h}=rasterDimensions(e);checkRasterCapacity([...rasterInventoryOf(s),{width:w,height:h,type:"mask",...(isTiledRaster(e)?{tiled:true,allocatedPixels:0}:{})}]);const mid=uid(),m=node("mask",{id:mid,maskUnits:"userSpaceOnUse",maskContentUnits:"userSpaceOnUse",x:vb[0],y:vb[1],width:vb[2],height:vb[3]});if(isTiledRaster(e))m.append(tiledRasterLayer(uid(),vb,w,h,print,true));else{const c=rasterCanvasNew(w,h,true);m.append(rasterImage(uid(),vb,c.toDataURL("image/png"),"mask",print));c.width=c.height=1;}defs(s).append(m);e.setAttribute("mask","url(#"+mid+")");},"Non-destructive mask added.");
 $("raster-mask-clear").onclick=()=>editRasterLayer((s,e)=>{rasterMask(s,e)?.remove();e.removeAttribute("mask");},"Mask removed; original pigment restored.");
 $("raster-paint-mode").onclick=()=>{setPanel("brush");activatePaintTool("raster-paint");};$("raster-erase-mode").onclick=()=>{setPanel("brush");activatePaintTool("raster-erase");};
 function cancelRasterStroke(){clonePick=null;if(!rasterStroke)return;const g=rasterStroke;rasterStroke=null;clearTimeout(g.shapeTimer);if(g.frame)cancelAnimationFrame(g.frame);if(g.canvas)g.canvas.width=g.canvas.height=1;if(g.stamps)g.stamps.dispose();if(g.previewURL){URL.revokeObjectURL(g.previewURL);g.previewURL=null;}if(g.previewLayer){g.previewLayer.remove();for(const t of g.live.children)t.removeAttribute("display");}if(g.originalTiles)g.originalTiles.clear();if(g.tileSources)g.tileSources.clear();if(!g.previewLayer&&g.live&&g.sourceURI)g.live.setAttribute("href",g.sourceURI);if(g.original instanceof HTMLCanvasElement)g.original.width=g.original.height=1;if(g.tipCanvas)g.tipCanvas.width=g.tipCanvas.height=1;}
 function rasterStrokePoint(e,g){const q=localPoint(e,g.coordinateEl),pressure=e.pointerType==="pen"?Math.max(.01,e.pressure||g.lastPressure||.5):1;g.lastPressure=pressure;return {x:q.x,y:q.y,p:pressure,tiltX:e.tiltX||0,tiltY:e.tiltY||0,t:e.timeStamp};}
 function rasterStamp(g,p){g.planner.add(p);}
 function rebuildRasterShape(g,points){
  g.stamps.dispose();g.stamps=createSparseRasterStroke(g.w,g.h,rasterCanvasNew);
  if(g.previewLayer){g.previewLayer.replaceChildren();for(const tile of g.live.children)if(tile!==g.previewLayer)tile.removeAttribute("display");}
  g.planner=createRasterStrokePlanner(g.shapeSettings,g.vb,g.w,g.h,g.emitDab);
  for(const p of points)rasterStamp(g,p);
 }
 function resumeRasterFreehand(g){if(!g.snapped)return;g.snapped=null;rebuildRasterShape(g,g.shapeRaw);brushStatus("Freehand resumed.");}
 function scheduleRasterShapeHold(g){
  clearTimeout(g.shapeTimer);if(!g.shapeSettings||g.shapeRaw.length<5||!g.stamps||g.ended)return;
  g.shapeTimer=setTimeout(()=>{if(rasterStroke!==g||g.ended||state!==g.base)return;
   try{const shape=recognizeHeldInkShape(g.shapeRaw,g.shapeSettings.size);if(!shape)return;const p=g.shapeRaw.reduce((n,q)=>n+q.p,0)/g.shapeRaw.length,t0=g.shapeRaw[0].t,t1=g.shapeRaw.at(-1).t;
    const points=shape.points.map((q,i)=>({...q,p,t:t0+(t1-t0)*i/Math.max(1,shape.points.length-1),tiltX:0,tiltY:0}));
    rebuildRasterShape(g,points);g.snapped=shape.kind;previewRasterStroke(g);brushStatus("Raster shape assist: "+shape.kind+" · release to apply, keep drawing to return to freehand.");
   }catch(err){try{g.snapped=null;rebuildRasterShape(g,g.shapeRaw);previewRasterStroke(g);}catch(error){failRasterStroke(g,error);}}
  },550);
 }
 function trackRasterShape(g,p){
  if(!g.shapeSettings)return false;const last=g.shapeRaw.at(-1);
  if(last&&Math.hypot(p.x-last.x,p.y-last.y)<=.5)return !!g.snapped;
  if(g.snapped)resumeRasterFreehand(g);
  if(g.shapeRaw.length>=3000){clearTimeout(g.shapeTimer);g.shapeSettings=null;return false;}
  g.shapeRaw.push(p);scheduleRasterShapeHold(g);return false;
 }
 // Decode only existing source cells actually intersected by this stroke. A
 // single in-flight loader is shared by preview and final commit, so a fast
 // pointer-up cannot commit against a blank tile while its source is loading.
 function prepareTouchedRasterSources(g){
  if(!g.tileSources)return Promise.resolve(true);
  if(g.loadingSources)return g.loadingSources;
  const work=async()=>{while(rasterStroke===g){const missing=g.stamps.touchedTiles().map(t=>(t.x/RASTER_TILE_EDGE)+" "+(t.y/RASTER_TILE_EDGE)).filter(key=>g.tileSources.has(key)&&!g.originalTiles.has(key));if(!missing.length)return true;
   for(let i=0;i<missing.length;i+=8){const decoded=await Promise.all(missing.slice(i,i+8).map(async key=>[key,await imageFromURL(g.tileSources.get(key))]));if(rasterStroke!==g)return false;for(const [key,image] of decoded)g.originalTiles.set(key,image);}
  }return false;};
  g.loadingSources=work().finally(()=>{g.loadingSources=null;});return g.loadingSources;
 }
 function failRasterStroke(g,err){if(rasterStroke!==g)return;cancelRasterStroke();render();status(err.message);}
 function previewRasterStroke(g){if(g.previewDecoding||g.ended)return;g.previewDecoding=true;prepareTouchedRasterSources(g).then(ready=>{if(ready&&rasterStroke===g&&!g.ended)rasterCompose(g);}).catch(err=>failRasterStroke(g,err)).finally(()=>{g.previewDecoding=false;});}

 function rasterCompose(g,final=false){
  if(g.originalTiles){
   const updates=g.stamps.composeTiled(g.originalTiles,g.opacity,g.erase,g.alphaLock,g.selection,isTiledMask(g.live));
   if(!final){const grid=rasterDimensions(g.live),box=rasterBox(g.live);for(const t of updates){const rr=rasterTileRegistration(grid,box,t.x/RASTER_TILE_EDGE,t.y/RASTER_TILE_EDGE),key=rr.col+" "+rr.row,old=[...g.live.children].find(n=>n.getAttribute("data-vf-tile")===key),preview=[...g.previewLayer.children].find(n=>n.getAttribute("data-vf-preview-tile")===key),[x,y,width,height]=rr.box;
    if(old)old.setAttribute("display","none");const img=node("image",{x,y,width,height,preserveAspectRatio:"none",href:t.canvas.toDataURL("image/png"),"data-vf-preview-tile":key,"pointer-events":"none"});if(preview)preview.replaceWith(img);else g.previewLayer.append(img);
   }}
   return null;
  }
  g.stamps.compose(g.canvas.getContext("2d"),g.original,g.opacity,g.erase,g.alphaLock,g.selection);
  if(final)return g.canvas.toDataURL("image/png");
  // Legacy embedded PNG preview remains asynchronous and bounded.
  g.previewRequested=true;if(g.previewBusy)return;
  const flush=()=>{if(rasterStroke!==g||!g.previewRequested)return;g.previewRequested=false;g.previewBusy=true;g.canvas.toBlob(blob=>{g.previewBusy=false;if(rasterStroke!==g)return;if(blob){const prior=g.previewURL;g.previewURL=URL.createObjectURL(blob);g.live.setAttribute("href",g.previewURL);if(prior)URL.revokeObjectURL(prior);}if(g.previewRequested)flush();},"image/png");};
  flush();
 }

 async function startRasterStroke(e,svg){if(rasterStroke)return;const el=rasterLayer(svg);if(!el||el.getAttribute("display")==="none")throw Error("Add or select a visible raster layer first.");if(isLayerLocked(el.id))throw Error("Layer locked: "+label(el)+". Unlock before painting.");if(isPaintProtected(el.id))throw Error("Raster paint protected for this project session. Unlock paint in Layers to paint or erase.");const mask=$("raster-mask-target").value==="mask",live=mask?renderedRasterMaskContent(rasterMask(svg,el)):el;if(!live)throw Error("Add a mask before painting it.");const alphaLock=!mask&&el.hasAttribute("data-vf-alpha-lock");if(alphaLock&&mode==="raster-erase")throw Error("Alpha lock preserves transparency. Turn it off to erase pigment, or paint a mask.");const src=live.getAttribute("href"),{width:w,height:h}=rasterDimensions(live),vb=rasterBox(live),base=state,erase=mode==="raster-erase",settings=currentBrushSettings(),smudge=rasterSmudge&&mode==="raster-paint",clone=rasterClone&&mode==="raster-paint",{tip,grain}=clone?{tip:null,grain:null}:currentBrushAssets(),tiltShape=$("raster-tilt-shape").checked;if(clone&&mask)throw Error("Clone is for pigment; choose Paint target for this layer.");if(clone&&settings.size*w/vb[2]/2>SMUDGE_MAX_RADIUS)throw Error("Reduce clone brush size: maximum 192 native pixels.");const q=clone?localPoint(e,el):null,native=clone?{x:Math.floor((q.x-vb[0])*w/vb[2]),y:Math.floor((q.y-vb[1])*h/vb[3])}:null,source=clone?activeCloneSource(el):null;if(clone&&(!source||e.altKey)){if(native.x<0||native.y<0||native.x>=w||native.y>=h)throw Error("Tap inside the active paint layer to choose a clone source.");clonePick={pointer:e.pointerId,base:state,clientX:e.clientX,clientY:e.clientY,source:{project:state.id,layer:el.id,w,h,...native}};try{$("stage").setPointerCapture(e.pointerId);}catch{}return;}if(smudge&&mask)throw Error("Smudge is for pigment; choose Paint target for this layer.");if(smudge&&settings.size*w/vb[2]/2>SMUDGE_MAX_RADIUS)throw Error("Reduce smudge brush size: maximum 192 native pixels.");const g={pointer:e.pointerId,base,layer:el.id,mask,smudge,clone,alphaLock,selection:activeRasterSelection(el.id,w,h),symmetry:clone?"off":$("raster-symmetry").value,live,sourceURI:src,coordinateEl:el,vb,w,h,last:null,frame:0,erase:erase&&!mask,opacity:settings.opacity,spacing:settings.spacing,opts:{size:settings.size*w/vb[2],flow:settings.flow,pressureSize:settings.pressureSize,pressureFlow:settings.pressureFlow,hardness:Number($("raster-hardness").value)/100,color:mask?(erase?"#000000":"#ffffff"):$("brush-color").value}};rasterStroke=g;$("stage").setPointerCapture(e.pointerId);const first=rasterStrokePoint(e,g);g.pending=[first];if(!mask&&!erase&&!smudge&&!clone&&settings.smoothInk&&settings.shapeAssist&&smoothInkCompatible(settings,tip,grain)){g.shapeSettings=settings;g.shapeRaw=[first];g.shapeTimer=null;g.snapped=null;}let im;try{im=isTiledRaster(live)?new Map():await imageFromURL(src);}catch(err){if(rasterStroke!==g)return;throw err;}if(rasterStroke!==g||state!==base)return;if(im instanceof Map){g.originalTiles=im;g.tileSources=new Map([...live.children].filter(t=>t.localName==="image").map(t=>[t.getAttribute("data-vf-tile"),t.getAttribute("href")]));g.previewLayer=node("g",{"pointer-events":"none"});live.append(g.previewLayer);}else{g.original=im;g.canvas=rasterCanvasNew(w,h);g.canvas.getContext("2d").drawImage(im,0,0);}g.stamps=clone?createSparseCloneStroke(w,h,rasterCanvasNew,{offsetX:native.x-source.x,offsetY:native.y-source.y,hardness:g.opts.hardness}):smudge?createSparseSmudgeStroke(w,h,rasterCanvasNew):createSparseRasterStroke(w,h,rasterCanvasNew);const shape=rasterStampMask(tip,grain,g.opts.hardness,settings.grainStrength);g.tipCanvas=rasterCanvasNew(shape.size,shape.size);const tc=g.tipCanvas.getContext("2d"),pixels=tc.createImageData(shape.size,shape.size),rgb=[1,3,5].map(i=>parseInt(g.opts.color.slice(i,i+2),16));for(let i=0;i<shape.alpha.length;i++){pixels.data[4*i]=rgb[0];pixels.data[4*i+1]=rgb[1];pixels.data[4*i+2]=rgb[2];pixels.data[4*i+3]=shape.alpha[i];}tc.putImageData(pixels,0,0);g.emitDab=d=>{for(const dab of mirroredRasterDabs(d,w,h,g.symmetry))g.stamps.stamp(g.tipCanvas,dab,tiltShape,(dab.flipX?1:0)+(dab.flipY?2:0));};g.planner=createRasterStrokePlanner(smudge||clone?{...settings,taperStart:0,taperEnd:0,speedSize:0,speedFlow:0,...(clone?{rotation:"fixed",scatter:0,rotationJitter:0}:{})}:settings,vb,w,h,g.emitDab);for(const p of g.pending)rasterStamp(g,p);g.pending=[];if(g.ended)commitRasterStroke(g);else{previewRasterStroke(g);scheduleRasterShapeHold(g);}}
 function moveRasterStroke(e){const g=rasterStroke;if(!g||g.pointer!==e.pointerId)return false;e.preventDefault();if(g.ended)return true;try{const points=e.getCoalescedEvents?.()||[e];for(const ev of points.length?points:[e]){const p=rasterStrokePoint(ev,g);if(trackRasterShape(g,p))continue;if(!g.stamps){if(g.pending.length<2048)g.pending.push(p);}else rasterStamp(g,p);}}catch(err){cancelRasterStroke();render();status(err.message);return true;}if(g.stamps&&!g.frame)g.frame=requestAnimationFrame(()=>{g.frame=0;if(rasterStroke===g)previewRasterStroke(g);});return true;}
 async function commitRasterStroke(g){if(rasterStroke!==g||g.committing)return;g.committing=true;clearTimeout(g.shapeTimer);try{if(isPaintProtected(g.layer))throw Error("Raster paint protected; stroke discarded.");if(state!==g.base)throw Error("Artwork changed during painting.");const tapered=g.planner.finish();if(tapered){g.stamps.dispose();g.stamps=createSparseRasterStroke(g.w,g.h,rasterCanvasNew);for(const dab of tapered)g.emitDab(dab);}if(g.tileSources&&!await prepareTouchedRasterSources(g))return;if(rasterStroke!==g||state!==g.base)return;const uri=rasterCompose(g,true);if(g.clone&&!g.stamps.tileResults().length){cancelRasterStroke();render();status("No pigment cloned · choose a source with pigment or a different destination.");return;}const svg=parse(state.svg),el=lookup(svg,g.layer),target=g.mask?rasterMask(svg,el)?.firstElementChild:el;if(!target)throw Error("Raster layer missing.");if(isTiledRaster(target))writeRasterTiles(target,null,g.stamps.tileResults());else target.setAttribute("href",uri);const next=serial(parse(serial(svg)));cancelRasterStroke();commit({...state,svg:next},selected);status(g.clone?"Pigment cloned on active layer.":g.smudge?"Pigment smudged on active layer.":g.mask?"Mask stroke applied; original pixels retained.":g.erase?"Pixels erased.":g.alphaLock?"Raster pigment applied · alpha preserved.":g.snapped?"Raster shape assist: "+g.snapped+" applied.":"Raster pigment applied.");}catch(e){cancelRasterStroke();render();status(e.message);}}
 function finishRasterStroke(e){if(clonePick?.pointer===e.pointerId){const pick=clonePick;clonePick=null;e.preventDefault();if(pick.base===state&&rasterClone&&pick.source.layer===rasterSelected&&Math.hypot(e.clientX-pick.clientX,e.clientY-pick.clientY)<=12){cloneSource=pick.source;drawCloneSource();status("Clone source selected · paint elsewhere on this layer. Resample or Alt-click to choose a new source.");}else status("Clone source unchanged · tap to sample.");return true;}const g=rasterStroke;if(!g||g.pointer!==e.pointerId)return false;e.preventDefault();g.ended=true;clearTimeout(g.shapeTimer);if(g.stamps){try{const p=rasterStrokePoint(e,g);if(!g.snapped||Math.hypot(p.x-g.shapeRaw.at(-1).x,p.y-g.shapeRaw.at(-1).y)>.8){if(g.snapped)resumeRasterFreehand(g);rasterStamp(g,p);}commitRasterStroke(g);}catch(err){cancelRasterStroke();render();status(err.message);}}else if(g.pending.length<2048)g.pending.push(rasterStrokePoint(e,g));return true;}
 // Contour handles are drawn in the selected path's local coordinate space.
 $("sculpt-canvas").onclick=()=>{if(!sculptDraft||sculptBase!==state.svg||sculptTarget!==selected)$("sculpt-load").click();if(sculptDraft)setMode("sculpt");};
 $("sculpt-mode").onclick=()=>{setPanel("linework");$("sculpt-canvas").click();};
 function drawSculptHandles(){const svg=$("stage").querySelector("svg");if(!svg)return;svg.querySelectorAll("[data-vf-sculpt-overlay]").forEach(n=>n.remove());for(const el of svg.querySelectorAll("[data-vf-sculpt-preview-hidden]")){el.style.removeProperty("visibility");if(!el.style.length)el.removeAttribute("style");el.removeAttribute("data-vf-sculpt-preview-hidden");}if(mode!=="sculpt"||!sculptDraft||sculptBase!==state.svg||selected!==sculptTarget)return;const el=lookup(svg,sculptTarget);if(!el)return;el.style.visibility="hidden";el.setAttribute("data-vf-sculpt-preview-hidden","1");const matrix=artboardMatrix(svg,el),g=node("g",{"data-vf-sculpt-overlay":"1",transform:svgMatrix(matrix)}),scale=Math.hypot(el.getScreenCTM().a,el.getScreenCTM().b)||1,r=5/scale,spec=sculptSpec(sculptDraft);
 const preview=node("path",{d:sculptOutline(spec),fill:el.getAttribute("data-vf-sculpt")?el.getAttribute("fill"):el.getAttribute("stroke"),opacity:.75,"pointer-events":"none"});g.append(preview);for(let i=0;i<spec.points.length;i++){const [t,v]=spec.points[i],f=centerlineFrame(spec.centerline,t),x=f.x+f.nx*spec.width*v/2,y=f.y+f.ny*spec.width*v/2;g.append(node("line",{x1:f.x,y1:f.y,x2:x,y2:y,stroke:"#f26c48","stroke-width":r*.3,"pointer-events":"none"}),node("circle",{cx:x,cy:y,r:r*2.2,fill:"transparent","data-sculpt-handle":i}),node("circle",{cx:x,cy:y,r,fill:"#fff",stroke:"#f26c48","stroke-width":r*.25,"pointer-events":"none"}));}svg.append(g);}
 function beginSculptDrag(e,svg){const h=e.target.closest?.("[data-sculpt-handle]");if(!h||!sculptDraft||sculptBase!==state.svg)return;const i=Number(h.getAttribute("data-sculpt-handle")),el=lookup(svg,sculptTarget);if(!el)return;e.preventDefault();sculptDrag={id:e.pointerId,i,el,before:sculptDraft.points[i][1]};$("stage").setPointerCapture(e.pointerId);}
 function moveSculptDrag(e){const g=sculptDrag;if(!g||g.id!==e.pointerId)return false;e.preventDefault();const q=localPoint(e,g.el),f=centerlineFrame(sculptDraft.centerline,sculptDraft.points[g.i][0]),v=2*((q.x-f.x)*f.nx+(q.y-f.y)*f.ny)/sculptDraft.width;sculptDraft.points[g.i][1]=Math.round(Math.max(.02,Math.min(3,v))*100)/100;drawSculptHandles();return true;}
 function finishSculptDrag(e,cancel=false){const g=sculptDrag;if(!g||g.id!==e.pointerId)return false;sculptDrag=null;if(cancel)sculptDraft.points[g.i][1]=g.before;sculptControls();return true;}
 // Color links are stored on SVG components, so they survive project save, undo and SVG export.
 $("family-link").onclick=()=>{try{const role=$("family-role").value,link=familyLink(activeFamily,role),colors=familyColors(paletteText($("palette-custom").value));edit(el=>{el.setAttribute("data-vf-family",link.id);el.setAttribute("data-vf-role",role);el.setAttribute("fill",colors[role]);},"Linked selected fill to "+link.id+" / "+role);}catch(e){status(e.message);}};
 $("family-read").onclick=()=>{try{const el=selectedElement(),link=familyLink(el?.getAttribute("data-vf-family"),el?.getAttribute("data-vf-role"));activeFamily=link.id;$("family-active").textContent=link.id;$("family-role").value=link.role;status("Family selected. Enter five role colors in the custom palette before recoloring.");}catch(e){status(e.message);}};
 $("family-recolor").onclick=()=>{try{const id=familyLink(activeFamily,"local").id,colors=familyColors(paletteText($("palette-custom").value)),svg=parse(state.svg);let n=0;for(const el of regions(svg))if(el.getAttribute("data-vf-family")===id){const role=el.getAttribute("data-vf-role");if(COLOR_ROLES.includes(role)){el.setAttribute("fill",colors[role]);n++;}}if(!n)throw Error("No linked regions in this family.");commit({...state,svg:serial(parse(serial(svg)))});status(n+" linked regions recolored in one edit.");}catch(e){status(e.message);}};
 $("family-unlink").onclick=()=>edit(el=>{el.removeAttribute("data-vf-family");el.removeAttribute("data-vf-role");},"Removed selected color link; current fill retained.");
 // Surface placement: anchor in geometry, bake into native atlas only for rendering/export.
 let nativeJoints=null,nativeMesh=null,nativeFull=null,nativeBuckets=null,nativeViewer=null,nativePlacements=[],nativeActive=null,nativeBusy=false,nativeOrbit=null,nativeDirty=true,nativeFrame=0,nativeMode="move",nativePanX=0,nativePanY=0,nativeWarpIndex=4,nativeWarpDrag=null,nativeWarpHandles=[],nativeDiagnosticKey="";
 const compositionStore=createCompositionStore(),compositionHistory=createCompositionHistory(),encodedArtwork=new WeakMap();let skinReference=null,compositionOwner=null,compositionReady=false,compositionEpoch=0,compositionLoad=null,compositionRestoring=false,compositionStorageFailed=false;
 const nativeAtlas=$("native-uv-atlas"),nativeGuide=$("native-uv-guide"),nativeCanvas=$("native-uv-preview");let appearanceDialog=null;
 const nativeStatus=s=>{$("native-uv-status").textContent=s;if(document.body.dataset.activePanel==="print")$("fitted-print-feedback").textContent=s;status(s);};
 const nativeCurrent=()=>nativePlacements.find(p=>p.id===nativeActive);
 function compositionSnapshot(){return JSON.stringify(validateSurfaceLayout({format:"inklith.anatomy-layout",version:2,bodyHeight:nativeHeight(),region:nativeMesh?.region||"l-forearm",skin:$("native-uv-skin").value,placements:nativePlacements.map(p=>{let image=encodedArtwork.get(p.image);if(!image){image=p.image.toDataURL("image/png");encodedArtwork.set(p.image,image);}return {...p,image};})}));}
 function compositionButtons(){const undo=!compositionReady||compositionRestoring||!compositionHistory.canUndo,redo=!compositionReady||compositionRestoring||!compositionHistory.canRedo;$("native-undo").disabled=undo;$("native-redo").disabled=redo;if(document.body.classList.contains("anatomy-workspace")){$("undo").disabled=undo;$("redo").disabled=redo;}}
 function compositionPersist(snapshot){const session=documentSession;if(!session||session.id!==compositionOwner||!compositionReady||compositionStorageFailed||!session.data)return;session.data={...session.data,anatomy:validateSurfaceLayout(JSON.parse(snapshot))};$("native-save-state").textContent="Saving composition with unified project…";saveDraft();}
 function compositionCommit(){if(!compositionReady||compositionRestoring||compositionOwner!==state.id)return;try{const snapshot=compositionSnapshot();if(compositionHistory.record(snapshot))compositionPersist(snapshot);compositionButtons();}catch(e){$("native-save-state").textContent="Composition not saved — "+e.message;}}
 async function compositionApply(snapshot,epoch){const data=validateSurfaceLayout(JSON.parse(snapshot)),next=[];try{for(const p of data.placements){if(!surfaceAnchor(surfaceTopology(nativeFull),p.u,p.v))throw Error("Saved placement is outside the original anatomical surface.");const im=await imageFromURL(p.image);if(im.width>768||im.height>768)throw Error("Invalid anatomy artwork dimensions.");const image=reducedImage(im);encodedArtwork.set(image,p.image);next.push({...p,image});}if(epoch!==compositionEpoch){next.forEach(p=>releaseImage(p.image));return false;}nativePlacements.forEach(p=>releaseImage(p.image));nativePlacements=next;nativeActive=null;$("native-uv-region").value=data.region;$("native-uv-skin").value=data.skin;$("native-uv-height").value=(data.bodyHeight/INCH_CM).toFixed(2);nativeDirty=true;nativeSelectRegion();return true;}catch(e){next.forEach(p=>releaseImage(p.image));throw e;}}
 function nativeProjectChanged(){fittedPrintTarget=null;fittedPrintReview=null;$("fitted-print-feedback").textContent="";if(appearanceDialog)closeBodyAppearance();skinReference?.clear();compositionEpoch++;compositionOwner=null;compositionReady=false;compositionRestoring=false;compositionStorageFailed=false;compositionLoad=null;compositionHistory.reset();nativeOrbit=null;nativeWarpDrag=null;nativeWarpHandles=[];nativeDiagnosticKey="";nativePlacements.forEach(p=>releaseImage(p.image));nativePlacements=[];nativeActive=null;nativeDirty=true;nativeMesh=null;resetBend();$("native-warp-overlay").setAttribute("hidden","");$("native-warp-overlay").replaceChildren();nativeList();compositionButtons();$("native-save-state").textContent="Load Body Studio to restore this project's local composition";if(document.body.classList.contains("anatomy-workspace"))nativeLoad().catch(e=>nativeStatus(e.message));}
 async function compositionTravel(direction){if(!compositionReady||compositionRestoring||nativeBusy)return;const epoch=compositionEpoch,snapshot=compositionHistory[direction]();if(!snapshot)return;compositionRestoring=true;compositionButtons();try{if(await compositionApply(snapshot,epoch))compositionPersist(snapshot);}catch(e){if(epoch===compositionEpoch){compositionHistory[direction==="undo"?"redo":"undo"]();nativeStatus("Could not restore composition: "+e.message);}}finally{if(epoch===compositionEpoch){compositionRestoring=false;compositionButtons();nativeList();}}}
 $("native-undo").onclick=()=>compositionTravel("undo");$("native-redo").onclick=()=>compositionTravel("redo");

 const nativeHeight=()=>{const h=Number($("native-uv-height").value)*INCH_CM;return Number.isFinite(h)?Math.max(130,Math.min(220,h)):170;};
 const nativeClamp=n=>Math.max(.002,Math.min(1,n));
 const nativeInches=n=>modelToInches(n,nativeHeight());
 const nativeSize=id=>nativeClamp(inchesToModel(Math.max(.1,Number($(id).value)||.1),nativeHeight()));
 const nativeSettings=()=>({u:Number($("native-uv-u").value)/1000,v:Number($("native-uv-v").value)/1000,width:nativeSize("native-uv-width"),rotation:Number($("native-uv-rotation").value),projection:$("native-projection").value,opacity:Number($("native-uv-opacity").value)/100});
 function nativeWrite(p){const height=p.height??(p.image?decalDimensions(p).height:p.width);for(const [id,value] of [["native-uv-u",p.u*1000],["native-uv-v",p.v*1000],["native-uv-width",nativeInches(p.width).toFixed(2)],["native-uv-art-height",nativeInches(height).toFixed(2)],["native-uv-rotation",p.rotation],["native-rotate-angle",Math.round(p.rotation)],["native-uv-opacity",p.opacity*100]])$(id).value=value;$("native-projection").value=p.projection??(p.image?"planar":"wrap");}
 function nativeList(){const sel=$("native-uv-list");sel.replaceChildren();const empty=document.createElement("option");empty.value="";empty.textContent="No tattoo selected / new placement";sel.append(empty);for(const [i,p] of nativePlacements.entries()){const o=document.createElement("option");o.value=p.id;o.textContent=(i+1)+". "+(p.visible?"":"Hidden · ")+p.name+" · "+REGION_NAMES[p.region];sel.append(o);}sel.value=nativeActive||"";const p=nativeCurrent();$("native-uv-visible").disabled=!p;$("native-uv-visible").checked=p?.visible??true;$("native-uv-remove").disabled=!p;$("native-uv-duplicate").disabled=!p||nativePlacements.length>=12;$("native-uv-art-height").disabled=!p;for(const id of ["native-uv-capture","native-uv-image"])$(id).disabled=nativePlacements.length>=12;nativeLayerStack();}

 function nativeEditable(){const p=nativeCurrent();return compositionReady&&!compositionRestoring&&p&&!p.locked?p:null;}
 function nativeLayerStack(){
  const box=$("native-layer-stack"),p=nativeCurrent();box.replaceChildren();
  for(let i=nativePlacements.length-1;i>=0;i--){const q=nativePlacements[i],row=document.createElement("div");row.className="native-layer-row";row.classList.toggle("active",q.id===nativeActive);const choose=document.createElement("button");choose.type="button";choose.className="native-layer-select";choose.setAttribute("aria-pressed",String(q.id===nativeActive));const preview=document.createElement("canvas");preview.width=preview.height=40;const scale=Math.min(40/q.image.width,40/q.image.height),w=q.image.width*scale,h=q.image.height*scale;preview.getContext("2d").drawImage(q.image,(40-w)/2,(40-h)/2,w,h);const title=document.createElement("span");title.textContent=q.name+(q.locked?" · locked":"");choose.append(preview,title);choose.onclick=()=>{nativeActive=q.id;if(nativeMesh?.region!==q.region){$("native-uv-region").value=q.region;nativeSelectRegion(true);}else{nativeWrite(q);nativeList();nativeSchedule();}};const visible=document.createElement("button");visible.type="button";visible.textContent=q.visible?"Hide":"Show";visible.setAttribute("aria-label",(q.visible?"Hide ":"Show ")+q.name);visible.onclick=()=>{if(compositionRestoring||!compositionReady)return;q.visible=!q.visible;nativeList();nativeSchedule(true);compositionCommit();};row.append(choose,visible);box.append(row);}
  if(!nativePlacements.length){const t=document.createElement("p");t.className="hint";t.textContent="No tattoos yet. Add artwork or import an image.";box.append(t);}
  $("native-layer-name").value=p?.name||"";$("native-layer-lock").checked=!!p?.locked;const at=nativePlacements.indexOf(p),ready=compositionReady&&!compositionRestoring;
  $("native-layer-name").disabled=!p||!ready;$("native-layer-lock").disabled=!p||!ready;$("native-layer-up").disabled=!p||!ready||at===nativePlacements.length-1;$("native-layer-down").disabled=!p||!ready||at<=0;
  for(const id of ["native-uv-width","native-uv-art-height","native-uv-rotation","native-rotate-angle","native-rotate-reset","native-rotate-ccw","native-rotate-cw","native-projection","native-uv-opacity","native-uv-remove","native-warp-reset","native-warp-relax","native-warp-apply","native-warp-x","native-warp-y"])$(id).disabled=!p||!!p.locked||!ready;
  $("native-diagnose").disabled=!p||!ready||!p.visible;$("native-uv-revise").disabled=!p||!!p.locked||!ready;$("native-uv-print-packet").disabled=!p||!ready;$("native-uv-print-source").disabled=!p||!ready||!p.sourceArtwork;
  syncFittedPrintDesk();nativeWarpInspector();nativeInvalidateDiagnostic();
 }
 let fittedPrintTarget=null,fittedPrintReview=null,fittedPrintShowProof=true;
 function syncFittedProofBoard(){const board=$("fitted-proof-board"),visible=fittedPrintShowProof&&!$("fitted-stencil-preview").hidden&&document.body.dataset.activePanel==="print";board.hidden=!visible;$("fitted-stencil-view-toggle").textContent=visible?"Show current artboard":"Show stencil in canvas";$("fitted-stencil-view-toggle").setAttribute("aria-pressed",String(visible));}
 function fittedProofKey(p,s,settings){return JSON.stringify([p.id,p.name,s.width,s.height,settings.paper,settings.overlapMM,settings.mirror,settings.dark]);}
 function renderFittedStencilProof(p,source,s,settings,matching=false){
  const canvas=$("fitted-stencil-preview"),caption=$("fitted-stencil-caption"),banner=$("fitted-stencil-source");
  let buffer;try{
   const w=source.width,h=source.height,rgba=source.getContext("2d",{willReadFrequently:true}).getImageData(0,0,w,h),
    {pixels,ink,coverage}=darkStencilPixels(rgba.data,w,h,settings.dark),layout=printTiles(s.width,s.height,settings.paper,settings.overlapMM),scale=560/Math.max(s.width,s.height);
   buffer=document.createElement("canvas");buffer.width=w;buffer.height=h;buffer.getContext("2d").putImageData(new ImageData(pixels,w,h),0,0);
   canvas.width=Math.max(1,Math.round(s.width*scale));canvas.height=Math.max(1,Math.round(s.height*scale));const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);if(settings.mirror){ctx.translate(canvas.width,0);ctx.scale(-1,1);}ctx.drawImage(buffer,0,0,canvas.width,canvas.height);
   banner.textContent=matching?"VERIFIED MATCHING ARTWORK":"SAVED PLACEMENT";$("fitted-proof-board-source").textContent=(matching?"Matching artwork":"Saved placement")+" · "+(settings.mirror?"mirrored":"not mirrored");
   caption.textContent=(ink?((coverage*100).toFixed(1)+"% dark frame coverage"):"No dark coverage — raise the threshold")+" · "+layout.tiles.length+" "+(layout.tiles.length===1?"page":"pages")+" · "+(settings.mirror?"mirrored":"not mirrored")+" · "+Math.round(Math.min(w*25.4/s.width,h*25.4/s.height))+" minimum PPI";
   canvas.hidden=false;canvas.dataset.proofSource=matching?"matching":"snapshot";canvas.dataset.coverage=String(coverage);
   fittedPrintReview={image:p.image,artwork:state,key:fittedProofKey(p,s,settings),matching};
  }catch(e){canvas.hidden=true;delete canvas.dataset.proofSource;delete canvas.dataset.coverage;banner.textContent="PROOF UNAVAILABLE";caption.textContent=e.message;fittedPrintReview=null;}finally{if(buffer)releaseImage(buffer);syncFittedProofBoard();}
 }

 function syncFittedPrintDesk(reset=false){
  if(document.body.dataset.activePanel!=="print")return;
  const ready=compositionReady&&!compositionRestoring&&compositionOwner===state.id,sel=$("fitted-print-select");
  if(reset||(fittedPrintTarget!==""&&!nativePlacements.some(q=>q.id===fittedPrintTarget))){fittedPrintTarget=nativeCurrent()?.id||null;fittedPrintReview=null;fittedPrintShowProof=true;}
  const p=ready?nativePlacements.find(q=>q.id===fittedPrintTarget):null,has=!!p;let minPPI=0;
  $("fitted-print-load").hidden=ready;$("fitted-print-load").disabled=!!compositionLoad;
  $("fitted-print-empty").hidden=has;
  $("fitted-print-empty").textContent=ready?(nativePlacements.length?"Choose a saved placement below.":"No saved tattoos. Open Placement to add artwork."):"Load this project's saved placements to see their exact artwork and fitted sizes.";
  $("fitted-print-selection").hidden=!ready||!nativePlacements.length;
  sel.replaceChildren(new Option("Choose a placement",""),...Array.from($("native-uv-list").options).filter(o=>o.value).map(o=>new Option(o.textContent,o.value)));sel.value=p?.id||"";sel.disabled=nativeBusy;
  const c=$("fitted-print-preview"),ctx=c.getContext("2d");ctx.clearRect(0,0,c.width,c.height);
  if(has){const d=decalDimensions(p),scale=Math.min(c.width/p.image.width,c.height/p.image.height),w=p.image.width*scale,h=p.image.height*scale;
   ctx.drawImage(p.image,(c.width-w)/2,(c.height-h)/2,w,h);
   $("fitted-print-name").textContent=p.name;
   $("fitted-print-size").textContent=nativeInches(d.width).toFixed(2)+" × "+nativeInches(d.height).toFixed(2)+" in"+(p.visible?"":" · hidden on model");
   minPPI=Math.min(p.image.width/nativeInches(d.width),p.image.height/nativeInches(d.height));$("fitted-print-provenance").textContent=Math.round(minPPI)+" minimum source PPI · "+(p.sourceArtwork?"editable capture":"independent saved image");
   const settings=readProductionSettings(),s={width:d.width*nativeHeight()*10,height:d.height*nativeHeight()*10};$("fitted-stencil-threshold").value=settings.dark;
   const key=fittedProofKey(p,s,settings),proof=fittedPrintReview;
   if(!proof||proof.key!==key||proof.image!==p.image||(proof.matching&&proof.artwork!==state))renderFittedStencilProof(p,p.image,s,settings);

  }else{$("fitted-print-name").textContent=$("fitted-print-size").textContent=$("fitted-print-provenance").textContent="";fittedPrintReview=null;$("fitted-stencil-preview").hidden=true;}
  $("fitted-print-snapshot").disabled=!has||nativeBusy;
  $("fitted-print-native").disabled=!has||nativeBusy||!p?.sourceArtwork||minPPI>=300;$("fitted-stencil-review-matching").hidden=!has||!p?.sourceArtwork||minPPI>=300;$("fitted-stencil-review-matching").disabled=nativeBusy; $("fitted-stencil-threshold").disabled=!has||nativeBusy;$("fitted-print-proof").hidden=!has;syncFittedProofBoard();
  $("fitted-print-native-hint").textContent=has&&minPPI>=300?"Saved snapshot already meets 300 PPI at this fitted size.":!p?.sourceArtwork?"Independent images have no matching editable source.": "Exact editable revision verified on export; cannot recover missing raster detail.";
  $("fitted-print-native").classList.toggle("primary",has&&minPPI<300&&!!p.sourceArtwork);$("fitted-print-snapshot").classList.toggle("primary",!(has&&minPPI<300&&!!p.sourceArtwork));
 }
 $("fitted-print-select").onchange=()=>{if(nativeBusy)return;fittedPrintTarget=$("fitted-print-select").value;fittedPrintReview=null;fittedPrintShowProof=true;$("fitted-print-feedback").textContent="";syncFittedPrintDesk();if(fittedPrintTarget&&isPhone()&&document.body.dataset.phoneSheet==="controls")setPhoneSheet("split");};
 $("fitted-print-load").onclick=async()=>{const epoch=compositionEpoch;$("fitted-print-load").disabled=true;$("fitted-print-feedback").textContent="Loading saved placements…";try{await nativeLoad();if(epoch===compositionEpoch)$("fitted-print-feedback").textContent=compositionStorageFailed?"Saved placement recovery unavailable. Existing data was not overwritten.":"Saved placements loaded."; }catch(e){if(epoch===compositionEpoch)$("fitted-print-feedback").textContent=e.message;}finally{if(epoch===compositionEpoch)syncFittedPrintDesk(true);}};
 $("fitted-stencil-threshold").onchange=()=>{const n=$("fitted-stencil-threshold").valueAsNumber;if(!Number.isFinite(n)||n<0||n>255){$("fitted-stencil-threshold").value=$("preflight-black").value;return;}const shared=$("preflight-black");shared.value=String(n);shared.dispatchEvent(new Event("change",{bubbles:true}));};
 for(const id of ["print-paper","print-overlap","print-mirror","preflight-black","production-units"])$(id).addEventListener("change",()=>{fittedPrintReview=null;syncFittedPrintDesk();});
 $("fitted-stencil-view-toggle").onclick=()=>{fittedPrintShowProof=!fittedPrintShowProof;syncFittedProofBoard();if(fittedPrintShowProof&&isPhone())setPhoneSheet("split");else resizeCanvas();};
 $("fitted-stencil-review-matching").onclick=()=>printSelectedTattoo(true,fittedPrintTarget,true);
 $("fitted-print-snapshot").onclick=()=>printSelectedTattoo(false,fittedPrintTarget);
 $("fitted-print-native").onclick=()=>printSelectedTattoo(true,fittedPrintTarget);
 for(const [button,heading] of [["fitted-print-paper-jump","fitted-print-paper-heading"],["fitted-print-artboard-jump","fitted-print-artboard-heading"]])$(button).onclick=()=>{if(button==="fitted-print-artboard-jump"){fittedPrintShowProof=false;syncFittedProofBoard();resizeCanvas();}$(heading).scrollIntoView({block:"start"});$(heading).focus({preventScroll:true});};
 function nativeInvalidateDiagnostic(){const p=nativeCurrent(),key=p?JSON.stringify([p.id,p.u,p.v,p.width,p.height,p.rotation,p.projection,p.warp,p.visible]):"";if(key!==nativeDiagnosticKey){nativeDiagnosticKey="";$("native-diagnostic-map").hidden=true;$("native-diagnostic-result").textContent="Run analysis after editing.";}}
 function nativeWarpInspector(){
  const p=nativeCurrent(),grid=p?.warp||identityWarp(),svg=$("native-warp-grid");svg.replaceChildren();const xy=q=>[42+q[0]*116,42+q[1]*116];svg.append(node("rect",{x:42,y:42,width:116,height:116,fill:"none",stroke:"#888","stroke-dasharray":"3 4"}));
  for(const [a,b] of WARP_EDGES){const A=xy(grid[a]),B=xy(grid[b]);svg.append(node("line",{x1:A[0],y1:A[1],x2:B[0],y2:B[1],stroke:"#f4b578","stroke-width":1.5}));}
  for(let i=0;i<9;i++){const [x,y]=xy(grid[i]);svg.append(node("circle",{cx:x,cy:y,r:8,fill:i===nativeWarpIndex?"#f26c48":"#f8e1ca",stroke:"#25252b","stroke-width":1.5,"data-warp-point":i}));}
  $("native-warp-point").value=String(nativeWarpIndex);$("native-warp-x").value=(grid[nativeWarpIndex][0]*100).toFixed(1);$("native-warp-y").value=(grid[nativeWarpIndex][1]*100).toFixed(1);
 }
 function nativeWarpUpdate(index,x,y){const p=nativeEditable();if(!p)return;nativeWarpIndex=index;p.warp=moveWarpPoint(p.warp||identityWarp(),index,x,y);nativeWarpInspector();nativeInvalidateDiagnostic();nativeSchedule(true);}
 function nativeWarpOverlay(){
  const svg=$("native-warp-overlay"),p=nativeCurrent();svg.replaceChildren();nativeWarpHandles=[];const hidden=nativeMode!=="warp"||!nativeMesh||!p?.visible;svg.toggleAttribute("hidden",hidden);if(hidden)return;
  const patch=tattooChart(nativeFull,p),grid=p.warp||identityWarp(),cam=nativeCamera(0,0);
  for(let i=0;i<grid.length;i++){const hit=chartToSurface(patch,...grid[i]);if(!hit)continue;const screen=surfaceScreenPoint(nativeMesh,hit.u,hit.v,cam);if(!screen||Math.abs(screen.x)>1||Math.abs(screen.y)>1)continue;const front=pickAnatomyUV(nativeMesh,nativeCamera(screen.x,screen.y));if(!front)continue;const chart=surfaceToChart(patch,front.u,front.v);if(!chart||Math.hypot(chart[0]-grid[i][0],chart[1]-grid[i][1])>.065)continue;nativeWarpHandles.push({i,x:screen.x,y:screen.y});}
  const byId=new Map(nativeWarpHandles.map(h=>[h.i,h])),xy=h=>[(h.x+1)*300,(1-h.y)*325];for(const [i,j] of WARP_EDGES){if(!byId.has(i)||!byId.has(j))continue;const a=xy(byId.get(i)),b=xy(byId.get(j));svg.append(node("line",{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:"#ffd19a","stroke-width":1.5,"stroke-dasharray":"4 3"}));}for(const h of nativeWarpHandles){const [x,y]=xy(h);svg.append(node("circle",{cx:x,cy:y,r:5.5,fill:h.i===nativeWarpIndex?"#f26c48":"#fff0db",stroke:"#29292e","stroke-width":1.5}));}
  $("native-warp-status").textContent=nativeWarpHandles.length+"/9 handles visible on skin"+(p.locked?" · layer locked":" · use chart for hidden points");
 }
 const warpPicker=$("native-warp-point");warpPicker.replaceChildren(...Array.from({length:9},(_,i)=>new Option(["Top left","Top center","Top right","Middle left","Center","Middle right","Bottom left","Bottom center","Bottom right"][i],String(i))));
 warpPicker.onchange=()=>{nativeWarpIndex=Number(warpPicker.value);nativeWarpInspector();nativeSchedule();};
 $("native-warp-apply").onclick=()=>{nativeWarpUpdate(nativeWarpIndex,Number($("native-warp-x").value)/100,Number($("native-warp-y").value)/100);compositionCommit();};
 $("native-warp-reset").onclick=()=>{const p=nativeEditable();if(!p)return;delete p.warp;nativeWarpInspector();nativeInvalidateDiagnostic();nativeSchedule(true);compositionCommit();};
 $("native-warp-relax").onclick=()=>{const p=nativeEditable();if(!p)return;p.warp=relaxWarp(p.warp||identityWarp());nativeWarpInspector();nativeInvalidateDiagnostic();nativeSchedule(true);compositionCommit();};
 function nativeGestureSource(p,mode){const fields={move:["u","v","region"],stretch:["width","height"],rotate:["rotation"],warp:["warp"]}[mode];if(!p||!fields)return null;return {epoch:compositionEpoch,placement:p,fields:fields.map(key=>({key,present:Object.hasOwn(p,key),value:key==="warp"&&p.warp?p.warp.map(q=>q.slice()):p[key]}))};}
 function nativeRestoreGesture(source){if(!source||source.epoch!==compositionEpoch||!nativePlacements.includes(source.placement))return false;const p=source.placement;for(const {key,present,value} of source.fields){if(present)p[key]=value;else delete p[key];}if(p===nativeCurrent()){nativeWrite(p);nativeWarpInspector();}nativeInvalidateDiagnostic();nativeSchedule(true);return true;}
 const warpGrid=$("native-warp-grid");
 warpGrid.addEventListener("pointerdown",e=>{const index=e.target.getAttribute("data-warp-point");const p=nativeEditable();if(index===null||!p||nativeWarpDrag||nativeOrbit||e.button>0)return;e.preventDefault();nativeWarpDrag={id:e.pointerId,index:Number(index),owner:nativeActive,epoch:compositionEpoch,before:nativeGestureSource(p,"warp")};warpGrid.setPointerCapture(e.pointerId);nativeWarpIndex=Number(index);nativeWarpInspector();});
 warpGrid.addEventListener("pointermove",e=>{const g=nativeWarpDrag;if(!g||g.id!==e.pointerId||g.owner!==nativeActive||g.epoch!==compositionEpoch)return;const pt=warpGrid.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const m=warpGrid.getScreenCTM();if(!m)return;const q=pt.matrixTransform(m.inverse());nativeWarpUpdate(g.index,(q.x-42)/116,(q.y-42)/116);});
 warpGrid.addEventListener("pointerup",e=>{if(nativeWarpDrag?.id===e.pointerId){nativeWarpDrag=null;compositionCommit();}});
 for(const event of ["pointercancel","lostpointercapture"])warpGrid.addEventListener(event,e=>{if(nativeWarpDrag?.id===e.pointerId){const g=nativeWarpDrag;nativeWarpDrag=null;if(nativeRestoreGesture(g.before))nativeStatus("Tattoo warp cancelled.");}});
 $("native-layer-name").onchange=()=>{const p=nativeCurrent();if(!p||compositionRestoring||!compositionReady)return;p.name=$("native-layer-name").value.trim().slice(0,100)||"Artwork";nativeList();compositionCommit();};
 $("native-layer-lock").onchange=()=>{const p=nativeCurrent();if(!p||compositionRestoring||!compositionReady)return;p.locked=$("native-layer-lock").checked;nativeList();nativeSchedule();compositionCommit();};
 for(const [id,direction] of [["native-layer-up",1],["native-layer-down",-1]])$(id).onclick=()=>{if(compositionRestoring||!compositionReady)return;nativePlacements=reorderTattoo(nativePlacements,nativeActive,direction);nativeList();nativeSchedule(true);compositionCommit();};
 $("native-diagnose").onclick=()=>{const p=nativeCurrent();if(!p||!p.visible||!nativeFull)return;try{if(nativeDirty)nativeDraw();const patch=tattooChart(nativeFull,p),im=p.image.getContext("2d").getImageData(0,0,p.image.width,p.image.height),d=diagnoseWrap(patch,p.warp,im.data,im.width,im.height),canvas=$("native-diagnostic-map"),ctx=canvas.getContext("2d"),colors=["#56565d","#479b76","#dd6253","#dfa74e"],size=canvas.width/d.res;for(let i=0;i<d.cells.length;i++){ctx.fillStyle=colors[d.cells[i]];ctx.fillRect(i%d.res*size,Math.floor(i/d.res)*size,size,size);}canvas.hidden=false;nativeDiagnosticKey=JSON.stringify([p.id,p.u,p.v,p.width,p.height,p.rotation,p.projection,p.warp,p.visible]);$("native-diagnostic-result").textContent=(d.opaque?(100*d.covered/d.opaque).toFixed(1)+"% of sampled opaque artwork maps to chart ("+d.covered+"/"+d.opaque+"); "+(d.opaque-d.covered)+" missing, "+d.overlap+" ambiguous.":"No opaque samples at this resolution.")+" Lattice area ratio "+d.distortion.min.toFixed(2)+"–"+d.distortion.max.toFixed(2)+"× (not anatomical strain).";}catch(e){nativeStatus(e.message);}};
 function nativeCamera(x,y){return {yaw:Number($("native-uv-yaw").value),pitch:Number($("native-uv-pitch").value),aspect:nativeCanvas.width/nativeCanvas.height,x,y,zoom:Number($("native-zoom").value)/100,panX:nativePanX,panY:nativePanY};}
 function nativePointer(e){const b=nativeCanvas.getBoundingClientRect();if(!b.width||!b.height)return null;const scale=Math.min(b.width/nativeCanvas.width,b.height/nativeCanvas.height),dw=nativeCanvas.width*scale,dh=nativeCanvas.height*scale;return {x:2*(e.clientX-b.left-(b.width-dw)/2)/dw-1,y:1-2*(e.clientY-b.top-(b.height-dh)/2)/dh,dw,dh};}
 function nativeSetMode(mode){nativeMode=mode;for(const m of ["move","orbit","stretch","rotate","warp","pan"])$("native-mode-"+m).setAttribute("aria-pressed",String(m===mode));nativeCanvas.style.cursor=mode==="orbit"||mode==="pan"?"grab":mode==="stretch"?"nwse-resize":mode==="rotate"||mode==="warp"?"crosshair":"move";$("native-gesture-hint").textContent={move:"Drag a tattoo to move it; tap skin to reposition.",orbit:"Drag to rotate; use two fingers to zoom and pan on touch screens.",stretch:"Drag horizontally or vertically to resize selected tattoo.",rotate:"Drag left or right to rotate the selected tattoo without turning the body.",warp:"Drag visible lattice points on skin, or edit points in the inspector chart.",pan:"Drag to reframe; pinch with two fingers to zoom without moving tattoos."}[mode];if(mode==="warp")$("native-warp-panel").open=true;nativeSchedule();}
 function bendSide(region){return typeof region==="string"&&region.startsWith("r-")?"r":"l";}
 function bendKind(region){return ["head","neck","headneck"].includes(region)?"head":/-(leg|thigh|calf|foot)$/.test(region)?"knee":"elbow";}
 function resetBend(region){
  const control=$("native-bend"),side=bendSide(region);
  const head=bendKind(region)==="head";control.replaceChildren(...(head?[-30,-15,0,15,30]:[0,15,30]).map(a=>new Option(a===0?"Rest":(a>0?"+":"")+a+"°",String(a))));control.value="0";
  control.disabled=!head&&!["arm","forearm","hand","upperarm","leg","thigh","calf","foot"].some(part=>region===side+"-"+part)&&region!=="full";
  $("native-bend-label").textContent=control.disabled?"Articulation preview":head?"Head turn preview":(side==="r"?"Right":"Left")+" "+bendKind(region)+" preview";
 }
 $("native-bend").onchange=()=>{
  const control=$("native-bend");
  if(!nativeMesh||control.disabled)return;
  if(nativeOrbit||nativeWarpDrag||nativeBusy||compositionRestoring){control.value=String(nativeMesh.bend||0);return;}
  try{
   const bend=Number(control.value),kind=bendKind(nativeMesh.region),posed=kind==="head"?previewHeadTurn(nativeFull,nativeJoints,bend):(kind==="knee"?previewKnee:previewElbow)(nativeFull,nativeJoints,bend,nativeBuckets,bendSide(nativeMesh.region));
   nativeMesh={...anatomicalFocus(posed,nativeBuckets,nativeMesh.region),bend};
   nativeDraw();
  }catch(e){control.value=String(nativeMesh.bend||0);nativeStatus(e.message);}
 };
 function nativeSelectRegion(retain=false){if(!nativeFull)return;try{const region=$("native-uv-region").value,target=regionMesh(nativeFull,nativeBuckets,region);resetBend(region);nativeMesh=anatomicalFocus(nativeFull,nativeBuckets,region);nativePanX=nativePanY=0;$("native-zoom").value=100;drawUVGuide(nativeGuide,target);const p=nativeCurrent();if(retain&&p)nativeWrite(p);else{nativeActive=null;const {yaw,pitch,u,v}=focusCameraAnchor(nativeMesh,target,nativeCanvas.width/nativeCanvas.height);$("native-uv-yaw").value=yaw;$("native-uv-pitch").value=pitch;const width=Math.min(15,Math.max(2,target.extent/nativeFull.extent*nativeHeight()*.24))/nativeHeight();nativeWrite({u,v,width,rotation:0,projection:"wrap",opacity:.9});}nativeList();nativeDraw();nativeStatus(REGION_NAMES[nativeMesh.region]+" selected. Add a tattoo or select existing artwork.");}catch(e){nativeStatus(e.message);}}
 function nativeViewOptions(profile=null){
  const appearance=bodyAppearanceOptions(profile??{skin:$("native-uv-skin").value,coverage:100,saturation:100,brightness:100});
  return {part:"reference",length:1,circ:1,width:1,height:1,yaw:Number($("native-uv-yaw").value),pitch:Number($("native-uv-pitch").value),around:0,vertical:50,rotation:0,...appearance,referenceMesh:nativeMesh,atlas:true,zoom:Number($("native-zoom").value)/100,panX:nativePanX,panY:nativePanY,material:$("native-material").value,detail:Number($("native-detail").value)/100};
 }
 function nativeDraw(){if(!nativeMesh)return;try{if(!nativeViewer)nativeViewer=createBodyViewer(nativeCanvas);if(nativeDirty){drawSurfaceDecals(nativeAtlas,nativeFull,nativePlacements);nativeViewer.setArtwork(nativeAtlas);nativeDirty=false;}
 nativeViewer.draw(nativeViewOptions());const p=nativeCurrent(),d=p&&decalDimensions(p);$("native-uv-region-info").textContent=REGION_NAMES[nativeMesh.region]+" · "+nativePlacements.length+"/12 tattoos"+(p?" · "+nativeInches(d.width).toFixed(2)+" × "+nativeInches(d.height).toFixed(2)+" in (projected)":" · Add or select a tattoo");nativeWarpOverlay();nativeInvalidateDiagnostic();}catch(e){nativeStatus(e.message);}}
 function nativeSchedule(dirty=false){if(dirty)nativeDirty=true;if(!nativeFrame)nativeFrame=requestAnimationFrame(()=>{nativeFrame=0;nativeDraw();});}
 function nativeMoveTo(hit){if(!hit)return false;$("native-uv-u").value=hit.u*1000;$("native-uv-v").value=hit.v*1000;const p=nativeCurrent();if(p&&!p.locked){p.u=hit.u;p.v=hit.v;p.region=nativeMesh.region;nativeSchedule(true);}return true;}
 function nativeResize(axis){const p=nativeEditable();if(!p)return;Object.assign(p,resizeSurfaceDecal(p,axis,nativeSize(axis==="width"?"native-uv-width":"native-uv-art-height"),$("native-uv-lock").checked));nativeWrite(p);nativeSchedule(true);compositionCommit();}
 function nativeNewAnchor(){const p=nativeCurrent();if(!p)return null;const center=surfaceScreenPoint(nativeMesh,p.u,p.v,nativeCamera(0,0));if(!center)return null;for(const [dx,dy] of [[.27,0],[-.27,0],[0,.27],[0,-.27],[.18,.18],[-.18,-.18]]){const hit=pickAnatomyUV(nativeMesh,nativeCamera(center.x+dx,center.y+dy));if(hit&&!surfaceDecalAt(nativeAtlas,nativeFull,nativePlacements,hit.u,hit.v))return hit;}return null;}
 function nativeAdd(image,name,copy=null,sourceArtwork=null){if(!compositionReady||compositionRestoring||compositionOwner!==state.id)throw Error("Wait for the project composition to load.");if(nativePlacements.length>=12)throw Error("Maximum 12 anatomical tattoos.");const settings=copy?{...copy}:nativeSettings(),hit=nativeNewAnchor();if(hit){settings.u=hit.u;settings.v=hit.v;}if(!surfaceAnchor(surfaceTopology(nativeFull),settings.u,settings.v))throw Error("Choose a visible skin location first.");const width=nativeClamp(settings.width),height=nativeClamp(copy?decalDimensions(copy).height:width*image.height/image.width);const p={...settings,projection:copy?(copy.projection??"planar"):"wrap",width,height,id:uid(),name:String(name||"Artwork").slice(0,100),region:nativeMesh.region,visible:true,locked:false,...(copy?.warp?{warp:copy.warp.map(q=>q.slice())}:{}),...(sourceArtwork?{sourceArtwork}:{}),image};nativePlacements.push(p);nativeActive=p.id;nativeWrite(p);nativeList();nativeSetMode("move");nativeSchedule(true);compositionCommit();}
 async function nativeLoadGeometry(){if(nativeFull)return;const src=await (await coreFetch("vendor/makehuman/base.obj")).text();if(nativeFull)return;const full=parseAnatomyUV(src),joints=anatomyLandmarks(src),buckets=anatomyRegions(full,joints);nativeJoints=joints;nativeFull=full;nativeBuckets=buckets;const select=$("native-uv-region");select.replaceChildren();for(const [id,name] of Object.entries(REGION_NAMES)){const o=document.createElement("option");o.value=id;o.textContent=name;select.append(o);}select.value="l-forearm";select.disabled=false;$("native-uv-load").textContent="Anatomical model loaded";$("native-uv-load").disabled=true;nativeDirty=true;}
 async function nativeLoad(){if(compositionReady&&compositionOwner===state.id)return;if(compositionLoad)return compositionLoad;const owner=state.id,epoch=compositionEpoch;const run=(async()=>{await nativeLoadGeometry();if(epoch!==compositionEpoch)return;compositionOwner=owner;compositionRestoring=true;compositionStorageFailed=false;try{const session=documentSession;if(!session||session.id!==owner)throw Error("Project document changed.");const data=await session.load,snapshot=data.anatomy?JSON.stringify(data.anatomy):null;if(epoch!==compositionEpoch)return;$("native-uv-region").value="l-forearm";$("native-uv-skin").value="#c3987c";$("native-uv-height").value="66.93";if(snapshot){await compositionApply(snapshot,epoch);if(epoch!==compositionEpoch)return;}else nativeSelectRegion();compositionHistory.reset(compositionSnapshot());compositionReady=true;$("native-save-state").textContent=snapshot?"Restored unified composition":"Composition autosave ready";}catch(e){if(epoch!==compositionEpoch)return;compositionStorageFailed=true;nativeSelectRegion();compositionHistory.reset(compositionSnapshot());compositionReady=true;$("native-save-state").textContent="Local recovery unavailable — export layout; existing saved data not overwritten";nativeStatus(e.message);}finally{if(epoch===compositionEpoch){compositionRestoring=false;compositionButtons();nativeList();}}})();compositionLoad=run;try{await run;}finally{if(compositionLoad===run)compositionLoad=null;}}
 $("native-uv-load").onclick=async()=>{if(nativeBusy)return;nativeBusy=true;try{await nativeLoad();}catch(e){nativeStatus(e.message);}finally{nativeBusy=false;}};
 $("native-uv-capture").onclick=async()=>{if(nativeBusy)return;nativeBusy=true;const trace=startGroupingDiagnostic("body.project");const epoch=compositionEpoch;let image;try{await nativeLoad();if(nativePlacements.length>=12)throw Error("Maximum 12 anatomical tattoos.");const base=state,svg=materialize(base.svg,base.effects),[w,h]=exportSize(parseViewBox(svg.getAttribute("viewBox")),768);image=await rasterCanvas(svg,w,h);const sourceArtwork=await captureArtworkIdentity(base,image);if(epoch!==compositionEpoch||state!==base)throw Error("Artwork or project changed during capture.");nativeAdd(image,base.name,null,sourceArtwork);image=null;finishGroupingDiagnostic(trace,"success","OK",{sourceCount:nativePlacements.length});nativeStatus("Artwork added as a separate tattoo. Drag it to move; use Resize to adjust its dimensions.");}catch(e){finishGroupingDiagnostic(trace,"failed","VALIDATION_FAILED");nativeStatus(e.message);}finally{if(image)releaseImage(image);nativeBusy=false;}};
 // Reuse the established exact project/revision identity, also hash the stored snapshot.
 async function captureArtworkIdentity(base,image){if(!globalThis.crypto?.subtle)return undefined;const identity=await motionProjectIdentity(base),png=image.toDataURL("image/png");encodedArtwork.set(image,png);return {...identity,snapshotSHA256:await coreHash(png)};}
 function fitTattooFrame(rendered,fw,fh){if(rendered.width===fw&&rendered.height===fh)return rendered;const c=document.createElement("canvas");c.width=fw;c.height=fh;const scale=Math.min(fw/rendered.width,fh/rendered.height),dw=rendered.width*scale,dh=rendered.height*scale;c.getContext("2d").drawImage(rendered,(fw-dw)/2,(fh-dh)/2,dw,dh);return c;}
 async function renderMatchingTattoo(base,fw,fh,edge){const svg=materialize(base.svg,base.effects),[w,h]=exportSize(parseViewBox(svg.getAttribute("viewBox")),edge),r=await rasterCanvas(svg,w,h);try{const fitted=fitTattooFrame(r,fw,fh);if(fitted!==r)releaseImage(r);return fitted;}catch(e){releaseImage(r);throw e;}}
 // Explicit cross-studio revision: preserve the fitted tattoo's frame and
 // identity, not a second placement. Same local renderer as Add artwork.
 $("native-uv-revise").onclick=async()=>{
  const p=nativeEditable();if(!p||nativeBusy||nativeOrbit||nativeWarpDrag||compositionOwner!==state.id)return;
  const base=state,epoch=compositionEpoch,previous=p.image;let rendered=null,next=null;
  nativeBusy=true;$("native-uv-revise").disabled=true;
  try{
   const svg=materialize(base.svg,base.effects),[w,h]=exportSize(parseViewBox(svg.getAttribute("viewBox")),768);
   rendered=await rasterCanvas(svg,w,h);
   if(epoch!==compositionEpoch||state!==base||nativeEditable()!==p||p.image!==previous)throw Error("Artwork or selected tattoo changed. Retry revision.");
   if(!rendered.getContext("2d").getImageData(0,0,w,h).data.some((v,i)=>i%4===3&&v))throw Error("Current artwork is empty. Existing tattoo retained.");
   // Keep the original image aspect, including older layouts with implicit
   // height. A differently shaped edited artboard fits without distortion.
   next=fitTattooFrame(rendered,previous.width,previous.height);if(next===rendered)rendered=null;
   const sourceArtwork=await captureArtworkIdentity(base,next);
   if(epoch!==compositionEpoch||state!==base||nativeEditable()!==p||p.image!==previous)throw Error("Artwork or selected tattoo changed. Retry revision.");
   const oldSource=p.sourceArtwork;
   if((encodedArtwork.get(next)||next.toDataURL("image/png"))===(encodedArtwork.get(previous)||previous.toDataURL("image/png"))&&JSON.stringify(sourceArtwork)===JSON.stringify(oldSource)){nativeStatus("Selected tattoo already matches the current artwork.");return;}
   p.image=next;if(sourceArtwork)p.sourceArtwork=sourceArtwork;else delete p.sourceArtwork;try{compositionSnapshot();}catch(e){p.image=previous;if(oldSource===undefined)delete p.sourceArtwork;else p.sourceArtwork=oldSource;throw e;}
   next=null;releaseImage(previous);nativeDiagnosticKey="";nativeList();nativeSchedule(true);compositionCommit();
   nativeStatus("Revised selected tattoo from current artwork. Placement, dimensions and warp retained; undo available.");
  }catch(e){nativeStatus(e.message);}finally{if(rendered)releaseImage(rendered);if(next)releaseImage(next);nativeBusy=false;nativeList();}
 };
 bindFile("native-uv-image",async f=>{if(nativeBusy)return;if(!["image/png","image/jpeg","image/webp"].includes(f.type)||f.size>15000000)throw Error("Choose PNG/JPEG/WebP under 15 MB.");nativeBusy=true;const epoch=compositionEpoch,url=URL.createObjectURL(f);let image;try{await nativeLoad();if(nativePlacements.length>=12)throw Error("Maximum 12 anatomical tattoos.");image=reducedImage(await imageFromURL(url));if(epoch!==compositionEpoch)throw Error("Project changed during import.");nativeAdd(image,f.name.replace(/\.[^.]+$/,""));image=null;nativeStatus("Artwork added as a separate tattoo. Drag to move.");}finally{if(image)releaseImage(image);nativeBusy=false;URL.revokeObjectURL(url);}});
 $("native-uv-region").onchange=()=>{nativeSelectRegion();compositionCommit();};$("native-uv-list").onchange=()=>{nativeActive=$("native-uv-list").value||null;const p=nativeCurrent();if(p){$("native-uv-region").value=p.region;nativeSelectRegion(true);}else {nativeList();nativeSchedule();}};
 $("native-uv-visible").onchange=()=>{const p=nativeCurrent();if(p){p.visible=$("native-uv-visible").checked;nativeList();nativeSchedule(true);compositionCommit();}};
 $("native-uv-remove").onclick=()=>{const p=nativeEditable();if(!p)return;releaseImage(p.image);nativePlacements=nativePlacements.filter(q=>q!==p);nativeActive=null;nativeList();nativeSchedule(true);compositionCommit();};
 $("native-uv-width").onchange=()=>nativeResize("width");$("native-uv-art-height").onchange=()=>nativeResize("height");
 function nativeRotate(angle,record=true){const p=nativeEditable();if(!p)return;p.rotation=normalizeTattooRotation(angle);$("native-uv-rotation").value=Math.round(p.rotation);$("native-rotate-angle").value=Math.round(p.rotation);nativeSchedule(true);if(record)compositionCommit();}
 $("native-uv-rotation").oninput=()=>nativeRotate(Number($("native-uv-rotation").value),false);$("native-uv-rotation").onchange=compositionCommit;$("native-rotate-angle").onchange=()=>nativeRotate(Number($("native-rotate-angle").value));$("native-rotate-reset").onclick=()=>nativeRotate(0);$("native-rotate-ccw").onclick=()=>{const p=nativeCurrent();if(p)nativeRotate(p.rotation-15);};$("native-rotate-cw").onclick=()=>{const p=nativeCurrent();if(p)nativeRotate(p.rotation+15);};$("native-projection").onchange=()=>{const p=nativeEditable();if(p){p.projection=$("native-projection").value;nativeSchedule(true);compositionCommit();}};
 $("native-uv-opacity").oninput=()=>{const p=nativeEditable();if(p){p.opacity=Number($("native-uv-opacity").value)/100;nativeSchedule(true);}};$("native-uv-opacity").onchange=compositionCommit;
 $("native-uv-new").onclick=()=>{nativeActive=null;nativeList();nativeSetMode("move");nativeSchedule();nativeStatus("No tattoo selected. Tap the skin, then add another design.");};
 $("native-uv-duplicate").onclick=()=>{const p=nativeCurrent();if(!p)return;let image;try{image=reducedImage(p.image);encodedArtwork.set(image,encodedArtwork.get(p.image)||p.image.toDataURL("image/png"));nativeAdd(image,(p.name+" copy").slice(0,100),p);image=null;nativeStatus("Duplicate added independently. Drag it to reposition.");}catch(e){nativeStatus(e.message);}finally{if(image)releaseImage(image);}};
 for(const mode of ["move","orbit","stretch","rotate","warp","pan"])$("native-mode-"+mode).onclick=()=>nativeSetMode(mode);
 $("native-uv-height").onchange=()=>{$("native-uv-height").value=(nativeHeight()/INCH_CM).toFixed(2);const p=nativeCurrent();if(p)nativeWrite(p);nativeSchedule();compositionCommit();};
 $("native-uv-skin").onchange=compositionCommit;
 skinReference=installSkinReference({skinInput:$("native-uv-skin"),getProjectId:()=>state.id,canApply:()=>compositionReady&&!compositionRestoring&&compositionOwner===state.id,diagnostics:diagnosticCore});
 // Same camera, articulation, pixels and placement in all three local digital
 // comparisons. No alteration to project/atlas or skin unless explicitly applied.
 appearanceDialog=document.createElement("dialog");appearanceDialog.id="body-appearance-dialog";appearanceDialog.setAttribute("aria-labelledby","body-appearance-title");
 appearanceDialog.innerHTML='<header><h2 id="body-appearance-title">Skin &amp; tattoo appearance study</h2><button type="button" id="body-appearance-close">Close</button></header><p class="hint">Compare the exact same placement and pose under chosen screen colors and visual ink settings. A softened display is an artist-controlled illustration, not a calibrated healed tattoo prediction. Original artwork and tattoo layout stay unchanged.</p><div class="body-appearance-framing"><label>Comparison framing <select id="body-appearance-frame"><option value="camera">Current anatomy camera</option><option value="tattoo">Selected tattoo close-up</option></select></label><label>Focus tattoo <select id="body-appearance-tattoo"></select></label><p id="body-appearance-frame-hint" class="hint">Three studies share the same camera and pose.</p></div><div class="body-appearance-columns"><section><h3>Current reference</h3><canvas id="body-appearance-current" aria-label="Current reference on anatomy"></canvas><p id="body-appearance-current-label" class="hint"></p></section>'+["a","b"].map((id,i)=>'<section><h3>Study '+(i+1)+'</h3><canvas id="body-appearance-'+id+'" aria-label="Digital study '+(i+1)+' on anatomy"></canvas><label>Skin display reference <input type="color" id="body-appearance-'+id+'-skin"></label><label>Ink coverage (%) <input type="number" id="body-appearance-'+id+'-coverage" min="0" max="100" step="5" value="'+(i?65:100)+'"></label><label>Ink saturation (%) <input type="number" id="body-appearance-'+id+'-saturation" min="0" max="100" step="5" value="'+(i?80:100)+'"></label><label>Ink brightness (%) <input type="number" id="body-appearance-'+id+'-brightness" min="65" max="135" step="5" value="100"></label><label>Digital ink palette<select id="body-appearance-'+id+'-palette"><option value="original">Original artwork colors</option><option value="owned">Nearest owned ink references</option></select></label><button type="button" id="body-appearance-'+id+'-soft">Set softer display study</button><p class="hint" id="body-appearance-'+id+'-palette-hint"></p><button type="button" id="body-appearance-'+id+'-apply">Apply only this skin reference to project</button></section>').join("")+'</div><div class="body-appearance-actions"><button type="button" id="body-appearance-use-color">Use Color Studio reference for Study 1</button><button type="button" class="primary" id="body-appearance-render">Update comparison</button><button type="button" id="body-appearance-export" disabled>Export labeled comparison PNG</button></div><p id="body-appearance-status" role="status" class="hint"></p>';
 document.body.append(appearanceDialog);
 let appearanceOwner=null,appearanceRendered=null;
 const appearance=(id)=>$("body-appearance-"+id);
 function closeBodyAppearance(){if(!appearanceDialog)return;if(appearanceDialog.open)appearanceDialog.close();appearanceOwner=null;appearanceRendered=null;for(const id of ["current","a","b"]){const c=appearance(id);c.width=c.height=1;}appearance("export").disabled=true;}
 appearanceDialog.addEventListener("close",()=>{closeBodyAppearance();$("native-appearance-open")?.focus({preventScroll:true});});
 const studyProfile=id=>bodyAppearanceProfile({skin:appearance(id+"-skin").value,coverage:appearance(id+"-coverage").valueAsNumber,saturation:appearance(id+"-saturation").valueAsNumber,brightness:appearance(id+"-brightness").valueAsNumber});
 function appearanceCamera(){
  if(appearance("frame").value!=="tattoo"){appearance("frame-hint").textContent="Three studies share the current camera and pose.";return {};}
  const p=nativePlacements.find(p=>p.id===appearance("tattoo").value&&p.visible);if(!p)throw Error("Choose a visible tattoo for close-up, or choose Current anatomy camera.");
  const d=decalDimensions(p),base=nativeCamera(0,0),zoom=Math.max(1.2,Math.min(5,(nativeMesh.extent/nativeFull.extent)*.7/Math.max(d.width,d.height))),center=surfaceScreenPoint(nativeMesh,p.u,p.v,{...base,zoom,panX:0,panY:0});
  if(!center)throw Error("The selected anchor cannot be framed in this view. Choose Current anatomy camera.");
  appearance("frame-hint").textContent="Selected tattoo anchor centered at "+Math.round(zoom*100)+"% zoom. Rotate anatomy in Body Studio if the tattoo faces away. The project camera and layout are unchanged.";
  return {zoom,panX:-center.x,panY:-center.y};
 }
 function makeOwnedTattooAtlas(){const p=nativePlacements.find(v=>v.id===appearance("tattoo").value&&v.visible);if(!p)throw Error("Choose a visible tattoo for owned ink preview.");const rows=pigmentUI?.catalogSnapshot()||[];if(!rows.some(r=>r.owned))throw Error("Mark inks as owned in Color Studio first.");const original=document.createElement("canvas"),sample=document.createElement("canvas"),recolored=document.createElement("canvas"),atlas=document.createElement("canvas");
  try{original.width=p.image.width;original.height=p.image.height;if(original.width*original.height>4000000)throw Error("Tattoo texture exceeds digital preview budget.");const oc=original.getContext("2d",{willReadFrequently:true});oc.drawImage(p.image,0,0);const scale=Math.min(1,320/Math.max(original.width,original.height));sample.width=Math.max(1,Math.round(original.width*scale));sample.height=Math.max(1,Math.round(original.height*scale));const sc=sample.getContext("2d",{willReadFrequently:true});sc.drawImage(original,0,0,sample.width,sample.height);const palette=inkMapPalette(sc.getImageData(0,0,sample.width,sample.height).data,8),result=recolorTattooReferencePixels(oc.getImageData(0,0,original.width,original.height).data,original.width,original.height,palette,rows);recolored.width=original.width;recolored.height=original.height;recolored.getContext("2d").putImageData(new ImageData(result.rgba,recolored.width,recolored.height),0,0);
   atlas.width=nativeAtlas.width;atlas.height=nativeAtlas.height;drawSurfaceDecals(atlas,nativeFull,nativePlacements.map(v=>v.id===p.id?{...v,image:recolored}:v));return {atlas,mappings:result.mappings};
  }catch(e){atlas.width=atlas.height=1;throw e;}finally{for(const c of [original,sample,recolored])c.width=c.height=1;}}
 function renderBodyAppearance(){
  appearanceRendered=null;appearance("export").disabled=true;
  if(appearanceOwner!==compositionEpoch||!compositionReady||compositionRestoring||compositionOwner!==state.id||!nativeMesh||!nativePlacements.some(p=>p.visible))throw Error("Open a project with a visible anatomical tattoo first.");
  if($("native-material").value==="clay")throw Error("Choose Natural skin study to compare skin colors.");
  const baseline=bodyAppearanceProfile({skin:$("native-uv-skin").value,coverage:100,saturation:100,brightness:100}),profiles=[baseline,studyProfile("a"),studyProfile("b")];
  nativeDraw();if(nativeDirty||!nativeViewer)throw Error("Wait for anatomical rendering to finish.");const framing=appearance("frame").value==="tattoo"?"Tattoo close-up":"Current camera",camera=appearanceCamera();
  let alternate=null,activeAtlas=nativeAtlas;const palettes=["original",appearance("a-palette").value,appearance("b-palette").value];try{if(palettes.includes("owned"))alternate=makeOwnedTattooAtlas();for(const [i,id] of ["current","a","b"].entries()){const c=appearance(id);c.width=nativeCanvas.width;c.height=nativeCanvas.height;const desired=palettes[i]==="owned"?alternate.atlas:nativeAtlas;if(activeAtlas!==desired){nativeViewer.setArtwork(desired);activeAtlas=desired;}nativeViewer.draw({...nativeViewOptions(profiles[i]),...camera});c.getContext("2d").drawImage(nativeCanvas,0,0);if(i)appearance(id+"-palette-hint").textContent=palettes[i]==="owned"?alternate.mappings.map(x=>x.target+" → "+x.pigment.name).join(" · ")+"; digital substitution only.":"Original artwork display colors.";}}
  finally{if(activeAtlas!==nativeAtlas)nativeViewer.setArtwork(nativeAtlas);nativeDraw();if(alternate)alternate.atlas.width=alternate.atlas.height=1;}
  appearanceRendered={profiles,palettes,mappings:alternate?.mappings||[],region:REGION_NAMES[nativeMesh.region],framing,epoch:compositionEpoch};appearance("current-label").textContent=baseline.skin+" · original display settings";appearance("export").disabled=false;appearance("status").textContent="Three actual rendered views · "+framing+". Original layout and artwork unchanged.";
 }
 function refreshAppearance(){try{renderBodyAppearance();}catch(e){appearance("status").textContent=e.message;}}
 $("native-appearance-open").onclick=()=>{if(!compositionReady||compositionRestoring||!nativeMesh||!nativePlacements.some(p=>p.visible)){nativeStatus("Add a visible tattoo before comparing its appearance.");return;}appearanceOwner=compositionEpoch;appearance("frame").value="camera";for(const id of ["a","b"]){appearance(id+"-palette").value="original";appearance(id+"-palette").querySelector('option[value="owned"]').disabled=!(pigmentUI?.catalogSnapshot()||[]).some(r=>r.owned);}const tattoos=nativePlacements.filter(p=>p.visible);appearance("tattoo").replaceChildren(...tattoos.map((p,i)=>new Option((i+1)+". "+p.name,p.id)));const selected=nativeCurrent();if(selected?.visible)appearance("tattoo").value=selected.id;const pigment=pigmentUI?.readProject();appearance("a-skin").value=pigment?.skin||"#90654d";appearance("a-coverage").value=String(pigment?.opacity??100);appearance("a-saturation").value="100";appearance("a-brightness").value="100";appearance("b-skin").value=$("native-uv-skin").value;appearance("b-coverage").value="65";appearance("b-saturation").value="80";appearance("b-brightness").value="100";appearanceDialog.showModal();refreshAppearance();};
 appearance("close").onclick=()=>appearanceDialog.close();appearance("frame").onchange=refreshAppearance;appearance("tattoo").onchange=refreshAppearance;appearance("render").onclick=refreshAppearance;appearance("use-color").onclick=()=>{const p=pigmentUI?.readProject();if(!p)return;appearance("a-skin").value=p.skin;appearance("a-coverage").value=String(p.opacity);appearance("a-saturation").value="100";appearance("a-brightness").value="100";refreshAppearance();};
 for(const id of ["a","b"]){
  appearance(id+"-palette").onchange=refreshAppearance;appearance(id+"-soft").onclick=()=>{appearance(id+"-coverage").value="65";appearance(id+"-saturation").value="75";appearance(id+"-brightness").value="96";refreshAppearance();};
  for(const field of ["skin","coverage","saturation","brightness"])appearance(id+"-"+field).oninput=()=>{appearanceRendered=null;appearance("export").disabled=true;appearance("status").textContent="Update comparison to render these settings.";};
  appearance(id+"-apply").onclick=()=>{try{if(appearanceOwner!==compositionEpoch||!compositionReady||compositionRestoring||compositionOwner!==state.id)throw Error("Project changed. Reopen the appearance study.");const profile=studyProfile(id);$("native-uv-skin").value=profile.skin;nativeDraw();compositionCommit();refreshAppearance();nativeStatus("Applied skin display reference only; original ink and placement unchanged.");}catch(e){appearance("status").textContent=e.message;}};
 }
 appearance("export").onclick=()=>{try{if(!appearanceRendered||appearanceRendered.epoch!==compositionEpoch)throw Error("Update the comparison first.");const {profiles,palettes,region,framing}=appearanceRendered,canvases=["current","a","b"].map(appearance),w=canvases[0].width,h=canvases[0].height,sheet=document.createElement("canvas");sheet.width=w*3;sheet.height=h+132;const g=sheet.getContext("2d");g.fillStyle="#202328";g.fillRect(0,0,sheet.width,sheet.height);g.fillStyle="#f0f0ee";g.font="bold 22px system-ui";g.fillText("INKLITH · Digital appearance study — "+region+" · "+framing,20,30);g.font="16px system-ui";g.fillText("Artist-selected screen colors and display controls, not measured or predicted healing.",20,54);for(let i=0;i<3;i++){const p=profiles[i];g.drawImage(canvases[i],i*w,64);g.fillStyle="#f0f0ee";g.font="16px system-ui";g.fillText((i?"Study "+i:"Current")+" · "+p.skin+" / coverage "+p.coverage+"% / saturation "+p.saturation+"% / brightness "+p.brightness+"%",i*w+10,h+89);g.fillText(palettes[i]==="owned"?"Nearest owned digital ink references · illustrative only":"Original artwork colors",i*w+10,h+110,w-20);}canvasDownload(sheet,"inklith-anatomical-digital-appearance-study.png");}catch(e){appearance("status").textContent=e.message;}};

 for(const id of ["native-uv-skin","native-uv-yaw","native-uv-pitch","native-material","native-detail","native-zoom"])$(id).addEventListener("input",()=>nativeSchedule());
 function nativeZoom(delta){$("native-zoom").value=Math.max(50,Math.min(250,Number($("native-zoom").value)+delta));nativeSchedule();}
 $("native-zoom-in").onclick=()=>nativeZoom(15);$("native-zoom-out").onclick=()=>nativeZoom(-15);$("native-camera-reset").onclick=()=>{nativePanX=nativePanY=0;$("native-zoom").value=100;nativeSchedule();};
 nativeCanvas.addEventListener("wheel",e=>{if(!nativeMesh)return;e.preventDefault();nativeZoom(e.deltaY<0?5:-5);},{passive:false});
 for(const [id,yaw] of [["native-uv-front",0],["native-uv-back",180],["native-uv-left",-90],["native-uv-right",90]])$(id).onclick=()=>{$("native-uv-yaw").value=yaw;$("native-uv-pitch").value=0;nativeSchedule();};
 nativeCanvas.addEventListener("pointerdown",e=>{if(!nativeMesh||!compositionReady||compositionRestoring||nativeOrbit||nativeWarpDrag||e.button>0)return;const ptr=nativePointer(e);if(!ptr)return;e.preventDefault();const hit=pickAnatomyUV(nativeMesh,nativeCamera(ptr.x,ptr.y));let p=nativeCurrent(),grab=null;
 if(nativeMode==="warp"){if(!nativeEditable())return nativeStatus("Select an unlocked tattoo to warp.");const h=nativeWarpHandles.map(h=>({...h,d:Math.hypot((h.x-ptr.x)*ptr.dw/2,(h.y-ptr.y)*ptr.dh/2)})).sort((a,b)=>a.d-b.d)[0];if(!h||h.d>25)return nativeStatus("Drag a visible control point, or use the inspector chart.");nativeWarpIndex=h.i;nativeOrbit={id:e.pointerId,mode:"warp",placement:p.id,index:h.i,patch:extendedTattooChart(nativeFull,p),x:e.clientX,y:e.clientY,moved:false,before:nativeGestureSource(p,"warp")};nativeCanvas.setPointerCapture(e.pointerId);nativeWarpInspector();nativeSchedule();return;}
 if((nativeMode==="move"||nativeMode==="stretch"||nativeMode==="rotate")&&hit){const selected=surfaceDecalAt(nativeAtlas,nativeFull,nativePlacements,hit.u,hit.v);if(selected){nativeActive=selected.id;p=selected;nativeWrite(p);nativeList();nativeSchedule();grab=surfaceScreenPoint(nativeMesh,p.u,p.v,nativeCamera(0,0));}}
 if(["move","stretch","rotate"].includes(nativeMode)&&p?.locked)return nativeStatus("This tattoo is locked. Unlock it in the layer stack.");
 if((nativeMode==="stretch"||nativeMode==="rotate")&&!p)return nativeStatus("Select a tattoo before editing.");
 const d=p&&decalDimensions(p);nativeOrbit={id:e.pointerId,mode:nativeMode,x:e.clientX,y:e.clientY,yaw:Number($("native-uv-yaw").value),pitch:Number($("native-uv-pitch").value),panX:nativePanX,panY:nativePanY,moved:false,hit,selected:!!grab,offsetX:grab?grab.x-ptr.x:0,offsetY:grab?grab.y-ptr.y:0,width:d?.width,height:d?.height,rotation:p?.rotation,placement:p?.id,before:nativeGestureSource(p,nativeMode)};
 nativeCanvas.setPointerCapture(e.pointerId);if(nativeMode==="move"&&p&&!grab&&hit)nativeMoveTo(hit);
 });
 nativeCanvas.addEventListener("pointermove",e=>{const g=nativeOrbit;if(!g||g.id!==e.pointerId)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(!g.moved&&Math.hypot(dx,dy)<4)return;g.moved=true;
 if(g.mode==="orbit"){$("native-uv-yaw").value=((g.yaw+dx*.8+540)%360+360)%360-180;$("native-uv-pitch").value=Math.max(-65,Math.min(65,g.pitch+dy*.4));nativeSchedule();return;}
 const ptr=nativePointer(e);if(!ptr)return;if(g.mode==="pan"){nativePanX=Math.max(-2.5,Math.min(2.5,g.panX+2*dx/ptr.dw));nativePanY=Math.max(-2.5,Math.min(2.5,g.panY-2*dy/ptr.dh));nativeSchedule();return;}const p=nativeCurrent();if(!p||p.id!==g.placement||p.locked)return;
 if(g.mode==="warp"){const hit=pickAnatomyUV(nativeMesh,nativeCamera(ptr.x,ptr.y)),chart=hit&&surfaceToChart(g.patch,hit.u,hit.v);if(chart)nativeWarpUpdate(g.index,...chart);return;}
 if(g.mode==="move"){const hit=pickAnatomyUV(nativeMesh,nativeCamera(ptr.x+g.offsetX,ptr.y+g.offsetY));if(hit)nativeMoveTo(hit);return;}
 if(g.mode==="rotate"){nativeRotate(rotationFromDrag(g.rotation,dx,$("native-rotate-snap").checked),false);return;}
 // Screen deltas converted into model-relative projected size. Lock keeps the initial shape.
 const ratio=nativeMesh.extent/nativeFull.extent/nativeCamera(0,0).zoom,unitX=2*ratio/(1.7*ptr.dw/Math.max(1,nativeCamera(0,0).aspect)),unitY=2*ratio/(1.7*ptr.dh*Math.min(1,nativeCamera(0,0).aspect));
 const w=nativeClamp(g.width+dx*unitX),h=nativeClamp(g.height+dy*unitY);
 if($("native-uv-lock").checked){const axis=Math.abs(dx)>=Math.abs(dy)?"width":"height";Object.assign(p,resizeSurfaceDecal({...p,width:g.width,height:g.height},axis,axis==="width"?w:h,true));}else Object.assign(p,{width:w,height:h});nativeWrite(p);nativeSchedule(true);
 });
 nativeCanvas.addEventListener("pointerup",e=>{const g=nativeOrbit;if(!g||g.id!==e.pointerId)return;nativeOrbit=null;
 if(g.mode==="move"){if(!g.moved&&!g.selected&&g.hit)nativeMoveTo(g.hit);nativeList();nativeStatus(nativeCurrent()?"Tattoo selected. Drag to move or switch to Resize.":"Location selected. Add another tattoo here.");}else if(g.mode==="stretch"&&g.moved)nativeStatus("Tattoo dimensions updated.");else if(g.mode==="rotate"&&g.moved)nativeStatus("Tattoo rotation updated.");if(["move","stretch","rotate","warp"].includes(g.mode))compositionCommit();
 });
 for(const event of ["pointercancel","lostpointercapture"])nativeCanvas.addEventListener(event,e=>{if(nativeOrbit?.id===e.pointerId){const g=nativeOrbit;nativeOrbit=null;if(nativeRestoreGesture(g.before))nativeStatus("Tattoo edit cancelled.");}});
 $("native-uv-save").onclick=()=>{try{if(!nativeMesh)throw Error("Load anatomical mesh first.");const snapshot=compositionSnapshot();download(new Blob([snapshot],{type:"application/json"}),"inklith-surface-layout.json");nativeStatus("Surface placement layout saved locally.");}catch(e){nativeStatus(e.message);}};
 bindFile("native-uv-import",async f=>{if(nativeBusy)return;if(f.size>16500000)throw Error("Layout exceeds 16.5 MB.");nativeBusy=true;const epoch=compositionEpoch,next=[];let adopted=false;try{const data=validateSurfaceLayout(JSON.parse(await f.text()));if(epoch!==compositionEpoch)throw Error("Project changed during layout import.");if(nativePlacements.length&&!confirm("Replace current anatomical tattoo layout?"))return;await nativeLoad();if(epoch!==compositionEpoch)throw Error("Project changed during layout import.");for(const p of data.placements){if(!surfaceAnchor(surfaceTopology(nativeFull),p.u,p.v))throw Error("Saved placement is outside the original anatomical surface.");const im=await imageFromURL(p.image);if(im.width>768||im.height>768)throw Error("Invalid anatomy artwork dimensions.");const image=reducedImage(im);encodedArtwork.set(image,p.image);next.push({...p,image});}if(epoch!==compositionEpoch)throw Error("Project changed during layout import.");nativePlacements.forEach(p=>releaseImage(p.image));nativePlacements=next;adopted=true;nativeActive=null;$("native-uv-region").value=data.region;$("native-uv-skin").value=data.skin;$("native-uv-height").value=(data.bodyHeight/INCH_CM).toFixed(2);nativeDirty=true;nativeSelectRegion();nativeStatus("Surface layout restored.");compositionCommit();}finally{if(!adopted)next.forEach(p=>releaseImage(p.image));nativeBusy=false;}});
 $("export-complete").onclick=async()=>{try{const doc=await documentCapture(structuredClone(state),documentSession);download(new Blob([JSON.stringify(doc)],{type:"application/json"}),doc.artwork.name.replace(/[^a-z0-9_-]+/gi,"-")+".inklith.json");status("Unified project exported: artwork, anatomy and settings.");}catch(e){status("Complete backup failed: "+e.message+" — use artwork and anatomy exports separately.");}};
 $("export-studio-archive").onclick=async()=>{
  const button=$("export-studio-archive");button.disabled=true;
  try{const doc=await documentCapture(structuredClone(state),documentSession),archive=await createProjectArchive(doc);
   download(archive,doc.artwork.name.replace(/[^a-z0-9_-]+/gi,"-")+".inklith.zip");status("Portable project archive exported: artwork, anatomy, settings and saved Motion/Geometry for this revision.");
  }catch(e){status(e.message);}finally{button.disabled=false;}
 };
 bindFile("import-complete",async f=>{
  if(/\.zip$/i.test(f.name)||f.type==="application/zip"){
   if(f.size>PROJECT_ARCHIVE_LIMIT)throw Error("Portable project exceeds 64 MiB.");
   const priorId=state.id,prior=state,archive=await readProjectArchive(new Uint8Array(await f.arrayBuffer()),normalized);
   if(state!==prior||state.id!==priorId)throw Error("Artwork changed during archive validation. Retry restore.");
   if(!confirmReplace())return;
   const next={...archive.doc.artwork,id:uid()},identity=await motionProjectIdentity(next);
   if(identity.revision!==archive.identity.revision)throw Error("Copy changed the archived artwork revision.");
   await importProjectAttachments(identity,archive.motion,archive.studies);
   if(state!==prior)throw Error("Artwork changed while saving archive attachments. Original project retained; retry restore.");
   documentSeed=makeDocument(next,{anatomy:rebindSurfaceArtworkSources(archive.doc.anatomy,archive.identity,identity),settings:archive.doc.settings});replace(next);await documentSession.load;
   status("Portable project restored as a new local project, including its saved studio studies.");return;
  }
  if(f.size>MAX_DOCUMENT_BYTES)throw Error("Unified document exceeds 21.5 MB.");
  const doc=readDocument(JSON.parse(await f.text()),normalized);if(!confirmReplace())return;const next={...doc.artwork,id:uid()},prior=state,anatomy=doc.anatomy&&globalThis.crypto?.subtle?rebindSurfaceArtworkSources(doc.anatomy,await motionProjectIdentity(doc.artwork),await motionProjectIdentity(next)):doc.anatomy;if(state!==prior)throw Error("Artwork changed before restoring project. Retry.");documentSeed=makeDocument(next,{anatomy,settings:doc.settings});replace(next);await documentSession.load;status("Unified project restored as a new local project.");
 });
 for(const id of ["production-units","print-size","print-overlap","print-paper","print-kind","print-mirror","preflight-gap","preflight-stroke","preflight-black","preflight-resolution","preflight-kind","preflight-color","preflight-tolerance","resolution","raster-quality","raster-storage","brush-color","pen-color","background","gray","show-effects","native-material","native-detail","asset-material-strength","asset-light-angle","asset-dither-strength",...ASSET_FIELDS.filter(id=>id!=="asset-pen-tip")])$(id).addEventListener("change",settingsChanged);
 document.addEventListener("keydown",e=>{if($("shape-picker-dialog").open)return;if(e.key==="Escape"&&(rasterSelectionArmed||rasterSelectionDrag||rasterColorSelectionBusy||selectionRefinement)){cancelRasterSelectionGesture();drawRasterSelectionGuide();status("Pixel selection cancelled.");return;}if(e.key==="Escape"&&rasterFillArmed){cancelRasterFill();status("Fill cancelled.");return;}if(e.key==="Escape"&&rasterStroke){cancelRasterStroke();render();return;}if(e.key==="Escape"&&sculptDrag){finishSculptDrag({pointerId:sculptDrag.id},true);return;}if(e.key==="Escape"&&transformDrag){transformDrag=null;render();return;}if(mode==="move"&&!document.body.classList.contains("anatomy-workspace")&&!$("viewport").hidden&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target?.closest?.("input,textarea,select,[contenteditable=true]")&&["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)){const live=$("stage").querySelector("svg");try{const items=transformItems(live);if(!items.length)return;e.preventDefault();const step=e.shiftKey?10:1,dx=(e.key==="ArrowRight"?step:e.key==="ArrowLeft"?-step:0),dy=(e.key==="ArrowDown"?step:e.key==="ArrowUp"?-step:0),delta=[1,0,0,1,dx,dy],svg=parse(state.svg);for(const item of items)lookup(svg,item.id).setAttribute("transform",svgMatrix(transformInParent(delta,item.parent,item.local)));commit({...state,svg:serial(parse(serial(svg)))},selected);}catch(err){status(err.message);}return;}if(!(e.ctrlKey||e.metaKey)||e.altKey||e.defaultPrevented||e.target?.closest?.("input,textarea,select,[contenteditable=true]"))return;const key=e.key.toLowerCase();if(key!=="z"&&key!=="y")return;e.preventDefault();const btn=$(key==="y"||e.shiftKey?"redo":"undo");if(!btn.disabled)btn.click();});
 nativeList();nativeSetMode("move");compositionButtons();
 $("native-uv-export").onclick=()=>{if(!nativeMesh||!nativePlacements.length)return nativeStatus("Add artwork first.");nativeDraw();if(!nativeDirty)canvasDownload(nativeAtlas,"inklith-surface-uv-texture.png");};
 async function printSelectedTattoo(matching=false,target=null,review=false){
  const fromDesk=target!==null,p=fromDesk?nativePlacements.find(q=>q.id===target):nativeCurrent();if(!p||!compositionReady||compositionRestoring||nativeBusy||compositionOwner!==state.id||!exportPlacementPacket)return;
  const owner=state.id,epoch=compositionEpoch,image=p.image,name=p.name,frame=decalDimensions(p),height=nativeHeight(),
    s={width:frame.width*height*10,height:frame.height*height*10},settings=readProductionSettings(),catalog=pigmentUI.catalogSnapshot(),paletteCount=Number($("palette-count").value);
  const base=state,sourceArtwork=p.sourceArtwork,signature=JSON.stringify([name,frame,height]);let printImage=null,proof=null;
  const guard=()=>{
   if(epoch!==compositionEpoch||state.id!==owner||(fromDesk?(fittedPrintTarget!==target||!nativePlacements.includes(p)):nativeCurrent()!==p)||p.image!==image||JSON.stringify([p.name,decalDimensions(p),nativeHeight()])!==signature||JSON.stringify(readProductionSettings())!==JSON.stringify(settings)||JSON.stringify(pigmentUI.catalogSnapshot())!==JSON.stringify(catalog)||Number($("palette-count").value)!==paletteCount||matching&&(state!==base||p.sourceArtwork!==sourceArtwork))throw Error("Selected tattoo, dimensions or print settings changed. Retry; nothing was exported.");
  };
  nativeBusy=true;$("native-uv-print-packet").disabled=$("native-uv-print-source").disabled=true;syncFittedPrintDesk();
  try{
   nativeStatus(review?"Preparing verified matching stencil proof…":"Preparing selected tattoo print packet at its approximate projected frame…");
   const storedPNG=encodedArtwork.get(image)||image.toDataURL("image/png"),sourcePNG=Uint8Array.from(atob(storedPNG.split(",")[1]),c=>c.charCodeAt(0));
   if(matching){
    if(!sourceArtwork)throw Error("No verified editable source for this tattoo. Use the exact snapshot packet.");
    const identity=await motionProjectIdentity(base);guard();
    if(identity.projectId!==sourceArtwork.projectId||identity.revision!==sourceArtwork.revision)throw Error("Editable artwork has changed or belongs to another project. Revise the selected tattoo explicitly, or print its saved snapshot.");
    if(await coreHash(storedPNG)!==sourceArtwork.snapshotSHA256)throw Error("Stored snapshot does not match its capture receipt. Use the exact snapshot or revise.");
    // Verify that this renderer actually reproduces the stored snapshot before
    // using the higher-resolution editable source. Refuse differences rather
    // than confusing a similar thumbnail or altered layout with exact identity.
    proof=await renderMatchingTattoo(base,image.width,image.height,768);guard();
    if(proof.toDataURL("image/png")!==storedPNG)throw Error("This renderer cannot reproduce the exact stored snapshot. Use the saved snapshot or revise it explicitly.");
    releaseImage(proof);proof=null;
    const ratio=Math.max(image.width,image.height)/Math.min(image.width,image.height),floorScale=Math.max(300*s.width/25.4/image.width,300*s.height/25.4/image.height),
      longest=Math.max(image.width,image.height),edge=Math.min(4500,Math.floor(Math.sqrt(10000000*ratio)),Math.max(768,Math.ceil(longest*floorScale))),
      fw=Math.max(1,Math.round(image.width*edge/longest)),fh=Math.max(1,Math.round(image.height*edge/longest));
    if(fw<=image.width&&fh<=image.height)throw Error("The saved snapshot already meets this bounded print size. Use the exact snapshot packet.");
    printImage=await renderMatchingTattoo(base,fw,fh,edge);guard();
   }
   if(review){guard();if(document.body.dataset.activePanel!=="print")throw Error("Print workspace changed. Reopen the proof.");fittedPrintShowProof=true;renderFittedStencilProof(p,printImage||image,s,settings,matching);if(isPhone()&&document.body.dataset.phoneSheet==="controls")setPhoneSheet("split");nativeStatus("Matching artwork proof prepared. Export matching artwork to use this source; changes return to the saved placement proof.");return;}
   const result=await exportPlacementPacket({name,image,sourcePNG,s,settings,catalog,paletteCount,guard,printImage});
   guard();download(result.blob,(name.replace(/[^a-z0-9_-]+/gi,"-").replace(/^-+|-+$/g,"")||"selected-tattoo") +(matching?".matching-print.zip":".placement-print.zip"));
   nativeStatus("Selected tattoo packet exported · "+(s.width/25.4).toFixed(2)+" × "+(s.height/25.4).toFixed(2)+" in (flat projected frame) · "+result.ppi.map(n=>Math.round(n)).join(" × ")+(matching?" rendered ppi":" source ppi")+" · "+result.pages+" page(s). Check 50 mm bar and actual fit.");
  }catch(e){nativeStatus((review?"Stencil proof not prepared: ":"Selected tattoo packet not exported: ")+e.message);}finally{if(proof)releaseImage(proof);if(printImage)releaseImage(printImage);nativeBusy=false;nativeList();}
 }
 $("native-uv-print-packet").onclick=()=>printSelectedTattoo(false);
 $("native-uv-print-source").onclick=()=>printSelectedTattoo(true);
 $("native-uv-view-export").onclick=()=>{if(nativeMesh){nativeDraw();if(!nativeDirty)canvasDownload(nativeCanvas,"inklith-surface-preview.png");}};

 for(const panel of ["color","geometry","linework"]){const section=document.querySelector('[data-panel="'+panel+'"]');for(const heading of [...section.children].filter(el=>el.tagName==="H3")){const title=heading.textContent,details=document.createElement("details"),summary=document.createElement("summary");details.className="inspector-module";details.open=["Sculptural ramp","Lineweight Sculptor","Lineweight architecture"].includes(title);summary.textContent=title;heading.replaceWith(details);details.append(summary);while(details.nextSibling&&!(details.nextSibling.nodeType===1&&["H3","DETAILS"].includes(details.nextSibling.tagName)))details.append(details.nextSibling);}}

 // Phone shell: no cloned form state, no extra API calls, no change to the artwork document.
 function defaultPhoneSheet(w,tab){return w==="ai"?"controls":((w==="studio"&&tab==="layers")||(document.body.classList.contains("experience")&&tab==="project"))?"canvas":"split";}
 function phoneRoute(w,tab,route){if(!phoneShellReady||!isPhone()||!$("phone-sheet"))return;const b=document.body;
  if(route||!b.dataset.phoneSheet){const next=defaultPhoneSheet(w,tab);b.dataset.phoneSheet=next;b.classList.toggle("mobile-controls-closed",next==="canvas");}
 }
 function setPhoneSheet(next){if(!phoneShellReady||!isPhone()||!$("phone-sheet")||!["canvas","split","controls"].includes(next))return;
  const b=document.body;b.dataset.phoneSheet=next;b.classList.remove("focus","inspector-collapsed");b.classList.toggle("mobile-controls-closed",next==="canvas");
  mobileChrome(activeWorkspace,activeTabs[activeWorkspace]);resizeCanvas();
 }
 function syncPhoneChrome(){const group=$("phone-sheet");if(!phoneShellReady||!group)return;const b=document.body;
  if(!isPhone()){delete b.dataset.phoneSheet;b.classList.remove("phone-shell","phone-quick-director");restorePhonePrompt();return;}
  b.classList.add("phone-shell");const closed=b.classList.contains("mobile-controls-closed");
  if(closed)b.dataset.phoneSheet="canvas";else if(!["split","controls"].includes(b.dataset.phoneSheet))b.dataset.phoneSheet=defaultPhoneSheet(activeWorkspace,activeTabs[activeWorkspace])==="controls"?"controls":"split";
  for(const btn of group.querySelectorAll("button[data-sheet]"))btn.setAttribute("aria-pressed",String(btn.dataset.sheet===b.dataset.phoneSheet));
  const drag=$("phone-sheet-handle");if(drag)drag.setAttribute("aria-label","Change control sheet; swipe up to expand or down to collapse");
  updatePhoneDirector();syncPhoneActions();
 }
 function restorePhonePrompt(){if(document.body.classList.contains("experience")&&document.body.dataset.activePanel==="ai")return;const marker=$("phone-prompt-origin"),prompt=$("ai-prompt")?.closest("label");if(marker&&prompt&&marker.nextElementSibling!==prompt)marker.after(prompt);}
 function updatePhoneDirector(){const b=document.body,button=$("phone-director-settings");if(!button)return;
  const advanced=$("ai-workflow").value==="advanced",quick=isPhone()&&!advanced&&button.dataset.expanded!=="true";
  b.classList.toggle("phone-quick-director",quick);button.setAttribute("aria-expanded",String(!quick));button.textContent=quick?"All artistic settings":"Compact brief";
  button.disabled=advanced;
  const prompt=$("ai-prompt").closest("label"),task=$("ai-mode").closest("label");
  if(b.classList.contains("experience")&&b.dataset.activePanel==="ai")return;
  if(isPhone()&&task.nextElementSibling!==prompt)task.after(prompt);else if(!isPhone())restorePhonePrompt();
 }
 function syncPhoneActions(){const row=$("phone-context-actions");if(!phoneShellReady||!row||!isPhone())return;
  const panel=activeTabs[activeWorkspace],review=!$("review-board").hidden;
  let actions=[];
  if(review)actions=[["review-close","Canvas"],["review-refine","Refine"],["review-apply","Apply"]];
  else if(panel==="body3d")actions=[["native-uv-capture","Add tattoo"],["native-mode-move","Move"],["native-mode-orbit","Orbit"],["native-mode-stretch","Resize"],["native-mode-rotate","Rotate"],["native-mode-pan","Pan"],["native-mode-warp","Warp"]];
  else if(activeWorkspace==="studio")actions=selected?[["select-mode","Select"],["move-mode","Transform"],["layer-geometry","Geometry"],["duplicate","Duplicate"],["pan-mode","Navigate"],["mobile-tools","All tools"]]:[["select-mode","Select"],["draw-mode","Draw"],["brush-mode","Brush"],["pan-mode","Navigate"],["mobile-tools","All tools"]];
  else if(activeWorkspace==="ai")actions=[["phone-brief-action","Brief"],["review-open","Review"],["ai-submit","Generate"]];
  else if(stageFor(panel)==="artwork")actions=[["select-mode","Select"],["pan-mode","Navigate"],["mobile-tools","Tools"]];
  const key=actions.map(a=>a[0]).join("|");if(row.dataset.key!==key){row.dataset.key=key;row.replaceChildren(...actions.map(([id,name])=>{const btn=document.createElement("button");btn.type="button";btn.dataset.source=id;btn.textContent=name;btn.onclick=()=>{
    if(id==="phone-brief-action"){setPhoneSheet("controls");$("ai-prompt").focus({preventScroll:true});return;}
    if(id==="ai-submit"){setPhoneSheet("controls");return $("ai-submit").click();}
    const source=$(id);if(!source||source.disabled||source.hidden)return;
    source.click();if(id==="layer-geometry"||id==="brush-mode")setPhoneSheet("split");
    if(id==="review-open")setPhoneSheet("canvas");
   };return btn;}));}
  for(const btn of row.children){const id=btn.dataset.source,source=$(id);btn.hidden=id==="review-open"&&(!source||source.hidden)||id==="review-refine"&&source?.hidden;btn.disabled=id!=="phone-brief-action"&&(!source||source.disabled);const pressed=source?.getAttribute("aria-pressed");if(pressed!==null&&pressed!==undefined)btn.setAttribute("aria-pressed",pressed);else btn.removeAttribute("aria-pressed");}
  row.hidden=!actions.length;
 }
 function installPhoneShell(){
  const ai=document.querySelector('[data-panel="ai"]'),group=$("phone-sheet"),handle=$("phone-sheet-handle");
  for(const btn of group.querySelectorAll("button[data-sheet]")){btn.setAttribute("aria-controls","studio-inspector");btn.onclick=()=>setPhoneSheet(btn.dataset.sheet);}
  let swipe=null,suppressClick=false;
  handle.addEventListener("pointerdown",e=>{if(!isPhone()||e.button>0||swipe)return;swipe={id:e.pointerId,y:e.clientY};handle.setPointerCapture(e.pointerId);});
  handle.addEventListener("pointerup",e=>{if(swipe?.id!==e.pointerId)return;const dy=e.clientY-swipe.y;swipe=null;if(Math.abs(dy)<30)return;suppressClick=true;const states=["canvas","split","controls"],i=states.indexOf(document.body.dataset.phoneSheet);setPhoneSheet(states[Math.max(0,Math.min(2,i+(dy<0?1:-1)))]);});
  for(const type of ["pointercancel","lostpointercapture"])handle.addEventListener(type,()=>{swipe=null;});
  handle.onclick=()=>{if(suppressClick){suppressClick=false;return;}setPhoneSheet(document.body.dataset.phoneSheet==="controls"?"split":"controls");};
  handle.addEventListener("pointerdown",()=>{suppressClick=false;});
  const marker=$("phone-prompt-origin"),settings=$("phone-director-settings");
  settings.onclick=()=>{settings.dataset.expanded=String(settings.dataset.expanded!=="true");updatePhoneDirector();};
  // Fold only supplementary artistic controls; finish, workflow, privacy and paid actions remain visible.
  const start=[...ai.children].find(el=>el.tagName==="H3"&&el.textContent.trim()==="Artistic controls"),end=marker;
  if(start){start.before(settings);for(let el=start;el&&el!==end;el=el.nextElementSibling)el.classList.add("phone-artistic-detail");}
  $("ai-workflow").addEventListener("change",updatePhoneDirector);
  const media=matchMedia("(max-width: 600px)");media.addEventListener?.("change",()=>{if(!isPhone()){syncPhoneChrome();mobileChrome(activeWorkspace,activeTabs[activeWorkspace],true);}else{phoneRoute(activeWorkspace,activeTabs[activeWorkspace],true);mobileChrome(activeWorkspace,activeTabs[activeWorkspace]);}resizeCanvas();});
  // Reflect source button changes rather than maintaining a second editing state.
  let pending=false;const observer=new MutationObserver(()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;syncPhoneActions();});});
  for(const id of ["review-board","review-open","review-refine","review-apply","ai-submit","mobile-tools","duplicate","layer-geometry","native-uv-capture","native-mode-move","native-mode-orbit","native-mode-stretch","native-mode-rotate","native-mode-pan","native-mode-warp","select-mode","move-mode","draw-mode","brush-mode","pan-mode"])if($(id))observer.observe($(id),{attributes:true,attributeFilter:["hidden","disabled","aria-pressed"]});
  if(typeof ResizeObserver==="function"){const ro=new ResizeObserver(()=>{if(isPhone())resizeCanvas();});ro.observe($("viewport"));}
  // Camera-only touch navigation in Body Studio: never intercept Move, Stretch, Rotate or Warp.
  const touches=new Map();let cameraStart=null;
  const snap=()=>{const points=[...touches.values()];if(!points.length){cameraStart=null;return;}const p=points.length===1?{...points[0],d:0}:viewPair(points[0],points[1]);cameraStart={...p,mode:nativeMode,yaw:Number($("native-uv-yaw").value),pitch:Number($("native-uv-pitch").value),zoom:Number($("native-zoom").value),panX:nativePanX,panY:nativePanY};};
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  nativeCanvas.addEventListener("pointerdown",e=>{if(e.pointerType!=="touch"||(!touches.size&&(!["orbit","pan"].includes(nativeMode)||!nativeMesh||!compositionReady||compositionRestoring||nativeOrbit)))return;e.preventDefault();e.stopImmediatePropagation();if(touches.size>=2||(touches.size&&nativeMode!==cameraStart?.mode))return;nativeCanvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY});snap();},{capture:true});
  nativeCanvas.addEventListener("pointermove",e=>{if(!touches.has(e.pointerId)||!cameraStart)return;e.preventDefault();e.stopImmediatePropagation();touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(nativeMode!==cameraStart.mode)return;const points=[...touches.values()],p=points.length===1?points[0]:viewPair(points[0],points[1]),dx=p.x-cameraStart.x,dy=p.y-cameraStart.y,rect=nativeCanvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
   if(points.length===2&&cameraStart.d>=4){$("native-zoom").value=clamp(Math.round(cameraStart.zoom*p.d/cameraStart.d),50,250);nativePanX=clamp(cameraStart.panX+2*dx/rect.width,-2.5,2.5);nativePanY=clamp(cameraStart.panY-2*dy/rect.height,-2.5,2.5);}
   else if(cameraStart.mode==="orbit"){$("native-uv-yaw").value=((cameraStart.yaw+dx*.8+540)%360+360)%360-180;$("native-uv-pitch").value=clamp(cameraStart.pitch+dy*.4,-65,65);}
   else{nativePanX=clamp(cameraStart.panX+2*dx/rect.width,-2.5,2.5);nativePanY=clamp(cameraStart.panY-2*dy/rect.height,-2.5,2.5);}nativeSchedule();
  },{capture:true});
  for(const type of ["pointerup","pointercancel","lostpointercapture"])nativeCanvas.addEventListener(type,e=>{if(touches.delete(e.pointerId)){e.stopImmediatePropagation();snap();}},{capture:true});
  phoneShellReady=true;syncPhoneChrome();
 }
 installPhoneShell();

 setPanel("layers");init().catch(e=>{status("Studio startup failed: "+e.message+" — reload or export a backup if possible.");});
})();
