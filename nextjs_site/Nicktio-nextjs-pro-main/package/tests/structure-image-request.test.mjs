import assert from "node:assert/strict";
import test from "node:test";
import { readStructureImage, StructureImageError, MAX_STRUCTURE_IMAGE_BYTES, createStructureImageLimiter } from "../src/lib/structureImageRequest.mjs";
const request = (body, headers = {}) => new Request("http://reactenzdb.example/api/structure/recognize", { method: "POST", body, headers: { "Content-Type": "image/png", ...headers }, duplex: "half" });

test("image request preserves uploaded bytes and permits a matching browser origin", async () => {
  const result = await readStructureImage(request(new Uint8Array([137,80,78,71]), { Origin: "http://reactenzdb.example" }));
  assert.equal(result.contentType, "image/png");
  assert.deepEqual([...result.bytes], [137,80,78,71]);
});
test("unsupported formats, empty uploads and cross-origin uploads are rejected", async () => {
  for (const [input,status] of [[request("text", { "Content-Type": "image/svg+xml" }),415], [request(""),400], [request("image", { Origin: "http://elsewhere.example" }),403]]) {
    await assert.rejects(readStructureImage(input), error => error instanceof StructureImageError && error.status === status);
  }
});
test("streamed upload size is bounded even if Content-Length understates the body", async () => {
  const stream = new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array(MAX_STRUCTURE_IMAGE_BYTES)); controller.enqueue(new Uint8Array(1)); controller.close(); } });
  await assert.rejects(readStructureImage(request(stream, { "Content-Length": "1" })), error => error.status === 413);
});
test("recognition admission is limited per client and resets after the window", () => {
  const allowed = createStructureImageLimiter();
  assert.equal(allowed("client-a",0),true); assert.equal(allowed("client-a",1),true); assert.equal(allowed("client-a",2),true);
  assert.equal(allowed("client-a",3),false); assert.equal(allowed("client-b",3),true); assert.equal(allowed("client-a",60_001),true);
});
