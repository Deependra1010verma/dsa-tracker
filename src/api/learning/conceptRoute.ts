export const conceptRoute = (id: string) =>
  "#theory/" + (id.startsWith("oop:") ? "java" : id.split(":")[0]) + "/" + id;
