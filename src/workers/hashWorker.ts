import { md5, sha1 } from "@noble/hashes/legacy.js";
import { sha256, sha512 } from "@noble/hashes/sha2.js";
import { sha3_256, sha3_512 } from "@noble/hashes/sha3.js";
import { bytesToHex } from "@noble/hashes/utils.js";

export type HashAlgorithm =
  | "md5"
  | "sha1"
  | "sha256"
  | "sha512"
  | "sha3-256"
  | "sha3-512";

export type HashResults = Partial<Record<HashAlgorithm, string>>;

interface HashMessage {
  id: number;
  type: "hashText" | "hashFile";
  algorithms: HashAlgorithm[];
  payload: string | File;
}

const CHUNK_SIZE = 4 * 1024 * 1024;
const textEncoder = new TextEncoder();

self.onmessage = async (event: MessageEvent<HashMessage>) => {
  const { id, type, algorithms, payload } = event.data;

  try {
    if (!Array.isArray(algorithms) || algorithms.length === 0) {
      self.postMessage({ id, type: "success", results: {} });
      return;
    }

    if (type === "hashText" && typeof payload === "string") {
      const results = hashText(algorithms, payload);
      self.postMessage({ id, type: "success", results });
      return;
    }

    if (type === "hashFile" && payload instanceof File) {
      await hashFile(id, algorithms, payload);
      return;
    }

    throw new Error("Invalid hashing task payload");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Processing error";
    self.postMessage({ id, type: "error", error: message });
  }
};

function hashText(algorithms: HashAlgorithm[], text: string): HashResults {
  const bytes = textEncoder.encode(text);
  const results: HashResults = {};

  for (let i = 0; i < algorithms.length; i += 1) {
    const algorithm = algorithms[i];
    const hasher = createHasher(algorithm);
    hasher.update(bytes);
    results[algorithm] = bytesToHex(hasher.digest());
  }

  return results;
}

async function hashFile(
  id: number,
  algorithms: HashAlgorithm[],
  file: File
): Promise<void> {
  const hashers = algorithms.map((algorithm) => ({
    algorithm,
    hasher: createHasher(algorithm),
  }));

  let offset = 0;
  let lastProgress = -1;
  const totalSize = file.size;

  while (offset < totalSize) {
    const sliceEnd = Math.min(offset + CHUNK_SIZE, totalSize);
    const chunk = new Uint8Array(await file.slice(offset, sliceEnd).arrayBuffer());

    for (let i = 0; i < hashers.length; i += 1) {
      hashers[i].hasher.update(chunk);
    }

    offset = sliceEnd;
    const progress = Math.round((offset / totalSize) * 100);
    if (progress !== lastProgress) {
      lastProgress = progress;
      self.postMessage({ id, type: "progress", progress });
    }
  }

  const results: HashResults = {};
  for (let i = 0; i < hashers.length; i += 1) {
    const { algorithm, hasher } = hashers[i];
    results[algorithm] = bytesToHex(hasher.digest());
  }

  self.postMessage({ id, type: "success", results });
}

function createHasher(algorithm: HashAlgorithm) {
  switch (algorithm) {
    case "md5":
      return md5.create();
    case "sha1":
      return sha1.create();
    case "sha256":
      return sha256.create();
    case "sha512":
      return sha512.create();
    case "sha3-256":
      return sha3_256.create();
    case "sha3-512":
      return sha3_512.create();
    default: {
      const unsupported: never = algorithm;
      throw new Error(`Unsupported algorithm: ${unsupported}`);
    }
  }
}
