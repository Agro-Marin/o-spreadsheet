export function createEmptyStructure(node: string | number | any) {
  if (typeof node === "string") {
    return {};
  } else if (typeof node === "number") {
    return [];
  }
  throw new Error(`Cannot create new node`);
}
