const entities: Record<string,string> = { amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',alpha:'α',beta:'β',gamma:'γ',delta:'δ',Delta:'Δ',micro:'µ',minus:'−',rarr:'→',harr:'↔' };
const sub: Record<string,string> = Object.fromEntries([..."0123456789+-=()n"].map((c,i)=>[c,[..."₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₙ"][i]]));
const sup: Record<string,string> = Object.fromEntries([..."0123456789+-=()n"].map((c,i)=>[c,[..."⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿ"][i]]));
/** Source notation becomes plain Unicode text; source HTML is never executed. */
export function chemicalText(value: string): string {
  let text=value.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
  text=text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(match,key:string)=>{
    if(key.startsWith('#')){const code=key[1]?.toLowerCase()==='x'?parseInt(key.slice(2),16):Number(key.slice(1));return code>0&&code<=0x10ffff&&!(code>=0xd800&&code<=0xdfff)?String.fromCodePoint(code):match;}
    return entities[key]??match;
  });
  text=text.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
  text=text.replace(/<(sub|sup)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi,(_match,tag:string,content:string)=>[...content.replace(/<\/?[a-z][^>]*>/gi,'')].map(c=>(tag.toLowerCase()==='sub'?sub:sup)[c==='−'?'-':c]??c).join(''));
  return text.replace(/<\/?[a-z][^>]*>/gi,'').replace(/\s+/g,' ').trim();
}
