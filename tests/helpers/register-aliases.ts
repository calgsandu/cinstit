import fs from "node:fs";
import path from "node:path";
import Module from "node:module";

type ResolveFilename = (
  request: string,
  parent: NodeModule | null | undefined,
  isMain: boolean,
  options?: unknown,
) => string;

type ModuleInternals = typeof Module & {
  _resolveFilename: ResolveFilename;
};

const moduleInternals = Module as ModuleInternals;
const originalResolveFilename = moduleInternals._resolveFilename;
const compiledRoot = path.join(process.cwd(), ".tmp-tests", "src");

const resolveCompiledAlias = (request: string) => {
  if (!request.startsWith("@/")) {
    return null;
  }

  const relativePath = request.slice(2);
  const directFile = path.join(compiledRoot, `${relativePath}.js`);
  if (fs.existsSync(directFile)) {
    return directFile;
  }

  const indexFile = path.join(compiledRoot, relativePath, "index.js");
  if (fs.existsSync(indexFile)) {
    return indexFile;
  }

  return null;
};

moduleInternals._resolveFilename = function patchedResolveFilename(
  request,
  parent,
  isMain,
  options,
) {
  const compiledAlias = resolveCompiledAlias(request);
  if (compiledAlias) {
    return compiledAlias;
  }

  return originalResolveFilename.call(this, request, parent, isMain, options);
};
