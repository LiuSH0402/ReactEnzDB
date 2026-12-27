import { headers } from "next/headers";
import { publicRecordValues } from "./publicRecordValues";

export async function historicalRecordIds() {
  return (await headers()).get("x-reactenzdb-record-ids") === "historical";
}

export async function apiRecordValues<T>(value: T): Promise<T> {
  return await historicalRecordIds() ? value : publicRecordValues(value);
}
