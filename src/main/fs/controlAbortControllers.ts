const controllers = new Map<string, AbortController>();

export const closeAbortController = (id?: string) => {
  if (!id) return;
  const controller = controllers.get(id);
  controllers.delete(id);
  controller?.abort();
};

export const closeAllAbortControllers = () => {
  for (const id of controllers.keys()) closeAbortController(id);
};

export const saveAbortController = (id: string, controller: AbortController) => {
  if (controllers.get(id) === controller) return;
  closeAbortController(id);
  controllers.set(id, controller);
};
