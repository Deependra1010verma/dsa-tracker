export const designTopics=["lld:uml","lld:reservation","lld:state","lld:strategy","lld:refactoring","lld:boundaries"];
export function designChapter(n:number){
 return Number.isInteger(n)&&n>=0&&n<48&&n%8<(n<24?5:3);
}
