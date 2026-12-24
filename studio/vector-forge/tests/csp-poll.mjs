// Browser tests must exercise the production CSP rather than bypass it.
// Playwright waitForFunction internally uses eval in the page's main world on
// the pinned CI browser. Poll explicit DevTools evaluate calls from Node instead.
export async function waitForPredicate(page,predicate,arg,options={}){
 const deadline=Date.now()+(options.timeout??30000);
 for(;;){if(await page.evaluate(predicate,arg))return;if(Date.now()>=deadline)throw Error("Timed out waiting for browser predicate");await new Promise(r=>setTimeout(r,40));}
}
