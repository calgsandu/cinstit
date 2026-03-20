import { createRequire } from "node:module";

type ModuleLoad = (
  request: string,
  parent: NodeModule | null,
  isMain: boolean,
) => unknown;

type ModuleInternals = {
  _load: ModuleLoad;
};

const requireFromHere = createRequire(__filename);

export const loadWithMocks = <T>(
  modulePath: string,
  mocks: Record<string, unknown>,
) => {
  const moduleInternals = requireFromHere("node:module") as ModuleInternals;
  const originalLoad = moduleInternals._load;

  moduleInternals._load = function mockedLoad(request, parent, isMain) {
    if (Object.prototype.hasOwnProperty.call(mocks, request)) {
      return mocks[request];
    }

    return originalLoad.call(this, request, parent, isMain);
  };

  try {
    const resolvedPath = requireFromHere.resolve(modulePath);
    delete requireFromHere.cache[resolvedPath];
    return requireFromHere(modulePath) as T;
  } finally {
    moduleInternals._load = originalLoad;
  }
};
