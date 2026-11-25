import { conflict } from "./errors";
import { searchKey } from "./normalize";

/**
 * Throws a Persian 409 on `field` when `name` equals one of `others` after folding Arabic/Persian
 * letters, digits, ZWNJ and case («علي» = «علی»). DB unique indexes remain the last line of defence.
 */
export function assertDistinctName(others: string[], name: string, message: string, field = "name") {
  const key = searchKey(name);
  if (others.some((o) => searchKey(o) === key)) throw conflict(message, { [field]: "این مقدار تکراری است" });
}
