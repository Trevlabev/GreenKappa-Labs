// Original, deterministic vector studies. No copied artwork or AI calls.
// Coordinates in a shared 400 x 400 artboard. Groups are complete objects in paint order.
const p=(d,fill,more={})=>({d,fill,stroke:"#20182b","stroke-width":5,...more});
const g=(name,...paths)=>({name,paths});
const study=(id,title,focus,groups,material)=>({id,title,focus,groups,material});
export const ART_STUDIES=[
study("helmet","Angular visor helmet","Angular planes, tapered highlight, layered respirator",[
g("shell",p("M69 174Q74 55 185 42Q307 30 338 152L318 254 270 319 113 304 51 242Z","#49345e"),p("M85 155L132 78 245 59 299 101 259 124 157 119Z","#9275b2")),
g("visor",p("M92 171L180 137 283 149 309 187 273 223 173 211 105 238Z","#182639"),p("M110 178L178 151 265 161 239 176 160 172Z","#9ce5ea",{"stroke":"none"})),
g("respirator",p("M160 219L229 208 272 245 249 300 163 308 122 262Z","#6a527c"),p("M174 237L224 230 242 250 212 280 172 277Z","#25192f"))],["shell",0]),
study("character","Elastic ghost","Expressive silhouette and internal line-weight hierarchy",[
g("body",p("M90 163L64 58 151 110Q198 77 247 108L336 61 309 165Q365 242 295 315L260 344 221 313 164 344 130 311Q42 289 90 163Z","#8454bd",{"stroke-width":9})),
g("face",p("M99 168Q143 135 177 185L112 197Z","#f2d8a8"),p("M219 182Q270 124 305 169L285 204Z","#f2d8a8"),p("M115 224Q199 246 290 210Q270 315 194 306Q144 301 115 224Z","#2d193b"),p("M137 234L169 241 153 264Z","#fff0d2",{"stroke-width":3}),p("M221 246L255 235 242 267Z","#fff0d2",{"stroke-width":3})),
g("hand",p("M62 242Q15 202 35 176Q52 169 67 196Q54 156 76 158Q94 166 100 210L134 247Q128 278 96 282Z","#a76bd4"))],["body",0]),
study("skull","Fractured porcelain skull","Compound openings, bone contour and negative space",[
g("cranium",p("M70 174Q58 62 191 44Q326 34 336 160Q340 233 276 257L270 316 137 325 128 266Q74 249 70 174Z M101 180Q101 137 146 136Q184 143 174 181Q158 213 119 205Z M227 176Q225 134 272 135Q311 150 299 184Q276 216 238 203Z M190 211L211 183 232 218 211 233Z","#e6cfc3",{"fill-rule":"evenodd","stroke-width":7})),
g("jaw",p("M137 267L172 281 243 278 270 258 265 325 229 353 167 348 137 323Z","#c0a3aa"),p("M168 290L170 324M198 286L199 329M228 285L229 323","none",{"stroke-width":4})),
g("fracture",p("M218 49L199 85 216 107 195 137 209 160","none",{"stroke":"#694b70","stroke-width":4}))],["cranium",0]),
study("occlusion","Hand and oracle card","Full hidden geometry and recoverable paint order",[
g("card",p("M127 68L279 44 323 271 167 300Z","#235a76",{"stroke-width":7}),p("M209 99L235 146 269 164 233 186 217 240 192 190 161 170 193 145Z","#80dbd5",{"stroke-width":3})),
g("palm",p("M100 289Q59 257 68 215L99 179Q119 168 133 189L154 232 189 185Q208 174 222 191L219 234 254 210Q274 216 270 235L244 287 194 345 132 342Z","#c58b79",{"stroke-width":7})),
g("fingers",p("M138 239Q154 211 183 213L244 188Q274 186 274 204Q271 215 247 226L190 254 169 278Z","#efb29b"),p("M174 272L253 236Q277 229 283 246Q288 259 258 271L202 300Z","#e9a88e"))],["card",0]),
study("glass","Translucent prism","Partial alpha, overlapping optical planes",[
g("backplate",p("M84 88L309 76 330 299 71 320Z","#4e326c")),
g("glass",p("M154 52L286 99 314 243 205 343 99 220Z","#64c9df",{"fill-opacity":0.45,"stroke":"#a9f5ef"}),p("M154 52L205 343 99 220Z","#a8eef3",{"fill-opacity":0.24,"stroke":"none"}),p("M154 52L286 99 205 343Z","#d594ec",{"fill-opacity":0.32,"stroke":"none"})),
g("glint",p("M283 101L296 124 315 128 297 139 287 166 277 139 259 129 277 121Z","#fff4db",{"stroke":"none"}))],["backplate",0]),
study("armor","Faceted armor plate","Angular occlusion masses and dimensional facets",[
g("plate",p("M49 118L180 39 336 105 302 291 207 350 62 281Z","#a17d4e",{"stroke-width":8}),p("M65 122L181 59 304 112 247 142 177 100Z","#e6c788"),p("M247 142L304 112 283 277 206 325 210 260Z","#59405b"),p("M82 263L210 260 206 325 77 279Z","#302435")),
g("bolts",p("M94 151a12 12 0 1 0 24 0a12 12 0 1 0 -24 0Z","#ead2a5"),p("M265 256a12 12 0 1 0 24 0a12 12 0 1 0 -24 0Z","#ead2a5"))],["plate",0]),
study("fabric","Twisted ribbon","Elastic curves and layered folds",[
g("rear fold",p("M56 80C170 10 304 122 330 208C284 178 257 184 202 238C134 301 67 259 40 211C106 208 126 169 56 80Z","#562d67")),
g("front fold",p("M52 92C128 151 248 56 331 112C287 159 257 223 271 306L206 352 189 262C116 280 61 233 52 92Z","#be476b",{"stroke-width":7}),p("M73 131C156 180 227 101 289 115C236 147 217 211 215 258C146 260 104 228 73 131Z","#e88394")),
g("crease",p("M206 352Q184 284 215 258L271 306Z","#38233b"))],["front fold",0]),
study("linework","Fine botanical ornament","Thin strokes, openings and small silhouette details",[
g("stem",p("M197 355C140 270 240 222 198 139S221 66 223 41","none",{"stroke":"#241b30","stroke-width":9})),
g("leaves",p("M197 242Q88 253 64 165Q159 157 197 242Z","#47918b",{"stroke-width":3}),p("M211 188Q312 199 333 105Q238 112 211 188Z","#47918b",{"stroke-width":3}),p("M203 120Q115 111 123 39Q194 53 203 120Z","#47918b",{"stroke-width":3})),
g("veins",p("M76 177Q147 200 190 237M324 117Q263 143 216 184M130 51L199 116","none",{"stroke-width":2}))],["leaves",0]),
study("blackwork","Negative-space moth","High-contrast topology and interior apertures",[
g("wings",p("M195 159Q126 49 37 80Q18 178 88 220Q51 280 99 337Q163 316 200 243Q237 316 301 337Q349 280 312 220Q382 178 363 80Q274 49 205 159Z M65 104Q126 108 155 168Q89 164 65 104Z M245 168Q274 108 335 104Q311 164 245 168Z M97 267Q128 237 164 233Q151 277 113 304Z M236 233Q272 237 303 267L287 304Q249 277 236 233Z","#211827",{"fill-rule":"evenodd","stroke-width":6})),
g("body",p("M185 127Q200 110 215 127L221 235 200 301 179 235Z","#775e80"),p("M191 130Q155 72 134 57M209 130Q245 72 266 57","none",{"stroke-width":5}))],["wings",0]),
study("composition","Oracle reliquary","Multi-object hierarchy, material contrast and occlusion",[
g("halo",p("M200 27A170 170 0 1 1 200 367A170 170 0 1 1 200 27Z M200 54A143 143 0 1 0 200 340A143 143 0 1 0 200 54Z","#b49b68",{"fill-rule":"evenodd","stroke-width":3})),
g("left card",p("M51 102L153 78 188 248 86 272Z","#524991"),p("M108 117L134 155 161 161 139 183 130 227 111 184 84 174 104 155Z","#b5e8df",{"stroke":"none"})),
g("mask",p("M128 106Q201 39 272 106L300 198 259 269 203 297 146 267 102 194Z","#e9d6cd",{"stroke-width":7}),p("M124 169L186 154 179 191 140 201Z","#392c4b"),p("M217 154L279 169 261 201 222 191Z","#392c4b"),p("M183 236Q201 217 220 236L201 257Z","#a05e82")),
g("right card",p("M264 173L350 193 316 344 230 324Z","#2e8596"),p("M287 208L303 246 328 267 298 274 277 309 270 273 247 255 275 243Z","#f3c8a8",{"stroke":"none"})),
g("foreground ribbon",p("M56 278Q168 320 254 278L335 301 287 345Q152 377 49 317Z","#a94a75"),p("M64 291Q164 332 256 291L284 305Q171 351 63 306Z","#e68da5",{"stroke":"none"}))],["mask",0])
];
