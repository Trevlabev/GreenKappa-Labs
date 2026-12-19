// Strict SVG path-data scanner for generated geometry. No evaluation or resource access.
// Only unambiguous typographical/whitespace normalization; never invent coordinates.
const COMMAND=/^[MmLlHhVvCcSsQqTtAaZz]$/;
const ARITY={M:2,L:2,H:1,V:1,C:6,S:4,Q:4,T:2,A:7,Z:0};
const NUM=/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/y;
export function normalizePathData(input){
 if(typeof input!=="string"||input.length>3000000)throw Error("Path data is missing or exceeds the size limit.");
 const s=input.replace(/[−–﹣－]/g,"-").replace(/＋/g,"+").replace(/，/g,",").replace(/\\[nrt]/g," ").replace(/\s+/gu," ").trim();
 let i=0,cmd=null,first=true,groups=0;const out=[];
 const error=reason=>{throw Error(reason+" at path character "+(i+1)+(cmd?" ("+cmd+")":"")+".");};
 const ws=()=>{while(s[i]===" ")i++;};
 const separator=allowComma=>{ws();if(s[i]===","){if(!allowComma)error("Unexpected comma");i++;ws();if(s[i]===",")error("Repeated comma");}};
 const number=(flag=false,nonnegative=false)=>{
  if(flag){if(s[i]!=="0"&&s[i]!=="1")error("Arc flag must be 0 or 1");return s[i++];}
  NUM.lastIndex=i;const m=NUM.exec(s);if(!m)error("Expected a numeric coordinate");
  const n=Number(m[0]);if(!Number.isFinite(n)||Math.abs(n)>1e9||nonnegative&&n<0)error("Coordinate or arc radius outside supported bounds");
  i=NUM.lastIndex;return m[0];
 };
 if(!s)error("Empty path");
 while(i<s.length){
  ws();if(i===s.length)break;
  let explicit=false;
  if(COMMAND.test(s[i])){cmd=s[i++];explicit=true;if(first&&cmd.toUpperCase()!=="M")error("Path must begin with M or m");}
  else if(!cmd||first)error("Expected a path command");
  if(cmd.toUpperCase()==="Z"){
   if(!explicit)error("Expected a new command after closepath");
   out.push(cmd);cmd=null;first=false;continue;
  }
  const upper=cmd.toUpperCase(),n=ARITY[upper],values=[];
  for(let j=0;j<n;j++){
   separator(j>0||!explicit);
   values.push(number(upper==="A"&&(j===3||j===4),upper==="A"&&(j===0||j===1)));
  }
  out.push(cmd+values.join(" "));first=false;groups++;
  if(groups>200000)error("Too many path segments");
  if(upper==="M")cmd=cmd==="M"?"L":"l";
 }
 if(first||!groups)error("Path contains no coordinates");
 return out.join(" ");
}
export function isValidPathData(value){try{normalizePathData(value);return true;}catch{return false;}}
