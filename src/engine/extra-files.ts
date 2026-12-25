/** The files that a scene asks for in its setup. The set waits until each has arrived or failed. */
export class ExtraFiles {
  private readonly files: Promise<unknown>[] = [];

  /**
   * The promise it returns stays open when the file fails: the scene has nothing to do then,
   * because the whole set is loaded again or, after a few failures, shown without the file.
   */
  add<T>(file: Promise<T>) {
    this.files.push(file);
    return new Promise<T>((resolve) => void file.then(resolve, () => {}));
  }

  /** Fails when a file that is needed has failed. */
  async arrive(areNeeded: boolean) {
    // wait for the others all the same, so that nothing arrives in a set that has been given up
    await Promise.allSettled(this.files);
    if (areNeeded) await Promise.all(this.files);
  }
}
