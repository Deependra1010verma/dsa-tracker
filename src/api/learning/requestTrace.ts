// Each scenario reserves twelve stable chapter positions. Append scenarios without renumbering.
export const requestStride=12;
export const requestLengths=[12,6,6,1,10,10,8,12] as const;
export function validRequestChapter(value:number) {
  return Number.isInteger(value) && value>=0 &&
    value%requestStride<requestLengths[Math.floor(value/requestStride)];
}
